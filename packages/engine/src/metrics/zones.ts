import type { Sample, ZoneDistribution } from '../types.js';

interface ZoneDef {
  zone: number;
  label: string;
  minWatts: number;
  maxWatts: number;
}

interface HRZoneDef {
  zone: number;
  label: string;
  minBpm: number;
  maxBpm: number;
}

/**
 * 7-zone Coggan power zones from FTP
 */
export function defaultPowerZones(ftp: number): ZoneDef[] {
  return [
    { zone: 1, label: 'Recovery', minWatts: 0, maxWatts: Math.round(ftp * 0.55) },
    { zone: 2, label: 'Endurance', minWatts: Math.round(ftp * 0.55), maxWatts: Math.round(ftp * 0.75) },
    { zone: 3, label: 'Tempo', minWatts: Math.round(ftp * 0.75), maxWatts: Math.round(ftp * 0.90) },
    { zone: 4, label: 'Threshold', minWatts: Math.round(ftp * 0.90), maxWatts: Math.round(ftp * 1.05) },
    { zone: 5, label: 'VO2max', minWatts: Math.round(ftp * 1.05), maxWatts: Math.round(ftp * 1.20) },
    { zone: 6, label: 'Anaerobic', minWatts: Math.round(ftp * 1.20), maxWatts: Math.round(ftp * 1.50) },
    { zone: 7, label: 'Neuromuscular', minWatts: Math.round(ftp * 1.50), maxWatts: 9999 },
  ];
}

/**
 * 5-zone HR zones from estimated max HR
 */
export function defaultHRZones(maxHR: number): HRZoneDef[] {
  return [
    { zone: 1, label: 'Recovery', minBpm: 0, maxBpm: Math.round(maxHR * 0.60) },
    { zone: 2, label: 'Endurance', minBpm: Math.round(maxHR * 0.60), maxBpm: Math.round(maxHR * 0.70) },
    { zone: 3, label: 'Tempo', minBpm: Math.round(maxHR * 0.70), maxBpm: Math.round(maxHR * 0.80) },
    { zone: 4, label: 'Threshold', minBpm: Math.round(maxHR * 0.80), maxBpm: Math.round(maxHR * 0.90) },
    { zone: 5, label: 'VO2max', minBpm: Math.round(maxHR * 0.90), maxBpm: maxHR + 50 },
  ];
}

export function calcPowerZones(samples: Sample[], zones: ZoneDef[]): ZoneDistribution[] {
  const counts = new Array(zones.length).fill(0);
  const total = samples.length;

  for (const s of samples) {
    for (let i = 0; i < zones.length; i++) {
      if (s.watts >= zones[i].minWatts && s.watts < zones[i].maxWatts) {
        counts[i]++;
        break;
      }
    }
  }

  return zones.map((z, i) => ({
    zone: z.zone,
    label: z.label,
    seconds: counts[i],
    percent: total > 0 ? Math.round((counts[i] / total) * 1000) / 10 : 0,
  }));
}

export function calcHRZones(samples: Sample[], zones: HRZoneDef[]): ZoneDistribution[] {
  const withHR = samples.filter((s) => s.hr > 0);
  const counts = new Array(zones.length).fill(0);
  const total = withHR.length;

  for (const s of withHR) {
    for (let i = 0; i < zones.length; i++) {
      if (s.hr >= zones[i].minBpm && s.hr < zones[i].maxBpm) {
        counts[i]++;
        break;
      }
    }
  }

  return zones.map((z, i) => ({
    zone: z.zone,
    label: z.label,
    seconds: counts[i],
    percent: total > 0 ? Math.round((counts[i] / total) * 1000) / 10 : 0,
  }));
}
