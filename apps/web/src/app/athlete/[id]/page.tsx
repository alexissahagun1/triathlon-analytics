'use client';

import { useState, useEffect, use } from 'react';
import { motion } from 'framer-motion';
import { fetchAthlete } from '@/lib/api';
import { mockTeamOverview } from '@/lib/mock-data';
import ProfileHeader from '@/components/athlete/ProfileHeader';
import ActivityList from '@/components/athlete/ActivityList';
import ActivityCalendar from '@/components/athlete/ActivityCalendar';
import Link from 'next/link';

const mockActivities = [
  { id: 'demo-1', sport: 'bike', startTime: '2026-04-12T07:30:00Z', durationSecs: 14760, distanceKm: 97.2 },
  { id: 'demo-2', sport: 'run', startTime: '2026-04-11T06:00:00Z', durationSecs: 3600, distanceKm: 12.5 },
  { id: 'demo-3', sport: 'swim', startTime: '2026-04-10T07:00:00Z', durationSecs: 4500, distanceKm: 3.2 },
  { id: 'demo-4', sport: 'bike', startTime: '2026-04-09T16:00:00Z', durationSecs: 5400, distanceKm: 42.1 },
  { id: 'demo-5', sport: 'run', startTime: '2026-04-08T06:30:00Z', durationSecs: 2700, distanceKm: 8.3 },
  { id: 'demo-6', sport: 'bike', startTime: '2026-04-06T07:00:00Z', durationSecs: 10800, distanceKm: 75.0 },
  { id: 'demo-7', sport: 'swim', startTime: '2026-04-05T07:00:00Z', durationSecs: 3600, distanceKm: 2.8 },
  { id: 'demo-8', sport: 'run', startTime: '2026-04-04T18:00:00Z', durationSecs: 3000, distanceKm: 10.0 },
];

export default function AthletePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [athlete, setAthlete] = useState<{
    name: string; weightKg: number; ftp: number | null;
    team?: { name: string }; activities: typeof mockActivities;
    latestMetrics?: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAthlete(id)
      .then(d => setAthlete(d))
      .catch(() => {
        const mock = mockTeamOverview.athletes.find(a => a.id === id);
        if (mock) {
          setAthlete({
            name: mock.name, weightKg: mock.weightKg, ftp: mock.ftp,
            activities: mockActivities,
            latestMetrics: JSON.stringify({ ctl: mock.ctl, atl: mock.atl, tsb: mock.tsb }),
          });
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-12 space-y-6">
        {[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-surface-1 rounded animate-pulse" />)}
      </div>
    );
  }

  if (!athlete) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-20 text-center">
        <p className="text-text-3 text-[13px]">Atleta no encontrado</p>
        <Link href="/" className="text-accent text-[12px] mt-2 inline-block hover:underline">Volver</Link>
      </div>
    );
  }

  const metrics = athlete.latestMetrics ? JSON.parse(athlete.latestMetrics) : {};
  const activities = athlete.activities?.length > 0 ? athlete.activities : mockActivities;

  return (
    <div className="max-w-[1100px] mx-auto px-5 sm:px-8">
      {/* Breadcrumb */}
      <div className="pt-8 sm:pt-12 pb-2">
        <div className="flex items-center gap-2 text-[10px] tracking-[0.1em] uppercase text-text-4 mb-6">
          <Link href="/" className="hover:text-accent transition-colors duration-200">Equipo</Link>
          <span>/</span>
          <span>{athlete.name.split(' ')[0]}</span>
        </div>
      </div>

      {/* Profile header */}
      <div className="pb-8 border-b border-border-1">
        <ProfileHeader
          name={athlete.name}
          weightKg={athlete.weightKg}
          ftp={athlete.ftp}
          ctl={metrics.ctl}
          atl={metrics.atl}
          tsb={metrics.tsb}
          teamName={athlete.team?.name}
        />
      </div>

      {/* PMC placeholder */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="py-8 border-b border-border-1"
      >
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Curva de rendimiento
        </span>
        <div className="h-32 border border-dashed border-border-2 rounded-lg flex items-center justify-center">
          <span className="text-[11px] text-text-4">PMC: CTL / ATL / TSB — proximamente</span>
        </div>
      </motion.div>

      {/* Calendar + Activity list */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="py-8 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8"
      >
        <ActivityCalendar activities={activities} />
        <ActivityList activities={activities} />
      </motion.div>

      <div className="h-16" />
    </div>
  );
}
