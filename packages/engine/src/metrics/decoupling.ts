import type { Sample, Lap, DecouplingResult, LapMetrics } from '../types.js';
import { calcNormalizedPower } from './basic.js';

/**
 * Efficiency Factor = NP / avg HR
 */
export function calcEF(samples: Sample[]): number {
  const np = calcNormalizedPower(samples);
  const hrSamples = samples.filter((s) => s.hr > 0);
  if (hrSamples.length === 0) return 0;
  const avgHR = hrSamples.reduce((sum, s) => sum + s.hr, 0) / hrSamples.length;
  if (avgHR === 0) return 0;
  return np / avgHR;
}

/**
 * Aerobic Decoupling (Pw:HR)
 * Compares EF of first half vs second half.
 * Positive % = efficiency dropped (fatigue).
 */
export function calcDecoupling(samples: Sample[]): DecouplingResult {
  const mid = Math.floor(samples.length / 2);
  const first = samples.slice(0, mid);
  const second = samples.slice(mid);

  const ef1 = calcEF(first);
  const ef2 = calcEF(second);

  const decoupling = ef1 > 0 ? ((ef1 - ef2) / ef1) * 100 : 0;

  return {
    firstHalfEF: Math.round(ef1 * 100) / 100,
    secondHalfEF: Math.round(ef2 * 100) / 100,
    decouplingPercent: Math.round(decoupling * 10) / 10,
  };
}

/**
 * Per-lap metrics
 */
export function calcLapMetrics(samples: Sample[], laps: Lap[]): LapMetrics[] {
  return laps.map((lap) => {
    const lapSamples = samples.filter(
      (s) => s.secs >= lap.startSecs && s.secs <= lap.stopSecs
    );
    if (lapSamples.length === 0) {
      return {
        name: lap.name,
        durationSecs: lap.stopSecs - lap.startSecs,
        distanceKm: 0, avgPower: 0, avgHR: 0, avgCadence: 0,
        avgSpeed: 0, elevGain: 0, startAlt: 0, endAlt: 0,
      };
    }

    const pedaling = lapSamples.filter((s) => s.watts > 0 && s.cad > 0);
    const hrSamples = lapSamples.filter((s) => s.hr > 0);
    const moving = lapSamples.filter((s) => s.kph > 2);

    let elevGain = 0;
    for (let i = 1; i < lapSamples.length; i++) {
      const diff = lapSamples[i].alt - lapSamples[i - 1].alt;
      if (diff > 0) elevGain += diff;
    }

    return {
      name: lap.name,
      durationSecs: lap.stopSecs - Math.max(0, lap.startSecs),
      distanceKm: Math.round(
        (lapSamples[lapSamples.length - 1].km - lapSamples[0].km) * 10
      ) / 10,
      avgPower: pedaling.length > 0
        ? Math.round(pedaling.reduce((s, v) => s + v.watts, 0) / pedaling.length)
        : 0,
      avgHR: hrSamples.length > 0
        ? Math.round(hrSamples.reduce((s, v) => s + v.hr, 0) / hrSamples.length)
        : 0,
      avgCadence: pedaling.length > 0
        ? Math.round(pedaling.reduce((s, v) => s + v.cad, 0) / pedaling.length)
        : 0,
      avgSpeed: moving.length > 0
        ? Math.round(moving.reduce((s, v) => s + v.kph, 0) / moving.length * 10) / 10
        : 0,
      elevGain: Math.round(elevGain),
      startAlt: Math.round(lapSamples[0].alt),
      endAlt: Math.round(lapSamples[lapSamples.length - 1].alt),
    };
  });
}
