'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';

interface ThreeLayerTextProps {
  layer1: string;
  layer2Terms?: Record<string, string>;
  layer3?: string;
}

export default function ThreeLayerText({ layer1, layer2Terms, layer3 }: ThreeLayerTextProps) {
  const { mode } = useMode();
  const [expandedTerms, setExpandedTerms] = useState<Set<string>>(new Set());
  const [showRaw, setShowRaw] = useState(false);

  if (mode === 'coach') {
    return (
      <div>
        <p className="text-[12px] leading-[1.7] text-text-2">{layer1}</p>
        {layer3 && (
          <pre className="mt-2 text-[9px] font-data text-text-3 bg-surface-1 rounded px-2.5 py-2 overflow-x-auto">
            {layer3}
          </pre>
        )}
      </div>
    );
  }

  const toggleTerm = (term: string) => {
    setExpandedTerms(prev => {
      const next = new Set(prev);
      next.has(term) ? next.delete(term) : next.add(term);
      return next;
    });
  };

  // Build parts with clickable terms
  const parts: React.ReactNode[] = [];
  if (layer2Terms) {
    const terms = Object.keys(layer2Terms).sort((a, b) => b.length - a.length);
    let remaining = layer1;
    let key = 0;

    while (remaining.length > 0) {
      let earliest = -1;
      let match = '';

      for (const term of terms) {
        const idx = remaining.toLowerCase().indexOf(term.toLowerCase());
        if (idx !== -1 && (earliest === -1 || idx < earliest)) {
          earliest = idx;
          match = term;
        }
      }

      if (earliest === -1) {
        parts.push(<span key={key++}>{remaining}</span>);
        break;
      }

      if (earliest > 0) parts.push(<span key={key++}>{remaining.slice(0, earliest)}</span>);

      const original = remaining.slice(earliest, earliest + match.length);
      const open = expandedTerms.has(match);
      parts.push(
        <span key={key++} className="inline">
          <button
            onClick={() => toggleTerm(match)}
            className="text-accent border-b border-dotted border-accent/40 hover:border-accent transition-colors duration-200"
          >
            {original}
          </button>
          <AnimatePresence>
            {open && (
              <motion.span
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="block text-[11px] text-text-2 bg-accent-muted border-l-2 border-accent/20 pl-3 pr-2 py-2 my-1.5 leading-relaxed rounded-r overflow-hidden"
              >
                {layer2Terms[match]}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      );

      remaining = remaining.slice(earliest + match.length);
    }
  } else {
    parts.push(<span key="0">{layer1}</span>);
  }

  return (
    <div>
      <p className="text-[12px] leading-[1.7] text-text-2">{parts}</p>
      {layer3 && (
        <>
          <button
            onClick={() => setShowRaw(!showRaw)}
            className="mt-2 text-[9px] tracking-[0.08em] uppercase font-medium text-text-4 hover:text-text-3 transition-colors duration-200"
          >
            {showRaw ? 'Ocultar datos' : 'Datos crudos'}
          </button>
          <AnimatePresence>
            {showRaw && (
              <motion.pre
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="mt-1 text-[9px] font-data text-text-3 bg-surface-1 rounded px-2.5 py-2 overflow-x-auto overflow-hidden"
              >
                {layer3}
              </motion.pre>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
