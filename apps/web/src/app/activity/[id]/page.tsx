'use client';

import { useState, useEffect, use } from 'react';
import { motion } from 'framer-motion';
import { fetchActivity } from '@/lib/api';
import { mockActivity, mockNarrative } from '@/lib/mock-data';
import SummaryCards from '@/components/activity/SummaryCards';
import TimeSeriesChart from '@/components/activity/TimeSeriesChart';
import RouteMap from '@/components/activity/RouteMap';
import NarrativeSection from '@/components/activity/NarrativeSection';
import ZoneDistribution from '@/components/activity/ZoneDistribution';
import MMPChart from '@/components/activity/MMPChart';
import LapsTable from '@/components/activity/LapsTable';
import DurabilityChart from '@/components/activity/DurabilityChart';
import WBalChart from '@/components/activity/WBalChart';
import BalanceChart from '@/components/activity/BalanceChart';
import CollapsibleSection from '@/components/activity/CollapsibleSection';
import Link from 'next/link';

const sportLabels: Record<string, string> = {
  bike: 'Ciclismo',
  run: 'Running',
  swim: 'Natacion',
};

const sportIcons: Record<string, string> = {
  bike: 'M12 2L2 7l10 5 10-5-10-5z',
  run: 'M13 4a2 2 0 100-4 2 2 0 000 4z',
  swim: 'M2 12c2-2 4-2 6 0s4 2 6 0',
};

export default function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [activity, setActivity] = useState<typeof mockActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredSecs, setHoveredSecs] = useState<number | null>(null);

  useEffect(() => {
    if (id === 'demo-1') {
      setActivity(mockActivity);
      setLoading(false);
      return;
    }
    fetchActivity(id)
      .then(d => setActivity(d))
      .catch(() => setActivity(mockActivity))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-bg-card border border-border-subtle rounded-xl p-6 animate-pulse">
            <div className="h-4 bg-border-subtle rounded w-1/3 mb-3" />
            <div className="h-40 bg-border-subtle rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (!activity) return null;

  const { metrics, samples } = activity;
  const date = new Date(activity.startTime);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
      >
        <div>
          <div className="flex items-center gap-2 text-xs text-text-muted mb-1">
            <Link href="/" className="hover:text-accent transition-colors">Dashboard</Link>
            <span>/</span>
            <span>Actividad</span>
          </div>
          <h1 className="text-xl font-bold text-text-primary">
            {sportLabels[activity.sport] || activity.sport}
          </h1>
          <p className="text-sm text-text-secondary">
            {date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            {' \u2022 '}
            {date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
            {activity.deviceName && ` \u2022 ${activity.deviceName}`}
          </p>
        </div>
        {activity.athlete && (
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-xs font-bold text-accent">
              {activity.athlete.name[0]}
            </div>
            <span>{activity.athlete.name}</span>
          </div>
        )}
      </motion.div>

      {/* Summary Cards */}
      <SummaryCards metrics={metrics} sport={activity.sport} />

      {/* Map + Time Series */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <RouteMap
          samples={samples}
          highlightSecs={hoveredSecs}
        />
        <TimeSeriesChart
          samples={samples}
          laps={metrics.lapMetrics?.map((l: { name: string }, i: number) => ({
            name: l.name,
            startSecs: i === 0 ? 0 : metrics.lapMetrics.slice(0, i).reduce((acc: number, lap: { durationSecs: number }) => acc + lap.durationSecs, 0),
          }))}
          onHover={setHoveredSecs}
        />
      </div>

      {/* Narrative */}
      <NarrativeSection
        loBueno={mockNarrative.loBueno}
        loMejorable={mockNarrative.loMejorable}
        loPeor={mockNarrative.loPeor}
      />

      {/* Additional charts */}
      <div className="space-y-2">
        <CollapsibleSection title="Distribucion de zonas" defaultOpen>
          <ZoneDistribution powerZones={metrics.powerZones} hrZones={metrics.hrZones} />
        </CollapsibleSection>

        <CollapsibleSection title="Mejores esfuerzos (MMP)" defaultOpen>
          <MMPChart bestEfforts={metrics.bestEfforts} />
        </CollapsibleSection>

        <CollapsibleSection title="Vueltas">
          <LapsTable laps={metrics.lapMetrics} />
        </CollapsibleSection>

        {metrics.durability && (
          <CollapsibleSection title="Durabilidad">
            <DurabilityChart durability={metrics.durability} />
          </CollapsibleSection>
        )}

        {metrics.wBal && (
          <CollapsibleSection title="W'bal">
            <WBalChart wBal={metrics.wBal} />
          </CollapsibleSection>
        )}

        {metrics.lrBalanceDynamic && (
          <CollapsibleSection title="Balance L/R">
            <BalanceChart balance={metrics.lrBalanceDynamic} />
          </CollapsibleSection>
        )}
      </div>
    </div>
  );
}
