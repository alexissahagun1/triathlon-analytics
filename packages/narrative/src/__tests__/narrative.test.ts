import { describe, expect, it } from 'vitest';
import type { ActivityMetrics } from '@triathlon/engine';
import { generateMockNarrative } from '../mock.js';
import { parseNarrativeResponse } from '../format.js';
import type { NarrativeAnalysis } from '../types.js';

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
