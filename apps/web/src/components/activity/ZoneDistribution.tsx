'use client';

import { motion } from 'framer-motion';

interface Zone {
  zone: number;
  label: string;
  seconds: number;
  percent: number;
}

interface ZoneDistributionProps {
  powerZones: Zone[];
  hrZones: Zone[];
}

const powerColors = ['#94A3B8', '#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#DC2626', '#991B1B'];
const hrColors = ['#94A3B8', '#3B82F6', '#22C55E', '#F59E0B', '#EF4444'];

function formatTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (h > 0) return `${h}h${m}m`;
  return `${m}m`;
}

function ZoneBar({ zones, colors, title }: { zones: Zone[]; colors: string[]; title: string }) {
  const maxPercent = Math.max(...zones.map(z => z.percent));

  return (
    <div>
      <h3 className="text-sm font-medium text-text-secondary mb-3">{title}</h3>
      <div className="space-y-1.5">
        {zones.map((zone, i) => (
          <div key={zone.zone} className="flex items-center gap-2">
            <span className="text-[10px] text-text-muted w-6 text-right font-mono">Z{zone.zone}</span>
            <div className="flex-1 h-5 relative">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(zone.percent / maxPercent) * 100}%` }}
                transition={{ delay: i * 0.05, duration: 0.4 }}
                className="h-full rounded-sm"
                style={{ backgroundColor: colors[i] || colors[colors.length - 1] }}
              />
            </div>
            <span className="text-[10px] text-text-muted w-12 text-right font-mono">
              {zone.percent.toFixed(1)}%
            </span>
            <span className="text-[10px] text-text-muted w-12 text-right font-mono">
              {formatTime(zone.seconds)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ZoneDistribution({ powerZones, hrZones }: ZoneDistributionProps) {
  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4">
      <h2 className="text-sm font-semibold text-text-primary mb-4">Zonas</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <ZoneBar zones={powerZones} colors={powerColors} title="Potencia" />
        <ZoneBar zones={hrZones} colors={hrColors} title="Frecuencia cardiaca" />
      </div>
    </div>
  );
}
