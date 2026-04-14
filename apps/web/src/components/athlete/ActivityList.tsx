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

const sportColors: Record<string, string> = {
  swim: 'bg-swim',
  bike: 'bg-bike',
  run: 'bg-run',
};

const sportLabels: Record<string, string> = {
  swim: 'Natacion',
  bike: 'Ciclismo',
  run: 'Running',
};

function formatDuration(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}h${m.toString().padStart(2, '0')}m` : `${m}m`;
}

export default function ActivityList({ activities }: { activities: Activity[] }) {
  if (!activities || activities.length === 0) {
    return (
      <div className="bg-bg-card border border-border-subtle rounded-xl p-8 text-center">
        <p className="text-sm text-text-muted">Sin actividades registradas</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold text-text-primary mb-3">Actividades recientes</h2>
      {activities.map((act, i) => {
        const date = new Date(act.startTime);
        return (
          <motion.div
            key={act.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <Link
              href={`/activity/${act.id}`}
              className="flex items-center gap-3 bg-bg-card border border-border-subtle rounded-lg px-4 py-3 hover:bg-bg-card-hover hover:border-accent/30 transition-all group"
            >
              <span className={`w-2 h-2 rounded-full ${sportColors[act.sport] || 'bg-text-muted'}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary group-hover:text-accent transition-colors truncate">
                  {sportLabels[act.sport] || act.sport}
                </p>
                <p className="text-xs text-text-muted">
                  {date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                </p>
              </div>
              <div className="flex gap-4 text-xs text-text-secondary">
                <span>{act.distanceKm.toFixed(1)}km</span>
                <span>{formatDuration(act.durationSecs)}</span>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
