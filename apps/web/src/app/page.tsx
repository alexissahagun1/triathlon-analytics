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
      .then(d => { if (d.athletes?.length > 0) setData(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const flagged = data.athletes.filter(a => a.redFlags.length > 0);

  return (
    <div className="max-w-[1400px] mx-auto px-5 sm:px-8">
      {/* Page header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="pt-8 pb-6 sm:pt-12 sm:pb-8 border-b border-border-1"
      >
        <h1 className="text-[28px] sm:text-[36px] font-light tracking-tight text-text-1 leading-none">
          {mode === 'coach' ? 'Equipo' : 'Tu semana'}
        </h1>
        <p className="mt-2 text-[13px] text-text-3">
          {mode === 'coach'
            ? `${data.count} atletas${flagged.length > 0 ? ` \u2014 ${flagged.length} con alertas` : ''}`
            : 'Resumen de actividad y estado de forma'
          }
        </p>
      </motion.div>

      {/* Coach: flagged athletes strip */}
      {mode === 'coach' && flagged.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="py-4 border-b border-border-1 flex items-center gap-2 overflow-x-auto"
        >
          <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-danger shrink-0">
            Atencion
          </span>
          {flagged.map(a => (
            <Link
              key={a.id}
              href={`/athlete/${a.id}`}
              className="shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-md bg-danger-dim text-danger hover:bg-danger/20 transition-colors duration-150"
            >
              <span className="text-[11px] font-medium">{a.name.split(' ')[0]}</span>
              <span className="text-[9px] font-data opacity-70">{a.redFlags[0]}</span>
            </Link>
          ))}
        </motion.div>
      )}

      {/* Main content */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4 }}
        className="py-6"
      >
        {loading ? (
          <div className="space-y-px">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-14 border-b border-border-1 animate-pulse">
                <div className="flex items-center gap-3 px-5 py-3">
                  <div className="w-7 h-7 rounded-md bg-surface-2" />
                  <div className="flex-1 space-y-1">
                    <div className="w-28 h-3 bg-surface-2 rounded" />
                    <div className="w-16 h-2 bg-surface-2 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <AthleteGrid athletes={data.athletes} />
        )}
      </motion.div>

      {/* Athlete mode: quick links */}
      {mode === 'athlete' && !loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="pb-12 pt-4 border-t border-border-1 flex flex-col sm:flex-row gap-4"
        >
          <Link
            href="/activity/demo-1"
            className="group flex-1 flex items-center gap-4 py-4 sm:py-0"
          >
            <span className="text-[10px] tracking-[0.12em] uppercase font-semibold text-text-4 group-hover:text-accent transition-colors duration-200">
              01
            </span>
            <div>
              <p className="text-[13px] font-medium text-text-2 group-hover:text-text-1 transition-colors duration-200">
                Ultima actividad
              </p>
              <p className="text-[11px] text-text-4 font-data">97km / 4h06m / 237W NP</p>
            </div>
          </Link>
          <Link
            href="/athlete/a1"
            className="group flex-1 flex items-center gap-4 py-4 sm:py-0 sm:border-l border-border-1 sm:pl-4"
          >
            <span className="text-[10px] tracking-[0.12em] uppercase font-semibold text-text-4 group-hover:text-accent transition-colors duration-200">
              02
            </span>
            <div>
              <p className="text-[13px] font-medium text-text-2 group-hover:text-text-1 transition-colors duration-200">
                Mi perfil
              </p>
              <p className="text-[11px] text-text-4 font-data">CTL 82 / TSB -13 / 5 ses.</p>
            </div>
          </Link>
          <Link
            href="/settings"
            className="group flex-1 flex items-center gap-4 py-4 sm:py-0 sm:border-l border-border-1 sm:pl-4"
          >
            <span className="text-[10px] tracking-[0.12em] uppercase font-semibold text-text-4 group-hover:text-accent transition-colors duration-200">
              03
            </span>
            <div>
              <p className="text-[13px] font-medium text-text-2 group-hover:text-text-1 transition-colors duration-200">
                Ajustes
              </p>
              <p className="text-[11px] text-text-4">Zonas, FTP, tema</p>
            </div>
          </Link>
        </motion.div>
      )}
    </div>
  );
}
