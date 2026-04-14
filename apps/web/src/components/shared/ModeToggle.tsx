'use client';

import { useMode } from '@/lib/hooks/useMode';
import { motion } from 'framer-motion';

export default function ModeToggle() {
  const { mode, toggleMode } = useMode();

  return (
    <button
      onClick={toggleMode}
      className="relative flex items-center gap-2 bg-bg-card border border-border-subtle rounded-full px-1 py-1 text-xs font-medium"
    >
      <span className={`px-3 py-1 rounded-full z-10 transition-colors duration-200 ${mode === 'athlete' ? 'text-bg-primary' : 'text-text-muted'}`}>
        Atleta
      </span>
      <span className={`px-3 py-1 rounded-full z-10 transition-colors duration-200 ${mode === 'coach' ? 'text-bg-primary' : 'text-text-muted'}`}>
        Coach
      </span>
      <motion.div
        layout
        className="absolute inset-y-1 w-[calc(50%-2px)] bg-accent rounded-full"
        style={{ left: mode === 'athlete' ? '4px' : 'calc(50% + 0px)' }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </button>
  );
}
