import type { ActivityMetrics, Sport } from '@triathlon/engine';

export function buildUserPrompt(
  metrics: ActivityMetrics,
  activity: { sport: Sport; startTime: Date; athlete: string },
): string {
  const date = activity.startTime.toLocaleDateString('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const hours = Math.floor(metrics.durationSecs / 3600);
  const mins = Math.floor((metrics.durationSecs % 3600) / 60);
  const duration = hours > 0 ? `${hours}h${String(mins).padStart(2, '0')}m` : `${mins}min`;

  const lines: string[] = [
    `## Actividad de ${activity.athlete}`,
    `- Deporte: ${activity.sport}`,
    `- Fecha: ${date}`,
    `- Duración: ${duration}`,
    '',
    '## Métricas básicas',
    `- Distancia: ${metrics.distanceKm.toFixed(1)} km`,
    `- Velocidad promedio: ${metrics.avgSpeed.toFixed(1)} km/h | Máxima: ${metrics.maxSpeed.toFixed(1)} km/h`,
    `- Potencia promedio: ${metrics.avgPower}W | NP: ${metrics.normalizedPower}W | Máxima: ${metrics.maxPower}W`,
    `- TSS: ${metrics.tss.toFixed(0)} | IF: ${metrics.intensityFactor.toFixed(2)} | VI: ${metrics.variabilityIndex.toFixed(2)}`,
    `- FC promedio: ${metrics.avgHR} bpm | FC máxima: ${metrics.maxHR} bpm`,
    `- Cadencia promedio: ${metrics.avgCadence} rpm`,
    `- Temperatura promedio: ${metrics.avgTemp.toFixed(1)}°C`,
    `- Desnivel positivo: ${metrics.elevGain.toFixed(0)}m | Negativo: ${metrics.elevLoss.toFixed(0)}m`,
    `- Altitud mín: ${metrics.minAlt.toFixed(0)}m | Máx: ${metrics.maxAlt.toFixed(0)}m`,
    `- Tiempo pedaleando: ${formatSecs(metrics.timePedalingSecs)} | Coasting: ${formatSecs(metrics.timeCoastingSecs)}`,
    '',
    '## Best Efforts (potencia)',
    ...Object.entries(metrics.bestEfforts).map(
      ([dur, watts]) => `- ${dur}: ${watts}W`,
    ),
    '',
    '## Zonas de potencia',
    ...metrics.powerZones.map(
      (z) => `- Z${z.zone} (${z.label}): ${z.percent.toFixed(1)}% (${formatSecs(z.seconds)})`,
    ),
    '',
    '## Zonas de FC',
    ...metrics.hrZones.map(
      (z) => `- Z${z.zone} (${z.label}): ${z.percent.toFixed(1)}% (${formatSecs(z.seconds)})`,
    ),
    '',
    '## Desacoplamiento Pw:HR',
    `- EF primera mitad: ${metrics.decoupling.firstHalfEF.toFixed(3)}`,
    `- EF segunda mitad: ${metrics.decoupling.secondHalfEF.toFixed(3)}`,
    `- Desacoplamiento: ${metrics.decoupling.decouplingPercent.toFixed(1)}%`,
  ];

  if (metrics.lapMetrics.length > 0) {
    lines.push('', '## Vueltas / Segmentos');
    for (const lap of metrics.lapMetrics) {
      lines.push(
        `- ${lap.name}: ${formatSecs(lap.durationSecs)} | ${lap.distanceKm.toFixed(1)}km | ${lap.avgPower}W | ${lap.avgHR}bpm | ${lap.avgCadence}rpm | +${lap.elevGain.toFixed(0)}m`,
      );
    }
  }

  if (metrics.durability) {
    const d = metrics.durability;
    lines.push(
      '',
      '## Durabilidad',
      `- Índice de durabilidad: ${d.durabilityIndex.toFixed(1)}/100`,
      '- Degradación MMP:',
      ...Object.entries(d.decayPercent).map(
        ([dur, pct]) => `  - ${dur}: ${pct.toFixed(1)}% (1er tercio: ${d.firstThirdMMP[dur]}W → último: ${d.lastThirdMMP[dur]}W)`,
      ),
    );
  }

  if (metrics.wBal) {
    const w = metrics.wBal;
    lines.push(
      '',
      "## W'bal",
      `- W'bal mínimo: ${w.minWBal.toFixed(0)} J`,
      `- Tiempo por debajo del 25%: ${formatSecs(w.timeBelow25Pct)}`,
    );
  }

  if (metrics.dfaAlpha1) {
    const dfa = metrics.dfaAlpha1;
    lines.push(
      '',
      '## DFA Alpha1',
      `- Umbral aeróbico estimado (alpha1=0.75): ${dfa.aerobicThresholdHR ? dfa.aerobicThresholdHR + ' bpm' : 'No detectado'}`,
      `- Umbral anaeróbico estimado (alpha1=0.50): ${dfa.anaerobicThresholdHR ? dfa.anaerobicThresholdHR + ' bpm' : 'No detectado'}`,
    );
  }

  if (metrics.lrBalanceDynamic) {
    const lr = metrics.lrBalanceDynamic;
    lines.push(
      '',
      '## Balance L/R',
      '- Por intensidad:',
      ...lr.byIntensity.map(
        (z) => `  - ${z.zone}: ${z.leftPercent.toFixed(1)}% L / ${z.rightPercent.toFixed(1)}% R (n=${z.sampleCount})`,
      ),
    );
  }

  if (metrics.metabolicProfile) {
    const m = metrics.metabolicProfile;
    lines.push(
      '',
      '## Perfil Metabólico',
      `- VO2max estimado: ${m.vo2maxEstimate.toFixed(1)} ml/kg/min`,
      `- VLamax: ${m.vlamax.toFixed(2)} mmol/L/s`,
      `- FatMax: ${m.fatMaxWatts}W (${m.fatMaxGramsPerMin.toFixed(1)} g/min)`,
      `- MLSS: ${m.mlssWatts}W`,
      `- Oxidación en FTP: ${m.carbOxidationAtFTP.toFixed(1)} g/min carbs | ${m.fatOxidationAtFTP.toFixed(1)} g/min grasas`,
    );
  }

  if (metrics.glycogenEstimate) {
    const g = metrics.glycogenEstimate;
    lines.push(
      '',
      '## Estimación de Glucógeno',
      `- Carbohidratos totales quemados: ${g.totalCarbGrams.toFixed(0)}g`,
      `- Grasas totales quemadas: ${g.totalFatGrams.toFixed(0)}g`,
      `- Minuto estimado de depleción: ${g.depletionMinute !== null ? g.depletionMinute : 'No alcanzado'}`,
    );
  }

  if (metrics.heatAltitudeCorrection) {
    const h = metrics.heatAltitudeCorrection;
    lines.push(
      '',
      '## Corrección por Altitud/Calor',
      `- Factor altitud: ${h.altitudeCorrectionFactor.toFixed(3)}`,
      `- Factor calor: ${h.heatCorrectionFactor.toFixed(3)}`,
      `- NP corregida: ${h.correctedNP.toFixed(0)}W`,
      `- NP equivalente nivel del mar: ${h.equivalentSeaLevelNP.toFixed(0)}W`,
    );
  }

  if (metrics.brickEffect) {
    const b = metrics.brickEffect;
    lines.push(
      '',
      '## Brick Effect',
      `- Distancia de estabilización: ${b.stabilizationDistanceMeters}m`,
      `- Penalización de ritmo: +${b.runPacePenaltySecsPerKm}s/km`,
      `- Elevación de FC: +${b.hrElevationBpm} bpm`,
    );
  }

  if (metrics.runFormDegradation) {
    const r = metrics.runFormDegradation;
    lines.push(
      '',
      '## Degradación de Forma (Running)',
      `- Form Score: ${r.formScore}/100`,
      `- GCT incremento: ${r.gctIncreasePct.toFixed(1)}%`,
      `- Step length decremento: ${r.stepLengthDecreasePct.toFixed(1)}%`,
      `- Vertical oscillation incremento: ${r.verticalOscillationIncreasePct.toFixed(1)}%`,
      `- Inicio de degradación: ${r.onsetKm !== null ? 'km ' + r.onsetKm : 'No detectado'}`,
    );
  }

  if (metrics.cdaEstimate) {
    const c = metrics.cdaEstimate;
    lines.push(
      '',
      '## CdA Estimado',
      `- CdA promedio: ${c.averageCdA.toFixed(4)}`,
    );
  }

  lines.push(
    '',
    '---',
    'Analiza esta actividad y genera el JSON con las 3 secciones (lo-bueno, lo-mejorable, lo-peor). Recuerda: SOLO JSON válido en la respuesta.',
  );

  return lines.join('\n');
}

function formatSecs(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (h > 0) return `${h}h${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}
