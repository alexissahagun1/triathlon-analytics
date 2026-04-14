import type { Sample, BestEfforts } from '../types.js';

/**
 * Normalized Power (Coggan)
 * 30-second rolling average of power, raised to 4th power, averaged, then 4th root.
 */
export function calcNormalizedPower(samples: Sample[]): number {
  if (samples.length < 30) return calcAvgPower(samples, { pedalingOnly: false });

  const watts = samples.map((s) => s.watts);
  const rolling: number[] = [];

  for (let i = 0; i < watts.length; i++) {
    const start = Math.max(0, i - 29);
    let sum = 0;
    for (let j = start; j <= i; j++) {
      sum += watts[j];
    }
    rolling.push(sum / (i - start + 1));
  }

  const fourthPowerAvg = rolling.reduce((sum, v) => sum + v ** 4, 0) / rolling.length;
  return fourthPowerAvg ** 0.25;
}

/**
 * Average Power
 * @param pedalingOnly - if true, only count samples with watts > 0 and cad > 0
 */
export function calcAvgPower(
  samples: Sample[],
  opts: { pedalingOnly: boolean } = { pedalingOnly: false }
): number {
  const filtered = opts.pedalingOnly
    ? samples.filter((s) => s.watts > 0 && s.cad > 0)
    : samples;

  if (filtered.length === 0) return 0;
  return filtered.reduce((sum, s) => sum + s.watts, 0) / filtered.length;
}

/**
 * Training Stress Score
 * TSS = (duration_s * NP * IF) / (FTP * 3600) * 100
 */
export function calcTSS(np: number, durationSecs: number, ftp: number): number {
  if (ftp <= 0) return 0;
  const ifVal = np / ftp;
  return (durationSecs * np * ifVal) / (ftp * 3600) * 100;
}

/**
 * Intensity Factor = NP / FTP
 */
export function calcIntensityFactor(np: number, ftp: number): number {
  if (ftp <= 0) return 0;
  return np / ftp;
}

/**
 * Variability Index = NP / AP
 */
export function calcVariabilityIndex(np: number, ap: number): number {
  if (ap <= 0) return 0;
  return np / ap;
}

/**
 * Best efforts (mean maximal power) at standard durations
 */
export function calcBestEfforts(samples: Sample[]): BestEfforts {
  const durations: [keyof BestEfforts, number][] = [
    ['5s', 5], ['10s', 10], ['30s', 30], ['1min', 60],
    ['5min', 300], ['10min', 600], ['20min', 1200],
    ['30min', 1800], ['60min', 3600], ['90min', 5400],
  ];

  const watts = samples.map((s) => s.watts);
  const result = {} as BestEfforts;

  for (const [key, secs] of durations) {
    if (watts.length < secs) {
      result[key] = 0;
      continue;
    }

    let best = 0;
    // Use sliding window with running sum for efficiency
    let windowSum = 0;
    for (let i = 0; i < secs; i++) {
      windowSum += watts[i];
    }
    best = windowSum / secs;

    for (let i = secs; i < watts.length; i++) {
      windowSum += watts[i] - watts[i - secs];
      const avg = windowSum / secs;
      if (avg > best) best = avg;
    }

    result[key] = Math.round(best * 10) / 10;
  }

  return result;
}

/**
 * Elevation gain and loss from altitude samples
 */
export function calcElevation(samples: Sample[]): { gain: number; loss: number } {
  let gain = 0;
  let loss = 0;

  for (let i = 1; i < samples.length; i++) {
    const diff = samples[i].alt - samples[i - 1].alt;
    if (diff > 0) gain += diff;
    else loss += Math.abs(diff);
  }

  return { gain: Math.round(gain), loss: Math.round(loss) };
}
