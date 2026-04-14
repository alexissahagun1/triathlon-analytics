import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcGlycogenDepletion } from './glycogen.js';
import { calcMetabolicProfile } from './metabolic.js';
import type { AthleteConfig, MetabolicProfile } from '../types.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

const config: AthleteConfig = {
  weightKg: 67.5,
  ftp: 280,
  cp: 270,
  wPrime: 20000,
  maxHR: 185,
};

describe('Glycogen Depletion', () => {
  let metabolicProfile: MetabolicProfile;

  beforeAll(() => {
    const mp = calcMetabolicProfile(config);
    expect(mp).not.toBeNull();
    metabolicProfile = mp!;
  });

  it('tracks glycogen depletion over the ride', () => {
    const result = calcGlycogenDepletion(activity.samples, metabolicProfile, config.cp!);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.timeSeries.length).toBeGreaterThan(100); // 4h ride = ~240 minutes
    expect(result.totalCarbGrams).toBeGreaterThan(100);
    expect(result.totalFatGrams).toBeGreaterThan(20);

    // Glycogen should decrease over time
    const first = result.timeSeries[0];
    const last = result.timeSeries[result.timeSeries.length - 1];
    expect(last.glycogenRemaining).toBeLessThan(first.glycogenRemaining);
  });

  it('reports total carb and fat grams', () => {
    const result = calcGlycogenDepletion(activity.samples, metabolicProfile, config.cp!);
    if (!result) return;

    // For a 4h mountain ride at ~NP 237: expect significant carb burn
    expect(result.totalCarbGrams).toBeGreaterThan(150);
    expect(result.totalCarbGrams).toBeLessThan(600);
    expect(result.totalFatGrams).toBeGreaterThan(30);
    expect(result.totalFatGrams).toBeLessThan(300);
  });

  it('detects depletion when starting with low glycogen', () => {
    const result = calcGlycogenDepletion(
      activity.samples,
      metabolicProfile,
      config.cp!,
      100 // start with very low glycogen
    );
    if (!result) return;

    // Should deplete within the ride
    expect(result.depletionMinute).not.toBeNull();
    expect(result.depletionMinute!).toBeGreaterThan(0);
    expect(result.depletionMinute!).toBeLessThan(240); // before 4h
  });

  it('does not deplete with high starting glycogen for short ride', () => {
    const shortRide = activity.samples.slice(0, 1800); // 30 min
    const result = calcGlycogenDepletion(shortRide, metabolicProfile, config.cp!, 500);
    if (!result) return;

    expect(result.depletionMinute).toBeNull();
    const last = result.timeSeries[result.timeSeries.length - 1];
    expect(last.glycogenRemaining).toBeGreaterThan(300);
  });

  it('returns null for very short data', () => {
    const short = activity.samples.slice(0, 100);
    const result = calcGlycogenDepletion(short, metabolicProfile, config.cp!);
    expect(result).toBeNull();
  });

  it('higher intensity burns more carbs', () => {
    // Create two synthetic scenarios
    const lowIntensity = Array.from({ length: 3600 }, (_, i) => ({
      secs: i, km: 0, watts: 135, hr: 120, cad: 80, kph: 25,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const highIntensity = Array.from({ length: 3600 }, (_, i) => ({
      secs: i, km: 0, watts: 270, hr: 160, cad: 90, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));

    const lowResult = calcGlycogenDepletion(lowIntensity, metabolicProfile, config.cp!);
    const highResult = calcGlycogenDepletion(highIntensity, metabolicProfile, config.cp!);

    expect(lowResult).not.toBeNull();
    expect(highResult).not.toBeNull();
    if (!lowResult || !highResult) return;

    expect(highResult.totalCarbGrams).toBeGreaterThan(lowResult.totalCarbGrams);
  });
});
