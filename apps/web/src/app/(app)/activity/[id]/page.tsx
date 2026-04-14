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
import CoachMetricsTable from '@/components/activity/CoachMetricsTable';
import { useMode } from '@/lib/hooks/useMode';
import Link from 'next/link';

const sportLabels: Record<string, string> = { bike: 'Ciclismo', run: 'Running', swim: 'Natacion' };

export default function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mode } = useMode();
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
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-12 space-y-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-32 bg-surface-1 rounded animate-pulse" />
        ))}
      </div>
    );
  }

  if (!activity) return null;

  const { metrics, samples } = activity;
  const date = new Date(activity.startTime);

  const lapStarts = metrics.lapMetrics?.map((_l: { name: string }, i: number) => ({
    name: `L${i + 1}`,
    startSecs: i === 0 ? 0 : metrics.lapMetrics.slice(0, i).reduce((a: number, l: { durationSecs: number }) => a + l.durationSecs, 0),
  }));

  return (
    <div className="max-w-[1400px] mx-auto px-5 sm:px-8">
      {/* Header — clean, editorial */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="pt-8 pb-6 sm:pt-12 sm:pb-8 border-b border-border-1"
      >
        <div className="flex items-center gap-2 text-[10px] tracking-[0.1em] uppercase text-text-4 mb-3">
          <Link href="/" className="hover:text-accent transition-colors duration-200">Equipo</Link>
          <span>/</span>
          <span>{sportLabels[activity.sport] || activity.sport}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-[28px] sm:text-[36px] font-light tracking-tight text-text-1 leading-none">
              {sportLabels[activity.sport] || activity.sport}
            </h1>
            <p className="mt-1.5 text-[12px] text-text-3">
              {date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              {' \u2014 '}
              {date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
              {activity.deviceName && ` \u2014 ${activity.deviceName}`}
            </p>
          </div>
          {activity.athlete && (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-surface-2 flex items-center justify-center text-[9px] font-semibold text-text-3">
                {activity.athlete.name[0]}
              </div>
              <span className="text-[11px] text-text-3">{activity.athlete.name}</span>
            </div>
          )}
        </div>
      </motion.div>

      {/* Summary metrics */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="py-6 border-b border-border-1"
      >
        <SummaryCards metrics={metrics} />
      </motion.div>

      {/* Map + Chart — side by side on desktop, stacked on mobile */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="py-6 border-b border-border-1"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-6">
          <RouteMap samples={samples} highlightSecs={hoveredSecs} />
          <TimeSeriesChart
            samples={samples}
            laps={lapStarts}
            onHover={setHoveredSecs}
          />
        </div>
      </motion.div>

      {/* Analysis: narrative for athletes, structured metrics for coach */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.4 }}
        className="py-8 border-b border-border-1"
      >
        {mode === 'coach' ? (
          <CoachMetricsTable metrics={metrics} />
        ) : (
          <>
            <h2 className="text-[10px] tracking-[0.12em] uppercase font-semibold text-text-4 mb-6">
              Analisis
            </h2>
            <NarrativeSection
              loBueno={mockNarrative.loBueno}
              loMejorable={mockNarrative.loMejorable}
              loPeor={mockNarrative.loPeor}
            />
          </>
        )}
      </motion.div>

      {/* Collapsible detail sections — content-visibility for below-fold perf */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.4 }}
        className="cv-auto"
      >
        <CollapsibleSection title="Zonas" defaultOpen>
          <ZoneDistribution powerZones={metrics.powerZones} hrZones={metrics.hrZones} />
        </CollapsibleSection>

        <CollapsibleSection title="Mejores esfuerzos" defaultOpen>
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
      </motion.div>

      {/* Bottom spacer */}
      <div className="h-16" />
    </div>
  );
}
