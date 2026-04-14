# Core Engine — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the TypeScript physiological analysis engine that parses FIT files and computes all metrics from Tier 1 (advanced) and Tier 2 (standard), outputting structured JSON ready for the API and LLM narrative layers.

**Architecture:** A standalone TypeScript library (`packages/engine`) in a monorepo. Pure functions, no side effects, no database dependency. Input: parsed activity data (samples array). Output: structured metric objects. Each model is an independent module with its own tests.

**Tech Stack:** TypeScript, Vitest (testing), pnpm monorepo, fit-file-parser (npm)

**Spec:** `docs/superpowers/specs/2026-04-13-triathlon-analytics-platform-design.md`

---

## Project Bootstrap

### Task 0: Initialize monorepo and engine package

**Files:**
- Create: `package.json` (root)
- Create: `pnpm-workspace.yaml`
- Create: `packages/engine/package.json`
- Create: `packages/engine/tsconfig.json`
- Create: `packages/engine/vitest.config.ts`
- Create: `packages/engine/src/index.ts`

- [ ] **Step 1: Create monorepo root**

```bash
cd /Users/sw/Documents/triathlon-analytics
pnpm init
```

Edit `package.json`:
```json
{
  "name": "triathlon-analytics",
  "private": true,
  "scripts": {
    "test": "pnpm -r test",
    "test:engine": "pnpm --filter @triathlon/engine test"
  }
}
```

- [ ] **Step 2: Create workspace config**

`pnpm-workspace.yaml`:
```yaml
packages:
  - "packages/*"
  - "apps/*"
```

- [ ] **Step 3: Create engine package**

```bash
mkdir -p packages/engine/src
cd packages/engine
pnpm init
```

Edit `packages/engine/package.json`:
```json
{
  "name": "@triathlon/engine",
  "version": "0.1.0",
  "type": "module",
  "main": "src/index.ts",
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 4: Install dev dependencies**

```bash
cd /Users/sw/Documents/triathlon-analytics
pnpm add -Dw typescript vitest
pnpm add -D --filter @triathlon/engine typescript vitest
```

- [ ] **Step 5: Create tsconfig**

`packages/engine/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src",
    "types": ["vitest/globals"]
  },
  "include": ["src"]
}
```

- [ ] **Step 6: Create vitest config**

`packages/engine/vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.test.ts'],
  },
});
```

- [ ] **Step 7: Create entry point**

`packages/engine/src/index.ts`:
```typescript
export { parseFitFile } from './parsers/fit.js';
export { analyzeActivity } from './analyze.js';
export type { Activity, Sample, ActivityMetrics } from './types.js';
```

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: initialize monorepo with engine package"
```

---

## Types

### Task 1: Define core data types

**Files:**
- Create: `packages/engine/src/types.ts`
- Test: `packages/engine/src/types.test.ts`

- [ ] **Step 1: Write type validation test**

`packages/engine/src/types.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import type { Sample, Activity, ActivityMetrics, PowerZones, HrZones } from './types.js';

describe('types', () => {
  it('Sample has required fields', () => {
    const sample: Sample = {
      secs: 0,
      km: 0,
      watts: 200,
      hr: 150,
      cad: 90,
      kph: 30,
      alt: 1600,
      lat: 20.43,
      lon: -103.55,
      slope: 0,
      temp: 25,
    };
    expect(sample.secs).toBe(0);
    expect(sample.watts).toBe(200);
  });

  it('Sample has optional cycling dynamics fields', () => {
    const sample: Sample = {
      secs: 0, km: 0, watts: 200, hr: 150, cad: 90, kph: 30, alt: 1600,
      lat: 20.43, lon: -103.55, slope: 0, temp: 25,
      lrBalance: 48,
      leftPowerPhaseStart: 20,
      leftPowerPhaseEnd: 200,
      rightPowerPhaseStart: 22,
      rightPowerPhaseEnd: 198,
      leftPedalSmoothness: 20,
      rightPedalSmoothness: 22,
    };
    expect(sample.lrBalance).toBe(48);
  });

  it('Sample has optional running dynamics fields', () => {
    const sample: Sample = {
      secs: 0, km: 0, watts: 300, hr: 165, cad: 180, kph: 12, alt: 100,
      lat: 20.43, lon: -103.55, slope: 0, temp: 28,
      gct: 240,
      verticalOscillation: 8.5,
      stanceTimePercent: 35,
      stepLength: 1.2,
    };
    expect(sample.gct).toBe(240);
  });

  it('Sample has optional HRV field', () => {
    const sample: Sample = {
      secs: 0, km: 0, watts: 0, hr: 60, cad: 0, kph: 0, alt: 100,
      lat: 20.43, lon: -103.55, slope: 0, temp: 20,
      rrIntervals: [1000, 1020, 980, 1010],
    };
    expect(sample.rrIntervals).toHaveLength(4);
  });

  it('Activity has metadata and samples', () => {
    const activity: Activity = {
      startTime: new Date('2026-04-11T13:54:48Z'),
      sport: 'bike',
      athlete: 'Muru',
      weightKg: 67.5,
      samples: [],
      laps: [],
      deviceName: 'Magene C606',
    };
    expect(activity.sport).toBe('bike');
    expect(activity.weightKg).toBe(67.5);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /Users/sw/Documents/triathlon-analytics
pnpm --filter @triathlon/engine test
```
Expected: FAIL — `types.js` does not exist.

- [ ] **Step 3: Write types**

`packages/engine/src/types.ts`:
```typescript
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS — all type checks validate.

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/types.ts packages/engine/src/types.test.ts
git commit -m "feat(engine): define core data types for activity, samples, and metrics"
```

---

## FIT File Parser

### Task 2: Parse FIT files into Activity objects

**Files:**
- Create: `packages/engine/src/parsers/fit.ts`
- Test: `packages/engine/src/parsers/fit.test.ts`
- Create: `packages/engine/src/fixtures/` (test FIT file)

- [ ] **Step 1: Install fit-file-parser**

```bash
pnpm add --filter @triathlon/engine fit-file-parser
```

- [ ] **Step 2: Copy a test fixture**

```bash
mkdir -p packages/engine/src/fixtures
# Copy Muru's ride as test fixture
cp "/Users/sw/Library/GoldenCheetah/Muru/activities/2026_04_11_07_54_48.json" packages/engine/src/fixtures/muru-ride.json
```

- [ ] **Step 3: Write parser test**

`packages/engine/src/parsers/fit.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from './fit.js';
import type { Activity } from '../types.js';

describe('parseGCJson', () => {
  const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
  const raw = readFileSync(fixturePath, 'utf-8');
  // Handle BOM
  const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
  const data = JSON.parse(json);

  it('parses metadata correctly', () => {
    const activity = parseGCJson(data);
    expect(activity.sport).toBe('bike');
    expect(activity.athlete).toBe('Muru');
    expect(activity.weightKg).toBe(67.5);
    expect(activity.startTime).toBeInstanceOf(Date);
  });

  it('parses samples with correct fields', () => {
    const activity = parseGCJson(data);
    expect(activity.samples.length).toBeGreaterThan(10000);

    const first = activity.samples[0];
    expect(first.secs).toBe(0);
    expect(first.watts).toBe(179);
    expect(first.hr).toBe(87);
    expect(first.cad).toBe(92);
    expect(first.kph).toBeCloseTo(30.24, 1);
    expect(first.alt).toBeCloseTo(1613.2, 1);
    expect(first.lat).toBeCloseTo(20.435, 2);
    expect(first.lon).toBeCloseTo(-103.549, 2);
    expect(first.temp).toBe(21);
  });

  it('parses L/R balance when available', () => {
    const activity = parseGCJson(data);
    const sampleWithBalance = activity.samples.find(s => s.lrBalance !== undefined && s.lrBalance > 0 && s.lrBalance < 100);
    expect(sampleWithBalance).toBeDefined();
    expect(sampleWithBalance!.lrBalance).toBeGreaterThan(0);
    expect(sampleWithBalance!.lrBalance).toBeLessThan(100);
  });

  it('parses laps', () => {
    const activity = parseGCJson(data);
    expect(activity.laps).toHaveLength(20);
    expect(activity.laps[0].name).toBe('Lap 1');
    expect(activity.laps[0].startSecs).toBeLessThan(activity.laps[0].stopSecs);
  });

  it('parses last sample with distance', () => {
    const activity = parseGCJson(data);
    const last = activity.samples[activity.samples.length - 1];
    expect(last.km).toBeGreaterThan(90);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL — `./fit.js` module not found.

- [ ] **Step 5: Write parser**

`packages/engine/src/parsers/fit.ts`:
```typescript
import type { Activity, Sample, Lap, Sport } from '../types.js';

interface GCJsonRide {
  RIDE: {
    STARTTIME: string;
    RECINTSECS: number;
    DEVICETYPE?: string;
    TAGS: Record<string, string>;
    INTERVALS: Array<{
      NAME: string;
      START: number;
      STOP: number;
      COLOR: string;
      PTEST: string;
    }>;
    SAMPLES: Array<Record<string, number>>;
  };
}

function parseSport(tag: string | undefined): Sport {
  if (!tag) return 'other';
  const lower = tag.trim().toLowerCase();
  if (lower === 'bike' || lower === 'cycling') return 'bike';
  if (lower === 'run' || lower === 'running') return 'run';
  if (lower === 'swim' || lower === 'swimming') return 'swim';
  if (lower === 'multisport' || lower === 'triathlon') return 'multisport';
  return 'other';
}

function parseDate(s: string): Date {
  // GC format: "2026/04/11 13:54:48 UTC "
  const cleaned = s.trim().replace(/\s+UTC\s*$/, '');
  const [datePart, timePart] = cleaned.split(' ');
  const [y, m, d] = datePart.split('/').map(Number);
  const [h, min, sec] = timePart.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, h, min, sec));
}

export function parseGCJson(data: GCJsonRide): Activity {
  const ride = data.RIDE;
  const tags = ride.TAGS;

  const samples: Sample[] = ride.SAMPLES.map((s) => ({
    secs: s.SECS ?? 0,
    km: s.KM ?? 0,
    watts: s.WATTS ?? 0,
    hr: s.HR ?? 0,
    cad: s.CAD ?? 0,
    kph: s.KPH ?? 0,
    alt: s.ALT ?? 0,
    lat: s.LAT ?? 0,
    lon: s.LON ?? 0,
    slope: s.SLOPE ?? 0,
    temp: s.TEMP ?? 0,
    // Cycling dynamics
    ...(s.LRBALANCE !== undefined && { lrBalance: s.LRBALANCE }),
    ...(s.LPS !== undefined && { leftPedalSmoothness: s.LPS }),
    ...(s.RPS !== undefined && { rightPedalSmoothness: s.RPS }),
  }));

  const laps: Lap[] = ride.INTERVALS.map((i) => ({
    name: i.NAME.trim(),
    startSecs: Math.max(0, i.START),
    stopSecs: i.STOP,
  }));

  return {
    startTime: parseDate(ride.STARTTIME),
    sport: parseSport(tags.Sport),
    athlete: tags.Athlete?.trim() ?? 'Unknown',
    weightKg: parseFloat(tags.Weight?.trim()) || 70,
    samples,
    laps,
    deviceName: tags.Device?.trim() || ride.DEVICETYPE?.trim(),
    sourceFilename: tags['Source Filename']?.trim(),
  };
}

// FIT binary parsing via fit-file-parser (for uploaded .fit files)
export async function parseFitFile(buffer: ArrayBuffer): Promise<Activity> {
  const { default: FitParser } = await import('fit-file-parser');
  const parser = new FitParser({ force: true, speedUnit: 'km/h', lengthUnit: 'km' });

  return new Promise((resolve, reject) => {
    parser.parse(buffer, (error: Error | null, data: any) => {
      if (error) return reject(error);

      const session = data.sessions?.[0];
      const records = data.records ?? [];
      const fitLaps = data.laps ?? [];

      let cumDist = 0;
      const startTime = records[0]?.timestamp ? new Date(records[0].timestamp) : new Date();
      const startTimestamp = startTime.getTime();

      const samples: Sample[] = records.map((r: any) => {
        const secs = (new Date(r.timestamp).getTime() - startTimestamp) / 1000;
        if (r.distance != null) cumDist = r.distance;

        return {
          secs,
          km: cumDist,
          watts: r.power ?? 0,
          hr: r.heart_rate ?? 0,
          cad: r.cadence ?? 0,
          kph: r.speed != null ? r.speed : 0,
          alt: r.altitude ?? r.enhanced_altitude ?? 0,
          lat: r.position_lat ?? 0,
          lon: r.position_long ?? 0,
          slope: r.grade ?? 0,
          temp: r.temperature ?? 0,
          ...(r.left_right_balance != null && { lrBalance: r.left_right_balance }),
          ...(r.stance_time != null && { gct: r.stance_time }),
          ...(r.vertical_oscillation != null && { verticalOscillation: r.vertical_oscillation }),
          ...(r.step_length != null && { stepLength: r.step_length }),
        };
      });

      const laps: Lap[] = fitLaps.map((l: any, i: number) => {
        const lapStart = (new Date(l.start_time).getTime() - startTimestamp) / 1000;
        const lapEnd = lapStart + (l.total_elapsed_time ?? 0);
        return { name: `Lap ${i + 1}`, startSecs: lapStart, stopSecs: lapEnd };
      });

      resolve({
        startTime,
        sport: parseSport(session?.sport),
        athlete: 'Unknown',
        weightKg: session?.weight ?? 70,
        samples,
        laps,
        deviceName: data.file_id?.manufacturer,
        sourceFilename: undefined,
      });
    });
  });
}
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add packages/engine/src/parsers/ packages/engine/src/fixtures/
git commit -m "feat(engine): FIT/GCJson parser with cycling dynamics support"
```

---

## Basic Metrics

### Task 3: Normalized Power, TSS, IF, VI

**Files:**
- Create: `packages/engine/src/metrics/basic.ts`
- Test: `packages/engine/src/metrics/basic.test.ts`

- [ ] **Step 1: Write test with known values from Muru's ride**

`packages/engine/src/metrics/basic.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import {
  calcNormalizedPower,
  calcAvgPower,
  calcTSS,
  calcIntensityFactor,
  calcVariabilityIndex,
  calcBestEfforts,
  calcElevation,
} from './basic.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('Normalized Power', () => {
  it('calculates NP within expected range for Muru ride', () => {
    const np = calcNormalizedPower(activity.samples);
    // From our manual analysis: ~237W
    expect(np).toBeGreaterThan(220);
    expect(np).toBeLessThan(260);
  });
});

describe('Average Power (pedaling)', () => {
  it('calculates avg power for pedaling samples', () => {
    const avg = calcAvgPower(activity.samples, { pedalingOnly: true });
    // From our analysis: ~230W
    expect(avg).toBeGreaterThan(215);
    expect(avg).toBeLessThan(245);
  });
});

describe('TSS', () => {
  it('calculates TSS using NP and FTP', () => {
    const np = calcNormalizedPower(activity.samples);
    const durationSecs = activity.samples[activity.samples.length - 1].secs;
    const ftp = 280; // estimated for Muru
    const tss = calcTSS(np, durationSecs, ftp);
    // ~4h ride at NP ~237 with FTP 280 → TSS should be ~250-350
    expect(tss).toBeGreaterThan(200);
    expect(tss).toBeLessThan(400);
  });
});

describe('Intensity Factor', () => {
  it('calculates IF as NP/FTP', () => {
    const np = calcNormalizedPower(activity.samples);
    const ftp = 280;
    const ifVal = calcIntensityFactor(np, ftp);
    // 237/280 ~ 0.85
    expect(ifVal).toBeGreaterThan(0.75);
    expect(ifVal).toBeLessThan(0.95);
  });
});

describe('Variability Index', () => {
  it('calculates VI close to 1 for steady ride', () => {
    const np = calcNormalizedPower(activity.samples);
    const ap = calcAvgPower(activity.samples, { pedalingOnly: false });
    const vi = calcVariabilityIndex(np, ap);
    // From our analysis: ~1.03
    expect(vi).toBeGreaterThan(1.0);
    expect(vi).toBeLessThan(1.15);
  });
});

describe('Best Efforts', () => {
  it('calculates best 20min power', () => {
    const efforts = calcBestEfforts(activity.samples);
    // From our analysis: ~273W
    expect(efforts['20min']).toBeGreaterThan(250);
    expect(efforts['20min']).toBeLessThan(300);
  });

  it('calculates best 5s power', () => {
    const efforts = calcBestEfforts(activity.samples);
    // From our analysis: ~386W
    expect(efforts['5s']).toBeGreaterThan(350);
    expect(efforts['5s']).toBeLessThan(450);
  });

  it('shorter durations have higher power', () => {
    const efforts = calcBestEfforts(activity.samples);
    expect(efforts['5s']).toBeGreaterThan(efforts['1min']);
    expect(efforts['1min']).toBeGreaterThan(efforts['5min']);
    expect(efforts['5min']).toBeGreaterThan(efforts['20min']);
  });
});

describe('Elevation', () => {
  it('calculates elevation gain and loss', () => {
    const { gain, loss } = calcElevation(activity.samples);
    // From our analysis: gain ~1713m, loss ~1125m
    expect(gain).toBeGreaterThan(1500);
    expect(gain).toBeLessThan(2000);
    expect(loss).toBeGreaterThan(900);
    expect(loss).toBeLessThan(1400);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write implementation**

`packages/engine/src/metrics/basic.ts`:
```typescript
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/metrics/basic.ts packages/engine/src/metrics/basic.test.ts
git commit -m "feat(engine): NP, TSS, IF, VI, best efforts, elevation"
```

---

### Task 4: Decoupling, Efficiency Factor, Lap Metrics

**Files:**
- Create: `packages/engine/src/metrics/decoupling.ts`
- Test: `packages/engine/src/metrics/decoupling.test.ts`

- [ ] **Step 1: Write test**

`packages/engine/src/metrics/decoupling.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcDecoupling, calcEF, calcLapMetrics } from './decoupling.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('Efficiency Factor', () => {
  it('calculates EF as NP/avgHR', () => {
    const ef = calcEF(activity.samples);
    // NP ~237, avgHR ~151 → EF ~1.57
    expect(ef).toBeGreaterThan(1.3);
    expect(ef).toBeLessThan(1.8);
  });
});

describe('Decoupling', () => {
  it('calculates Pw:HR decoupling percent', () => {
    const result = calcDecoupling(activity.samples);
    // From our analysis: ~9.4%
    expect(result.decouplingPercent).toBeGreaterThan(5);
    expect(result.decouplingPercent).toBeLessThan(15);
    expect(result.firstHalfEF).toBeGreaterThan(result.secondHalfEF);
  });
});

describe('Lap Metrics', () => {
  it('calculates metrics per lap', () => {
    const laps = calcLapMetrics(activity.samples, activity.laps);
    expect(laps).toHaveLength(20);

    // Lap 1: should be easy warmup
    expect(laps[0].avgPower).toBeGreaterThan(100);
    expect(laps[0].avgPower).toBeLessThan(200);

    // Lap 9: climbing — high power
    expect(laps[8].avgPower).toBeGreaterThan(250);
    expect(laps[8].elevGain).toBeGreaterThan(200);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL

- [ ] **Step 3: Write implementation**

`packages/engine/src/metrics/decoupling.ts`:
```typescript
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/metrics/decoupling.ts packages/engine/src/metrics/decoupling.test.ts
git commit -m "feat(engine): decoupling, EF, and lap metrics"
```

---

### Task 5: Zone Distributions (Power & HR)

**Files:**
- Create: `packages/engine/src/metrics/zones.ts`
- Test: `packages/engine/src/metrics/zones.test.ts`

- [ ] **Step 1: Write test**

`packages/engine/src/metrics/zones.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcPowerZones, calcHRZones, defaultPowerZones, defaultHRZones } from './zones.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('defaultPowerZones', () => {
  it('creates 7 Coggan zones from FTP', () => {
    const zones = defaultPowerZones(280);
    expect(zones).toHaveLength(7);
    expect(zones[0].label).toBe('Recovery');
    expect(zones[3].label).toBe('Threshold');
    expect(zones[3].minWatts).toBe(252); // 0.90 * 280
    expect(zones[3].maxWatts).toBe(294); // 1.05 * 280
  });
});

describe('calcPowerZones', () => {
  it('distributes time across zones', () => {
    const zones = defaultPowerZones(280);
    const dist = calcPowerZones(activity.samples, zones);
    expect(dist).toHaveLength(7);
    const totalPct = dist.reduce((s, z) => s + z.percent, 0);
    expect(totalPct).toBeCloseTo(100, 0);
    // Most time should be in Z3-Z4 for this mountain ride
    const tempoThreshold = dist[2].percent + dist[3].percent;
    expect(tempoThreshold).toBeGreaterThan(40);
  });
});

describe('calcHRZones', () => {
  it('distributes time across HR zones', () => {
    const zones = defaultHRZones(185);
    const dist = calcHRZones(activity.samples, zones);
    expect(dist).toHaveLength(5);
    const totalPct = dist.reduce((s, z) => s + z.percent, 0);
    // May not be 100% if some samples have HR=0
    expect(totalPct).toBeGreaterThan(50);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL

- [ ] **Step 3: Write implementation**

`packages/engine/src/metrics/zones.ts`:
```typescript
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/metrics/zones.ts packages/engine/src/metrics/zones.test.ts
git commit -m "feat(engine): power and HR zone distributions"
```

---

## Advanced Models (Tier 1)

### Task 6: W'bal (Skiba integral model)

**Files:**
- Create: `packages/engine/src/models/wbal.ts`
- Test: `packages/engine/src/models/wbal.test.ts`

- [ ] **Step 1: Write test**

`packages/engine/src/models/wbal.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { calcWBal } from './wbal.js';

describe('W\'bal (Skiba integral)', () => {
  it('starts at full W\' when below CP', () => {
    const samples = Array.from({ length: 60 }, (_, i) => ({
      secs: i, km: 0, watts: 150, hr: 120, cad: 90, kph: 25,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal(samples, 250, 20000);
    // All below CP → W'bal should stay near full
    expect(result.timeSeries[59].wBal).toBeGreaterThan(19000);
  });

  it('depletes W\' when above CP', () => {
    const samples = Array.from({ length: 300 }, (_, i) => ({
      secs: i, km: 0, watts: 350, hr: 170, cad: 95, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal(samples, 250, 20000);
    // 300s at 100W above CP = 30000J demanded, W'=20000
    expect(result.minWBal).toBeLessThan(5000);
  });

  it('reconstitutes during recovery', () => {
    // 2min hard, then 2min easy
    const hard = Array.from({ length: 120 }, (_, i) => ({
      secs: i, km: 0, watts: 350, hr: 175, cad: 95, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const easy = Array.from({ length: 120 }, (_, i) => ({
      secs: 120 + i, km: 0, watts: 150, hr: 130, cad: 80, kph: 25,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal([...hard, ...easy], 250, 20000);
    const atEndOfHard = result.timeSeries[119].wBal;
    const atEndOfEasy = result.timeSeries[239].wBal;
    expect(atEndOfEasy).toBeGreaterThan(atEndOfHard);
  });

  it('calculates time below 25% threshold', () => {
    const samples = Array.from({ length: 300 }, (_, i) => ({
      secs: i, km: 0, watts: 350, hr: 175, cad: 95, kph: 35,
      alt: 100, lat: 0, lon: 0, slope: 0, temp: 20,
    }));
    const result = calcWBal(samples, 250, 20000);
    expect(result.timeBelow25Pct).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL

- [ ] **Step 3: Write implementation**

`packages/engine/src/models/wbal.ts`:
```typescript
import type { Sample, WBalResult } from '../types.js';

/**
 * W'bal — Skiba integral model
 *
 * For each time t:
 * W'bal(t) = W' - Σ(W'exp(i) * e^(-(t-i)/τ))
 *
 * where W'exp(i) = max(0, P(i) - CP) and τ = W' / (CP - P(i)) for recovery periods
 *
 * Reference: Skiba PF et al., MSSE 2012
 */
export function calcWBal(samples: Sample[], cp: number, wPrime: number): WBalResult {
  const timeSeries: Array<{ secs: number; wBal: number }> = [];
  let minWBal = wPrime;
  let timeBelow25 = 0;
  const threshold25 = wPrime * 0.25;

  // Use the differential form for computational efficiency:
  // W'bal(t) = W'bal(t-1) + (W' - W'bal(t-1)) * (1 - e^(-1/τ_recon)) when P < CP
  // W'bal(t) = W'bal(t-1) - (P - CP) when P >= CP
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/models/wbal.ts packages/engine/src/models/wbal.test.ts
git commit -m "feat(engine): W'bal Skiba integral model"
```

---

### Task 7: Durability Index (Spragg/Leo)

**Files:**
- Create: `packages/engine/src/models/durability.ts`
- Test: `packages/engine/src/models/durability.test.ts`

- [ ] **Step 1: Write test**

`packages/engine/src/models/durability.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcDurability } from './durability.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('Durability Index', () => {
  it('calculates MMP for first and last third', () => {
    const result = calcDurability(activity.samples);
    expect(result).not.toBeNull();
    if (!result) return;

    // First third should have higher MMP than last third (fatigue)
    expect(result.firstThirdMMP['5min']).toBeGreaterThan(0);
    expect(result.lastThirdMMP['5min']).toBeGreaterThan(0);
  });

  it('shows decay in power for long ride', () => {
    const result = calcDurability(activity.samples);
    if (!result) return;

    // For a 4h mountain ride, expect some decay at 5min+ durations
    expect(result.decayPercent['5min']).toBeGreaterThan(0);
  });

  it('produces composite durability index 0-100', () => {
    const result = calcDurability(activity.samples);
    if (!result) return;

    expect(result.durabilityIndex).toBeGreaterThanOrEqual(0);
    expect(result.durabilityIndex).toBeLessThanOrEqual(100);
  });

  it('returns null for rides shorter than 1 hour', () => {
    const shortRide = activity.samples.slice(0, 1800); // 30 min
    const result = calcDurability(shortRide);
    expect(result).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL

- [ ] **Step 3: Write implementation**

`packages/engine/src/models/durability.ts`:
```typescript
import type { Sample, DurabilityResult } from '../types.js';

/**
 * Mean Maximal Power for a subset of samples at given duration
 */
function mmpAtDuration(samples: Sample[], durationSecs: number): number {
  if (samples.length < durationSecs) return 0;

  const watts = samples.map((s) => s.watts);
  let best = 0;
  let windowSum = 0;

  for (let i = 0; i < durationSecs; i++) {
    windowSum += watts[i];
  }
  best = windowSum / durationSecs;

  for (let i = durationSecs; i < watts.length; i++) {
    windowSum += watts[i] - watts[i - durationSecs];
    const avg = windowSum / durationSecs;
    if (avg > best) best = avg;
  }

  return Math.round(best * 10) / 10;
}

const DURATIONS: [string, number][] = [
  ['5s', 5], ['30s', 30], ['1min', 60], ['5min', 300], ['10min', 600], ['20min', 1200],
];

/**
 * Durability Index (Spragg & Leo, 2023)
 *
 * Compares MMP curve from first third vs last third of a ride.
 * Decay % at each duration = (firstMMP - lastMMP) / firstMMP * 100
 * Composite index = 100 - weighted average of decay across durations.
 *
 * Returns null for rides shorter than 1 hour (insufficient data).
 *
 * Reference: Spragg, Leo & Swart, MSSE 2023
 * Reference: Maunder, Seiler, Plews, Sports Medicine 2021
 */
export function calcDurability(samples: Sample[]): DurabilityResult | null {
  // Require at least 1 hour
  if (samples.length < 3600) return null;

  const thirdLen = Math.floor(samples.length / 3);
  const firstThird = samples.slice(0, thirdLen);
  const lastThird = samples.slice(samples.length - thirdLen);

  const firstThirdMMP: Record<string, number> = {};
  const lastThirdMMP: Record<string, number> = {};
  const decayPercent: Record<string, number> = {};

  for (const [key, secs] of DURATIONS) {
    // Only compute if the third is long enough for this duration
    if (thirdLen < secs) continue;

    const firstMMP = mmpAtDuration(firstThird, secs);
    const lastMMP = mmpAtDuration(lastThird, secs);

    firstThirdMMP[key] = firstMMP;
    lastThirdMMP[key] = lastMMP;
    decayPercent[key] = firstMMP > 0
      ? Math.round(((firstMMP - lastMMP) / firstMMP) * 1000) / 10
      : 0;
  }

  // Composite index: weighted average of decay at 1min, 5min, 20min
  // Weight longer durations more (more relevant for endurance)
  const weights: [string, number][] = [
    ['1min', 0.15], ['5min', 0.35], ['10min', 0.30], ['20min', 0.20],
  ];

  let weightedDecay = 0;
  let totalWeight = 0;

  for (const [key, weight] of weights) {
    if (decayPercent[key] !== undefined) {
      weightedDecay += decayPercent[key] * weight;
      totalWeight += weight;
    }
  }

  const avgDecay = totalWeight > 0 ? weightedDecay / totalWeight : 0;
  // Clamp to 0-100 range: 100 = no decay, 0 = complete decay
  const durabilityIndex = Math.max(0, Math.min(100, Math.round(100 - avgDecay)));

  return {
    firstThirdMMP,
    lastThirdMMP,
    decayPercent,
    durabilityIndex,
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/models/durability.ts packages/engine/src/models/durability.test.ts
git commit -m "feat(engine): Durability Index (Spragg/Leo 2023)"
```

---

### Task 8: L/R Balance Dynamic Tracking

**Files:**
- Create: `packages/engine/src/models/balance.ts`
- Test: `packages/engine/src/models/balance.test.ts`

- [ ] **Step 1: Write test**

`packages/engine/src/models/balance.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from '../parsers/fit.js';
import { calcLRBalanceDynamic } from './balance.js';

const fixturePath = join(__dirname, '../fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

describe('L/R Balance Dynamic', () => {
  it('produces time series of balance', () => {
    const result = calcLRBalanceDynamic(activity.samples);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.timeSeries.length).toBeGreaterThan(10);
    // Each point should have L + R = 100
    for (const pt of result.timeSeries) {
      expect(pt.leftPercent + pt.rightPercent).toBeCloseTo(100, 0);
    }
  });

  it('produces balance by intensity zone', () => {
    const result = calcLRBalanceDynamic(activity.samples);
    if (!result) return;

    expect(result.byIntensity.length).toBe(3); // <200W, 200-300W, >300W
    // From our analysis: right dominant at low intensity
    const lowZone = result.byIntensity.find((z) => z.zone === '<200W');
    expect(lowZone).toBeDefined();
    expect(lowZone!.rightPercent).toBeGreaterThan(50);
  });

  it('returns null when no balance data', () => {
    const noBalance = activity.samples.map((s) => ({ ...s, lrBalance: undefined }));
    const result = calcLRBalanceDynamic(noBalance);
    expect(result).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL

- [ ] **Step 3: Write implementation**

`packages/engine/src/models/balance.ts`:
```typescript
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/models/balance.ts packages/engine/src/models/balance.test.ts
git commit -m "feat(engine): dynamic L/R balance tracking by time and intensity"
```

---

### Task 9: Heat & Altitude Correction

**Files:**
- Create: `packages/engine/src/models/environment.ts`
- Test: `packages/engine/src/models/environment.test.ts`

- [ ] **Step 1: Write test**

`packages/engine/src/models/environment.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { calcAltitudeCorrection, calcHeatCorrection, calcEnvironmentCorrection } from './environment.js';

describe('Altitude Correction', () => {
  it('returns 1.0 at sea level', () => {
    expect(calcAltitudeCorrection(0)).toBeCloseTo(1.0, 2);
  });

  it('returns ~0.93 at 2000m (Peronnet model)', () => {
    const factor = calcAltitudeCorrection(2000);
    expect(factor).toBeGreaterThan(0.90);
    expect(factor).toBeLessThan(0.96);
  });

  it('returns ~0.87 at 3000m', () => {
    const factor = calcAltitudeCorrection(3000);
    expect(factor).toBeGreaterThan(0.83);
    expect(factor).toBeLessThan(0.90);
  });
});

describe('Heat Correction', () => {
  it('returns 1.0 at comfortable temp (20C)', () => {
    expect(calcHeatCorrection(20)).toBeCloseTo(1.0, 2);
  });

  it('returns reduced factor at 35C', () => {
    const factor = calcHeatCorrection(35);
    expect(factor).toBeLessThan(1.0);
    expect(factor).toBeGreaterThan(0.85);
  });

  it('returns 1.0 for cold temps', () => {
    expect(calcHeatCorrection(10)).toBeCloseTo(1.0, 2);
  });
});

describe('Combined correction', () => {
  it('corrects NP for altitude and heat', () => {
    const result = calcEnvironmentCorrection(237, 2000, 25, 4);
    // NP 237 at 2000m, 25C → equivalent sea level NP should be higher
    expect(result.equivalentSeaLevelNP).toBeGreaterThan(237);
    expect(result.correctedNP).toBeGreaterThan(237);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL

- [ ] **Step 3: Write implementation**

`packages/engine/src/models/environment.ts`:
```typescript
import type { HeatAltitudeCorrection } from '../types.js';

/**
 * Altitude correction factor (Peronnet model, 1991)
 *
 * Approximation: ~1% power loss per 300m above 1000m
 * More precisely: uses Peronnet's polynomial for VO2max reduction with altitude.
 * Below 1000m the effect is negligible.
 *
 * Returns a factor 0-1 representing the fraction of sea-level power available.
 */
export function calcAltitudeCorrection(altitudeMeters: number): number {
  if (altitudeMeters <= 1000) return 1.0;

  // Peronnet approximation: ~3.3% loss per 1000m above sea level
  // More aggressive above 2000m
  const km = altitudeMeters / 1000;
  const factor = 1 - (0.003 * km * km * km + 0.0081 * km * km - 0.0381 * km);

  // Simplified: use ~1% per 300m above 1000m for practical purposes
  const simpleFactor = 1 - ((altitudeMeters - 1000) / 300) * 0.01;

  // Average both models for a moderate estimate
  return Math.max(0.5, Math.min(1.0, (factor + simpleFactor) / 2));
}

/**
 * Heat correction factor
 *
 * Based on research showing power output reduction above ~22-25C.
 * Approximately 1.5-2% per degree above 25C.
 * Below 22C: no correction.
 *
 * @param tempCelsius - ambient temperature
 * @param sensorCorrection - correction for sensor overestimate (e.g., 5 for Edge 540)
 *
 * Reference: Racinais et al., BJSM 2015
 */
export function calcHeatCorrection(tempCelsius: number, sensorCorrection: number = 0): number {
  const correctedTemp = tempCelsius - sensorCorrection;
  if (correctedTemp <= 22) return 1.0;

  // ~1.5% reduction per degree above 22C, capped at 20% total
  const reduction = (correctedTemp - 22) * 0.015;
  return Math.max(0.80, 1 - reduction);
}

/**
 * Combined environment correction
 *
 * Corrects NP to sea-level equivalent, accounting for altitude and heat.
 */
export function calcEnvironmentCorrection(
  np: number,
  avgAltitude: number,
  avgTemp: number,
  tempSensorCorrection: number = 0
): HeatAltitudeCorrection {
  const altFactor = calcAltitudeCorrection(avgAltitude);
  const heatFactor = calcHeatCorrection(avgTemp, tempSensorCorrection);

  // Combined factor: the athlete produced NP watts under both handicaps
  const combinedFactor = altFactor * heatFactor;

  return {
    altitudeCorrectionFactor: Math.round(altFactor * 1000) / 1000,
    heatCorrectionFactor: Math.round(heatFactor * 1000) / 1000,
    correctedNP: Math.round(np / combinedFactor),
    equivalentSeaLevelNP: Math.round(np / combinedFactor),
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/engine/src/models/environment.ts packages/engine/src/models/environment.test.ts
git commit -m "feat(engine): altitude and heat correction (Peronnet/Racinais)"
```

---

### Task 10: Activity Analyzer (orchestrator)

**Files:**
- Create: `packages/engine/src/analyze.ts`
- Test: `packages/engine/src/analyze.test.ts`

- [ ] **Step 1: Write test**

`packages/engine/src/analyze.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseGCJson } from './parsers/fit.js';
import { analyzeActivity } from './analyze.js';
import type { AthleteConfig } from './types.js';

const fixturePath = join(__dirname, 'fixtures/muru-ride.json');
const raw = readFileSync(fixturePath, 'utf-8');
const json = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
const activity = parseGCJson(JSON.parse(json));

const config: AthleteConfig = {
  weightKg: 67.5,
  ftp: 280,
  cp: 270,
  wPrime: 20000,
  maxHR: 185,
  lthr: 165,
};

describe('analyzeActivity', () => {
  it('returns complete metrics object', () => {
    const metrics = analyzeActivity(activity, config);

    // Basic metrics
    expect(metrics.durationSecs).toBeGreaterThan(14000);
    expect(metrics.distanceKm).toBeGreaterThan(90);
    expect(metrics.normalizedPower).toBeGreaterThan(220);
    expect(metrics.tss).toBeGreaterThan(200);
    expect(metrics.intensityFactor).toBeGreaterThan(0.7);
    expect(metrics.variabilityIndex).toBeGreaterThan(1.0);
    expect(metrics.bestEfforts['20min']).toBeGreaterThan(250);
    expect(metrics.elevGain).toBeGreaterThan(1500);
  });

  it('includes decoupling', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.decoupling.decouplingPercent).toBeGreaterThan(0);
  });

  it('includes durability for long ride', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.durability).not.toBeNull();
    expect(metrics.durability!.durabilityIndex).toBeGreaterThan(0);
  });

  it('includes W\'bal', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.wBal).not.toBeNull();
    expect(metrics.wBal!.timeSeries.length).toBeGreaterThan(0);
  });

  it('includes L/R balance dynamic', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.lrBalanceDynamic).not.toBeNull();
    expect(metrics.lrBalanceDynamic!.timeSeries.length).toBeGreaterThan(0);
  });

  it('includes zone distributions', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.powerZones.length).toBe(7);
    expect(metrics.hrZones.length).toBe(5);
  });

  it('includes lap metrics', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.lapMetrics).toHaveLength(20);
  });

  it('includes heat/altitude correction', () => {
    const metrics = analyzeActivity(activity, config);
    expect(metrics.heatAltitudeCorrection).not.toBeNull();
    expect(metrics.heatAltitudeCorrection!.equivalentSeaLevelNP).toBeGreaterThan(
      metrics.normalizedPower
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @triathlon/engine test
```
Expected: FAIL

- [ ] **Step 3: Write implementation**

`packages/engine/src/analyze.ts`:
```typescript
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
    dfaAlpha1: null, // Implemented in Task 11 (separate plan — requires RR intervals)
    wBal,
    lrBalanceDynamic,
    metabolicProfile: null, // Implemented in Sub-project 1b (metabolic models)
    glycogenEstimate: null, // Depends on metabolicProfile
    brickEffect: null, // Requires multi-activity analysis
    runFormDegradation: null, // Requires running dynamics data
    cdaEstimate: null, // Implemented in Sub-project 1b (aero models)
    heatAltitudeCorrection,
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pnpm --filter @triathlon/engine test
```
Expected: PASS

- [ ] **Step 5: Update index.ts exports**

`packages/engine/src/index.ts`:
```typescript
// Main entry points
export { parseGCJson, parseFitFile } from './parsers/fit.js';
export { analyzeActivity } from './analyze.js';

// Individual metrics (for selective use)
export {
  calcNormalizedPower, calcAvgPower, calcTSS,
  calcIntensityFactor, calcVariabilityIndex, calcBestEfforts, calcElevation,
} from './metrics/basic.js';
export { calcDecoupling, calcEF, calcLapMetrics } from './metrics/decoupling.js';
export { calcPowerZones, calcHRZones, defaultPowerZones, defaultHRZones } from './metrics/zones.js';

// Advanced models
export { calcWBal } from './models/wbal.js';
export { calcDurability } from './models/durability.js';
export { calcLRBalanceDynamic } from './models/balance.js';
export { calcAltitudeCorrection, calcHeatCorrection, calcEnvironmentCorrection } from './models/environment.js';

// Types
export type * from './types.js';
```

- [ ] **Step 6: Run full test suite**

```bash
pnpm --filter @triathlon/engine test
```
Expected: ALL PASS

- [ ] **Step 7: Commit**

```bash
git add packages/engine/src/analyze.ts packages/engine/src/analyze.test.ts packages/engine/src/index.ts
git commit -m "feat(engine): activity analyzer orchestrator with all models"
```

---

## Summary

### Files Created
```
packages/engine/
  package.json
  tsconfig.json
  vitest.config.ts
  src/
    index.ts                    # Public API exports
    types.ts                    # All type definitions
    types.test.ts
    analyze.ts                  # Main orchestrator
    analyze.test.ts
    fixtures/
      muru-ride.json            # Test fixture
    parsers/
      fit.ts                    # FIT/GCJson parser
      fit.test.ts
    metrics/
      basic.ts                  # NP, TSS, IF, VI, best efforts, elevation
      basic.test.ts
      decoupling.ts             # EF, decoupling, lap metrics
      decoupling.test.ts
      zones.ts                  # Power/HR zone distributions
      zones.test.ts
    models/
      wbal.ts                   # W'bal Skiba integral
      wbal.test.ts
      durability.ts             # Durability Index (Spragg/Leo)
      durability.test.ts
      balance.ts                # L/R dynamic tracking
      balance.test.ts
      environment.ts            # Altitude/heat correction
      environment.test.ts
```

### What This Plan Covers (Sub-project 1a)
- FIT file parsing (GoldenCheetah JSON + binary FIT)
- All Tier 2 standard metrics (NP, TSS, IF, VI, zones, best efforts, laps, decoupling)
- Durability Index (Spragg/Leo) — **no consumer platform has this**
- W'bal (Skiba integral)
- L/R Balance dynamic tracking — **no consumer platform has this**
- Altitude + heat correction — **no consumer platform auto-corrects**

### What Needs Separate Plans (Sub-project 1b+)
- DFA alpha1 (requires RR interval processing — complex signal processing)
- Busso non-linear FFM (requires historical data across activities)
- Kalman filter FFM (requires historical data)
- Metabolic profile / VLamax / lactate estimation (requires CP model fitting)
- Glycogen depletion estimation (depends on metabolic profile)
- CdA estimation (requires weather API integration)
- Brick effect modeling (requires multi-activity pairing)
- Running form degradation (requires running dynamics data)
- Injury risk / ACWR (requires historical data across activities)
- Polarized distribution (requires threshold detection)
