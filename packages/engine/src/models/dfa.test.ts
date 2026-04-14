import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcDFAAlpha1 } from './dfa.js';
import type { Sample } from '../types.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('DFA alpha1', () => {
  it('returns null when no RR interval data is available', () => {
    // Muru fixture likely has no rrIntervals field
    const result = calcDFAAlpha1(activity.samples);
    expect(result).toBeNull();
  });

  it('computes alpha1 from synthetic RR data (correlated = high alpha1)', () => {
    // Simulate correlated RR intervals (low intensity, steady HR ~120bpm)
    // RR ~ 500ms with small autocorrelated fluctuations
    const samples: Sample[] = [];
    let rr = 500;
    for (let i = 0; i < 600; i++) {
      // Random walk with mean reversion (produces correlated signal)
      rr = rr + (500 - rr) * 0.05 + (Math.random() - 0.5) * 10;
      rr = Math.max(400, Math.min(600, rr));
      samples.push({
        secs: i, km: 0, watts: 150, hr: Math.round(60000 / rr),
        cad: 90, kph: 25, alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
        rrIntervals: [Math.round(rr)],
      });
    }
    const result = calcDFAAlpha1(samples);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.timeSeries.length).toBeGreaterThan(5);
    // Correlated signal should have alpha1 > 0.5
    const avgAlpha = result.timeSeries.reduce((s, v) => s + v.alpha1, 0) / result.timeSeries.length;
    expect(avgAlpha).toBeGreaterThan(0.5);
  });

  it('computes alpha1 from uncorrelated RR data (random = alpha1 ~ 0.5)', () => {
    // Purely random RR intervals (white noise around 500ms)
    const samples: Sample[] = [];
    for (let i = 0; i < 600; i++) {
      const rr = 450 + Math.random() * 100; // uniform random 450-550ms
      samples.push({
        secs: i, km: 0, watts: 300, hr: Math.round(60000 / rr),
        cad: 95, kph: 35, alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
        rrIntervals: [Math.round(rr)],
      });
    }
    const result = calcDFAAlpha1(samples);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.timeSeries.length).toBeGreaterThan(5);
    // Random signal should have alpha1 ~ 0.5 (±0.3)
    const avgAlpha = result.timeSeries.reduce((s, v) => s + v.alpha1, 0) / result.timeSeries.length;
    expect(avgAlpha).toBeGreaterThan(0.2);
    expect(avgAlpha).toBeLessThan(0.8);
  });

  it('detects threshold HR when alpha1 transitions', () => {
    // Simulate a warmup: low intensity (high alpha1) → high intensity (low alpha1)
    const samples: Sample[] = [];
    let rr = 600; // ~100bpm

    for (let i = 0; i < 600; i++) {
      // First 300s: correlated (low intensity), last 300s: random (high intensity)
      if (i < 300) {
        rr = rr + (600 - rr) * 0.05 + (Math.random() - 0.5) * 8;
        rr = Math.max(500, Math.min(700, rr));
      } else {
        // Increase HR gradually, more random
        const targetRR = 600 - (i - 300) * 0.5; // HR increases from ~100 to ~130bpm
        rr = targetRR + (Math.random() - 0.5) * 60;
        rr = Math.max(350, Math.min(700, rr));
      }

      samples.push({
        secs: i, km: 0, watts: i < 300 ? 150 : 250,
        hr: Math.round(60000 / rr),
        cad: 90, kph: 25, alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
        rrIntervals: [Math.round(rr)],
      });
    }

    const result = calcDFAAlpha1(samples);
    expect(result).not.toBeNull();
    if (!result) return;
    expect(result.timeSeries.length).toBeGreaterThan(5);
    // Should see alpha1 decrease over time
    const firstQuarter = result.timeSeries.slice(0, Math.floor(result.timeSeries.length / 4));
    const lastQuarter = result.timeSeries.slice(Math.floor(result.timeSeries.length * 3 / 4));
    const avgFirst = firstQuarter.reduce((s, v) => s + v.alpha1, 0) / firstQuarter.length;
    const avgLast = lastQuarter.reduce((s, v) => s + v.alpha1, 0) / lastQuarter.length;
    expect(avgFirst).toBeGreaterThan(avgLast);
  });

  it('returns null for insufficient data', () => {
    const short: Sample[] = Array.from({ length: 50 }, (_, i) => ({
      secs: i, km: 0, watts: 200, hr: 150, cad: 90, kph: 30,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
      rrIntervals: [400],
    }));
    expect(calcDFAAlpha1(short)).toBeNull();
  });
});
