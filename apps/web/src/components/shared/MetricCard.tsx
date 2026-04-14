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
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
}

export default function MetricCard({ label, value, unit, layer2, layer3, icon, trend, color }: MetricCardProps) {
  const { mode } = useMode();
  const [expanded, setExpanded] = useState(false);
  const [showNerd, setShowNerd] = useState(false);

  const trendColor = trend === 'up' ? 'text-positive' : trend === 'down' ? 'text-negative' : 'text-text-muted';

  return (
    <motion.div
      layout
      className="bg-bg-card border border-border-subtle rounded-xl p-4 cursor-pointer hover:bg-bg-card-hover transition-colors"
      onClick={() => mode === 'athlete' && layer2 && setExpanded(!expanded)}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-text-muted uppercase tracking-wider">{label}</span>
        {icon && <span className="text-text-muted">{icon}</span>}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-2xl font-bold ${color || 'text-text-primary'}`}>{value}</span>
        {unit && <span className="text-sm text-text-secondary">{unit}</span>}
        {trend && (
          <span className={`text-xs ${trendColor} ml-1`}>
            {trend === 'up' ? '\u2191' : trend === 'down' ? '\u2193' : '\u2192'}
          </span>
        )}
      </div>

      <AnimatePresence>
        {expanded && mode === 'athlete' && layer2 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="text-sm text-text-secondary mt-3 pt-3 border-t border-border-subtle leading-relaxed">
              {layer2}
            </p>
            {layer3 && (
              <button
                onClick={(e) => { e.stopPropagation(); setShowNerd(!showNerd); }}
                className="text-xs text-accent mt-2 hover:underline"
              >
                {showNerd ? 'Ocultar datos' : 'Ver datos crudos'}
              </button>
            )}
            {showNerd && layer3 && (
              <motion.pre
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-text-muted mt-2 font-mono bg-bg-primary rounded-lg p-3 overflow-x-auto"
              >
                {layer3}
              </motion.pre>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {mode === 'coach' && layer2 && (
        <p className="text-xs text-text-muted mt-1 truncate" title={layer2}>{layer2}</p>
      )}
    </motion.div>
  );
}
