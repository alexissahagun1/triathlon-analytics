import type { Sample, WBalResult } from '../types.js';

/**
 * W'bal — Skiba integral model
 *
 * Uses the differential form for computational efficiency:
 * W'bal(t) = W'bal(t-1) + (W' - W'bal(t-1)) * (1 - e^(-1/τ_recon)) when P < CP
 * W'bal(t) = W'bal(t-1) - (P - CP) when P >= CP
 *
 * Reference: Skiba PF et al., MSSE 2012
 */
export function calcWBal(samples: Sample[], cp: number, wPrime: number): WBalResult {
  const timeSeries: Array<{ secs: number; wBal: number }> = [];
  let minWBal = wPrime;
  let timeBelow25 = 0;
  const threshold25 = wPrime * 0.25;

  let wBal = wPrime;

  for (const s of samples) {
    if (s.watts >= cp) {
      // Depletion: spend energy above CP
      wBal = wBal - (s.watts - cp);
    } else {
      // Reconstitution: exponential recovery toward W'
      const tau = wPrime / (cp - s.watts);
      wBal = wBal + (wPrime - wBal) * (1 - Math.exp(-1 / tau));
    }

    // Clamp
    wBal = Math.max(0, Math.min(wPrime, wBal));

    timeSeries.push({ secs: s.secs, wBal: Math.round(wBal) });

    if (wBal < minWBal) minWBal = wBal;
    if (wBal < threshold25) timeBelow25++;
  }

  return {
    timeSeries,
    minWBal: Math.round(minWBal),
    timeBelow25Pct: timeBelow25,
  };
}
