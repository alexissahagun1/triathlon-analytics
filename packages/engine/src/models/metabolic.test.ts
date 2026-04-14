import { describe, it, expect } from 'vitest';
import { calcMetabolicProfile } from './metabolic.js';
import type { AthleteConfig } from '../types.js';

describe('Metabolic Profile', () => {
  const config: AthleteConfig = {
    weightKg: 67.5,
    ftp: 280,
    cp: 270,
    wPrime: 20000,
    maxHR: 185,
  };

  it('estimates VO2max from CP and weight', () => {
    const result = calcMetabolicProfile(config);
    expect(result).not.toBeNull();
    if (!result) return;

    // CP=270W at 67.5kg → ~4.0 W/kg → VO2max should be ~55-70
    expect(result.vo2maxEstimate).toBeGreaterThan(50);
    expect(result.vo2maxEstimate).toBeLessThan(75);
  });

  it('estimates VLamax from W\' and CP', () => {
    const result = calcMetabolicProfile(config);
    if (!result) return;

    // W'=20000 at 67.5kg → ~296 J/kg → moderate VLamax
    expect(result.vlamax).toBeGreaterThan(0.2);
    expect(result.vlamax).toBeLessThan(0.7);
  });

  it('calculates FatMax watts below CP', () => {
    const result = calcMetabolicProfile(config);
    if (!result) return;

    // FatMax should be well below threshold
    expect(result.fatMaxWatts).toBeLessThan(config.cp!);
    expect(result.fatMaxWatts).toBeGreaterThan(100);
    // Typically 45-65% of CP
    expect(result.fatMaxWatts / config.cp!).toBeGreaterThan(0.35);
    expect(result.fatMaxWatts / config.cp!).toBeLessThan(0.70);
  });

  it('calculates MLSS below CP', () => {
    const result = calcMetabolicProfile(config);
    if (!result) return;

    // MLSS should be 75-90% of CP
    expect(result.mlssWatts).toBeLessThan(config.cp!);
    expect(result.mlssWatts).toBeGreaterThan(config.cp! * 0.70);
  });

  it('estimates carb and fat oxidation at FTP', () => {
    const result = calcMetabolicProfile(config);
    if (!result) return;

    // At threshold: high carb oxidation
    expect(result.carbOxidationAtFTP).toBeGreaterThan(1.0); // g/min
    expect(result.fatOxidationAtFTP).toBeGreaterThan(0); // some fat still burned
    expect(result.carbOxidationAtFTP).toBeGreaterThan(result.fatOxidationAtFTP);
  });

  it('generates lactate curve', () => {
    const result = calcMetabolicProfile(config);
    if (!result) return;

    expect(result.lactateCurve.length).toBeGreaterThan(5);
    // Lactate should increase with power
    const first = result.lactateCurve[0];
    const last = result.lactateCurve[result.lactateCurve.length - 1];
    expect(last.lactate).toBeGreaterThan(first.lactate);
    // First point should be low lactate
    expect(first.lactate).toBeLessThan(2.0);
    // Last point (above CP) should be high
    expect(last.lactate).toBeGreaterThan(4.0);
  });

  it('higher W\' produces higher VLamax', () => {
    const highWPrime = calcMetabolicProfile({ ...config, wPrime: 30000 });
    const lowWPrime = calcMetabolicProfile({ ...config, wPrime: 12000 });

    expect(highWPrime).not.toBeNull();
    expect(lowWPrime).not.toBeNull();
    if (!highWPrime || !lowWPrime) return;

    expect(highWPrime.vlamax).toBeGreaterThan(lowWPrime.vlamax);
  });

  it('returns null without CP/FTP', () => {
    const result = calcMetabolicProfile({ weightKg: 70 });
    expect(result).toBeNull();
  });

  it('uses provided VO2max when available', () => {
    const result = calcMetabolicProfile({ ...config, vo2max: 62 });
    if (!result) return;
    expect(result.vo2maxEstimate).toBe(62);
  });
});
