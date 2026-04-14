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

const pColors = ['#6B6865', '#5B8CC7', '#5CB585', '#D4A853', '#C7855B', '#C75B5B', '#8B3A3A'];
const hColors = ['#6B6865', '#5B8CC7', '#5CB585', '#D4A853', '#C75B5B'];

function fmtTime(secs: number): string {
  const m = Math.floor(secs / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h${m % 60}m` : `${m}m`;
}

function ZoneBars({ zones, colors, title }: { zones: Zone[]; colors: string[]; title: string }) {
  const max = Math.max(...zones.map(z => z.percent));

  return (
    <div>
      <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-3">{title}</span>
      <div className="space-y-1">
        {zones.map((z, i) => (
          <div key={z.zone} className="flex items-center gap-2 h-5">
            <span className="w-4 text-[9px] font-data text-text-4 text-right">{z.zone}</span>
            <div className="flex-1 h-3 relative bg-surface-1 rounded-sm overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(z.percent / max) * 100}%` }}
                transition={{ delay: i * 0.04, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
                className="h-full rounded-sm"
                style={{ backgroundColor: colors[i] || colors[colors.length - 1] }}
              />
            </div>
            <span className="w-10 text-[9px] font-data text-text-3 text-right">{z.percent.toFixed(1)}%</span>
            <span className="w-10 text-[9px] font-data text-text-4 text-right">{fmtTime(z.seconds)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ZoneDistribution({ powerZones, hrZones }: ZoneDistributionProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
      <ZoneBars zones={powerZones} colors={pColors} title="Potencia" />
      <ZoneBars zones={hrZones} colors={hColors} title="Frecuencia cardiaca" />
    </div>
  );
}
