'use client';

import { motion } from 'framer-motion';
import MetricCard from '@/components/shared/MetricCard';
import { useMode } from '@/lib/hooks/useMode';

interface SummaryCardsProps {
  metrics: {
    distanceKm: number;
    durationSecs: number;
    normalizedPower: number;
    avgHR: number;
    elevGain: number;
    tss: number;
    avgPower: number;
    intensityFactor: number;
    variabilityIndex: number;
    avgCadence: number;
    avgSpeed: number;
    maxPower: number;
    maxHR: number;
  };
  sport: string;
}

function formatDuration(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}h${m.toString().padStart(2, '0')}m` : `${m}m`;
}

export default function SummaryCards({ metrics, sport }: SummaryCardsProps) {
  const { mode } = useMode();

  const cards = [
    {
      label: 'Distancia',
      value: metrics.distanceKm.toFixed(1),
      unit: 'km',
      layer2: 'La distancia total recorrida durante la actividad, medida por GPS.',
      layer3: `${metrics.distanceKm.toFixed(2)} km | ${(metrics.distanceKm * 0.621371).toFixed(1)} mi`,
    },
    {
      label: 'Duracion',
      value: formatDuration(metrics.durationSecs),
      unit: '',
      layer2: 'Tiempo total en movimiento desde el inicio hasta el final de la actividad.',
      layer3: `${metrics.durationSecs}s total`,
    },
    {
      label: mode === 'coach' ? 'NP' : 'Potencia',
      value: metrics.normalizedPower,
      unit: 'W',
      layer2: `La potencia normalizada (${metrics.normalizedPower}W) refleja el coste metabólico real de tu esfuerzo. Es mayor que tu media (${metrics.avgPower}W) porque los picos de potencia cuestan más energía que pedalear constante.`,
      layer3: `NP: ${metrics.normalizedPower}W | Avg: ${metrics.avgPower}W | Max: ${metrics.maxPower}W | IF: ${metrics.intensityFactor.toFixed(3)} | VI: ${metrics.variabilityIndex.toFixed(3)}`,
      color: 'text-accent',
    },
    {
      label: 'FC media',
      value: metrics.avgHR,
      unit: 'bpm',
      layer2: `Tu frecuencia cardíaca media fue ${metrics.avgHR} bpm. El máximo durante la actividad fue ${metrics.maxHR} bpm.`,
      layer3: `Avg: ${metrics.avgHR} bpm | Max: ${metrics.maxHR} bpm`,
    },
    {
      label: 'Desnivel+',
      value: metrics.elevGain.toLocaleString(),
      unit: 'm',
      layer2: 'Metros totales de ascenso acumulado durante la actividad.',
      layer3: `Gain: ${metrics.elevGain}m | Loss: ${metrics.elevGain}m`,
    },
    {
      label: 'TSS',
      value: Math.round(metrics.tss),
      unit: '',
      layer2: `El Training Stress Score (${Math.round(metrics.tss)}) mide cuánto estrés acumuló tu cuerpo. Un TSS de 150 equivale a 1 hora a tu umbral. Tu IF de ${metrics.intensityFactor.toFixed(2)} dice que trabajaste al ${Math.round(metrics.intensityFactor * 100)}% de tu FTP.`,
      layer3: `TSS: ${metrics.tss.toFixed(1)} | IF: ${metrics.intensityFactor.toFixed(3)} | NP/FTP ratio`,
      color: metrics.tss > 300 ? 'text-negative' : metrics.tss > 200 ? 'text-warning' : 'text-positive',
    },
  ];

  return (
    <div className="space-y-3">
      {/* Quick stats bar */}
      <motion.div
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-secondary"
      >
        <span className="font-semibold text-text-primary">{metrics.distanceKm.toFixed(0)}km</span>
        <span className="text-text-muted">|</span>
        <span>{formatDuration(metrics.durationSecs)}</span>
        <span className="text-text-muted">|</span>
        <span className="text-accent font-medium">{metrics.normalizedPower}W NP</span>
        <span className="text-text-muted">|</span>
        <span>{metrics.elevGain.toLocaleString()}m+</span>
      </motion.div>

      {/* Cards grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <MetricCard {...card} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
