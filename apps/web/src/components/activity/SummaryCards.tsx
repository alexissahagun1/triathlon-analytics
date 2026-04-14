'use client';

import { motion } from 'framer-motion';
import MetricCard from '@/components/shared/MetricCard';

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
}

function fmt(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${m}m`;
}

export default function SummaryCards({ metrics }: SummaryCardsProps) {
  const m = metrics;

  const items = [
    {
      label: 'Distancia', value: m.distanceKm.toFixed(1), unit: 'km',
      layer2: 'Distancia total por GPS.',
      layer3: `${m.distanceKm.toFixed(2)} km | ${(m.distanceKm * 0.621371).toFixed(1)} mi`,
    },
    {
      label: 'Tiempo', value: fmt(m.durationSecs),
      layer2: 'Tiempo total en movimiento.',
      layer3: `${m.durationSecs}s`,
    },
    {
      label: 'NP', value: String(m.normalizedPower), unit: 'W', accent: true,
      layer2: `Potencia normalizada: el coste metabolico real. Mayor que tu media (${m.avgPower}W) porque los picos cuestan mas.`,
      layer3: `NP ${m.normalizedPower}W | Avg ${m.avgPower}W | Max ${m.maxPower}W | IF ${m.intensityFactor.toFixed(3)} | VI ${m.variabilityIndex.toFixed(3)}`,
    },
    {
      label: 'FC', value: String(m.avgHR), unit: 'bpm',
      layer2: `FC media ${m.avgHR} bpm, maximo ${m.maxHR} bpm.`,
      layer3: `Avg ${m.avgHR} | Max ${m.maxHR}`,
    },
    {
      label: 'Desnivel', value: m.elevGain.toLocaleString(), unit: 'm+',
      layer2: 'Metros de ascenso acumulado.',
    },
    {
      label: 'TSS', value: String(Math.round(m.tss)),
      severity: (m.tss > 300 ? 'danger' : m.tss > 200 ? 'warning' : 'positive') as 'danger' | 'warning' | 'positive',
      layer2: `Estres de entrenamiento: ${Math.round(m.tss)}. IF ${m.intensityFactor.toFixed(2)} = ${Math.round(m.intensityFactor * 100)}% de tu FTP.`,
      layer3: `TSS ${m.tss.toFixed(1)} | IF ${m.intensityFactor.toFixed(3)}`,
    },
  ];

  return (
    <div>
      {/* Headline stat bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center gap-3 text-[13px] font-data text-text-2 mb-6"
      >
        <span className="text-text-1 font-semibold">{m.distanceKm.toFixed(0)}km</span>
        <span className="text-text-4">/</span>
        <span>{fmt(m.durationSecs)}</span>
        <span className="text-text-4">/</span>
        <span className="text-accent font-semibold">{m.normalizedPower}W</span>
        <span className="text-text-4">/</span>
        <span>{m.elevGain.toLocaleString()}m+</span>
      </motion.div>

      {/* Metrics grid — asymmetric, not uniform cards */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-x-6 gap-y-5">
        {items.map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.3 }}
          >
            <MetricCard {...item} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
