import { describe, it, expect } from 'vitest';
import { calcBussoFFM } from './busso.js';

describe('Busso Non-Linear FFM', () => {
  it('returns null for insufficient data', () => {
    expect(calcBussoFFM([100, 80, 60])).toBeNull();
  });

  it('computes fitness/fatigue/performance for a training block', () => {
    // 28-day training block: moderate load
    const tss = Array.from({ length: 28 }, (_, i) => {
      // 6 days on, 1 day off pattern
      if (i % 7 === 6) return 0; // rest day
      return 80 + Math.round(Math.random() * 40); // 80-120 TSS
    });

    const result = calcBussoFFM(tss);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.dailyPerformance).toHaveLength(28);
    expect(result.fitnessTC).toBe(42);
    expect(result.fatigueTC).toBe(7);

    // Fitness should accumulate over time
    const firstWeekFitness = result.dailyPerformance[6].fitness;
    const lastWeekFitness = result.dailyPerformance[27].fitness;
    expect(lastWeekFitness).toBeGreaterThan(firstWeekFitness);
  });

  it('shows performance supercompensation after rest', () => {
    // 21 days hard training, then 7 days rest (taper)
    const tss: number[] = [];
    for (let i = 0; i < 21; i++) tss.push(120); // hard
    for (let i = 0; i < 7; i++) tss.push(0); // taper

    const result = calcBussoFFM(tss);
    expect(result).not.toBeNull();
    if (!result) return;

    // Performance at end of hard block (day 20)
    const endHard = result.dailyPerformance[20].performance;
    // Performance after taper (day 27) should be higher
    const afterTaper = result.dailyPerformance[27].performance;
    expect(afterTaper).toBeGreaterThan(endHard);
  });

  it('non-linear fatigue grows faster with accumulated load', () => {
    // Compare two scenarios: same total TSS, different distribution
    // Block loading vs even loading
    const block = Array.from({ length: 28 }, (_, i) =>
      i < 7 ? 200 : (i < 14 ? 0 : (i < 21 ? 200 : 0)) // alternating heavy/rest weeks
    );
    const even = Array.from({ length: 28 }, () => 100); // same avg

    const blockResult = calcBussoFFM(block);
    const evenResult = calcBussoFFM(even);

    expect(blockResult).not.toBeNull();
    expect(evenResult).not.toBeNull();
    if (!blockResult || !evenResult) return;

    // At day 7 (end of first heavy block), fatigue should be high
    expect(blockResult.dailyPerformance[6].fatigue).toBeGreaterThan(
      evenResult.dailyPerformance[6].fatigue
    );
  });

  it('rest days show fatigue decreasing faster than fitness', () => {
    // 14 days training, then check decay rates
    const tss: number[] = [];
    for (let i = 0; i < 14; i++) tss.push(100);
    for (let i = 0; i < 14; i++) tss.push(0);

    const result = calcBussoFFM(tss);
    expect(result).not.toBeNull();
    if (!result) return;

    const endTraining = result.dailyPerformance[13];
    const after7Rest = result.dailyPerformance[20];
    const after14Rest = result.dailyPerformance[27];

    // Fatigue drops faster than fitness (τ2=7 vs τ1=42)
    const fatigueDrop = endTraining.fatigue - after7Rest.fatigue;
    const fitnessDrop = endTraining.fitness - after7Rest.fitness;
    const fatigueDropPct = fatigueDrop / endTraining.fatigue;
    const fitnessDropPct = fitnessDrop / endTraining.fitness;
    expect(fatigueDropPct).toBeGreaterThan(fitnessDropPct);
  });
});
