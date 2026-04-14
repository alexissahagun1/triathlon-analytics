import { describe, it, expect } from 'vitest';
import type { Sample, Activity } from './types.js';

describe('types', () => {
  it('Sample has required fields', () => {
    const sample: Sample = {
      secs: 0, km: 0, watts: 200, hr: 150, cad: 90, kph: 30,
      alt: 1600, lat: 20.43, lon: -103.55, slope: 0, temp: 25,
    };
    expect(sample.secs).toBe(0);
    expect(sample.watts).toBe(200);
  });

  it('Sample has optional cycling dynamics fields', () => {
    const sample: Sample = {
      secs: 0, km: 0, watts: 200, hr: 150, cad: 90, kph: 30,
      alt: 1600, lat: 20.43, lon: -103.55, slope: 0, temp: 25,
      lrBalance: 48,
      leftPowerPhaseStart: 20, leftPowerPhaseEnd: 200,
      rightPowerPhaseStart: 22, rightPowerPhaseEnd: 198,
      leftPedalSmoothness: 20, rightPedalSmoothness: 22,
    };
    expect(sample.lrBalance).toBe(48);
  });

  it('Sample has optional running dynamics fields', () => {
    const sample: Sample = {
      secs: 0, km: 0, watts: 300, hr: 165, cad: 180, kph: 12,
      alt: 100, lat: 20.43, lon: -103.55, slope: 0, temp: 28,
      gct: 240, verticalOscillation: 8.5, stanceTimePercent: 35, stepLength: 1.2,
    };
    expect(sample.gct).toBe(240);
  });

  it('Sample has optional HRV field', () => {
    const sample: Sample = {
      secs: 0, km: 0, watts: 0, hr: 60, cad: 0, kph: 0,
      alt: 100, lat: 20.43, lon: -103.55, slope: 0, temp: 20,
      rrIntervals: [1000, 1020, 980, 1010],
    };
    expect(sample.rrIntervals).toHaveLength(4);
  });

  it('Activity has metadata and samples', () => {
    const activity: Activity = {
      startTime: new Date('2026-04-11T13:54:48Z'),
      sport: 'bike',
      athlete: 'Muru',
      weightKg: 67.5,
      samples: [],
      laps: [],
      deviceName: 'Magene C606',
    };
    expect(activity.sport).toBe('bike');
    expect(activity.weightKg).toBe(67.5);
  });
});
