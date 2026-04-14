'use client';

import { motion } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';

interface ProfileHeaderProps {
  name: string;
  weightKg: number;
  ftp?: number | null;
  ctl?: number;
  atl?: number;
  tsb?: number;
  teamName?: string;
}

export default function ProfileHeader({ name, weightKg, ftp, ctl, atl, tsb, teamName }: ProfileHeaderProps) {
  const { mode } = useMode();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-bg-card border border-border-subtle rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Avatar */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent/30 to-blue-600/30 flex items-center justify-center">
          <span className="text-2xl font-bold text-accent">
            {name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1">
          <h1 className="text-xl font-bold text-text-primary">{name}</h1>
          <p className="text-sm text-text-secondary">
            {weightKg}kg
            {ftp && ` \u2022 FTP ${ftp}W`}
            {ftp && weightKg && ` (${(ftp / weightKg).toFixed(2)} W/kg)`}
            {teamName && ` \u2022 ${teamName}`}
          </p>
        </div>

        {/* PMC summary */}
        {(ctl !== undefined) && (
          <div className="flex gap-6">
            <div className="text-center">
              <p className="text-xs text-text-muted">CTL</p>
              <p className="text-lg font-bold text-accent">{Math.round(ctl || 0)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-text-muted">ATL</p>
              <p className="text-lg font-bold text-warning">{Math.round(atl || 0)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-text-muted">TSB</p>
              <p className={`text-lg font-bold ${(tsb || 0) > 0 ? 'text-positive' : (tsb || 0) < -20 ? 'text-negative' : 'text-warning'}`}>
                {(tsb || 0) > 0 ? '+' : ''}{Math.round(tsb || 0)}
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
