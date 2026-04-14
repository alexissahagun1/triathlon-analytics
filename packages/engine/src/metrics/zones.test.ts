import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcPowerZones, calcHRZones, defaultPowerZones, defaultHRZones } from './zones.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('defaultPowerZones', () => {
  it('creates 7 Coggan zones from FTP', () => {
    const zones = defaultPowerZones(280);
    expect(zones).toHaveLength(7);
    expect(zones[0].label).toBe('Recovery');
    expect(zones[3].label).toBe('Threshold');
    expect(zones[3].minWatts).toBe(252); // 0.90 * 280
    expect(zones[3].maxWatts).toBe(294); // 1.05 * 280
  });
});

describe('calcPowerZones', () => {
  it('distributes time across zones', () => {
    const zones = defaultPowerZones(280);
    const dist = calcPowerZones(activity.samples, zones);
    expect(dist).toHaveLength(7);
    const totalPct = dist.reduce((s, z) => s + z.percent, 0);
    expect(totalPct).toBeCloseTo(100, 0);
    // Most time should be in Z3-Z4 for this mountain ride
    const tempoThreshold = dist[2].percent + dist[3].percent;
    expect(tempoThreshold).toBeGreaterThan(40);
  });
});

describe('calcHRZones', () => {
  it('distributes time across HR zones', () => {
    const zones = defaultHRZones(185);
    const dist = calcHRZones(activity.samples, zones);
    expect(dist).toHaveLength(5);
    const totalPct = dist.reduce((s, z) => s + z.percent, 0);
    // May not be 100% if some samples have HR=0
    expect(totalPct).toBeGreaterThan(50);
  });
});
