'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';
import AthleteGrid from '@/components/team/AthleteGrid';
import { fetchTeamOverview } from '@/lib/api';
import { mockTeamOverview } from '@/lib/mock-data';
import Link from 'next/link';

export default function Dashboard() {
  const { mode } = useMode();
  const [data, setData] = useState(mockTeamOverview);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeamOverview()
      .then(d => {
        if (d.athletes && d.athletes.length > 0) setData(d);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const flaggedAthletes = data.athletes.filter(a => a.injuryRiskLevel === 'high' || a.injuryRiskLevel === 'very_high');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Welcome header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-1"
      >
        <h1 className="text-2xl font-bold text-text-primary">
          {mode === 'coach' ? 'Panel del equipo' : 'Tu resumen'}
        </h1>
        <p className="text-sm text-text-secondary">
          {mode === 'coach'
            ? `${data.count} atletas${flaggedAthletes.length > 0 ? ` \u2022 ${flaggedAthletes.length} necesitan atenci\u00f3n` : ''}`
            : 'Tu actividad reciente y estado de forma'
          }
        </p>
      </motion.div>

      {/* Coach mode: alerts bar */}
      {mode === 'coach' && flaggedAthletes.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-negative/10 border border-negative/20 rounded-xl p-4"
        >
          <h2 className="text-sm font-semibold text-negative mb-2">Requieren atenci&oacute;n</h2>
          <div className="flex flex-wrap gap-2">
            {flaggedAthletes.map(a => (
              <Link
                key={a.id}
                href={`/athlete/${a.id}`}
                className="flex items-center gap-2 bg-negative/10 rounded-lg px-3 py-1.5 text-sm text-negative hover:bg-negative/20 transition-colors"
              >
                <span className="font-medium">{a.name}</span>
                <span className="text-xs opacity-75">
                  {a.redFlags.join(' \u2022 ')}
                </span>
              </Link>
            ))}
          </div>
        </motion.div>
      )}

      {/* Athlete grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-bg-card border border-border-subtle rounded-xl p-4 animate-pulse">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-9 h-9 rounded-full bg-border-subtle" />
                <div className="space-y-1.5">
                  <div className="w-24 h-3 bg-border-subtle rounded" />
                  <div className="w-16 h-2 bg-border-subtle rounded" />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="h-8 bg-border-subtle rounded" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <AthleteGrid athletes={data.athletes} />
      )}

      {/* Athlete mode: personal quick actions */}
      {mode === 'athlete' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <Link
            href="/activity/demo-1"
            className="bg-bg-card border border-border-subtle rounded-xl p-5 hover:bg-bg-card-hover hover:border-accent/30 transition-all group"
          >
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
            </div>
            <p className="font-semibold text-sm text-text-primary group-hover:text-accent transition-colors">
              Ultima actividad
            </p>
            <p className="text-xs text-text-muted mt-0.5">97km ride - Ayer</p>
          </Link>
          <Link
            href="/athlete/a1"
            className="bg-bg-card border border-border-subtle rounded-xl p-5 hover:bg-bg-card-hover hover:border-accent/30 transition-all group"
          >
            <div className="w-10 h-10 rounded-lg bg-positive/10 flex items-center justify-center mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-positive">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <p className="font-semibold text-sm text-text-primary group-hover:text-accent transition-colors">Mi perfil</p>
            <p className="text-xs text-text-muted mt-0.5">CTL 82 - TSB -13</p>
          </Link>
          <Link
            href="/settings"
            className="bg-bg-card border border-border-subtle rounded-xl p-5 hover:bg-bg-card-hover hover:border-accent/30 transition-all group"
          >
            <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-warning">
                <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
              </svg>
            </div>
            <p className="font-semibold text-sm text-text-primary group-hover:text-accent transition-colors">Ajustes</p>
            <p className="text-xs text-text-muted mt-0.5">Zonas, FTP, tema</p>
          </Link>
        </motion.div>
      )}
    </div>
  );
}
