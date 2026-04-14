import { describe, it, expect } from 'vitest';
import { calcWBal } from './wbal.js';

describe('W\'bal (Skiba integral)', () => {
  it('starts at full W\' when below CP', () => {
    const samples = Array.from({ length: 60 }, (_, i) => ({
      secs: i, km: 0, watts: 150, hr: 120, cad: 90, kph: 25,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal(samples, 250, 20000);
    // All below CP → W'bal should stay near full
    expect(result.timeSeries[59].wBal).toBeGreaterThan(19000);
  });

  it('depletes W\' when above CP', () => {
    const samples = Array.from({ length: 300 }, (_, i) => ({
      secs: i, km: 0, watts: 350, hr: 170, cad: 95, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal(samples, 250, 20000);
    // 300s at 100W above CP = 30000J demanded, W'=20000
    expect(result.minWBal).toBeLessThan(5000);
  });

  it('reconstitutes during recovery', () => {
    // 2min hard, then 2min easy
    const hard = Array.from({ length: 120 }, (_, i) => ({
      secs: i, km: 0, watts: 350, hr: 175, cad: 95, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const easy = Array.from({ length: 120 }, (_, i) => ({
      secs: 120 + i, km: 0, watts: 150, hr: 130, cad: 80, kph: 25,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal([...hard, ...easy], 250, 20000);
    const atEndOfHard = result.timeSeries[119].wBal;
    const atEndOfEasy = result.timeSeries[239].wBal;
    expect(atEndOfEasy).toBeGreaterThan(atEndOfHard);
  });

  it('calculates time below 25% threshold', () => {
    const samples = Array.from({ length: 300 }, (_, i) => ({
      secs: i, km: 0, watts: 350, hr: 175, cad: 95, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal(samples, 250, 20000);
    expect(result.timeBelow25Pct).toBeGreaterThan(0);
  });
});
