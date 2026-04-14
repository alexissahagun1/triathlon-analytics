import { describe, it, expect } from 'vitest';
import { calcAltitudeCorrection, calcHeatCorrection, calcEnvironmentCorrection } from './environment.js';

describe('Altitude Correction', () => {
  it('returns 1.0 at sea level', () => {
    expect(calcAltitudeCorrection(0)).toBeCloseTo(1.0, 2);
  });

  it('returns ~0.97 at 2000m (Peronnet model)', () => {
    const factor = calcAltitudeCorrection(2000);
    expect(factor).toBeGreaterThan(0.95);
    expect(factor).toBeLessThan(0.99);
  });

  it('returns ~0.93 at 3000m', () => {
    const factor = calcAltitudeCorrection(3000);
    expect(factor).toBeGreaterThan(0.90);
    expect(factor).toBeLessThan(0.96);
  });
});

describe('Heat Correction', () => {
  it('returns 1.0 at comfortable temp (20C)', () => {
    expect(calcHeatCorrection(20)).toBeCloseTo(1.0, 2);
  });

  it('returns reduced factor at 35C', () => {
    const factor = calcHeatCorrection(35);
    expect(factor).toBeLessThan(1.0);
    expect(factor).toBeGreaterThan(0.85);
  });

  it('returns 1.0 for cold temps', () => {
    expect(calcHeatCorrection(10)).toBeCloseTo(1.0, 2);
  });
});

describe('Combined correction', () => {
  it('corrects NP for altitude and heat', () => {
    const result = calcEnvironmentCorrection(237, 2000, 25, 4);
    // NP 237 at 2000m, 25C → equivalent sea level NP should be higher
    expect(result.equivalentSeaLevelNP).toBeGreaterThan(237);
    expect(result.correctedNP).toBeGreaterThan(237);
  });
});
