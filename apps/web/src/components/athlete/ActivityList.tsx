'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

interface Activity {
  id: string;
  sport: string;
  startTime: string;
  durationSecs: number;
  distanceKm: number;
}

const sportDot: Record<string, string> = { swim: 'bg-ch-swim', bike: 'bg-ch-bike', run: 'bg-ch-run' };
const sportLabel: Record<string, string> = { swim: 'Natacion', bike: 'Ciclismo', run: 'Running' };

function fmt(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${m}m`;
}

export default function ActivityList({ activities }: { activities: Activity[] }) {
  if (!activities?.length) {
    return <p className="text-[11px] text-text-4 py-4">Sin actividades</p>;
  }

  return (
    <div>
      <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-3">
        Actividades recientes
      </span>
      <div className="border border-border-1 rounded-lg overflow-hidden">
        {activities.map((act, i) => {
          const d = new Date(act.startTime);
          return (
            <motion.div
              key={act.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.03 }}
            >
              <Link
                href={`/activity/${act.id}`}
                className="flex items-center gap-3 px-4 py-2.5 border-b border-border-1 last:border-b-0 hover:bg-surface-1/40 transition-colors duration-150 group"
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${sportDot[act.sport] || 'bg-text-4'}`} />
                <span className="text-[12px] font-medium text-text-2 group-hover:text-text-1 transition-colors flex-1 truncate">
                  {sportLabel[act.sport] || act.sport}
                </span>
                <span className="text-[10px] font-data text-text-4">
                  {d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                </span>
                <span className="text-[10px] font-data text-text-3">{act.distanceKm.toFixed(1)}km</span>
                <span className="text-[10px] font-data text-text-4">{fmt(act.durationSecs)}</span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
