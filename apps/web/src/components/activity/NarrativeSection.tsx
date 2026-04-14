'use client';

import { motion } from 'framer-motion';
import ThreeLayerText from '@/components/shared/ThreeLayerText';
import { useMode } from '@/lib/hooks/useMode';

interface NarrativeBlock {
  layer1: string;
  layer2Terms?: Record<string, string>;
  layer3?: string;
}

interface NarrativeSectionProps {
  loBueno: NarrativeBlock;
  loMejorable: NarrativeBlock;
  loPeor: NarrativeBlock;
}

const sections = [
  { key: 'loBueno' as const, title: 'Lo bueno', icon: '\u2713', bg: 'bg-positive/10', border: 'border-positive/20', text: 'text-positive' },
  { key: 'loMejorable' as const, title: 'Lo que se puede mejorar', icon: '\u2192', bg: 'bg-warning/10', border: 'border-warning/20', text: 'text-warning' },
  { key: 'loPeor' as const, title: 'Lo peor', icon: '!', bg: 'bg-negative/10', border: 'border-negative/20', text: 'text-negative' },
];

export default function NarrativeSection({ loBueno, loMejorable, loPeor }: NarrativeSectionProps) {
  const { mode } = useMode();
  const data = { loBueno, loMejorable, loPeor };

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-text-primary">
        {mode === 'coach' ? 'Resumen tecnico' : 'Analisis de la actividad'}
      </h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {sections.map((section, i) => (
          <motion.div
            key={section.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`${section.bg} border ${section.border} rounded-xl p-4`}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className={`w-6 h-6 rounded-full ${section.bg} ${section.text} flex items-center justify-center text-xs font-bold`}>
                {section.icon}
              </span>
              <h3 className={`text-sm font-semibold ${section.text}`}>{section.title}</h3>
            </div>
            <ThreeLayerText
              layer1={data[section.key].layer1}
              layer2Terms={data[section.key].layer2Terms}
              layer3={data[section.key].layer3}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
