'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

interface AthleteOverview {
  id: string;
  name: string;
  ftp: number | null;
  weightKg: number;
  ctl: number;
  atl: number;
  tsb: number;
  injuryRiskLevel: 'low' | 'moderate' | 'high' | 'very_high';
  acwr: number;
  weekSessionsDone: number;
  weekSessionsPlanned: number | null;
  redFlags: string[];
  lastActivityDate: string | null;
  lastActivitySport: string | null;
}

const riskColors: Record<string, string> = {
  low: 'bg-positive/20 text-positive',
  moderate: 'bg-warning/20 text-warning',
  high: 'bg-negative/20 text-negative',
  very_high: 'bg-negative/30 text-negative',
};

const riskLabels: Record<string, string> = {
  low: 'OK',
  moderate: 'Atento',
  high: 'Riesgo',
  very_high: 'Peligro',
};

const sportColors: Record<string, string> = {
  swim: 'bg-swim',
  bike: 'bg-bike',
  run: 'bg-run',
};

function timeAgo(date: string | null): string {
  if (!date) return 'Sin actividad';
  const diff = Date.now() - new Date(date).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return 'Hace menos de 1h';
  if (hours < 24) return `Hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Ayer';
  return `Hace ${days} dias`;
}

export default function AthleteGrid({ athletes }: { athletes: AthleteOverview[] }) {
  // Sort: red flags first, then by injury risk level, then alphabetical
  const sorted = [...athletes].sort((a, b) => {
    const riskOrder = { very_high: 0, high: 1, moderate: 2, low: 3 };
    const aFlags = a.redFlags.length > 0 ? -1 : 0;
    const bFlags = b.redFlags.length > 0 ? -1 : 0;
    if (aFlags !== bFlags) return aFlags - bFlags;
    const aRisk = riskOrder[a.injuryRiskLevel] ?? 3;
    const bRisk = riskOrder[b.injuryRiskLevel] ?? 3;
    if (aRisk !== bRisk) return aRisk - bRisk;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {sorted.map((a, i) => (
        <motion.div
          key={a.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
        >
          <Link
            href={`/athlete/${a.id}`}
            className="block bg-bg-card border border-border-subtle rounded-xl p-4 hover:bg-bg-card-hover hover:border-accent/30 transition-all group"
          >
            {/* Header: name + risk badge */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent/30 to-blue-600/30 flex items-center justify-center text-sm font-bold text-accent">
                  {a.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary group-hover:text-accent transition-colors">{a.name}</p>
                  <div className="flex items-center gap-1.5 text-xs text-text-muted">
                    {a.lastActivitySport && (
                      <span className={`w-1.5 h-1.5 rounded-full ${sportColors[a.lastActivitySport] || 'bg-text-muted'}`} />
                    )}
                    {timeAgo(a.lastActivityDate)}
                  </div>
                </div>
              </div>
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${riskColors[a.injuryRiskLevel]}`}>
                {riskLabels[a.injuryRiskLevel]}
              </span>
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <p className="text-xs text-text-muted">CTL</p>
                <p className="text-sm font-bold text-text-primary">{Math.round(a.ctl)}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted">TSB</p>
                <p className={`text-sm font-bold ${a.tsb > 5 ? 'text-positive' : a.tsb < -10 ? 'text-negative' : 'text-warning'}`}>
                  {a.tsb > 0 ? '+' : ''}{Math.round(a.tsb)}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted">ACWR</p>
                <p className={`text-sm font-bold ${a.acwr > 1.3 ? 'text-negative' : a.acwr > 1.1 ? 'text-warning' : 'text-positive'}`}>
                  {a.acwr.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Sesiones</p>
                <p className="text-sm font-bold text-text-primary">
                  {a.weekSessionsDone}{a.weekSessionsPlanned ? `/${a.weekSessionsPlanned}` : ''}
                </p>
              </div>
            </div>

            {/* Red flags */}
            {a.redFlags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2.5 pt-2.5 border-t border-border-subtle">
                {a.redFlags.map((flag, j) => (
                  <span key={j} className="text-[10px] bg-negative/10 text-negative px-2 py-0.5 rounded-full">
                    {flag}
                  </span>
                ))}
              </div>
            )}
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
