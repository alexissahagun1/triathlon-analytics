import type { Activity, ActivityMetrics, AthleteConfig } from './types.js';
import {
  calcNormalizedPower, calcAvgPower, calcTSS,
  calcIntensityFactor, calcVariabilityIndex, calcBestEfforts, calcElevation,
} from './metrics/basic.js';
import { calcDecoupling, calcLapMetrics } from './metrics/decoupling.js';
import { calcPowerZones, calcHRZones, defaultPowerZones, defaultHRZones } from './metrics/zones.js';
import { calcWBal } from './models/wbal.js';
import { calcDurability } from './models/durability.js';
import { calcLRBalanceDynamic } from './models/balance.js';
import { calcEnvironmentCorrection } from './models/environment.js';
import { calcDFAAlpha1 } from './models/dfa.js';
import { calcMetabolicProfile } from './models/metabolic.js';
import { calcCdA } from './models/aero.js';
import { calcGlycogenDepletion } from './models/glycogen.js';

/**
 * Full activity analysis — runs all metrics and models.
 * This is the main entry point for analyzing a single activity.
 */
export function analyzeActivity(activity: Activity, config: AthleteConfig): ActivityMetrics {
  const { samples, laps } = activity;
  const ftp = config.ftp ?? config.cp ?? 200;
  const cp = config.cp ?? config.ftp ?? 200;
  const wPrime = config.wPrime ?? 20000;
  const maxHR = config.maxHR ?? 185;

  // Basic metrics
  const np = calcNormalizedPower(samples);
  const ap = calcAvgPower(samples, { pedalingOnly: false });
  const apPedaling = calcAvgPower(samples, { pedalingOnly: true });
  const durationSecs = samples.length > 0 ? samples[samples.length - 1].secs : 0;
  const distanceKm = samples.length > 0 ? samples[samples.length - 1].km : 0;
  const { gain: elevGain, loss: elevLoss } = calcElevation(samples);
  const tss = calcTSS(np, durationSecs, ftp);

  const hrSamples = samples.filter((s) => s.hr > 0);
  const avgHR = hrSamples.length > 0
    ? Math.round(hrSamples.reduce((s, v) => s + v.hr, 0) / hrSamples.length)
    : 0;
  const maxHRActual = hrSamples.length > 0
    ? Math.max(...hrSamples.map((s) => s.hr))
    : 0;

  const pedaling = samples.filter((s) => s.watts > 0 && s.cad > 0);
  const avgCad = pedaling.length > 0
    ? Math.round(pedaling.reduce((s, v) => s + v.cad, 0) / pedaling.length)
    : 0;

  const moving = samples.filter((s) => s.kph > 2);
  const avgSpeed = moving.length > 0
    ? Math.round(moving.reduce((s, v) => s + v.kph, 0) / moving.length * 10) / 10
    : 0;
  const maxSpeed = Math.max(...samples.map((s) => s.kph));

  const temps = samples.filter((s) => s.temp > 0);
  const avgTemp = temps.length > 0
    ? Math.round(temps.reduce((s, v) => s + v.temp, 0) / temps.length)
    : 20;

  const alts = samples.map((s) => s.alt);
  const minAlt = Math.round(Math.min(...alts));
  const maxAlt = Math.round(Math.max(...alts));
  const avgAlt = alts.reduce((s, v) => s + v, 0) / alts.length;

  // Zone distributions
  const powerZones = calcPowerZones(samples, defaultPowerZones(ftp));
  const hrZones = calcHRZones(samples, defaultHRZones(maxHR));

  // Structured
  const lapMetrics = calcLapMetrics(samples, laps);
  const decoupling = calcDecoupling(samples);
  const bestEfforts = calcBestEfforts(samples);

  // Advanced models
  const wBal = calcWBal(samples, cp, wPrime);
  const durability = calcDurability(samples);
  const lrBalanceDynamic = calcLRBalanceDynamic(samples);

  // Environment correction (use 5C correction for Garmin Edge sensors)
  const heatAltitudeCorrection = calcEnvironmentCorrection(np, avgAlt, avgTemp, 5);

  // DFA alpha1 (requires RR intervals)
  const dfaAlpha1 = calcDFAAlpha1(samples);

  // Metabolic profile (requires CP/FTP)
  const metabolicProfile = calcMetabolicProfile(config);

  // Glycogen depletion (requires metabolic profile)
  const glycogenEstimate = metabolicProfile
    ? calcGlycogenDepletion(samples, metabolicProfile, cp)
    : null;

  // CdA estimation (requires speed, power, slope data)
  const cdaEstimate = calcCdA(samples, config.weightKg);

  return {
    durationSecs,
    distanceKm: Math.round(distanceKm * 10) / 10,
    avgSpeed,
    maxSpeed: Math.round(maxSpeed * 10) / 10,
    avgPower: Math.round(apPedaling),
    normalizedPower: Math.round(np),
    maxPower: Math.max(...samples.map((s) => s.watts)),
    tss: Math.round(tss),
    intensityFactor: Math.round(calcIntensityFactor(np, ftp) * 100) / 100,
    variabilityIndex: Math.round(calcVariabilityIndex(np, ap) * 100) / 100,
    avgHR,
    maxHR: maxHRActual,
    avgCadence: avgCad,
    avgTemp,
    elevGain,
    elevLoss,
    minAlt,
    maxAlt,
    timePedalingSecs: pedaling.length,
    timeCoastingSecs: samples.length - pedaling.length,

    bestEfforts,
    powerZones,
    hrZones,
    lapMetrics,
    decoupling,

    durability,
    dfaAlpha1,
    wBal,
    lrBalanceDynamic,
    metabolicProfile,
    glycogenEstimate,
    brickEffect: null, // Requires multi-activity analysis
    runFormDegradation: null, // Requires running dynamics data
    cdaEstimate,
    heatAltitudeCorrection,
  };
}
