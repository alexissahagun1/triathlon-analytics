import type { Sample, LRBalanceDynamic } from '../types.js';

/**
 * L/R Balance Dynamic Tracking
 *
 * Tracks how left/right power balance changes over time (10-min windows)
 * and by intensity zone. Detects compensation patterns under fatigue.
 */
export function calcLRBalanceDynamic(samples: Sample[]): LRBalanceDynamic | null {
  const withBalance = samples.filter(
    (s) => s.lrBalance !== undefined && s.lrBalance > 0 && s.lrBalance < 100
      && s.watts > 0 && s.cad > 0
  );

  if (withBalance.length < 60) return null;

  // Time series: 10-minute windows
  const windowSecs = 600;
  const timeSeries: LRBalanceDynamic['timeSeries'] = [];
  const maxSecs = withBalance[withBalance.length - 1].secs;

  for (let start = 0; start <= maxSecs; start += windowSecs) {
    const windowSamples = withBalance.filter(
      (s) => s.secs >= start && s.secs < start + windowSecs
    );
    if (windowSamples.length < 30) continue;

    const avgLeft = windowSamples.reduce((sum, s) => sum + s.lrBalance!, 0) / windowSamples.length;
    timeSeries.push({
      secs: start + windowSecs / 2,
      leftPercent: Math.round(avgLeft * 10) / 10,
      rightPercent: Math.round((100 - avgLeft) * 10) / 10,
    });
  }

  // By intensity zone
  const intensityBands: [string, number, number][] = [
    ['<200W', 0, 200],
    ['200-300W', 200, 300],
    ['>300W', 300, 9999],
  ];

  const byIntensity: LRBalanceDynamic['byIntensity'] = intensityBands.map(([zone, min, max]) => {
    const bandSamples = withBalance.filter((s) => s.watts >= min && s.watts < max);
    if (bandSamples.length === 0) {
      return { zone, leftPercent: 50, rightPercent: 50, sampleCount: 0 };
    }
    const avgLeft = bandSamples.reduce((sum, s) => sum + s.lrBalance!, 0) / bandSamples.length;
    return {
      zone,
      leftPercent: Math.round(avgLeft * 10) / 10,
      rightPercent: Math.round((100 - avgLeft) * 10) / 10,
      sampleCount: bandSamples.length,
    };
  });

  return { timeSeries, byIntensity };
}
