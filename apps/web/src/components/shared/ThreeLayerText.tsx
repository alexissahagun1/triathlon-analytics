'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';

interface ThreeLayerTextProps {
  layer1: string;
  layer2Terms?: Record<string, string>;
  layer3?: string;
  className?: string;
}

export default function ThreeLayerText({ layer1, layer2Terms, layer3, className = '' }: ThreeLayerTextProps) {
  const { mode } = useMode();
  const [expandedTerms, setExpandedTerms] = useState<Set<string>>(new Set());
  const [showNerd, setShowNerd] = useState(false);

  if (mode === 'coach') {
    return (
      <div className={className}>
        <p className="text-sm text-text-primary leading-relaxed">{layer1}</p>
        {layer3 && (
          <pre className="text-xs text-text-muted mt-2 font-mono bg-bg-primary rounded-lg p-3 overflow-x-auto">
            {layer3}
          </pre>
        )}
      </div>
    );
  }

  const toggleTerm = (term: string) => {
    setExpandedTerms(prev => {
      const next = new Set(prev);
      if (next.has(term)) next.delete(term);
      else next.add(term);
      return next;
    });
  };

  // Render text with clickable terms
  let rendered = layer1;
  const parts: React.ReactNode[] = [];
  if (layer2Terms) {
    const sortedTerms = Object.keys(layer2Terms).sort((a, b) => b.length - a.length);
    let remaining = rendered;
    let key = 0;

    while (remaining.length > 0) {
      let earliest = -1;
      let matchedTerm = '';

      for (const term of sortedTerms) {
        const idx = remaining.toLowerCase().indexOf(term.toLowerCase());
        if (idx !== -1 && (earliest === -1 || idx < earliest)) {
          earliest = idx;
          matchedTerm = term;
        }
      }

      if (earliest === -1) {
        parts.push(<span key={key++}>{remaining}</span>);
        break;
      }

      if (earliest > 0) {
        parts.push(<span key={key++}>{remaining.slice(0, earliest)}</span>);
      }

      const termText = remaining.slice(earliest, earliest + matchedTerm.length);
      const isExpanded = expandedTerms.has(matchedTerm);
      parts.push(
        <span key={key++} className="inline">
          <button
            onClick={() => toggleTerm(matchedTerm)}
            className="text-accent border-b border-dashed border-accent hover:border-solid transition-colors"
          >
            {termText}
          </button>
          <AnimatePresence>
            {isExpanded && (
              <motion.span
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="block text-xs text-text-secondary bg-accent-dim rounded-lg px-3 py-2 my-1 leading-relaxed"
              >
                {layer2Terms[matchedTerm]}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      );

      remaining = remaining.slice(earliest + matchedTerm.length);
    }
  } else {
    parts.push(<span key="0">{rendered}</span>);
  }

  return (
    <div className={className}>
      <p className="text-sm text-text-primary leading-relaxed">{parts}</p>
      {layer3 && (
        <>
          <button
            onClick={() => setShowNerd(!showNerd)}
            className="text-xs text-accent mt-2 hover:underline"
          >
            {showNerd ? 'Ocultar datos' : 'Ver datos crudos'}
          </button>
          <AnimatePresence>
            {showNerd && (
              <motion.pre
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-xs text-text-muted mt-1 font-mono bg-bg-primary rounded-lg p-3 overflow-x-auto"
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
