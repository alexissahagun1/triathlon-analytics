import type { Sample, GlycogenEstimate, MetabolicProfile } from '../types.js';

/**
 * Glycogen Depletion Estimation
 *
 * Uses metabolic profile to estimate carb/fat oxidation rates at each second's
 * power output, then tracks cumulative glycogen expenditure.
 *
 * Starting glycogen stores: ~400-500g for a well-fueled trained athlete
 * (muscle glycogen ~350-400g + liver glycogen ~80-100g)
 *
 * At each second: estimate carb oxidation rate based on intensity relative to
 * FatMax and threshold zones, then subtract from remaining stores.
 */
export function calcGlycogenDepletion(
  samples: Sample[],
  metabolicProfile: MetabolicProfile,
  cp: number,
  startingGlycogenGrams: number = 450,
): GlycogenEstimate | null {
  if (samples.length < 300) return null;

  const timeSeries: GlycogenEstimate['timeSeries'] = [];
  let glycogenRemaining = startingGlycogenGrams;
  let totalCarbGrams = 0;
  let totalFatGrams = 0;
  let depletionMinute: number | null = null;

  // Sample every 60s for the time series (but compute cumulatively per second)
  let carbAccum = 0;
  let fatAccum = 0;

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const intensity = cp > 0 ? s.watts / cp : 0;

    // Estimate carb and fat oxidation rates (g/s) based on intensity
    const { carbGPerSec, fatGPerSec } = oxidationAtIntensity(
      intensity,
      metabolicProfile,
    );

    totalCarbGrams += carbGPerSec;
    totalFatGrams += fatGPerSec;
    carbAccum += carbGPerSec;
    fatAccum += fatGPerSec;
    glycogenRemaining = Math.max(0, glycogenRemaining - carbGPerSec);

    // Detect depletion point
    if (glycogenRemaining <= 0 && depletionMinute === null) {
      depletionMinute = Math.round(s.secs / 60);
    }

    // Record every 60s
    if (s.secs > 0 && s.secs % 60 === 0) {
      timeSeries.push({
        secs: s.secs,
        carbGrams: Math.round(carbAccum * 10) / 10,
        fatGrams: Math.round(fatAccum * 10) / 10,
        glycogenRemaining: Math.round(glycogenRemaining),
      });
      carbAccum = 0;
      fatAccum = 0;
    }
  }

  return {
    timeSeries,
    depletionMinute,
    totalCarbGrams: Math.round(totalCarbGrams),
    totalFatGrams: Math.round(totalFatGrams),
  };
}

/**
 * Estimate carb and fat oxidation rates at a given intensity (fraction of CP).
 * Returns grams per second.
 */
function oxidationAtIntensity(
  intensity: number,
  profile: MetabolicProfile,
): { carbGPerSec: number; fatGPerSec: number } {
  // Intensity zones and their typical carb/fat split:
  // < 0.50 CP: mostly fat (RER ~0.75-0.80)
  // 0.50-0.75 CP: mixed (RER ~0.80-0.87) — FatMax zone
  // 0.75-0.90 CP: mostly carb (RER ~0.87-0.92)
  // 0.90-1.00 CP: very high carb (RER ~0.92-0.97)
  // > 1.00 CP: almost entirely carb (RER ~0.97-1.0+)

  // Base energy expenditure from power (W → kcal/s)
  // Gross efficiency ~22%, so metabolic rate = watts / 0.22
  // 1 kJ = 0.239 kcal, so kcal/s = (watts / 0.22) * 0.001 * 0.239
  // = watts * 0.001086 kcal/s
  const watts = intensity * (profile.mlssWatts / 0.85); // reconstruct approximate watts
  const energyKcalPerSec = watts * 0.001086;

  let carbFraction: number;
  if (intensity <= 0) {
    carbFraction = 0.3; // resting: mostly fat but some carb
  } else if (intensity < 0.50) {
    carbFraction = 0.3 + intensity * 0.4; // 30-50% carb
  } else if (intensity < 0.75) {
    carbFraction = 0.5 + (intensity - 0.5) * 1.0; // 50-75% carb
  } else if (intensity < 0.90) {
    carbFraction = 0.75 + (intensity - 0.75) * 1.0; // 75-90% carb
  } else if (intensity < 1.0) {
    carbFraction = 0.90 + (intensity - 0.90) * 0.7; // 90-97% carb
  } else {
    carbFraction = 0.97 + Math.min(0.03, (intensity - 1.0) * 0.1); // ~97-100%
  }

  carbFraction = Math.min(1.0, Math.max(0, carbFraction));

  // Adjust for VLamax: higher VLamax → more carb reliance at all intensities
  const vlamaxAdjust = (profile.vlamax - 0.4) * 0.15; // shift fraction up/down
  carbFraction = Math.min(1.0, Math.max(0, carbFraction + vlamaxAdjust));

  const carbKcalPerSec = energyKcalPerSec * carbFraction;
  const fatKcalPerSec = energyKcalPerSec * (1 - carbFraction);

  return {
    carbGPerSec: carbKcalPerSec / 4, // 4 kcal/g carbs
    fatGPerSec: fatKcalPerSec / 9, // 9 kcal/g fat
  };
}
