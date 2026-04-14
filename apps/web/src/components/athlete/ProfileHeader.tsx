'use client';

import { motion } from 'framer-motion';

interface ProfileHeaderProps {
  name: string;
  weightKg: number;
  ftp?: number | null;
  ctl?: number;
  atl?: number;
  tsb?: number;
  teamName?: string;
}

function tsbColor(tsb: number): string {
  if (tsb > 5) return 'text-positive';
  if (tsb < -10) return 'text-danger';
  return 'text-warning';
}

export default function ProfileHeader({ name, weightKg, ftp, ctl, atl, tsb, teamName }: ProfileHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
    >
      <div>
        <h1 className="text-[28px] sm:text-[36px] font-light tracking-tight text-text-1 leading-none">
          {name}
        </h1>
        <p className="mt-1.5 text-[12px] text-text-3 font-data">
          {weightKg}kg
          {ftp ? ` \u2014 FTP ${ftp}W \u2014 ${(ftp / weightKg).toFixed(2)} W/kg` : ''}
          {teamName ? ` \u2014 ${teamName}` : ''}
        </p>
      </div>

      {ctl !== undefined && (
        <div className="flex gap-8">
          <div>
            <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block">CTL</span>
            <span className="text-[20px] font-data font-semibold text-accent">{Math.round(ctl || 0)}</span>
          </div>
          <div>
            <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block">ATL</span>
            <span className="text-[20px] font-data font-semibold text-text-2">{Math.round(atl || 0)}</span>
          </div>
          <div>
            <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block">TSB</span>
            <span className={`text-[20px] font-data font-semibold ${tsbColor(tsb || 0)}`}>
              {(tsb || 0) > 0 ? '+' : ''}{Math.round(tsb || 0)}
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
