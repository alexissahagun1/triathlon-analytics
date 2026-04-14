// Mock data for development — used when API returns empty or for demos

export const mockActivity = {
  id: 'demo-1',
  sport: 'bike',
  startTime: '2026-04-12T07:30:00Z',
  durationSecs: 14760,
  distanceKm: 97.2,
  sourceFilename: 'morning_ride.fit',
  deviceName: 'Garmin Edge 540',
  athlete: { name: 'Alexis', weightKg: 72, ftp: 270 },
  metrics: {
    durationSecs: 14760,
    distanceKm: 97.2,
    avgSpeed: 23.7,
    maxSpeed: 58.2,
    avgPower: 212,
    normalizedPower: 237,
    maxPower: 842,
    tss: 285,
    intensityFactor: 0.878,
    variabilityIndex: 1.118,
    avgHR: 148,
    maxHR: 178,
    avgCadence: 88,
    avgTemp: 22,
    elevGain: 1713,
    elevLoss: 1698,
    minAlt: 312,
    maxAlt: 1847,
    timePedalingSecs: 12400,
    timeCoastingSecs: 2360,
    bestEfforts: {
      '5s': 842, '10s': 780, '30s': 620, '1min': 485,
      '5min': 320, '10min': 295, '20min': 272, '30min': 260,
      '60min': 245, '90min': 235,
    },
    powerZones: [
      { zone: 1, label: 'Recovery', seconds: 2100, percent: 14.2 },
      { zone: 2, label: 'Endurance', seconds: 5900, percent: 40.0 },
      { zone: 3, label: 'Tempo', seconds: 2800, percent: 19.0 },
      { zone: 4, label: 'Threshold', seconds: 2200, percent: 14.9 },
      { zone: 5, label: 'VO2max', seconds: 1100, percent: 7.5 },
      { zone: 6, label: 'Anaerobic', seconds: 500, percent: 3.4 },
      { zone: 7, label: 'Neuromuscular', seconds: 160, percent: 1.1 },
    ],
    hrZones: [
      { zone: 1, label: 'Recovery', seconds: 1800, percent: 12.2 },
      { zone: 2, label: 'Aerobic', seconds: 4200, percent: 28.5 },
      { zone: 3, label: 'Tempo', seconds: 5100, percent: 34.6 },
      { zone: 4, label: 'Threshold', seconds: 2800, percent: 19.0 },
      { zone: 5, label: 'Anaerobic', seconds: 860, percent: 5.8 },
    ],
    lapMetrics: [
      { name: 'Lap 1', durationSecs: 2460, distanceKm: 16.2, avgPower: 198, avgHR: 138, avgCadence: 86, avgSpeed: 23.7, elevGain: 280, startAlt: 312, endAlt: 592 },
      { name: 'Lap 2', durationSecs: 3120, distanceKm: 19.8, avgPower: 245, avgHR: 155, avgCadence: 82, avgSpeed: 22.8, elevGain: 520, startAlt: 592, endAlt: 1112 },
      { name: 'Lap 3', durationSecs: 2700, distanceKm: 18.4, avgPower: 228, avgHR: 152, avgCadence: 90, avgSpeed: 24.5, elevGain: 380, startAlt: 1112, endAlt: 1492 },
      { name: 'Lap 4', durationSecs: 3480, distanceKm: 22.8, avgPower: 205, avgHR: 145, avgCadence: 91, avgSpeed: 23.6, elevGain: 355, startAlt: 1492, endAlt: 1847 },
      { name: 'Lap 5', durationSecs: 3000, distanceKm: 20.0, avgPower: 195, avgHR: 142, avgCadence: 89, avgSpeed: 24.0, elevGain: 178, startAlt: 1847, endAlt: 325 },
    ],
    decoupling: { firstHalfEF: 1.61, secondHalfEF: 1.48, decouplingPercent: 8.1 },
    durability: {
      firstThirdMMP: { '1min': 510, '5min': 335, '20min': 280 },
      lastThirdMMP: { '1min': 460, '5min': 298, '20min': 258 },
      decayPercent: { '1min': -9.8, '5min': -11.0, '20min': -7.9 },
      durabilityIndex: 72,
    },
    wBal: {
      timeSeries: Array.from({ length: 100 }, (_, i) => ({
        secs: i * 148,
        wBal: Math.max(2000, 20000 - Math.sin(i / 8) * 12000 - i * 80 + Math.random() * 3000),
      })),
      minWBal: 2100,
      timeBelow25Pct: 420,
    },
    lrBalanceDynamic: {
      timeSeries: Array.from({ length: 50 }, (_, i) => ({
        secs: i * 295,
        leftPercent: 49.2 + Math.sin(i / 5) * 2.5 + (Math.random() - 0.5),
        rightPercent: 50.8 - Math.sin(i / 5) * 2.5 - (Math.random() - 0.5),
      })),
      byIntensity: [
        { zone: 'Z1-Z2', leftPercent: 48.8, rightPercent: 51.2, sampleCount: 5400 },
        { zone: 'Z3', leftPercent: 49.5, rightPercent: 50.5, sampleCount: 2800 },
        { zone: 'Z4', leftPercent: 50.2, rightPercent: 49.8, sampleCount: 2200 },
        { zone: 'Z5+', leftPercent: 51.1, rightPercent: 48.9, sampleCount: 1600 },
      ],
    },
    dfaAlpha1: null,
    metabolicProfile: null,
    glycogenEstimate: null,
    brickEffect: null,
    runFormDegradation: null,
    cdaEstimate: null,
    heatAltitudeCorrection: null,
  },
  samples: generateMockSamples(),
};

function generateMockSamples() {
  const samples = [];
  const totalSecs = 14760;
  // Generate every 10th second for performance (1476 points)
  for (let s = 0; s < totalSecs; s += 10) {
    const progress = s / totalSecs;
    const climbPhase = Math.sin(progress * Math.PI * 2) * 0.5 + 0.5;
    samples.push({
      secs: s,
      km: progress * 97.2,
      watts: Math.round(180 + climbPhase * 100 + (Math.random() - 0.5) * 60),
      hr: Math.round(130 + climbPhase * 40 + progress * 10 + (Math.random() - 0.5) * 8),
      cad: Math.round(82 + (Math.random() - 0.5) * 20),
      kph: Math.round((20 + (1 - climbPhase) * 15 + (Math.random() - 0.5) * 5) * 10) / 10,
      alt: Math.round(312 + climbPhase * 1535),
      lat: 40.4168 + progress * 0.8 * Math.cos(progress * Math.PI * 3),
      lon: -3.7038 + progress * 0.6 * Math.sin(progress * Math.PI * 2),
      slope: Math.round((climbPhase * 12 - 3) * 10) / 10,
      temp: Math.round(18 + climbPhase * -4 + progress * 8),
      lrBalance: Math.round((49 + Math.random() * 3) * 10) / 10,
    });
  }
  return samples;
}

export const mockTeamOverview = {
  athletes: [
    { id: 'a1', name: 'Alexis Moreno', ftp: 270, weightKg: 72, ctl: 82.4, atl: 95.1, tsb: -12.7, injuryRiskLevel: 'moderate' as const, acwr: 1.15, monotony: 1.2, weekSessionsDone: 5, weekSessionsPlanned: 6, redFlags: [], lastActivityDate: '2026-04-12T07:30:00Z', lastActivitySport: 'bike' },
    { id: 'a2', name: 'Carlos Ruiz', ftp: 310, weightKg: 78, ctl: 95.2, atl: 88.3, tsb: 6.9, injuryRiskLevel: 'low' as const, acwr: 0.93, monotony: 0.9, weekSessionsDone: 4, weekSessionsPlanned: 5, redFlags: [], lastActivityDate: '2026-04-11T18:00:00Z', lastActivitySport: 'run' },
    { id: 'a3', name: 'María López', ftp: 220, weightKg: 58, ctl: 71.8, atl: 110.5, tsb: -38.7, injuryRiskLevel: 'very_high' as const, acwr: 1.54, monotony: 1.8, weekSessionsDone: 7, weekSessionsPlanned: 5, redFlags: ['ACWR 1.54', 'TSB -39'], lastActivityDate: '2026-04-12T06:00:00Z', lastActivitySport: 'swim' },
    { id: 'a4', name: 'Diego Fernández', ftp: 255, weightKg: 68, ctl: 65.3, atl: 72.1, tsb: -6.8, injuryRiskLevel: 'low' as const, acwr: 1.1, monotony: 1.1, weekSessionsDone: 3, weekSessionsPlanned: 5, redFlags: [], lastActivityDate: '2026-04-10T16:30:00Z', lastActivitySport: 'bike' },
    { id: 'a5', name: 'Ana Martínez', ftp: 195, weightKg: 55, ctl: 58.7, atl: 65.2, tsb: -6.5, injuryRiskLevel: 'low' as const, acwr: 1.11, monotony: 1.3, weekSessionsDone: 4, weekSessionsPlanned: 5, redFlags: [], lastActivityDate: '2026-04-12T12:00:00Z', lastActivitySport: 'run' },
    { id: 'a6', name: 'Javier Santos', ftp: 290, weightKg: 75, ctl: 88.1, atl: 102.4, tsb: -14.3, injuryRiskLevel: 'high' as const, acwr: 1.32, monotony: 1.6, weekSessionsDone: 6, weekSessionsPlanned: 6, redFlags: ['decoupling 12%'], lastActivityDate: '2026-04-12T07:00:00Z', lastActivitySport: 'bike' },
  ],
  count: 6,
};

export const mockNarrative = {
  loBueno: {
    layer1: 'Completaste una salida larga exigente con buena gestión del esfuerzo. Tu potencia se mantuvo estable durante las subidas clave y el ritmo cardíaco respondió bien.',
    layer2Terms: {
      'potencia normalizada': 'La potencia normalizada (NP) ajusta tu potencia media para reflejar el coste metabólico real. Es como calcular "a qué potencia constante equivaldría este esfuerzo variable". Tu NP fue 237W, mayor que tu media de 212W porque los picos de potencia cuestan más energía.',
      'gestión del esfuerzo': 'El índice de variabilidad (VI) compara tu NP con tu potencia media. Un VI de 1.12 indica un esfuerzo bastante estable — ideal para rendimiento. Por encima de 1.25 sugiere un ritmo muy irregular.',
    },
    layer3: 'NP: 237W | IF: 0.878 | VI: 1.118 | Pw:HR primera mitad: 1.61 W/bpm | Decoupling: 8.1% (< 10% = aeróbicamente sostenible para 4h)',
  },
  loMejorable: {
    layer1: 'El desacoplamiento cardíaco sugiere que hacia el final tu corazón trabajaba más para la misma potencia. Esto es normal en salidas largas, pero podrías mejorar con más trabajo de base aeróbica.',
    layer2Terms: {
      'desacoplamiento cardíaco': 'Mide cómo cambia la relación potencia/FC entre la primera y segunda mitad. Un 8.1% significa que tu corazón latía un 8% más rápido en la segunda mitad para la misma potencia. Menos de 5% = excelente base aeróbica.',
    },
    layer3: 'EF primera mitad: 1.61 | EF segunda mitad: 1.48 | Decoupling: 8.1% | Durability Index: 72/100 | MMP decay 20min: -7.9%',
  },
  loPeor: {
    layer1: 'Tu potencia cayó significativamente en los últimos 30km, especialmente en los repechos. El cuerpo tenía señales de fatiga acumulada que limitaron tu capacidad de empujar.',
    layer2Terms: {
      'fatiga acumulada': 'Tu W\'bal (reserva de energía anaeróbica) bajó a niveles críticos varias veces. Pasaste 7 minutos por debajo del 25% de tu reserva, lo que genera una fatiga profunda que tarda en recuperarse.',
    },
    layer3: 'W\'bal min: 2,100J (10.5% de W\') | Tiempo < 25%: 420s | MMP last third vs first: 1min -9.8%, 5min -11.0% | Last 30km avg power: 195W (-8% vs overall)',
  },
};
