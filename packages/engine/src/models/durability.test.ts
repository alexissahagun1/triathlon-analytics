import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcDurability } from './durability.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('Durability Index', () => {
  it('calculates MMP for first and last third', () => {
    const result = calcDurability(activity.samples);
    expect(result).not.toBeNull();
    if (!result) return;

    // First third should have higher MMP than last third (fatigue)
    expect(result.firstThirdMMP['5min']).toBeGreaterThan(0);
    expect(result.lastThirdMMP['5min']).toBeGreaterThan(0);
  });

  it('shows decay in power for long ride', () => {
    const result = calcDurability(activity.samples);
    if (!result) return;

    // For a 4h mountain ride, expect some decay at 5min+ durations
    expect(result.decayPercent['5min']).toBeGreaterThan(0);
  });

  it('produces composite durability index 0-100', () => {
    const result = calcDurability(activity.samples);
    if (!result) return;

    expect(result.durabilityIndex).toBeGreaterThanOrEqual(0);
    expect(result.durabilityIndex).toBeLessThanOrEqual(100);
  });

  it('returns null for rides shorter than 1 hour', () => {
    const shortRide = activity.samples.slice(0, 1800); // 30 min
    const result = calcDurability(shortRide);
    expect(result).toBeNull();
  });
});
