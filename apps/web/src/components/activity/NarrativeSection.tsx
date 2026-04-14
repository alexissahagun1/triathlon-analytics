'use client';

import { motion } from 'framer-motion';
import ThreeLayerText from '@/components/shared/ThreeLayerText';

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
  { key: 'loBueno' as const, label: 'Lo bueno', marker: 'text-positive', border: 'border-l-positive/30' },
  { key: 'loMejorable' as const, label: 'Lo mejorable', marker: 'text-warning', border: 'border-l-warning/30' },
  { key: 'loPeor' as const, label: 'Lo peor', marker: 'text-danger', border: 'border-l-danger/30' },
];

export default function NarrativeSection({ loBueno, loMejorable, loPeor }: NarrativeSectionProps) {
  const data = { loBueno, loMejorable, loPeor };

  return (
    <div className="space-y-6">
      {sections.map((s, i) => (
        <motion.div
          key={s.key}
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.08, duration: 0.3 }}
          className={`border-l-2 ${s.border} pl-5`}
        >
          <h3 className={`text-[10px] tracking-[0.12em] uppercase font-semibold ${s.marker} mb-2`}>
            {s.label}
          </h3>
          <ThreeLayerText
            layer1={data[s.key].layer1}
            layer2Terms={data[s.key].layer2Terms}
            layer3={data[s.key].layer3}
          />
        </motion.div>
      ))}
    </div>
  );
}
