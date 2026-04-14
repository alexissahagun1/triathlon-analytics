import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import {
  calcNormalizedPower,
  calcAvgPower,
  calcTSS,
  calcIntensityFactor,
  calcVariabilityIndex,
  calcBestEfforts,
  calcElevation,
} from './basic.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('Normalized Power', () => {
  it('calculates NP within expected range for Muru ride', () => {
    const np = calcNormalizedPower(activity.samples);
    // From our manual analysis: ~237W
    expect(np).toBeGreaterThan(220);
    expect(np).toBeLessThan(260);
  });
});

describe('Average Power (pedaling)', () => {
  it('calculates avg power for pedaling samples', () => {
    const avg = calcAvgPower(activity.samples, { pedalingOnly: true });
    // From our analysis: ~230W
    expect(avg).toBeGreaterThan(215);
    expect(avg).toBeLessThan(245);
  });
});

describe('TSS', () => {
  it('calculates TSS using NP and FTP', () => {
    const np = calcNormalizedPower(activity.samples);
    const durationSecs = activity.samples[activity.samples.length - 1].secs;
    const ftp = 280; // estimated for Muru
    const tss = calcTSS(np, durationSecs, ftp);
    // ~4h ride at NP ~237 with FTP 280 → TSS should be ~250-350
    expect(tss).toBeGreaterThan(200);
    expect(tss).toBeLessThan(400);
  });
});

describe('Intensity Factor', () => {
  it('calculates IF as NP/FTP', () => {
    const np = calcNormalizedPower(activity.samples);
    const ftp = 280;
    const ifVal = calcIntensityFactor(np, ftp);
    // 237/280 ~ 0.85
    expect(ifVal).toBeGreaterThan(0.75);
    expect(ifVal).toBeLessThan(0.95);
  });
});

describe('Variability Index', () => {
  it('calculates VI close to 1 for steady ride', () => {
    const np = calcNormalizedPower(activity.samples);
    const ap = calcAvgPower(activity.samples, { pedalingOnly: false });
    const vi = calcVariabilityIndex(np, ap);
    // From our analysis: ~1.03
    expect(vi).toBeGreaterThan(1.0);
    expect(vi).toBeLessThan(1.15);
  });
});

describe('Best Efforts', () => {
  it('calculates best 20min power', () => {
    const efforts = calcBestEfforts(activity.samples);
    // From our analysis: ~273W
    expect(efforts['20min']).toBeGreaterThan(250);
    expect(efforts['20min']).toBeLessThan(300);
  });

  it('calculates best 5s power', () => {
    const efforts = calcBestEfforts(activity.samples);
    // From our analysis: ~386W
    expect(efforts['5s']).toBeGreaterThan(350);
    expect(efforts['5s']).toBeLessThan(450);
  });

  it('shorter durations have higher power', () => {
    const efforts = calcBestEfforts(activity.samples);
    expect(efforts['5s']).toBeGreaterThan(efforts['1min']);
    expect(efforts['1min']).toBeGreaterThan(efforts['5min']);
    expect(efforts['5min']).toBeGreaterThan(efforts['20min']);
  });
});

describe('Elevation', () => {
  it('calculates elevation gain and loss', () => {
    const { gain, loss } = calcElevation(activity.samples);
    // From our analysis: gain ~1713m, loss ~1125m
    expect(gain).toBeGreaterThan(1500);
    expect(gain).toBeLessThan(2000);
    expect(loss).toBeGreaterThan(900);
    expect(loss).toBeLessThan(1400);
  });
});
