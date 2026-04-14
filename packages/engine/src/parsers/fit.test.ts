import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from './fit.js';

describe('parseGCJson', () => {
  const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
  const raw = readFileSync(fixturePath, 'utf-8');
  // Handle BOM
  const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
  const data = JSON.parse(json);

  it('parses metadata correctly', () => {
    const activity = parseGCJson(data);
    expect(activity.sport).toBe('bike');
    expect(activity.athlete).toBe('Muru');
    expect(activity.weightKg).toBe(67.5);
    expect(activity.startTime).toBeInstanceOf(Date);
  });

  it('parses samples with correct fields', () => {
    const activity = parseGCJson(data);
    expect(activity.samples.length).toBeGreaterThan(10000);

    const first = activity.samples[0];
    expect(first.secs).toBe(0);
    expect(first.watts).toBe(179);
    expect(first.hr).toBe(87);
    expect(first.cad).toBe(92);
    expect(first.kph).toBeCloseTo(30.24, 1);
    expect(first.alt).toBeCloseTo(1613.2, 1);
    expect(first.lat).toBeCloseTo(20.435, 2);
    expect(first.lon).toBeCloseTo(-103.549, 2);
    expect(first.temp).toBe(21);
  });

  it('parses L/R balance when available', () => {
    const activity = parseGCJson(data);
    const sampleWithBalance = activity.samples.find(s => s.lrBalance !== undefined && s.lrBalance > 0 && s.lrBalance < 100);
    expect(sampleWithBalance).toBeDefined();
    expect(sampleWithBalance!.lrBalance).toBeGreaterThan(0);
    expect(sampleWithBalance!.lrBalance).toBeLessThan(100);
  });

  it('parses laps', () => {
    const activity = parseGCJson(data);
    expect(activity.laps).toHaveLength(20);
    expect(activity.laps[0].name).toBe('Lap 1');
    expect(activity.laps[0].startSecs).toBeLessThan(activity.laps[0].stopSecs);
  });

  it('parses last sample with distance', () => {
    const activity = parseGCJson(data);
    const last = activity.samples[activity.samples.length - 1];
    expect(last.km).toBeGreaterThan(90);
  });
});
