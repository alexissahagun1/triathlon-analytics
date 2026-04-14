import type { Sample, CdAEstimate } from '../types.js';

/**
 * CdA Estimation (Martin 1998 model)
 *
 * Total power = P_aero + P_rolling + P_gravity + P_acceleration + P_drivetrain
 *
 * P_aero = 0.5 * ρ * CdA * v³
 * P_rolling = Crr * m * g * v * cos(θ)
 * P_gravity = m * g * sin(θ) * v
 * P_acceleration = m * a * v
 * P_drivetrain = P_total * (1 - η)
 *
 * Solving for CdA:
 * CdA = (P * η - P_rolling - P_gravity - P_accel) / (0.5 * ρ * v³)
 *
 * Only compute on steady-state segments (low acceleration, power > 0, speed > 15kph)
 *
 * Reference: Martin et al., JAP 1998
 */
export function calcCdA(
  samples: Sample[],
  weightKg: number,
  bikeWeightKg: number = 8.5,
): CdAEstimate | null {
  const RHO = 1.225; // air density at sea level (kg/m³)
  const CRR = 0.004; // rolling resistance coefficient (good road tires)
  const G = 9.81;
  const ETA = 0.976; // drivetrain efficiency
  const totalMass = weightKg + bikeWeightKg;

  const cdaPoints: Array<{ secs: number; cda: number }> = [];

  for (let i = 1; i < samples.length - 1; i++) {
    const s = samples[i];
    const prev = samples[i - 1];
    const next = samples[i + 1];

    // Filter: need power, speed, and reasonably steady state
    if (s.watts <= 50) continue;
    if (s.kph < 15) continue; // too slow — rolling/gravity dominate, CdA unreliable
    if (s.kph > 70) continue; // likely a data error

    const v = s.kph / 3.6; // m/s
    const vPrev = prev.kph / 3.6;
    const vNext = next.kph / 3.6;

    // Acceleration filter: reject non-steady-state
    const dt = s.secs - prev.secs;
    if (dt <= 0) continue;
    const accel = (vNext - vPrev) / (2 * dt);
    if (Math.abs(accel) > 0.3) continue; // more than 0.3 m/s² = not steady

    // Slope from altitude data
    const distM = (s.km - prev.km) * 1000;
    let slopeRad: number;
    if (distM > 0) {
      const rise = s.alt - prev.alt;
      slopeRad = Math.atan2(rise, distM);
    } else {
      slopeRad = s.slope ? Math.atan(s.slope / 100) : 0;
    }

    // Power components
    const pRolling = CRR * totalMass * G * v * Math.cos(slopeRad);
    const pGravity = totalMass * G * Math.sin(slopeRad) * v;
    const pAccel = totalMass * accel * v;

    // Available power for aero drag
    const pAero = s.watts * ETA - pRolling - pGravity - pAccel;
    if (pAero <= 0) continue; // gravity/rolling consumed all power

    // Solve for CdA: P_aero = 0.5 * ρ * CdA * v³
    const v3 = v * v * v;
    if (v3 <= 0) continue;
    const cda = pAero / (0.5 * RHO * v3);

    // Sanity check: CdA for road cycling typically 0.2-0.5
    if (cda < 0.15 || cda > 0.70) continue;

    cdaPoints.push({ secs: s.secs, cda: Math.round(cda * 10000) / 10000 });
  }

  if (cdaPoints.length < 30) return null;

  // Average CdA (use median for robustness against outliers)
  const sorted = [...cdaPoints].sort((a, b) => a.cda - b.cda);
  const medianCdA = sorted[Math.floor(sorted.length / 2)].cda;

  // Smooth time series with 30-point rolling average
  const smoothed: CdAEstimate['cdATimeSeries'] = [];
  for (let i = 0; i < cdaPoints.length; i++) {
    const start = Math.max(0, i - 14);
    const end = Math.min(cdaPoints.length, i + 15);
    let sum = 0;
    for (let j = start; j < end; j++) sum += cdaPoints[j].cda;
    smoothed.push({
      secs: cdaPoints[i].secs,
      cda: Math.round((sum / (end - start)) * 10000) / 10000,
    });
  }

  return {
    averageCdA: Math.round(medianCdA * 10000) / 10000,
    cdATimeSeries: smoothed,
  };
}
