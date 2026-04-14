'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  layer2?: string;
  layer3?: string;
  accent?: boolean;
  severity?: 'positive' | 'warning' | 'danger' | 'neutral';
}

export default function MetricCard({ label, value, unit, layer2, layer3, accent, severity = 'neutral' }: MetricCardProps) {
  const { mode } = useMode();
  const [depth, setDepth] = useState(0);

  const severityColor = {
    positive: 'text-positive',
    warning: 'text-warning',
    danger: 'text-danger',
    neutral: accent ? 'text-accent' : 'text-text-1',
  }[severity];

  const canExpand = mode === 'athlete' && (layer2 || layer3);

  return (
    <div
      className={`group ${canExpand ? 'cursor-pointer' : ''}`}
      onClick={() => {
        if (!canExpand) return;
        setDepth(d => (d + 1) % (layer3 ? 3 : 2));
      }}
    >
      {/* Label */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-[10px] tracking-[0.1em] uppercase font-medium text-text-3">
          {label}
        </span>
        {canExpand && (
          <span className="w-3 h-3 rounded-full border border-border-2 flex items-center justify-center text-[7px] text-text-4 opacity-0 group-hover:opacity-100 transition-opacity">
            ?
          </span>
        )}
      </div>

      {/* Value */}
      <div className="flex items-baseline gap-1">
        <span className={`text-xl font-semibold font-data tracking-tight ${severityColor}`}>
          {value}
        </span>
        {unit && (
          <span className="text-[10px] font-medium text-text-3 tracking-wide uppercase">{unit}</span>
        )}
      </div>

      {/* Layer 2 — friendly explanation */}
      <AnimatePresence>
        {depth >= 1 && layer2 && (
          <motion.p
            initial={{ height: 0, opacity: 0, marginTop: 0 }}
            animate={{ height: 'auto', opacity: 1, marginTop: 8 }}
            exit={{ height: 0, opacity: 0, marginTop: 0 }}
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
            className="text-[11px] leading-relaxed text-text-2 overflow-hidden"
          >
            {layer2}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Layer 3 — raw data */}
      <AnimatePresence>
        {depth >= 2 && layer3 && (
          <motion.pre
            initial={{ height: 0, opacity: 0, marginTop: 0 }}
            animate={{ height: 'auto', opacity: 1, marginTop: 6 }}
            exit={{ height: 0, opacity: 0, marginTop: 0 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            className="text-[9px] font-data text-text-3 bg-surface-1 rounded px-2 py-1.5 overflow-x-auto overflow-hidden"
          >
            {layer3}
          </motion.pre>
        )}
      </AnimatePresence>

      {/* Coach tooltip */}
      {mode === 'coach' && layer2 && (
        <p className="text-[9px] text-text-4 mt-0.5 truncate">{layer2.slice(0, 60)}...</p>
      )}
    </div>
  );
}
