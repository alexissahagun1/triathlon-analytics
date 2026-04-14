'use client';

import { motion } from 'framer-motion';

interface CoachMetricsTableProps {
  metrics: {
    normalizedPower: number;
    avgPower: number;
    maxPower: number;
    intensityFactor: number;
    variabilityIndex: number;
    tss: number;
    avgHR: number;
    maxHR: number;
    avgCadence: number;
    avgSpeed: number;
    durationSecs: number;
    distanceKm: number;
    elevGain: number;
    decoupling?: { decouplingPercent: number; firstHalfEF: number; secondHalfEF: number };
    durability?: { durabilityIndex: number; decayPercent: Record<string, number> };
    wBal?: { minWBal: number; timeBelow25Pct: number };
    lrBalanceDynamic?: { byIntensity: { zone: string; leftPercent: number }[] };
  };
}

type Flag = 'ok' | 'watch' | 'alert';

interface MetricRow {
  abbr: string;
  tooltip: string;
  value: string;
  flag: Flag;
}

const flagConfig: Record<Flag, { color: string; bg: string; label: string }> = {
  ok: { color: 'text-positive', bg: 'bg-positive', label: 'OK' },
  watch: { color: 'text-warning', bg: 'bg-warning', label: 'Watch' },
  alert: { color: 'text-danger', bg: 'bg-danger', label: 'Alert' },
};

export default function CoachMetricsTable({ metrics }: CoachMetricsTableProps) {
  const m = metrics;

  const rows: MetricRow[] = [
    {
      abbr: 'NP',
      tooltip: 'Normalized Power — metabolic cost of effort',
      value: `${m.normalizedPower}W`,
      flag: 'ok',
    },
    {
      abbr: 'IF',
      tooltip: 'Intensity Factor — NP/FTP ratio',
      value: m.intensityFactor.toFixed(2),
      flag: m.intensityFactor > 0.95 ? 'alert' : m.intensityFactor > 0.85 ? 'watch' : 'ok',
    },
    {
      abbr: 'TSS',
      tooltip: 'Training Stress Score — total session load',
      value: String(Math.round(m.tss)),
      flag: m.tss > 300 ? 'alert' : m.tss > 200 ? 'watch' : 'ok',
    },
    {
      abbr: 'VI',
      tooltip: 'Variability Index — NP/AvgP, <1.05 steady, >1.25 surgy',
      value: m.variabilityIndex.toFixed(2),
      flag: m.variabilityIndex > 1.25 ? 'alert' : m.variabilityIndex > 1.1 ? 'watch' : 'ok',
    },
    {
      abbr: 'Pw:HR',
      tooltip: 'Aerobic decoupling — EF drift first vs second half. <5% good base',
      value: m.decoupling ? `${m.decoupling.decouplingPercent.toFixed(1)}%` : '\u2014',
      flag: !m.decoupling ? 'ok' : m.decoupling.decouplingPercent > 10 ? 'alert' : m.decoupling.decouplingPercent > 5 ? 'watch' : 'ok',
    },
    {
      abbr: 'EF',
      tooltip: 'Efficiency Factor — NP/avgHR',
      value: m.decoupling ? `${m.decoupling.firstHalfEF.toFixed(2)} / ${m.decoupling.secondHalfEF.toFixed(2)}` : (m.normalizedPower / m.avgHR).toFixed(2),
      flag: 'ok',
    },
    {
      abbr: 'DI',
      tooltip: 'Durability Index — MMP decay first vs last third. >80 good',
      value: m.durability ? `${m.durability.durabilityIndex}/100` : '\u2014',
      flag: !m.durability ? 'ok' : m.durability.durabilityIndex < 60 ? 'alert' : m.durability.durabilityIndex < 75 ? 'watch' : 'ok',
    },
    {
      abbr: "W'bal min",
      tooltip: "W' balance minimum — lowest anaerobic reserve during activity",
      value: m.wBal ? `${(m.wBal.minWBal / 1000).toFixed(1)}kJ` : '\u2014',
      flag: !m.wBal ? 'ok' : m.wBal.minWBal < 3000 ? 'alert' : m.wBal.minWBal < 8000 ? 'watch' : 'ok',
    },
    {
      abbr: 'L/R',
      tooltip: 'L/R balance at threshold+ intensity. 50/50 ideal, >52/48 flag',
      value: m.lrBalanceDynamic?.byIntensity
        ? (() => {
            const z4 = m.lrBalanceDynamic.byIntensity.find(b => b.zone === 'Z4' || b.zone === 'Z5+');
            return z4 ? `${z4.leftPercent.toFixed(1)}/${(100 - z4.leftPercent).toFixed(1)}` : '\u2014';
          })()
        : '\u2014',
      flag: (() => {
        if (!m.lrBalanceDynamic?.byIntensity) return 'ok' as Flag;
        const z4 = m.lrBalanceDynamic.byIntensity.find(b => b.zone === 'Z4' || b.zone === 'Z5+');
        if (!z4) return 'ok' as Flag;
        const dev = Math.abs(z4.leftPercent - 50);
        return dev > 3 ? 'alert' : dev > 1.5 ? 'watch' : 'ok';
      })(),
    },
    {
      abbr: 'HR max',
      tooltip: 'Maximum heart rate reached during activity',
      value: `${m.maxHR} bpm`,
      flag: 'ok',
    },
    {
      abbr: 'P max',
      tooltip: 'Peak power recorded',
      value: `${m.maxPower}W`,
      flag: 'ok',
    },
    {
      abbr: 'Cad avg',
      tooltip: 'Average cadence',
      value: `${m.avgCadence} rpm`,
      flag: m.avgCadence < 75 ? 'watch' : 'ok',
    },
  ];

  return (
    <div>
      <h2 className="text-[10px] tracking-[0.12em] uppercase font-semibold text-text-4 mb-4">
        Metricas
      </h2>
      <div className="border border-border-1 rounded overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border-1 bg-surface-1/50">
              <th className="px-3 py-2 text-[9px] tracking-[0.1em] uppercase font-medium text-text-4 w-16">Estado</th>
              <th className="px-3 py-2 text-[9px] tracking-[0.1em] uppercase font-medium text-text-4">Metrica</th>
              <th className="px-3 py-2 text-[9px] tracking-[0.1em] uppercase font-medium text-text-4 text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const cfg = flagConfig[row.flag];
              return (
                <motion.tr
                  key={row.abbr}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02, duration: 0.2 }}
                  className="border-b border-border-1 last:border-b-0 group hover:bg-surface-1/30 transition-colors duration-150"
                >
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-1.5">
                      <span className={`block w-2 h-2 rounded-full ${cfg.bg}`} />
                      <span className={`text-[9px] font-data font-medium ${cfg.color}`}>{cfg.label}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="relative text-[12px] font-data font-medium text-text-1 cursor-default">
                      {row.abbr}
                      <span className="absolute left-0 top-full mt-1 hidden group-hover:block z-10 bg-surface-3 border border-border-2 rounded px-2.5 py-1.5 text-[10px] text-text-2 whitespace-nowrap shadow-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                        {row.tooltip}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <span className="text-[13px] font-data font-semibold text-text-1">
                      {row.value}
                    </span>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
