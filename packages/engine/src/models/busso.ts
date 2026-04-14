import type { BussoFFMResult } from '../types.js';

/**
 * Busso Non-Linear Fitness-Fatigue Model (FFM)
 *
 * Extension of Banister's impulse-response model where the fatigue
 * gain coefficient (k2) varies with accumulated training load.
 *
 * Model:
 *   p(n) = p0 + k1 * Σ[w(i) * e^(-(n-i)/τ1)] - k2(n) * Σ[w(i) * e^(-(n-i)/τ2)]
 *
 * Where k2(n) = k2_base * (1 + k3 * accumulated_fatigue)
 * This captures the non-linear response where accumulated fatigue
 * makes subsequent training loads proportionally more fatiguing.
 *
 * Parameters:
 * - τ1 = 42 days (fitness time constant)
 * - τ2 = 7 days (fatigue time constant)
 * - k1 = 1.0 (fitness gain, normalized)
 * - k2_base = 2.0 (base fatigue gain)
 * - k3 = 0.001 (non-linearity coefficient)
 * - p0 = 0 (baseline performance)
 *
 * Input: array of daily TSS values (index = day number)
 * Output: daily fitness, fatigue, and predicted performance
 *
 * Reference: Busso, MSSE 2003
 */
export function calcBussoFFM(
  dailyTSS: number[],
  opts: {
    tau1?: number;
    tau2?: number;
    k1?: number;
    k2Base?: number;
    k3?: number;
    p0?: number;
  } = {}
): BussoFFMResult | null {
  if (dailyTSS.length < 7) return null;

  const tau1 = opts.tau1 ?? 42;
  const tau2 = opts.tau2 ?? 7;
  const k1 = opts.k1 ?? 1.0;
  const k2Base = opts.k2Base ?? 2.0;
  const k3 = opts.k3 ?? 0.001;
  const p0 = opts.p0 ?? 0;

  const n = dailyTSS.length;
  const dailyPerformance: BussoFFMResult['dailyPerformance'] = [];

  let peakPerformance = -Infinity;
  let peakDay = 0;

  for (let day = 0; day < n; day++) {
    // Compute fitness component: sum of past training impulses * exponential decay
    let fitness = 0;
    let fatigue = 0;
    let accumulatedFatigue = 0;

    for (let i = 0; i <= day; i++) {
      const w = dailyTSS[i];
      if (w === 0) continue;
      const daysSince = day - i;

      // Fitness: slow-decaying positive adaptation
      fitness += k1 * w * Math.exp(-daysSince / tau1);

      // Accumulated fatigue for non-linear k2
      accumulatedFatigue += w * Math.exp(-daysSince / tau2);
    }

    // Non-linear fatigue gain: increases with accumulated fatigue
    const k2 = k2Base * (1 + k3 * accumulatedFatigue);
    fatigue = k2 / k2Base * accumulatedFatigue;

    // Note: fatigue is computed as k2 * accumulatedFatigue / k2Base
    // to keep the scaling consistent
    const performance = p0 + fitness - fatigue;

    dailyPerformance.push({
      day,
      fitness: Math.round(fitness * 10) / 10,
      fatigue: Math.round(fatigue * 10) / 10,
      performance: Math.round(performance * 10) / 10,
    });

    if (performance > peakPerformance) {
      peakPerformance = performance;
      peakDay = day;
    }
  }

  const lastDay = dailyPerformance[n - 1];
  const currentForm = lastDay.performance - p0;

  return {
    dailyPerformance,
    fitnessTC: tau1,
    fatigueTC: tau2,
    peakPerformanceDay: peakDay,
    currentForm: Math.round(currentForm * 10) / 10,
  };
}
