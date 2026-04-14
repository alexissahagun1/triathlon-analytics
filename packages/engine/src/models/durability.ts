import type { Sample, DurabilityResult } from '../types.js';

/**
 * Mean Maximal Power for a subset of samples at given duration
 */
function mmpAtDuration(samples: Sample[], durationSecs: number): number {
  if (samples.length < durationSecs) return 0;

  const watts = samples.map((s) => s.watts);
  let best = 0;
  let windowSum = 0;

  for (let i = 0; i < durationSecs; i++) {
    windowSum += watts[i];
  }
  best = windowSum / durationSecs;

  for (let i = durationSecs; i < watts.length; i++) {
    windowSum += watts[i] - watts[i - durationSecs];
    const avg = windowSum / durationSecs;
    if (avg > best) best = avg;
  }

  return Math.round(best * 10) / 10;
}

const DURATIONS: [string, number][] = [
  ['5s', 5], ['30s', 30], ['1min', 60], ['5min', 300], ['10min', 600], ['20min', 1200],
];

/**
 * Durability Index (Spragg & Leo, 2023)
 *
 * Compares MMP curve from first third vs last third of a ride.
 * Decay % at each duration = (firstMMP - lastMMP) / firstMMP * 100
 * Composite index = 100 - weighted average of decay across durations.
 *
 * Returns null for rides shorter than 1 hour (insufficient data).
 *
 * Reference: Spragg, Leo & Swart, MSSE 2023
 */
export function calcDurability(samples: Sample[]): DurabilityResult | null {
  // Require at least 1 hour
  if (samples.length < 3600) return null;

  const thirdLen = Math.floor(samples.length / 3);
  const firstThird = samples.slice(0, thirdLen);
  const lastThird = samples.slice(samples.length - thirdLen);

  const firstThirdMMP: Record<string, number> = {};
  const lastThirdMMP: Record<string, number> = {};
  const decayPercent: Record<string, number> = {};

  for (const [key, secs] of DURATIONS) {
    // Only compute if the third is long enough for this duration
    if (thirdLen < secs) continue;

    const firstMMP = mmpAtDuration(firstThird, secs);
    const lastMMP = mmpAtDuration(lastThird, secs);

    firstThirdMMP[key] = firstMMP;
    lastThirdMMP[key] = lastMMP;
    decayPercent[key] = firstMMP > 0
      ? Math.round(((firstMMP - lastMMP) / firstMMP) * 1000) / 10
      : 0;
  }

  // Composite index: weighted average of decay at 1min, 5min, 20min
  const weights: [string, number][] = [
    ['1min', 0.15], ['5min', 0.35], ['10min', 0.30], ['20min', 0.20],
  ];

  let weightedDecay = 0;
  let totalWeight = 0;

  for (const [key, weight] of weights) {
    if (decayPercent[key] !== undefined) {
      weightedDecay += decayPercent[key] * weight;
      totalWeight += weight;
    }
  }

  const avgDecay = totalWeight > 0 ? weightedDecay / totalWeight : 0;
  // Clamp to 0-100 range: 100 = no decay, 0 = complete decay
  const durabilityIndex = Math.max(0, Math.min(100, Math.round(100 - avgDecay)));

  return {
    firstThirdMMP,
    lastThirdMMP,
    decayPercent,
    durabilityIndex,
  };
}
