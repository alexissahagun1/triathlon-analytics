// --- Raw data types ---

export interface Sample {
  secs: number;
  km: number;
  watts: number;
  hr: number;
  cad: number;
  kph: number;
  alt: number;
  lat: number;
  lon: number;
  slope: number;
  temp: number;
  // Cycling dynamics (optional — requires ANT+ pedals like Assioma)
  lrBalance?: number;
  leftPowerPhaseStart?: number;
  leftPowerPhaseEnd?: number;
  rightPowerPhaseStart?: number;
  rightPowerPhaseEnd?: number;
  leftPedalSmoothness?: number;
  rightPedalSmoothness?: number;
  // Running dynamics (optional — requires HRM-Pro/Run or Stryd)
  gct?: number; // ground contact time ms
  verticalOscillation?: number; // mm
  stanceTimePercent?: number;
  stepLength?: number; // meters
  // HRV (optional — requires RR-capable sensor)
  rrIntervals?: number[]; // ms between beats for this second
}

export interface Lap {
  name: string;
  startSecs: number;
  stopSecs: number;
}

export type Sport = 'bike' | 'run' | 'swim' | 'multisport' | 'other';

export interface Activity {
  startTime: Date;
  sport: Sport;
  athlete: string;
  weightKg: number;
  samples: Sample[];
  laps: Lap[];
  deviceName?: string;
  sourceFilename?: string;
}

// --- Computed metrics ---

export interface BestEfforts {
  '5s': number;
  '10s': number;
  '30s': number;
  '1min': number;
  '5min': number;
  '10min': number;
  '20min': number;
  '30min': number;
  '60min': number;
  '90min': number;
}

export interface ZoneDistribution {
  zone: number;
  label: string;
  seconds: number;
  percent: number;
}

export interface DurabilityResult {
  firstThirdMMP: Record<string, number>;
  lastThirdMMP: Record<string, number>;
  decayPercent: Record<string, number>;
  durabilityIndex: number; // composite score
}

export interface DecouplingResult {
  firstHalfEF: number;
  secondHalfEF: number;
  decouplingPercent: number;
}

export interface LRBalanceDynamic {
  /** Balance at 10-minute intervals through the ride */
  timeSeries: Array<{ secs: number; leftPercent: number; rightPercent: number }>;
  /** Balance by power zone */
  byIntensity: Array<{ zone: string; leftPercent: number; rightPercent: number; sampleCount: number }>;
}

export interface DFAResult {
  /** DFA alpha1 values over time (computed in sliding windows) */
  timeSeries: Array<{ secs: number; alpha1: number }>;
  /** Estimated aerobic threshold HR (where alpha1 crosses 0.75) */
  aerobicThresholdHR: number | null;
  /** Estimated anaerobic threshold HR (where alpha1 crosses 0.50) */
  anaerobicThresholdHR: number | null;
}

export interface WBalResult {
  /** W'bal remaining at each second */
  timeSeries: Array<{ secs: number; wBal: number }>;
  /** Minimum W'bal reached */
  minWBal: number;
  /** Time spent below 25% of W' */
  timeBelow25Pct: number;
}

export interface MetabolicProfile {
  vo2maxEstimate: number; // ml/kg/min
  vlamax: number; // mmol/L/s
  fatMaxWatts: number; // power at peak fat oxidation
  fatMaxGramsPerMin: number;
  mlssWatts: number; // maximal lactate steady state power
  carbOxidationAtFTP: number; // g/min
  fatOxidationAtFTP: number; // g/min
  lactateCurve: Array<{ watts: number; lactate: number }>; // simulated
}

export interface GlycogenEstimate {
  /** Grams of glycogen burned per minute */
  timeSeries: Array<{ secs: number; carbGrams: number; fatGrams: number; glycogenRemaining: number }>;
  /** Estimated minute when glycogen stores deplete */
  depletionMinute: number | null;
  totalCarbGrams: number;
  totalFatGrams: number;
}

export interface BrickEffect {
  stabilizationDistanceMeters: number;
  runPacePenaltySecsPerKm: number; // vs standalone run pace
  hrElevationBpm: number; // HR above expected for same pace
}

export interface RunFormDegradation {
  /** Score 0-100: 100 = no degradation */
  formScore: number;
  gctIncreasePct: number;
  stepLengthDecreasePct: number;
  verticalOscillationIncreasePct: number;
  /** When form starts degrading (km) */
  onsetKm: number | null;
}

export interface CdAEstimate {
  averageCdA: number;
  cdATimeSeries: Array<{ secs: number; cda: number }>;
}

export interface HeatAltitudeCorrection {
  altitudeCorrectionFactor: number; // e.g., 0.93 = 7% loss
  heatCorrectionFactor: number;
  correctedNP: number;
  equivalentSeaLevelNP: number;
}

export interface BussoFFMResult {
  /** Daily predicted performance values */
  dailyPerformance: Array<{ day: number; fitness: number; fatigue: number; performance: number }>;
  /** Fitness time constant (τ1, typically ~42 days) */
  fitnessTC: number;
  /** Base fatigue time constant (τ2, typically ~7 days) */
  fatigueTC: number;
  /** Peak performance day index */
  peakPerformanceDay: number;
  /** Current form (last day's performance - baseline) */
  currentForm: number;
}

export interface InjuryRisk {
  acwr: number; // acute:chronic workload ratio
  monotony: number;
  strain: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'very_high';
}

export interface PolarizedDistribution {
  z1Percent: number; // below LT1
  z2Percent: number; // between LT1 and LT2
  z3Percent: number; // above LT2
  isPolarized: boolean; // z1 >= 75% and z3 >= 15% and z2 <= 15%
}

export interface LapMetrics {
  name: string;
  durationSecs: number;
  distanceKm: number;
  avgPower: number;
  avgHR: number;
  avgCadence: number;
  avgSpeed: number;
  elevGain: number;
  startAlt: number;
  endAlt: number;
}

export interface ActivityMetrics {
  // Basic
  durationSecs: number;
  distanceKm: number;
  avgSpeed: number;
  maxSpeed: number;
  avgPower: number;
  normalizedPower: number;
  maxPower: number;
  tss: number;
  intensityFactor: number;
  variabilityIndex: number;
  avgHR: number;
  maxHR: number;
  avgCadence: number;
  avgTemp: number;
  elevGain: number;
  elevLoss: number;
  minAlt: number;
  maxAlt: number;
  timePedalingSecs: number;
  timeCoastingSecs: number;

  // Structured
  bestEfforts: BestEfforts;
  powerZones: ZoneDistribution[];
  hrZones: ZoneDistribution[];
  lapMetrics: LapMetrics[];
  decoupling: DecouplingResult;

  // Advanced (Tier 1) — nullable because they depend on data availability
  durability: DurabilityResult | null;
  dfaAlpha1: DFAResult | null;
  wBal: WBalResult | null;
  lrBalanceDynamic: LRBalanceDynamic | null;
  metabolicProfile: MetabolicProfile | null;
  glycogenEstimate: GlycogenEstimate | null;
  brickEffect: BrickEffect | null;
  runFormDegradation: RunFormDegradation | null;
  cdaEstimate: CdAEstimate | null;
  heatAltitudeCorrection: HeatAltitudeCorrection | null;
}

// --- Configuration ---

export interface AthleteConfig {
  weightKg: number;
  ftp?: number; // functional threshold power (watts)
  cp?: number; // critical power (watts) — preferred over FTP
  wPrime?: number; // W' (joules)
  lthr?: number; // lactate threshold heart rate
  maxHR?: number;
  restingHR?: number;
  vo2max?: number; // ml/kg/min if known from lab
  /** Power zones (7-zone Coggan by default, auto-calculated from FTP/CP) */
  powerZones?: Array<{ zone: number; label: string; minWatts: number; maxWatts: number }>;
  /** HR zones (5-zone, auto-calculated from LTHR or maxHR) */
  hrZones?: Array<{ zone: number; label: string; minBpm: number; maxBpm: number }>;
}
