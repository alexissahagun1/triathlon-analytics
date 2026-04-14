import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from './parsers/fit.js';
import { analyzeActivity } from './analyze.js';
import type { AthleteConfig } from './types.js';

const fixturePath = join(__dirname, 'fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

const config: AthleteConfig = {
  weightKg: 67.5,
  ftp: 280,
  cp: 270,
  wPrime: 20000,
  maxHR: 185,
  lthr: 165,
};

describe('analyzeActivity', () => {
  it('returns complete metrics object', () => {
    const metrics = analyzeActivity(activity, config);

    // Basic metrics
    expect(metrics.durationSecs).toBeGreaterThan(14000);
    expect(metrics.distanceKm).toBeGreaterThan(90);
    expect(metrics.normalizedPower).toBeGreaterThan(220);
    expect(metrics.tss).toBeGreaterThan(200);
    expect(metrics.intensityFactor).toBeGreaterThan(0.7);
    expect(metrics.variabilityIndex).toBeGreaterThan(1.0);
    expect(metrics.bestEfforts['20min']).toBeGreaterThan(250);
    expect(metrics.elevGain).toBeGreaterThan(1500);
  });

  it('includes decoupling', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.decoupling.decouplingPercent).toBeGreaterThan(0);
  });

  it('includes durability for long ride', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.durability).not.toBeNull();
    expect(metrics.durability!.durabilityIndex).toBeGreaterThan(0);
  });

  it('includes W\'bal', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.wBal).not.toBeNull();
    expect(metrics.wBal!.timeSeries.length).toBeGreaterThan(0);
  });

  it('includes L/R balance dynamic', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.lrBalanceDynamic).not.toBeNull();
    expect(metrics.lrBalanceDynamic!.timeSeries.length).toBeGreaterThan(0);
  });

  it('includes zone distributions', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.powerZones.length).toBe(7);
    expect(metrics.hrZones.length).toBe(5);
  });

  it('includes lap metrics', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.lapMetrics).toHaveLength(20);
  });

  it('includes heat/altitude correction', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.heatAltitudeCorrection).not.toBeNull();
    expect(metrics.heatAltitudeCorrection!.equivalentSeaLevelNP).toBeGreaterThan(
      metrics.normalizedPower
    );
  });

  it('includes metabolic profile', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.metabolicProfile).not.toBeNull();
    expect(metrics.metabolicProfile!.vo2maxEstimate).toBeGreaterThan(50);
    expect(metrics.metabolicProfile!.vlamax).toBeGreaterThan(0.1);
    expect(metrics.metabolicProfile!.fatMaxWatts).toBeGreaterThan(0);
    expect(metrics.metabolicProfile!.lactateCurve.length).toBeGreaterThan(5);
  });

  it('includes glycogen estimate', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.glycogenEstimate).not.toBeNull();
    expect(metrics.glycogenEstimate!.totalCarbGrams).toBeGreaterThan(100);
    expect(metrics.glycogenEstimate!.totalFatGrams).toBeGreaterThan(0);
    expect(metrics.glycogenEstimate!.timeSeries.length).toBeGreaterThan(50);
  });

  it('DFA alpha1 returns null without RR data', () => {
    const metrics = analyzeActivity(activity, config);
    // Muru fixture has no rrIntervals, so dfaAlpha1 should be null
    expect(metrics.dfaAlpha1).toBeNull();
  });
});
