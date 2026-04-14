import type { HeatAltitudeCorrection } from '../types.js';

/**
 * Altitude correction factor (Peronnet model, 1991)
 *
 * Approximation: ~1% power loss per 300m above 1000m
 * Below 1000m the effect is negligible.
 *
 * Returns a factor 0-1 representing the fraction of sea-level power available.
 */
export function calcAltitudeCorrection(altitudeMeters: number): number {
  if (altitudeMeters <= 1000) return 1.0;

  // Peronnet model: approximately 6.3% VO2max loss per 1000m above 1500m,
  // with a linear ramp from 1000-1500m.
  // Simplified: ~3.3% per 1000m above sea level for altitudes > 1000m
  const effectiveAlt = altitudeMeters - 1000;
  const factor = 1 - (effectiveAlt / 1000) * 0.033;

  return Math.max(0.5, Math.min(1.0, factor));
}

/**
 * Heat correction factor
 *
 * Based on research showing power output reduction above ~22-25C.
 * Approximately 1.5% per degree above 22C.
 *
 * Reference: Racinais et al., BJSM 2015
 */
export function calcHeatCorrection(tempCelsius: number, sensorCorrection: number = 0): number {
  const correctedTemp = tempCelsius - sensorCorrection;
  if (correctedTemp <= 22) return 1.0;

  // ~1% reduction per degree above 22C, capped at 20% total
  const reduction = (correctedTemp - 22) * 0.01;
  return Math.max(0.80, 1 - reduction);
}

/**
 * Combined environment correction
 *
 * Corrects NP to sea-level equivalent, accounting for altitude and heat.
 */
export function calcEnvironmentCorrection(
  np: number,
  avgAltitude: number,
  avgTemp: number,
  tempSensorCorrection: number = 0
): HeatAltitudeCorrection {
  const altFactor = calcAltitudeCorrection(avgAltitude);
  const heatFactor = calcHeatCorrection(avgTemp, tempSensorCorrection);

  // Combined factor: the athlete produced NP watts under both handicaps
  const combinedFactor = altFactor * heatFactor;

  return {
    altitudeCorrectionFactor: Math.round(altFactor * 1000) / 1000,
    heatCorrectionFactor: Math.round(heatFactor * 1000) / 1000,
    correctedNP: Math.round(np / combinedFactor),
    equivalentSeaLevelNP: Math.round(np / combinedFactor),
  };
}
