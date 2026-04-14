import type { MetabolicProfile, AthleteConfig } from '../types.js';

/**
 * Metabolic Profile Estimation
 *
 * Estimates VLamax from Critical Power model parameters using a simplified
 * Mader bioenergetic approach, then derives fat/carb oxidation rates.
 *
 * From CP, W', and estimated VO2max:
 * - VLamax reflects anaerobic glycolytic capacity
 * - Higher W' relative to CP → higher VLamax
 * - FatMax = power zone where fat oxidation peaks
 * - MLSS ≈ power where lactate production = clearance
 *
 * Reference: Mader, EJAP 2003; INSCYD methodology
 */
export function calcMetabolicProfile(config: AthleteConfig): MetabolicProfile | null {
  const cp = config.cp ?? config.ftp;
  const wPrime = config.wPrime;
  const weightKg = config.weightKg;

  if (!cp || !weightKg) return null;

  // Estimate VO2max if not provided
  // Approximate from CP: VO2max ≈ (CP * 10.8 / weightKg) + 7
  // Validated range: CP/kg of 3-6 W/kg → VO2max 40-72 ml/kg/min
  const vo2max = config.vo2max ?? estimateVO2max(cp, weightKg);

  // Estimate VLamax from W' and CP
  // Higher W'/CP ratio → higher glycolytic capacity
  // Typical range: 0.2-0.8 mmol/L/s
  const vlamax = estimateVLamax(cp, wPrime ?? 15000, weightKg);

  // FatMax zone: power at peak fat oxidation
  // Inversely related to VLamax — high glycolytic athletes have lower FatMax
  // Approximation: FatMax ~ 45-65% of CP, lower with higher VLamax
  const fatMaxFraction = 0.65 - (vlamax - 0.3) * 0.4; // 0.3→0.65, 0.7→0.49
  const fatMaxWatts = Math.round(cp * Math.max(0.35, Math.min(0.70, fatMaxFraction)));

  // Peak fat oxidation rate (g/min)
  // Typical range: 0.3-1.0 g/min for trained athletes
  // Higher VO2max + lower VLamax → higher fat oxidation
  const fatMaxGramsPerMin = Math.round(
    (vo2max / 70) * (0.8 - vlamax * 0.5) * 10
  ) / 10;

  // MLSS: maximal lactate steady state
  // Typically 75-90% of CP, higher with lower VLamax
  const mlssFraction = 0.90 - (vlamax - 0.3) * 0.25;
  const mlssWatts = Math.round(cp * Math.max(0.70, Math.min(0.95, mlssFraction)));

  // Oxidation rates at FTP/CP
  const { carbRate, fatRate } = oxidationRatesAtPower(cp, vo2max, vlamax, weightKg);

  // Simulate lactate curve
  const lactateCurve = simulateLactateCurve(cp, vo2max, vlamax, weightKg);

  return {
    vo2maxEstimate: Math.round(vo2max * 10) / 10,
    vlamax: Math.round(vlamax * 1000) / 1000,
    fatMaxWatts,
    fatMaxGramsPerMin: Math.max(0.1, fatMaxGramsPerMin),
    mlssWatts,
    carbOxidationAtFTP: Math.round(carbRate * 10) / 10,
    fatOxidationAtFTP: Math.round(fatRate * 10) / 10,
    lactateCurve,
  };
}

function estimateVO2max(cp: number, weightKg: number): number {
  // Hawley & Noakes regression: VO2max ≈ (P * 10.8 / weight) + 7
  // Using CP as proxy for maximal aerobic power (slightly under MAP)
  const map = cp * 1.15; // MAP ≈ 115% of CP
  return (map * 10.8 / weightKg) + 7;
}

function estimateVLamax(cp: number, wPrime: number, weightKg: number): number {
  // W' reflects anaerobic work capacity
  // Normalize by weight for physiological relevance
  const wPrimePerKg = wPrime / weightKg;

  // wPrimePerKg typical range: 150-400 J/kg
  // Map to VLamax range: 0.2-0.8 mmol/L/s
  const vlamax = 0.2 + (wPrimePerKg - 150) / 250 * 0.5;
  return Math.max(0.15, Math.min(0.90, vlamax));
}

function oxidationRatesAtPower(
  watts: number,
  vo2max: number,
  vlamax: number,
  weightKg: number
): { carbRate: number; fatRate: number } {
  // VO2 at this power (ml/min): ~(watts * 10.8 + 7 * weightKg) / 1
  const vo2AtPower = Math.min(
    vo2max * weightKg / 1000, // L/min
    (watts * 10.8 + 7 * weightKg) / 1000 // L/min
  );

  // At CP/FTP: high reliance on carbs
  // Respiratory exchange ratio at threshold: ~0.90-0.95
  const rer = 0.85 + vlamax * 0.15; // higher VLamax → more carb reliance
  const rerClamped = Math.min(1.0, rer);

  // From RER: carb% = (RER - 0.70) / 0.30 * 100
  const carbPercent = Math.min(100, Math.max(0, (rerClamped - 0.70) / 0.30 * 100));
  const fatPercent = 100 - carbPercent;

  // Energy expenditure (kcal/min) ≈ VO2 (L/min) * 5.0
  const energyKcalMin = vo2AtPower * 5.0;

  // Carb: 4 kcal/g, Fat: 9 kcal/g
  const carbRate = (energyKcalMin * carbPercent / 100) / 4;
  const fatRate = (energyKcalMin * fatPercent / 100) / 9;

  return { carbRate, fatRate };
}

function simulateLactateCurve(
  cp: number,
  vo2max: number,
  vlamax: number,
  weightKg: number
): Array<{ watts: number; lactate: number }> {
  const curve: Array<{ watts: number; lactate: number }> = [];

  // Simulate from 50W to 120% of CP in 20W steps
  const maxWatts = Math.round(cp * 1.2);
  for (let w = 50; w <= maxWatts; w += 20) {
    const intensity = w / cp;

    // Simplified lactate model:
    // Below MLSS: lactate rises slowly (baseline ~0.8-1.2)
    // Near threshold: exponential rise
    // Above threshold: steep exponential
    let lactate: number;
    if (intensity < 0.6) {
      lactate = 0.8 + intensity * 0.5;
    } else if (intensity < 0.85) {
      lactate = 1.1 + (intensity - 0.6) * 3 * vlamax * 5;
    } else if (intensity < 1.0) {
      const base = 1.1 + 0.25 * 3 * vlamax * 5;
      lactate = base + (intensity - 0.85) * 15 * vlamax * 5;
    } else {
      const base = 1.1 + 0.25 * 3 * vlamax * 5 + 0.15 * 15 * vlamax * 5;
      lactate = base + (intensity - 1.0) * 30 * vlamax * 5;
    }

    curve.push({
      watts: w,
      lactate: Math.round(Math.max(0.5, lactate) * 10) / 10,
    });
  }

  return curve;
}
