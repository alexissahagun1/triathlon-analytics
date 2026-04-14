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

const riskConfig: Record<string, { label: string; dot: string }> = {
  low: { label: 'OK', dot: 'bg-positive' },
  moderate: { label: 'Atento', dot: 'bg-warning' },
  high: { label: 'Alto', dot: 'bg-danger' },
  very_high: { label: 'Critico', dot: 'bg-danger' },
};

const sportDot: Record<string, string> = {
  swim: 'bg-ch-swim',
  bike: 'bg-ch-bike',
  run: 'bg-ch-run',
};

function timeAgo(date: string | null): string {
  if (!date) return '--';
  const h = Math.floor((Date.now() - new Date(date).getTime()) / 3600000);
  if (h < 1) return '<1h';
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return d === 1 ? '1d' : `${d}d`;
}

function tsbColor(tsb: number): string {
  if (tsb > 5) return 'text-positive';
  if (tsb < -10) return 'text-danger';
  return 'text-warning';
}

export default function AthleteGrid({ athletes }: { athletes: AthleteOverview[] }) {
  const sorted = [...athletes].sort((a, b) => {
    const riskOrder: Record<string, number> = { very_high: 0, high: 1, moderate: 2, low: 3 };
    if (a.redFlags.length !== b.redFlags.length) return b.redFlags.length - a.redFlags.length;
    const ar = riskOrder[a.injuryRiskLevel] ?? 3;
    const br = riskOrder[b.injuryRiskLevel] ?? 3;
    if (ar !== br) return ar - br;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="border border-border-1 rounded-lg overflow-hidden">
      {/* Table header */}
      <div className="hidden sm:grid grid-cols-[1fr_60px_60px_60px_60px_50px_60px] gap-x-4 px-5 py-2.5 border-b border-border-1 bg-surface-1/50">
        {['Atleta', 'CTL', 'ATL', 'TSB', 'ACWR', 'Ses.', 'Estado'].map(h => (
          <span key={h} className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4">
            {h}
          </span>
        ))}
      </div>

      {/* Rows */}
      {sorted.map((a, i) => {
        const risk = riskConfig[a.injuryRiskLevel];
        return (
          <motion.div
            key={a.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.03 }}
          >
            <Link
              href={`/athlete/${a.id}`}
              className="group grid grid-cols-1 sm:grid-cols-[1fr_60px_60px_60px_60px_50px_60px] gap-x-4 items-center px-5 py-3 border-b border-border-1 hover:bg-surface-1/40 transition-colors duration-150"
            >
              {/* Name + sport dot + time ago */}
              <div className="flex items-center gap-3">
                {/* Initials */}
                <div className="w-7 h-7 rounded-md bg-surface-2 flex items-center justify-center text-[10px] font-semibold text-text-3 group-hover:text-accent group-hover:bg-accent-dim transition-all duration-200 shrink-0">
                  {a.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium text-text-1 group-hover:text-accent transition-colors duration-200 truncate">
                      {a.name}
                    </span>
                    {a.redFlags.length > 0 && (
                      <span className="shrink-0 text-[8px] font-data font-semibold text-danger bg-danger-dim px-1.5 py-0.5 rounded">
                        {a.redFlags.length} flag{a.redFlags.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-text-4">
                    {a.lastActivitySport && (
                      <span className={`w-1.5 h-1.5 rounded-full ${sportDot[a.lastActivitySport] || 'bg-text-4'}`} />
                    )}
                    <span>{timeAgo(a.lastActivityDate)}</span>
                    {a.ftp && <span className="hidden sm:inline"> / {a.ftp}W</span>}
                  </div>
                </div>
              </div>

              {/* Desktop metrics */}
              <span className="hidden sm:block font-data text-[12px] text-text-2">{Math.round(a.ctl)}</span>
              <span className="hidden sm:block font-data text-[12px] text-text-2">{Math.round(a.atl)}</span>
              <span className={`hidden sm:block font-data text-[12px] font-medium ${tsbColor(a.tsb)}`}>
                {a.tsb > 0 ? '+' : ''}{Math.round(a.tsb)}
              </span>
              <span className={`hidden sm:block font-data text-[12px] ${a.acwr > 1.3 ? 'text-danger' : a.acwr > 1.1 ? 'text-warning' : 'text-text-2'}`}>
                {a.acwr.toFixed(2)}
              </span>
              <span className="hidden sm:block font-data text-[12px] text-text-3">
                {a.weekSessionsDone}{a.weekSessionsPlanned ? `/${a.weekSessionsPlanned}` : ''}
              </span>
              <div className="hidden sm:flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${risk.dot}`} />
                <span className="text-[10px] text-text-3">{risk.label}</span>
              </div>

              {/* Mobile metrics row */}
              <div className="flex sm:hidden items-center gap-4 mt-1.5 ml-10">
                <span className="font-data text-[10px] text-text-3">CTL {Math.round(a.ctl)}</span>
                <span className={`font-data text-[10px] font-medium ${tsbColor(a.tsb)}`}>TSB {a.tsb > 0 ? '+' : ''}{Math.round(a.tsb)}</span>
                <span className="font-data text-[10px] text-text-3">ACWR {a.acwr.toFixed(2)}</span>
                <div className="flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${risk.dot}`} />
                  <span className="text-[9px] text-text-3">{risk.label}</span>
                </div>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
