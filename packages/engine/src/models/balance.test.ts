import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcLRBalanceDynamic } from './balance.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('L/R Balance Dynamic', () => {
  it('produces time series of balance', () => {
    const result = calcLRBalanceDynamic(activity.samples);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.timeSeries.length).toBeGreaterThan(10);
    // Each point should have L + R = 100
    for (const pt of result.timeSeries) {
      expect(pt.leftPercent + pt.rightPercent).toBeCloseTo(100, 0);
    }
  });

  it('produces balance by intensity zone', () => {
    const result = calcLRBalanceDynamic(activity.samples);
    if (!result) return;

    expect(result.byIntensity.length).toBe(3); // <200W, 200-300W, >300W
    // From our analysis: right dominant at low intensity
    const lowZone = result.byIntensity.find((z) => z.zone === '<200W');
    expect(lowZone).toBeDefined();
    expect(lowZone!.rightPercent).toBeGreaterThan(50);
  });

  it('returns null when no balance data', () => {
    const noBalance = activity.samples.map((s) => ({ ...s, lrBalance: undefined }));
    const result = calcLRBalanceDynamic(noBalance);
    expect(result).toBeNull();
  });
});
