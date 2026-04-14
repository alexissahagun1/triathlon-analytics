import type { ActivityMetrics, Sport } from '@triathlon/engine';
import type { AnalysisResult, CoachAnalysis, CoachFlag, CoachMetricRow, NarrativeAnalysis, NarrativeItem } from './types.js';

/**
 * Generate a mock analysis WITHOUT calling the Claude API.
 * Supports both athlete and coach modes.
 */
export function generateMock(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
  mode: 'athlete' | 'coach' = 'athlete',
): AnalysisResult {
  if (mode === 'coach') return generateMockCoachAnalysis(metrics, activity);
  return generateMockNarrative(metrics, activity);
}

/**
 * Generate a mock narrative WITHOUT calling the Claude API.
 * Uses template-based logic with actual metric values.
 * Useful for frontend development and testing.
 */
export function generateMockNarrative(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
): NarrativeAnalysis {
  const hours = Math.floor(metrics.durationSecs / 3600);
  const mins = Math.floor((metrics.durationSecs % 3600) / 60);
  const duration = hours > 0 ? `${hours}h${String(mins).padStart(2, '0')}m` : `${mins}min`;

  const sportName = {
    bike: 'Ciclismo',
    run: 'Carrera',
    swim: 'Natación',
    multisport: 'Triatlón',
    other: 'Actividad',
  }[activity.sport];

  const date = activity.startTime.toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const quickStats = [
    `${metrics.distanceKm.toFixed(0)}km`,
    duration,
    `${metrics.normalizedPower}W NP`,
    metrics.elevGain > 100 ? `${metrics.elevGain.toFixed(0)}m+` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const goodItems = buildGoodItems(metrics);
  const improvableItems = buildImprovableItems(metrics);
  const badItems = buildBadItems(metrics);

  return {
    mode: 'athlete' as const,
    summary: {
      headline: buildHeadline(metrics, activity.sport),
      sport: sportName,
      date,
      quickStats,
    },
    sections: [
      {
        id: 'lo-bueno',
        title: 'Lo bueno',
        icon: '💪',
        items: goodItems,
      },
      {
        id: 'lo-mejorable',
        title: 'Lo que se puede mejorar',
        icon: '🔧',
        items: improvableItems,
      },
      {
        id: 'lo-peor',
        title: 'Lo peor',
        icon: '⚠️',
        items: badItems,
      },
    ],
  };
}

function buildHeadline(metrics: ActivityMetrics, sport: Sport): string {
  const intensity = metrics.intensityFactor;
  const tss = metrics.tss;

  if (sport === 'bike') {
    if (tss > 300 && metrics.elevGain > 1500)
      return 'Rodada de montaña épica y exigente';
    if (tss > 300) return 'Sesión larga con buena carga de entrenamiento';
    if (intensity > 0.95) return 'Entrenamiento intenso a nivel de umbral';
    if (intensity > 0.85) return 'Rodada de tempo bien ejecutada';
    if (intensity > 0.75) return 'Salida de endurance a buen ritmo';
    return 'Rodada de recuperación tranquila';
  }
  if (sport === 'run') {
    if (tss > 200) return 'Carrera larga con alta carga';
    if (intensity > 0.95) return 'Sesión de intervalos exigente';
    return 'Carrera a ritmo controlado';
  }
  return 'Sesión de entrenamiento completada';
}

function buildGoodItems(metrics: ActivityMetrics): NarrativeItem[] {
  const items: NarrativeItem[] = [];

  // Pacing / VI
  if (metrics.variabilityIndex < 1.1) {
    items.push({
      id: 'pacing-consistency',
      layer1: `Mantuviste un <span class="curiosity-trigger" data-term="pedaleo-constante">pedaleo muy parejo</span> durante toda la actividad — eso habla de buena disciplina.`,
      layer2: {
        'pedaleo-constante':
          'El índice de variabilidad mide qué tan parejo fue tu esfuerzo. Un valor bajo significa que no hubo picos ni bajones grandes, como manejar en autopista vs. en ciudad con semáforos.',
      },
      layer3: `**Variability Index:** ${metrics.variabilityIndex.toFixed(2)} (NP/AvgPower = ${metrics.normalizedPower}/${metrics.avgPower}). Valores <1.05 indican esfuerzo muy constante. Ref: Coggan & Allen, "Training and Racing with a Power Meter"`,
      severity: 'positive',
      metric: 'variabilityIndex',
    });
  }

  // Decoupling
  if (metrics.decoupling.decouplingPercent < 5) {
    items.push({
      id: 'aerobic-efficiency',
      layer1: `Tu <span class="curiosity-trigger" data-term="motor-aerobico">motor aeróbico</span> se mantuvo estable toda la sesión — señal de buena base de resistencia.`,
      layer2: {
        'motor-aerobico':
          'Tu corazón produjo la misma potencia con el mismo esfuerzo de principio a fin. Es como un carro que mantiene el mismo rendimiento de gasolina durante todo un viaje largo.',
      },
      layer3: `**Pw:HR Decoupling:** ${metrics.decoupling.decouplingPercent.toFixed(1)}% (1a mitad EF: ${metrics.decoupling.firstHalfEF.toFixed(3)}, 2a mitad: ${metrics.decoupling.secondHalfEF.toFixed(3)}). <5% indica excelente eficiencia aeróbica. Ref: Joe Friel, "The Cyclist's Training Bible"`,
      severity: 'positive',
      metric: 'decoupling',
    });
  }

  // Durability
  if (metrics.durability && metrics.durability.durabilityIndex >= 85) {
    items.push({
      id: 'durability-strong',
      layer1: `Tu <span class="curiosity-trigger" data-term="durabilidad">capacidad de aguantar</span> se mantuvo fuerte hasta el final — no perdiste fuerza con el paso de las horas.`,
      layer2: {
        durabilidad:
          'La durabilidad mide cuánta potencia puedes seguir generando conforme pasan las horas. Es como la batería de tu celular: algunos duran todo el día, otros mueren a media tarde.',
      },
      layer3: `**Durability Index:** ${metrics.durability.durabilityIndex.toFixed(1)}/100. ${Object.entries(metrics.durability.decayPercent).map(([d, p]) => `${d}: -${p.toFixed(1)}%`).join(', ')}. Ref: Spragg et al. (2023), Leo et al. (2022)`,
      severity: 'positive',
      metric: 'durability',
    });
  }

  // TSS / Training load
  if (metrics.tss > 150) {
    items.push({
      id: 'training-load',
      layer1: `Acumulaste una <span class="curiosity-trigger" data-term="carga-entrenamiento">buena carga de entrenamiento</span> — esta sesión sí mueve la aguja.`,
      layer2: {
        'carga-entrenamiento':
          'El TSS mide qué tan estresante fue la sesión para tu cuerpo. Piensa en ello como los kilómetros que le metes a un carro: necesitas suficientes para llegar a tu destino, pero no tantos que lo descompongas.',
      },
      layer3: `**TSS:** ${metrics.tss.toFixed(0)} | **IF:** ${metrics.intensityFactor.toFixed(2)}. TSS 150-300 = carga moderada-alta. >300 = sesión muy demandante. Ref: Coggan, "Training and Racing with a Power Meter"`,
      severity: 'positive',
      metric: 'tss',
    });
  }

  // Ensure at least 2 items
  if (items.length < 2) {
    items.push({
      id: 'session-completed',
      layer1: `Completaste la sesión entera y eso ya es un <span class="curiosity-trigger" data-term="consistencia">logro de consistencia</span>.`,
      layer2: {
        consistencia:
          'La consistencia es el factor #1 para mejorar. Cada sesión que completas es un ladrillo más en la pared de tu fitness.',
      },
      layer3: `Duración total: ${Math.floor(metrics.durationSecs / 60)} min. Distancia: ${metrics.distanceKm.toFixed(1)} km.`,
      severity: 'positive',
    });
  }

  return items.slice(0, 4);
}

function buildImprovableItems(metrics: ActivityMetrics): NarrativeItem[] {
  const items: NarrativeItem[] = [];

  // VI too high
  if (metrics.variabilityIndex >= 1.1 && metrics.variabilityIndex < 1.2) {
    items.push({
      id: 'pacing-variable',
      layer1: `Tu esfuerzo fue algo <span class="curiosity-trigger" data-term="irregular">irregular</span> — hubo momentos de mucho gas y otros de descanso. Intenta ser más parejo.`,
      layer2: {
        irregular:
          'El índice de variabilidad dice qué tan constante fue tu esfuerzo. Un poco de variación es normal (semáforos, subidas), pero mucha variación gasta más energía para el mismo resultado.',
      },
      layer3: `**VI:** ${metrics.variabilityIndex.toFixed(2)}. Rango ideal: <1.05 para contrarreloj, <1.10 para ruta con terreno variado. Ref: Coggan & Allen`,
      severity: 'neutral',
      metric: 'variabilityIndex',
    });
  }

  // Moderate decoupling
  if (
    metrics.decoupling.decouplingPercent >= 5 &&
    metrics.decoupling.decouplingPercent < 10
  ) {
    items.push({
      id: 'decoupling-moderate',
      layer1: `Tu <span class="curiosity-trigger" data-term="eficiencia-cardiaca">eficiencia cardíaca</span> bajó un poco en la segunda mitad — nada grave, pero hay margen de mejora.`,
      layer2: {
        'eficiencia-cardiaca':
          'Con el paso del tiempo, tu corazón necesitó latir más rápido para producir la misma potencia. Es normal, pero si pasa mucho, significa que te falta base aeróbica o que empezaste muy fuerte.',
      },
      layer3: `**Decoupling:** ${metrics.decoupling.decouplingPercent.toFixed(1)}%. 1a mitad EF: ${metrics.decoupling.firstHalfEF.toFixed(3)}, 2a mitad: ${metrics.decoupling.secondHalfEF.toFixed(3)}. 5-10% = aceptable pero mejorable. Ref: Joe Friel`,
      severity: 'neutral',
      metric: 'decoupling',
    });
  }

  // Coasting time
  const coastingPct = (metrics.timeCoastingSecs / metrics.durationSecs) * 100;
  if (coastingPct > 15 && coastingPct < 30) {
    items.push({
      id: 'coasting-moderate',
      layer1: `Pasaste ${coastingPct.toFixed(0)}% del tiempo <span class="curiosity-trigger" data-term="sin-pedalear">sin pedalear</span> — podrías aprovechar más esos momentos.`,
      layer2: {
        'sin-pedalear':
          'El tiempo sin pedalear son los momentos en bajadas, semáforos o descansos. Un poco es inevitable, pero mucho reduce la calidad del entrenamiento.',
      },
      layer3: `**Coasting:** ${Math.floor(metrics.timeCoastingSecs / 60)} min de ${Math.floor(metrics.durationSecs / 60)} min totales (${coastingPct.toFixed(1)}%). Ideal para entrenamiento: <15%.`,
      severity: 'neutral',
      metric: 'coasting',
    });
  }

  // Cadence
  if (metrics.avgCadence > 0 && metrics.avgCadence < 80) {
    items.push({
      id: 'cadence-low',
      layer1: `Tu <span class="curiosity-trigger" data-term="cadencia">cadencia</span> promedio fue baja — subir las RPM puede ahorrarte desgaste muscular.`,
      layer2: {
        cadencia:
          'La cadencia son las vueltas por minuto que dan tus piernas. Pedalear más rápido (con menos fuerza por pedalada) es más fácil para tus músculos y más demandante para tu corazón. El balance ideal varía por persona, pero generalmente 85-95 rpm es el sweet spot.',
      },
      layer3: `**Cadencia promedio:** ${metrics.avgCadence} rpm. Rango óptimo para ciclismo de ruta: 85-95 rpm. Cadencia baja (<80) genera más estrés muscular. Ref: Faria et al. (2005)`,
      severity: 'neutral',
      metric: 'cadence',
    });
  }

  // Ensure at least 2
  if (items.length < 2) {
    items.push({
      id: 'general-improvement',
      layer1: `Siempre hay espacio para trabajar en tu <span class="curiosity-trigger" data-term="eficiencia-general">eficiencia general</span> — pequeñas mejoras se acumulan con el tiempo.`,
      layer2: {
        'eficiencia-general':
          'La eficiencia es cuánta potencia produces por cada latido del corazón. Mejorarla significa ir más rápido al mismo esfuerzo, o el mismo ritmo pero sintiéndote más fresco.',
      },
      layer3: `**Efficiency Factor:** NP/AvgHR = ${(metrics.normalizedPower / metrics.avgHR).toFixed(2)}. Monitorear esta métrica a lo largo de semanas indica tendencia de fitness aeróbico.`,
      severity: 'neutral',
    });
  }

  return items.slice(0, 4);
}

function buildBadItems(metrics: ActivityMetrics): NarrativeItem[] {
  const items: NarrativeItem[] = [];

  // High decoupling
  if (metrics.decoupling.decouplingPercent >= 10) {
    items.push({
      id: 'decoupling-high',
      layer1: `Tu <span class="curiosity-trigger" data-term="motor-aerobico">motor aeróbico</span> se cansó en la segunda mitad — perdiste ${metrics.decoupling.decouplingPercent.toFixed(1)}% de eficiencia.`,
      layer2: {
        'motor-aerobico':
          'Tu corazón tuvo que bombear más fuerte para producir la misma potencia. Es como un carro que empieza a gastar más gasolina por kilómetro conforme avanza el viaje.',
      },
      layer3: `**Pw:HR Decoupling:** ${metrics.decoupling.decouplingPercent.toFixed(1)}%. EF 1a mitad: ${metrics.decoupling.firstHalfEF.toFixed(3)}, 2a mitad: ${metrics.decoupling.secondHalfEF.toFixed(3)}. >10% = base aeróbica insuficiente o intensidad excesiva. Ref: Joe Friel, "The Cyclist's Training Bible"`,
      severity: 'negative',
      metric: 'decoupling',
    });
  }

  // Very high VI
  if (metrics.variabilityIndex >= 1.2) {
    items.push({
      id: 'pacing-erratic',
      layer1: `Tu esfuerzo fue muy <span class="curiosity-trigger" data-term="errático">errático</span> — muchos picos y valles que te costaron energía extra.`,
      layer2: {
        errático:
          'Imagina manejar en la ciudad frenando y acelerando vs. en autopista a velocidad constante. Gastas mucha más gasolina con los frenones. Lo mismo pasa con tu energía cuando pedaleas de forma variable.',
      },
      layer3: `**VI:** ${metrics.variabilityIndex.toFixed(2)} (NP ${metrics.normalizedPower}W vs Avg ${metrics.avgPower}W). VI >1.15 indica esfuerzo muy variable. El costo metabólico extra de la variabilidad es significativo. Ref: Coggan & Allen`,
      severity: 'negative',
      metric: 'variabilityIndex',
    });
  }

  // Low durability
  if (metrics.durability && metrics.durability.durabilityIndex < 75) {
    items.push({
      id: 'durability-poor',
      layer1: `Tu <span class="curiosity-trigger" data-term="resistencia-muscular">resistencia muscular</span> se degradó significativamente — al final ya no tenías la misma fuerza.`,
      layer2: {
        'resistencia-muscular':
          'Es la capacidad de tus músculos de seguir produciendo fuerza hora tras hora. Cuando se degrada mucho, es como un celular que pasa de 80% a 10% en los últimos 20 minutos.',
      },
      layer3: `**Durability Index:** ${metrics.durability.durabilityIndex.toFixed(1)}/100. ${Object.entries(metrics.durability.decayPercent).map(([d, p]) => `${d}: -${p.toFixed(1)}%`).join(', ')}. <75 indica degradación significativa. Ref: Spragg et al. (2023)`,
      severity: 'negative',
      metric: 'durability',
    });
  }

  // Ensure at least 1
  if (items.length === 0) {
    items.push({
      id: 'biggest-opportunity',
      layer1: `No hubo nada grave, pero tu mayor área de oportunidad es la <span class="curiosity-trigger" data-term="progresion">progresión de carga</span> — asegúrate de que cada semana sea un poco más que la anterior.`,
      layer2: {
        progresion:
          'Para mejorar, necesitas un aumento gradual del estrés de entrenamiento (~5-10% por semana). Demasiado rápido = lesión. Demasiado lento = estancamiento.',
      },
      layer3: `**TSS actual:** ${metrics.tss.toFixed(0)}. Para progresión segura, el ratio agudo:crónico (ACWR) debe mantenerse entre 0.8-1.3. Ref: Gabbett (2016)`,
      severity: 'negative',
    });
  }

  return items.slice(0, 3);
}

// --- Coach mode mock ---

type Rating = CoachMetricRow['rating'];

function generateMockCoachAnalysis(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
): CoachAnalysis {
  const hours = Math.floor(metrics.durationSecs / 3600);
  const mins = Math.floor((metrics.durationSecs % 3600) / 60);
  const duration = hours > 0 ? `${hours}h${String(mins).padStart(2, '0')}m` : `${mins}min`;

  const sportName = {
    bike: 'Ciclismo', run: 'Carrera', swim: 'Natación', multisport: 'Triatlón', other: 'Actividad',
  }[activity.sport];

  const date = activity.startTime.toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const quickStats = [
    `${metrics.distanceKm.toFixed(0)}km`,
    duration,
    `${metrics.normalizedPower}W NP`,
    `TSS ${metrics.tss.toFixed(0)}`,
    `IF ${metrics.intensityFactor.toFixed(2)}`,
  ].join(' | ');

  // --- Metrics table ---
  const rows: CoachMetricRow[] = [];

  // Power category
  rows.push({ category: 'Power', metric: 'NP', value: `${metrics.normalizedPower} W`, rating: 'ok', note: `Avg ${metrics.avgPower}W, Max ${metrics.maxPower}W` });
  const tssRating: Rating = metrics.tss > 450 ? 'bad' : metrics.tss > 350 ? 'concern' : metrics.tss > 200 ? 'ok' : 'good';
  rows.push({ category: 'Power', metric: 'TSS', value: `${metrics.tss.toFixed(0)}`, rating: tssRating, note: duration });
  rows.push({ category: 'Power', metric: 'IF', value: metrics.intensityFactor.toFixed(2), rating: 'ok' });
  const viRating: Rating = metrics.variabilityIndex > 1.15 ? 'bad' : metrics.variabilityIndex > 1.10 ? 'concern' : metrics.variabilityIndex > 1.05 ? 'ok' : 'good';
  rows.push({ category: 'Power', metric: 'VI', value: metrics.variabilityIndex.toFixed(2), rating: viRating, note: `NP/Avg = ${metrics.normalizedPower}/${metrics.avgPower}` });

  // HR category
  rows.push({ category: 'HR', metric: 'Avg HR', value: `${metrics.avgHR} bpm`, rating: 'ok' });
  rows.push({ category: 'HR', metric: 'Max HR', value: `${metrics.maxHR} bpm`, rating: 'ok' });
  const dcPct = metrics.decoupling.decouplingPercent;
  const dcRating: Rating = dcPct > 10 ? 'bad' : dcPct > 7 ? 'concern' : dcPct > 5 ? 'ok' : 'good';
  rows.push({ category: 'HR', metric: 'Pw:HR', value: `${dcPct.toFixed(1)}%`, rating: dcRating, note: `EF 1a: ${metrics.decoupling.firstHalfEF.toFixed(3)}, 2a: ${metrics.decoupling.secondHalfEF.toFixed(3)}` });

  // Cadence
  const cadRating: Rating = (metrics.avgCadence < 75 || metrics.avgCadence > 105) ? 'bad' : (metrics.avgCadence < 80 || metrics.avgCadence > 100) ? 'concern' : (metrics.avgCadence < 85 || metrics.avgCadence > 95) ? 'ok' : 'good';
  rows.push({ category: 'Cadence', metric: 'Avg Cadence', value: `${metrics.avgCadence} rpm`, rating: cadRating });

  // Elevation
  rows.push({ category: 'Elevation', metric: 'Elev Gain', value: `${metrics.elevGain.toFixed(0)} m`, rating: 'ok' });
  rows.push({ category: 'Elevation', metric: 'Alt Range', value: `${metrics.minAlt.toFixed(0)}-${metrics.maxAlt.toFixed(0)} m`, rating: 'ok' });

  // Durability
  if (metrics.durability) {
    const d = metrics.durability;
    const durRating: Rating = d.durabilityIndex < 70 ? 'bad' : d.durabilityIndex < 75 ? 'concern' : d.durabilityIndex < 85 ? 'ok' : 'good';
    rows.push({ category: 'Durability', metric: 'Durability Index', value: `${d.durabilityIndex.toFixed(0)}/100`, rating: durRating, note: Object.entries(d.decayPercent).map(([k, v]) => `${k}: -${v.toFixed(1)}%`).join(', ') });
  }

  // W'bal
  if (metrics.wBal) {
    const w = metrics.wBal;
    const minPct = w.minWBal / 20000; // assume W' ~20kJ
    const wRating: Rating = minPct < 0.10 ? 'bad' : minPct < 0.25 ? 'concern' : minPct < 0.50 ? 'ok' : 'good';
    rows.push({ category: "W'bal", metric: "W'bal Min", value: `${w.minWBal.toFixed(0)} J`, rating: wRating, note: `Time <25%: ${Math.floor(w.timeBelow25Pct / 60)}min` });
  }

  // DFA
  if (metrics.dfaAlpha1) {
    const dfa = metrics.dfaAlpha1;
    rows.push({ category: 'HRV', metric: 'DFA alpha1 LT1', value: dfa.aerobicThresholdHR ? `${dfa.aerobicThresholdHR} bpm` : '—', rating: 'ok' });
    rows.push({ category: 'HRV', metric: 'DFA alpha1 LT2', value: dfa.anaerobicThresholdHR ? `${dfa.anaerobicThresholdHR} bpm` : '—', rating: 'ok' });
  }

  // L/R Balance
  if (metrics.lrBalanceDynamic) {
    const worstZone = metrics.lrBalanceDynamic.byIntensity.reduce(
      (worst, z) => Math.abs(z.leftPercent - 50) > Math.abs(worst.leftPercent - 50) ? z : worst,
    );
    const deviation = Math.abs(worstZone.leftPercent - 50);
    const lrRating: Rating = deviation > 6 ? 'bad' : deviation > 4 ? 'concern' : deviation > 2 ? 'ok' : 'good';
    rows.push({ category: 'Balance', metric: 'L/R Balance', value: `${worstZone.leftPercent.toFixed(1)}/${worstZone.rightPercent.toFixed(1)}`, rating: lrRating, note: `Worst: ${worstZone.zone}` });
  }

  // Metabolic
  if (metrics.metabolicProfile) {
    const m = metrics.metabolicProfile;
    rows.push({ category: 'Metabolic', metric: 'VO2max est.', value: `${m.vo2maxEstimate.toFixed(1)} ml/kg/min`, rating: 'ok' });
    const vlaRating: Rating = m.vlamax > 0.50 ? 'bad' : m.vlamax > 0.40 ? 'concern' : m.vlamax > 0.30 ? 'ok' : 'good';
    rows.push({ category: 'Metabolic', metric: 'VLamax', value: m.vlamax.toFixed(2), rating: vlaRating });
    rows.push({ category: 'Metabolic', metric: 'FatMax', value: `${m.fatMaxWatts}W (${m.fatMaxGramsPerMin.toFixed(1)} g/min)`, rating: 'ok' });
    rows.push({ category: 'Metabolic', metric: 'MLSS', value: `${m.mlssWatts} W`, rating: 'ok' });
  }

  // Glycogen
  if (metrics.glycogenEstimate) {
    const g = metrics.glycogenEstimate;
    const gRating: Rating = g.depletionMinute !== null && g.depletionMinute < metrics.durationSecs / 60 ? 'bad' : 'ok';
    rows.push({ category: 'Fuel', metric: 'Carbs burned', value: `${g.totalCarbGrams.toFixed(0)}g`, rating: gRating, note: g.depletionMinute !== null ? `Depletion: min ${g.depletionMinute}` : undefined });
    rows.push({ category: 'Fuel', metric: 'Fat burned', value: `${g.totalFatGrams.toFixed(0)}g`, rating: 'ok' });
  }

  // Environment
  if (metrics.heatAltitudeCorrection) {
    const h = metrics.heatAltitudeCorrection;
    const corrPct = (1 - h.altitudeCorrectionFactor * h.heatCorrectionFactor) * 100;
    const envRating: Rating = corrPct > 10 ? 'concern' : 'ok';
    rows.push({ category: 'Environment', metric: 'Alt/Heat correction', value: `${corrPct.toFixed(1)}%`, rating: envRating, note: `NP sea level: ${h.equivalentSeaLevelNP.toFixed(0)}W` });
  }

  // --- Flags (alerts) ---
  const flags: CoachFlag[] = [];

  // Only flag noteworthy items (concern/bad metrics)
  if (viRating === 'bad') {
    flags.push({ severity: 'red', metric: 'VI', message: `VI ${metrics.variabilityIndex.toFixed(2)} — esfuerzo muy variable, NP/Avg gap de ${metrics.normalizedPower - metrics.avgPower}W` });
  } else if (viRating === 'concern') {
    flags.push({ severity: 'yellow', metric: 'VI', message: `VI ${metrics.variabilityIndex.toFixed(2)} — variabilidad moderada` });
  }

  if (dcRating === 'bad') {
    flags.push({ severity: 'red', metric: 'Pw:HR', message: `Pw:HR ${dcPct.toFixed(1)}% — base aeróbica insuficiente o pacing excesivo` });
  } else if (dcRating === 'concern') {
    flags.push({ severity: 'yellow', metric: 'Pw:HR', message: `Pw:HR ${dcPct.toFixed(1)}% — drift moderado, monitorear en próximas sesiones` });
  } else if (dcRating === 'ok') {
    flags.push({ severity: 'yellow', metric: 'Pw:HR', message: `Pw:HR ${dcPct.toFixed(1)}% — aceptable, margen de mejora en base aeróbica` });
  } else {
    flags.push({ severity: 'green', metric: 'Pw:HR', message: `Pw:HR ${dcPct.toFixed(1)}% — excelente eficiencia aeróbica` });
  }

  if (metrics.durability) {
    const d = metrics.durability;
    if (d.durabilityIndex < 70) {
      flags.push({ severity: 'red', metric: 'Durability', message: `Durability ${d.durabilityIndex.toFixed(0)}/100 — degradación severa de MMP` });
    } else if (d.durabilityIndex < 85) {
      flags.push({ severity: 'yellow', metric: 'Durability', message: `Durability ${d.durabilityIndex.toFixed(0)}/100 — ${Object.entries(d.decayPercent).map(([k, v]) => `${k}: -${v.toFixed(1)}%`).join(', ')}` });
    } else {
      flags.push({ severity: 'green', metric: 'Durability', message: `Durability ${d.durabilityIndex.toFixed(0)}/100 — buena resistencia a fatiga` });
    }
  }

  if (cadRating === 'bad' || cadRating === 'concern') {
    flags.push({ severity: cadRating === 'bad' ? 'red' : 'yellow', metric: 'Cadence', message: `Cadencia ${metrics.avgCadence} rpm — fuera del rango óptimo` });
  }

  if (tssRating === 'bad' || tssRating === 'concern') {
    flags.push({ severity: 'red', metric: 'TSS', message: `TSS ${metrics.tss.toFixed(0)} — carga muy alta, requiere recovery extendido` });
  } else if (tssRating === 'ok') {
    flags.push({ severity: 'yellow', metric: 'TSS', message: `TSS ${metrics.tss.toFixed(0)} — carga moderada-alta` });
  } else {
    flags.push({ severity: 'green', metric: 'TSS', message: `TSS ${metrics.tss.toFixed(0)} — sesión manejable` });
  }

  if (metrics.glycogenEstimate?.depletionMinute !== null && metrics.glycogenEstimate!.depletionMinute! < metrics.durationSecs / 60) {
    flags.push({ severity: 'red', metric: 'Glycogen', message: `Depleción estimada min ${metrics.glycogenEstimate!.depletionMinute} — antes de finalizar sesión` });
  }

  // Sort: red first, then yellow, then green
  const severityOrder: Record<string, number> = { red: 0, yellow: 1, green: 2 };
  flags.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  // --- Tooltips ---
  const tooltips: Record<string, string> = {
    'NP': 'Normalized Power — costo metabólico real de la sesión.',
    'TSS': 'Training Stress Score — carga total. <150 fácil, 150-300 moderado, >300 fuerte.',
    'IF': 'Intensity Factor — NP/FTP. <0.75 recovery, 0.85-0.95 tempo, >0.95 threshold.',
    'VI': 'Variability Index — NP/AvgPower. <1.05 constante, >1.15 muy variable.',
    'Pw:HR': 'Compara EF primera mitad vs segunda. <5% = good.',
    'EF': 'Efficiency Factor — NP/AvgHR. Sube con fitness aeróbico.',
    'Durability Index': 'MMP decay 1er vs 3er tercio. >=85 good, <70 bad. Ref: Spragg/Leo.',
    "W'bal": 'Balance de W\' — energía anaeróbica restante. Ref: Skiba.',
    'DFA alpha1': 'alpha1=0.75 → LT1, alpha1=0.50 → LT2. Ref: Plews/Rogers.',
    'VLamax': 'Tasa máxima de producción de lactato. <0.30 endurance, >0.45 glycolytic.',
    'FatMax': 'Potencia de máxima oxidación de grasas.',
    'MLSS': 'Maximal Lactate Steady State — techo de potencia sostenible.',
    'ACWR': 'Acute:Chronic Workload Ratio. 0.8-1.3 safe, >1.5 high risk.',
    'CdA': 'Coeficiente de arrastre aerodinámico.',
  };

  return {
    mode: 'coach',
    summary: {
      headline: `${sportName}: IF ${metrics.intensityFactor.toFixed(2)}, NP ${metrics.normalizedPower}W, Pw:HR ${dcPct.toFixed(1)}%, durability ${metrics.durability?.durabilityIndex.toFixed(0) ?? '—'}/100`,
      sport: sportName,
      date,
      quickStats,
    },
    metrics: rows,
    flags,
    tooltips,
  };
}
