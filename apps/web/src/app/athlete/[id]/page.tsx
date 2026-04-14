'use client';

import { useState, useEffect, use } from 'react';
import { motion } from 'framer-motion';
import { fetchAthlete, fetchAthleteActivities } from '@/lib/api';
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
    name: string;
    weightKg: number;
    ftp: number | null;
    team?: { name: string };
    activities: typeof mockActivities;
    latestMetrics?: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Try fetching from API first
    fetchAthlete(id)
      .then(d => setAthlete(d))
      .catch(() => {
        // Fall back to mock data
        const mock = mockTeamOverview.athletes.find(a => a.id === id);
        if (mock) {
          setAthlete({
            name: mock.name,
            weightKg: mock.weightKg,
            ftp: mock.ftp,
            activities: mockActivities,
            latestMetrics: JSON.stringify({
              ctl: mock.ctl,
              atl: mock.atl,
              tsb: mock.tsb,
            }),
          });
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-bg-card border border-border-subtle rounded-xl p-6 animate-pulse">
            <div className="h-4 bg-border-subtle rounded w-1/3 mb-3" />
            <div className="h-20 bg-border-subtle rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (!athlete) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="text-text-muted">Atleta no encontrado</p>
        <Link href="/" className="text-accent text-sm mt-2 inline-block hover:underline">Volver al dashboard</Link>
      </div>
    );
  }

  const metrics = athlete.latestMetrics ? JSON.parse(athlete.latestMetrics) : {};
  const activities = athlete.activities?.length > 0 ? athlete.activities : mockActivities;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-text-muted">
        <Link href="/" className="hover:text-accent transition-colors">Dashboard</Link>
        <span>/</span>
        <span>{athlete.name}</span>
      </div>

      {/* Profile Header */}
      <ProfileHeader
        name={athlete.name}
        weightKg={athlete.weightKg}
        ftp={athlete.ftp}
        ctl={metrics.ctl}
        atl={metrics.atl}
        tsb={metrics.tsb}
        teamName={athlete.team?.name}
      />

      {/* PMC placeholder */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-bg-card border border-border-subtle rounded-xl p-6"
      >
        <h2 className="text-sm font-semibold text-text-primary mb-3">Curva de rendimiento (PMC)</h2>
        <div className="h-40 flex items-center justify-center border border-dashed border-border-subtle rounded-lg">
          <p className="text-xs text-text-muted">Grafico CTL / ATL / TSB — proximamente</p>
        </div>
      </motion.div>

      {/* Calendar + Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <ActivityCalendar activities={activities} />
        </div>
        <div className="lg:col-span-2">
          <ActivityList activities={activities} />
        </div>
      </div>
    </div>
  );
}
