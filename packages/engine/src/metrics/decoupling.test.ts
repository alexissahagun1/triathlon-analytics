import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcDecoupling, calcEF, calcLapMetrics } from './decoupling.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('Efficiency Factor', () => {
  it('calculates EF as NP/avgHR', () => {
    const ef = calcEF(activity.samples);
    // NP ~237, avgHR ~151 → EF ~1.57
    expect(ef).toBeGreaterThan(1.3);
    expect(ef).toBeLessThan(1.8);
  });
});

describe('Decoupling', () => {
  it('calculates Pw:HR decoupling percent', () => {
    const result = calcDecoupling(activity.samples);
    // From our analysis: ~9.4%
    expect(result.decouplingPercent).toBeGreaterThan(5);
    expect(result.decouplingPercent).toBeLessThan(15);
    expect(result.firstHalfEF).toBeGreaterThan(result.secondHalfEF);
  });
});

describe('Lap Metrics', () => {
  it('calculates metrics per lap', () => {
    const laps = calcLapMetrics(activity.samples, activity.laps);
    expect(laps).toHaveLength(20);

    // Lap 1: should be easy warmup
    expect(laps[0].avgPower).toBeGreaterThan(100);
    expect(laps[0].avgPower).toBeLessThan(200);

    // Lap 9: climbing — high power
    expect(laps[8].avgPower).toBeGreaterThan(250);
    expect(laps[8].elevGain).toBeGreaterThan(200);
  });
});
