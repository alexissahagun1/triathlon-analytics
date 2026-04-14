import { describe, expect, it } from 'vitest';
import type { ActivityMetrics } from '@triathlon/engine';
import { generateMock, generateMockNarrative } from '../mock.js';
import { parseNarrativeResponse, parseResponse } from '../format.js';
import type { CoachAnalysis, NarrativeAnalysis } from '../types.js';

// Hardcoded metrics based on a real Muru mountain ride
const muruMetrics: ActivityMetrics = {
  durationSecs: 14760, // ~4h06m
  distanceKm: 97.2,
  avgSpeed: 23.6,
  maxSpeed: 62.3,
  avgPower: 198,
  normalizedPower: 237,
  maxPower: 892,
  tss: 312,
  intensityFactor: 0.91,
  variabilityIndex: 1.20,
  avgHR: 144,
  maxHR: 178,
  avgCadence: 78,
  avgTemp: 28.5,
  elevGain: 1713,
  elevLoss: 1698,
  minAlt: 412,
  maxAlt: 2156,
  timePedalingSecs: 11208,
  timeCoastingSecs: 3552,

  bestEfforts: {
    '5s': 892,
    '10s': 756,
    '30s': 583,
    '1min': 467,
    '5min': 312,
    '10min': 289,
    '20min': 268,
    '30min': 254,
    '60min': 237,
    '90min': 221,
  },

  powerZones: [
    { zone: 1, label: 'Active Recovery', seconds: 2214, percent: 15.0 },
    { zone: 2, label: 'Endurance', seconds: 4428, percent: 30.0 },
    { zone: 3, label: 'Tempo', seconds: 3690, percent: 25.0 },
    { zone: 4, label: 'Threshold', seconds: 2214, percent: 15.0 },
    { zone: 5, label: 'VO2max', seconds: 1476, percent: 10.0 },
    { zone: 6, label: 'Anaerobic', seconds: 590, percent: 4.0 },
    { zone: 7, label: 'Neuromuscular', seconds: 148, percent: 1.0 },
  ],

  hrZones: [
    { zone: 1, label: 'Recovery', seconds: 1476, percent: 10.0 },
    { zone: 2, label: 'Aerobic', seconds: 4428, percent: 30.0 },
    { zone: 3, label: 'Tempo', seconds: 5166, percent: 35.0 },
    { zone: 4, label: 'Threshold', seconds: 2952, percent: 20.0 },
    { zone: 5, label: 'Anaerobic', seconds: 738, percent: 5.0 },
  ],

  lapMetrics: [
    { name: 'Subida 1', durationSecs: 3600, distanceKm: 18.5, avgPower: 256, avgHR: 152, avgCadence: 74, avgSpeed: 18.5, elevGain: 680, startAlt: 450, endAlt: 1130 },
    { name: 'Valle', durationSecs: 2400, distanceKm: 25.0, avgPower: 185, avgHR: 134, avgCadence: 88, avgSpeed: 37.5, elevGain: 120, startAlt: 1130, endAlt: 850 },
    { name: 'Subida 2', durationSecs: 4200, distanceKm: 22.0, avgPower: 242, avgHR: 156, avgCadence: 72, avgSpeed: 18.9, elevGain: 813, startAlt: 850, endAlt: 2156 },
    { name: 'Descenso', durationSecs: 4560, distanceKm: 31.7, avgPower: 78, avgHR: 118, avgCadence: 42, avgSpeed: 25.0, elevGain: 100, startAlt: 2156, endAlt: 458 },
  ],

  decoupling: {
    firstHalfEF: 1.65,
    secondHalfEF: 1.49,
    decouplingPercent: 9.4,
  },

  durability: {
    firstThirdMMP: { '5min': 325, '20min': 275 },
    lastThirdMMP: { '5min': 278, '20min': 238 },
    decayPercent: { '5min': 14.5, '20min': 13.5 },
    durabilityIndex: 72,
  },

  dfaAlpha1: {
    timeSeries: [],
    aerobicThresholdHR: 138,
    anaerobicThresholdHR: 164,
  },

  wBal: {
    timeSeries: [],
    minWBal: 4200,
    timeBelow25Pct: 480,
  },

  lrBalanceDynamic: {
    timeSeries: [],
    byIntensity: [
      { zone: 'Z1-Z2', leftPercent: 49.2, rightPercent: 50.8, sampleCount: 6000 },
      { zone: 'Z3-Z4', leftPercent: 48.1, rightPercent: 51.9, sampleCount: 5500 },
      { zone: 'Z5+', leftPercent: 47.5, rightPercent: 52.5, sampleCount: 2000 },
    ],
  },

  metabolicProfile: {
    vo2maxEstimate: 58.2,
    vlamax: 0.38,
    fatMaxWatts: 165,
    fatMaxGramsPerMin: 0.52,
    mlssWatts: 248,
    carbOxidationAtFTP: 2.8,
    fatOxidationAtFTP: 0.25,
    lactateCurve: [],
  },

  glycogenEstimate: {
    timeSeries: [],
    depletionMinute: 285,
    totalCarbGrams: 342,
    totalFatGrams: 98,
  },

  brickEffect: null,
  runFormDegradation: null,
  cdaEstimate: null,

  heatAltitudeCorrection: {
    altitudeCorrectionFactor: 0.94,
    heatCorrectionFactor: 0.97,
    correctedNP: 248,
    equivalentSeaLevelNP: 252,
  },
};

describe('generateMockNarrative', () => {
  const activity = {
    sport: 'bike' as const,
    startTime: new Date('2025-11-15T07:30:00'),
    athlete: 'Alexis',
  };

  it('returns valid NarrativeAnalysis structure', () => {
    const result = generateMockNarrative(muruMetrics, activity);

    expect(result.summary).toBeDefined();
    expect(result.summary.headline).toBeTruthy();
    expect(result.summary.sport).toBe('Ciclismo');
    expect(result.summary.quickStats).toContain('97km');
    expect(result.summary.quickStats).toContain('237W NP');
    expect(result.summary.quickStats).toContain('1713m+');

    expect(result.sections).toHaveLength(3);
    expect(result.sections[0].id).toBe('lo-bueno');
    expect(result.sections[1].id).toBe('lo-mejorable');
    expect(result.sections[2].id).toBe('lo-peor');
  });

  it('each section has at least 1 item', () => {
    const result = generateMockNarrative(muruMetrics, activity);

    for (const section of result.sections) {
      expect(section.items.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('each item has valid layer1 with curiosity triggers', () => {
    const result = generateMockNarrative(muruMetrics, activity);

    for (const section of result.sections) {
      for (const item of section.items) {
        expect(item.layer1).toBeTruthy();
        expect(item.layer1).toContain('curiosity-trigger');
        expect(item.layer2).toBeDefined();
        expect(typeof item.layer3).toBe('string');
        expect(['positive', 'neutral', 'negative']).toContain(item.severity);
      }
    }
  });

  it('layer2 terms match data-term attributes in layer1', () => {
    const result = generateMockNarrative(muruMetrics, activity);

    for (const section of result.sections) {
      for (const item of section.items) {
        const termRegex = /data-term="([^"]+)"/g;
        let match: RegExpExecArray | null;
        while ((match = termRegex.exec(item.layer1)) !== null) {
          expect(item.layer2).toHaveProperty(match[1]);
        }
      }
    }
  });

  it('detects high decoupling for Muru ride', () => {
    const result = generateMockNarrative(muruMetrics, activity);
    const allItems = result.sections.flatMap((s) => s.items);
    const decouplingItem = allItems.find((i) => i.metric === 'decoupling');
    expect(decouplingItem).toBeDefined();
    // 9.4% is moderate (5-10%), should be in "lo-mejorable"
    expect(decouplingItem!.severity).toBe('neutral');
  });

  it('detects low durability for Muru ride', () => {
    const result = generateMockNarrative(muruMetrics, activity);
    const allItems = result.sections.flatMap((s) => s.items);
    const durabilityItem = allItems.find((i) => i.metric === 'durability');
    expect(durabilityItem).toBeDefined();
    // 72 is below 75, so should be negative
    expect(durabilityItem!.severity).toBe('negative');
  });

  it('detects high VI for Muru ride', () => {
    const result = generateMockNarrative(muruMetrics, activity);
    const allItems = result.sections.flatMap((s) => s.items);
    const viItem = allItems.find((i) => i.metric === 'variabilityIndex');
    expect(viItem).toBeDefined();
    // 1.20 is high, should be negative
    expect(viItem!.severity).toBe('negative');
  });
});

describe('parseNarrativeResponse', () => {
  const validJson: NarrativeAnalysis = {
    summary: {
      headline: 'Rodada de montaña exigente',
      sport: 'Ciclismo',
      date: '15 de noviembre de 2025',
      quickStats: '97km | 4h06m | 237W NP | 1,713m+',
    },
    sections: [
      {
        id: 'lo-bueno',
        title: 'Lo bueno',
        icon: '💪',
        items: [
          {
            id: 'test-good',
            layer1: 'Algo <span class="curiosity-trigger" data-term="test">bueno</span>',
            layer2: { test: 'Explicación' },
            layer3: '**Data:** 123',
            severity: 'positive',
          },
        ],
      },
      {
        id: 'lo-mejorable',
        title: 'Lo que se puede mejorar',
        icon: '🔧',
        items: [
          {
            id: 'test-meh',
            layer1: 'Algo <span class="curiosity-trigger" data-term="test2">mejorable</span>',
            layer2: { test2: 'Explicación' },
            layer3: '**Data:** 456',
            severity: 'neutral',
          },
        ],
      },
      {
        id: 'lo-peor',
        title: 'Lo peor',
        icon: '⚠️',
        items: [
          {
            id: 'test-bad',
            layer1: 'Algo <span class="curiosity-trigger" data-term="test3">malo</span>',
            layer2: { test3: 'Explicación' },
            layer3: '**Data:** 789',
            severity: 'negative',
          },
        ],
      },
    ],
  };

  it('parses valid JSON', () => {
    const result = parseNarrativeResponse(JSON.stringify(validJson));
    expect(result.summary.headline).toBe('Rodada de montaña exigente');
    expect(result.sections).toHaveLength(3);
  });

  it('strips markdown code fences', () => {
    const wrapped = '```json\n' + JSON.stringify(validJson) + '\n```';
    const result = parseNarrativeResponse(wrapped);
    expect(result.summary.headline).toBe('Rodada de montaña exigente');
  });

  it('throws on invalid JSON', () => {
    expect(() => parseNarrativeResponse('not json')).toThrow('Failed to parse');
  });

  it('throws on wrong number of sections', () => {
    const bad = { ...validJson, sections: [validJson.sections[0]] };
    expect(() => parseNarrativeResponse(JSON.stringify(bad))).toThrow('Expected 3 sections');
  });

  it('throws on missing layer2 entry for referenced term', () => {
    const bad = structuredClone(validJson);
    bad.sections[0].items[0].layer2 = {}; // missing "test" entry
    expect(() => parseNarrativeResponse(JSON.stringify(bad))).toThrow(
      'references term "test" but layer2 has no entry',
    );
  });
});

// --- Coach mode tests ---

const activity = {
  sport: 'bike' as const,
  startTime: new Date('2025-11-15T07:30:00'),
  athlete: 'Alexis',
};

describe('generateMock (coach mode)', () => {
  it('returns CoachAnalysis structure with metrics, flags, tooltips', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;

    expect(result.mode).toBe('coach');
    expect(result.summary.headline).toContain('Ciclismo');
    expect(result.summary.quickStats).toContain('TSS');
    expect(result.summary.quickStats).toContain('IF');
    expect(Array.isArray(result.metrics)).toBe(true);
    expect(Array.isArray(result.flags)).toBe(true);
    expect(typeof result.tooltips).toBe('object');
  });

  it('metrics table includes core rows: NP, TSS, IF, VI, Pw:HR, Cadence', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;
    const metricNames = result.metrics.map((m) => m.metric);

    expect(metricNames).toContain('NP');
    expect(metricNames).toContain('TSS');
    expect(metricNames).toContain('IF');
    expect(metricNames).toContain('VI');
    expect(metricNames).toContain('Pw:HR');
    expect(metricNames).toContain('Avg Cadence');
  });

  it('metrics table includes rows for non-null advanced metrics', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;
    const metricNames = result.metrics.map((m) => m.metric);

    expect(metricNames).toContain('Durability Index');
    expect(metricNames).toContain("W'bal Min");
    expect(metricNames).toContain('DFA alpha1 LT1');
    expect(metricNames).toContain('L/R Balance');
    expect(metricNames).toContain('VLamax');
    expect(metricNames).toContain('Carbs burned');
    expect(metricNames).toContain('Alt/Heat correction');
  });

  it('applies correct ratings for Muru ride metrics', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;
    const byMetric = Object.fromEntries(result.metrics.map((m) => [m.metric, m]));

    // VI 1.20 > 1.15 → bad
    expect(byMetric['VI'].rating).toBe('bad');
    // Pw:HR 9.4% (7-10%) → concern
    expect(byMetric['Pw:HR'].rating).toBe('concern');
    // Cadence 78 (<80) → concern
    expect(byMetric['Avg Cadence'].rating).toBe('concern');
    // Durability 72 (70-74) → concern
    expect(byMetric['Durability Index'].rating).toBe('concern');
    // TSS 312 (200-350) → ok
    expect(byMetric['TSS'].rating).toBe('ok');
  });

  it('each metric row has valid rating', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;

    for (const row of result.metrics) {
      expect(row.category).toBeTruthy();
      expect(row.metric).toBeTruthy();
      expect(typeof row.value).toBe('string');
      expect(['good', 'ok', 'concern', 'bad']).toContain(row.rating);
    }
  });

  it('flags are sorted: red first, then yellow, then green', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;
    const severityOrder = { red: 0, yellow: 1, green: 2 };

    for (let i = 1; i < result.flags.length; i++) {
      expect(severityOrder[result.flags[i].severity]).toBeGreaterThanOrEqual(
        severityOrder[result.flags[i - 1].severity],
      );
    }
  });

  it('each flag has severity, metric, message', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;

    for (const flag of result.flags) {
      expect(['red', 'yellow', 'green']).toContain(flag.severity);
      expect(flag.metric).toBeTruthy();
      expect(flag.message).toBeTruthy();
    }
  });

  it('tooltips include key abbreviations', () => {
    const result = generateMock(muruMetrics, activity, 'coach') as CoachAnalysis;

    expect(result.tooltips['NP']).toBeTruthy();
    expect(result.tooltips['TSS']).toBeTruthy();
    expect(result.tooltips['VI']).toBeTruthy();
    expect(result.tooltips['Pw:HR']).toBeTruthy();
    expect(result.tooltips['IF']).toBeTruthy();
    expect(Object.keys(result.tooltips).length).toBeGreaterThanOrEqual(5);
  });
});

describe('parseResponse (coach mode)', () => {
  const validCoach: CoachAnalysis = {
    mode: 'coach',
    summary: {
      headline: 'Ciclismo: IF 0.91, NP 237W',
      sport: 'Ciclismo',
      date: '15 de noviembre de 2025',
      quickStats: '97km | 4h06m | 237W NP | TSS 312',
    },
    metrics: [
      { category: 'Power', metric: 'VI', value: '1.20', rating: 'bad', note: 'NP 237W / Avg 198W' },
    ],
    flags: [
      { severity: 'red', metric: 'VI', message: 'VI 1.20 — esfuerzo muy variable' },
    ],
    tooltips: { 'VI': 'NP/AvgPower. <1.05 constante, >1.15 muy variable.' },
  };

  it('parses valid coach JSON', () => {
    const result = parseResponse(JSON.stringify(validCoach), 'coach') as CoachAnalysis;
    expect(result.mode).toBe('coach');
    expect(result.metrics).toHaveLength(1);
    expect(result.flags).toHaveLength(1);
    expect(result.flags[0].severity).toBe('red');
    expect(result.tooltips['VI']).toBeTruthy();
  });

  it('throws on empty metrics array', () => {
    const bad = { ...validCoach, metrics: [] };
    expect(() => parseResponse(JSON.stringify(bad), 'coach')).toThrow('at least one metric row');
  });

  it('throws on empty flags array', () => {
    const bad = { ...validCoach, flags: [] };
    expect(() => parseResponse(JSON.stringify(bad), 'coach')).toThrow('at least one flag');
  });

  it('throws on invalid rating', () => {
    const bad = structuredClone(validCoach);
    (bad.metrics[0] as any).rating = 'terrible';
    expect(() => parseResponse(JSON.stringify(bad), 'coach')).toThrow('Invalid rating');
  });

  it('throws on invalid severity', () => {
    const bad = structuredClone(validCoach);
    (bad.flags[0] as any).severity = 'orange';
    expect(() => parseResponse(JSON.stringify(bad), 'coach')).toThrow('Invalid severity');
  });

  it('throws on missing tooltips object', () => {
    const bad = { ...validCoach, tooltips: null };
    expect(() => parseResponse(JSON.stringify(bad), 'coach')).toThrow('tooltips object');
  });
});
