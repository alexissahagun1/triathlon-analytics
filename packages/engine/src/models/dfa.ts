import type { Sample, DFAResult } from '../types.js';

/**
 * Detrended Fluctuation Analysis (DFA) alpha1
 *
 * Computes DFA alpha1 on RR interval data using a sliding window approach.
 * Alpha1 reflects short-range fractal correlation of heart rate variability.
 *
 * - alpha1 > 1.0: strongly correlated (low intensity, recovery)
 * - alpha1 ~ 0.75: aerobic threshold (VT1/LT1)
 * - alpha1 ~ 0.50: anaerobic threshold (VT2/LT2)
 * - alpha1 < 0.50: uncorrelated/random (above threshold)
 *
 * Window: 2 minutes of RR data (~120 beats), step: 30 seconds
 * Reference: Rogers et al., PMC 2024 reliability study
 */
export function calcDFAAlpha1(samples: Sample[]): DFAResult | null {
  // Collect all RR intervals with their timestamps and HR
  const rrData: Array<{ secs: number; hr: number; rr: number[] }> = [];

  for (const s of samples) {
    if (s.rrIntervals && s.rrIntervals.length > 0 && s.hr > 0) {
      rrData.push({ secs: s.secs, hr: s.hr, rr: s.rrIntervals });
    }
  }

  // Need at least 5 minutes of RR data
  if (rrData.length < 300) return null;

  // Flatten RR intervals with associated HR and timestamp
  const allRR: Array<{ ms: number; secs: number; hr: number }> = [];
  for (const d of rrData) {
    for (const rr of d.rr) {
      // Filter artifacts: RR between 300ms (200bpm) and 2000ms (30bpm)
      if (rr >= 300 && rr <= 2000) {
        allRR.push({ ms: rr, secs: d.secs, hr: d.hr });
      }
    }
  }

  if (allRR.length < 200) return null;

  // Sliding window: ~120 beats window, ~30 beat step
  const windowSize = 120;
  const stepSize = 30;
  const timeSeries: DFAResult['timeSeries'] = [];
  const alpha1WithHR: Array<{ alpha1: number; hr: number }> = [];

  for (let i = 0; i + windowSize <= allRR.length; i += stepSize) {
    const windowRR = allRR.slice(i, i + windowSize).map((r) => r.ms);
    const alpha1 = computeDFA(windowRR);

    if (alpha1 !== null && isFinite(alpha1)) {
      const midIdx = i + Math.floor(windowSize / 2);
      const midSecs = allRR[Math.min(midIdx, allRR.length - 1)].secs;
      const midHR = allRR[Math.min(midIdx, allRR.length - 1)].hr;

      timeSeries.push({
        secs: midSecs,
        alpha1: Math.round(alpha1 * 1000) / 1000,
      });

      alpha1WithHR.push({ alpha1, hr: midHR });
    }
  }

  if (timeSeries.length === 0) return null;

  // Detect threshold crossings
  const aerobicThresholdHR = findThresholdCrossing(alpha1WithHR, 0.75);
  const anaerobicThresholdHR = findThresholdCrossing(alpha1WithHR, 0.50);

  return {
    timeSeries,
    aerobicThresholdHR,
    anaerobicThresholdHR,
  };
}

/**
 * Core DFA computation on an array of RR intervals.
 * Uses box sizes 4..16 (short-range correlations = alpha1).
 */
function computeDFA(rr: number[]): number | null {
  const n = rr.length;
  if (n < 16) return null;

  // Step 1: Integration — cumulative sum of deviations from mean
  const mean = rr.reduce((s, v) => s + v, 0) / n;
  const y = new Float64Array(n);
  y[0] = rr[0] - mean;
  for (let i = 1; i < n; i++) {
    y[i] = y[i - 1] + (rr[i] - mean);
  }

  // Step 2: Compute fluctuation F(s) for box sizes s = 4..16
  const boxSizes = [4, 5, 6, 7, 8, 10, 12, 16];
  const logS: number[] = [];
  const logF: number[] = [];

  for (const s of boxSizes) {
    if (s > n / 4) continue;
    const numBoxes = Math.floor(n / s);
    if (numBoxes < 1) continue;

    let totalFluctuation = 0;

    for (let b = 0; b < numBoxes; b++) {
      const start = b * s;
      // Linear detrend within box using least squares
      let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
      for (let j = 0; j < s; j++) {
        const x = j;
        const val = y[start + j];
        sumX += x;
        sumY += val;
        sumXY += x * val;
        sumX2 += x * x;
      }
      const denom = s * sumX2 - sumX * sumX;
      if (denom === 0) continue;
      const slope = (s * sumXY - sumX * sumY) / denom;
      const intercept = (sumY - slope * sumX) / s;

      // Residual variance
      let residual = 0;
      for (let j = 0; j < s; j++) {
        const trend = intercept + slope * j;
        const diff = y[start + j] - trend;
        residual += diff * diff;
      }
      totalFluctuation += residual / s;
    }

    const F = Math.sqrt(totalFluctuation / numBoxes);
    if (F > 0) {
      logS.push(Math.log(s));
      logF.push(Math.log(F));
    }
  }

  // Step 3: Linear regression on log-log plot → alpha1
  if (logS.length < 3) return null;

  const nPts = logS.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < nPts; i++) {
    sumX += logS[i];
    sumY += logF[i];
    sumXY += logS[i] * logF[i];
    sumX2 += logS[i] * logS[i];
  }
  const denom = nPts * sumX2 - sumX * sumX;
  if (denom === 0) return null;

  return (nPts * sumXY - sumX * sumY) / denom;
}

/**
 * Find the HR where alpha1 crosses a threshold value (descending).
 * Sort data by HR ascending, find where alpha1 drops below threshold.
 */
function findThresholdCrossing(
  data: Array<{ alpha1: number; hr: number }>,
  threshold: number
): number | null {
  if (data.length < 5) return null;

  // Group by HR bins (5bpm width), compute average alpha1 per bin
  const bins = new Map<number, { sumAlpha: number; count: number }>();
  for (const d of data) {
    const bin = Math.round(d.hr / 5) * 5;
    const existing = bins.get(bin) || { sumAlpha: 0, count: 0 };
    existing.sumAlpha += d.alpha1;
    existing.count++;
    bins.set(bin, existing);
  }

  const sorted = Array.from(bins.entries())
    .map(([hr, { sumAlpha, count }]) => ({ hr, alpha1: sumAlpha / count }))
    .filter((d) => d.count !== undefined || true) // keep all
    .sort((a, b) => a.hr - b.hr);

  // Find crossing point
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].alpha1 >= threshold && sorted[i + 1].alpha1 < threshold) {
      // Linear interpolation
      const ratio = (threshold - sorted[i].alpha1) / (sorted[i + 1].alpha1 - sorted[i].alpha1);
      return Math.round(sorted[i].hr + ratio * (sorted[i + 1].hr - sorted[i].hr));
    }
  }

  return null;
}
