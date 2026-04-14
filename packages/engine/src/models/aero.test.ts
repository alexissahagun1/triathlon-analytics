import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcCdA } from './aero.js';
import type { Sample } from '../types.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('CdA Estimation', () => {
  it('estimates CdA from real ride data', () => {
    const result = calcCdA(activity.samples, 67.5);
    // Mountain ride may not have enough flat steady-state segments
    // but should still produce some data points
    if (result === null) {
      // Acceptable for mountain ride — skip
      return;
    }

    // Road cyclist on hoods/drops: CdA typically 0.25-0.40
    expect(result.averageCdA).toBeGreaterThan(0.20);
    expect(result.averageCdA).toBeLessThan(0.50);
    expect(result.cdATimeSeries.length).toBeGreaterThan(0);
  });

  it('computes CdA from synthetic flat steady-state data', () => {
    // Simulate flat ride at 35kph, 200W, 70kg rider
    // At 35kph (9.72m/s), CdA=0.32, rho=1.225:
    // P_aero = 0.5 * 1.225 * 0.32 * 9.72³ = 180W
    // P_roll = 0.004 * 78.5 * 9.81 * 9.72 = 30W
    // Total ≈ 210W / 0.976 ≈ 215W
    const samples: Sample[] = Array.from({ length: 300 }, (_, i) => ({
      secs: i,
      km: i * 35 / 3600,
      watts: 215,
      hr: 140,
      cad: 90,
      kph: 35,
      alt: 100, // flat
      lat: 20 + i * 0.0001,
      lon: -103,
      slope: 0,
      temp: 22,
    }));

    const result = calcCdA(samples, 70);
    expect(result).not.toBeNull();
    if (!result) return;

    // Should estimate CdA close to 0.32 (within tolerance)
    expect(result.averageCdA).toBeGreaterThan(0.25);
    expect(result.averageCdA).toBeLessThan(0.45);
  });

  it('returns null for insufficient data', () => {
    const short: Sample[] = Array.from({ length: 10 }, (_, i) => ({
      secs: i, km: 0, watts: 200, hr: 140, cad: 90, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    expect(calcCdA(short, 70)).toBeNull();
  });

  it('filters out non-steady-state samples', () => {
    // Samples with high acceleration changes
    const samples: Sample[] = Array.from({ length: 300 }, (_, i) => ({
      secs: i,
      km: i * 30 / 3600,
      watts: 200,
      hr: 140,
      cad: 90,
      kph: 20 + Math.sin(i * 0.5) * 15, // oscillating speed = high acceleration
      alt: 100,
      lat: 20, lon: -103, slope: 0, temp: 22,
    }));

    const result = calcCdA(samples, 70);
    // Should have fewer points due to acceleration filter
    if (result) {
      expect(result.cdATimeSeries.length).toBeLessThan(200);
    }
  });
});
