'use client';

import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, Tooltip } from 'recharts';

interface PMCData {
  date: string;
  ctl: number;
  atl: number;
  tsb: number;
}

function generateMockPMC(): PMCData[] {
  const data: PMCData[] = [];
  let ctl = 55;
  let atl = 50;
  for (let i = 90; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const load = 40 + Math.random() * 80 + (i < 30 ? 20 : 0);
    ctl = ctl + (load - ctl) / 42;
    atl = atl + (load - atl) / 7;
    const tsb = ctl - atl;
    data.push({
      date: d.toISOString().slice(5, 10),
      ctl: Math.round(ctl * 10) / 10,
      atl: Math.round(atl * 10) / 10,
      tsb: Math.round(tsb * 10) / 10,
    });
  }
  return data;
}

const mockPMC = generateMockPMC();

export default function PMCChart({ ctl, atl, tsb }: { ctl?: number; atl?: number; tsb?: number }) {
  const data = ctl ? mockPMC.map((d, i) => i === mockPMC.length - 1 ? { ...d, ctl, atl: atl ?? d.atl, tsb: tsb ?? d.tsb } : d) : mockPMC;

  return (
    <div>
      <div className="flex items-center gap-6 mb-3">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4">
          PMC — 90 dias
        </span>
        <span className="text-[9px] font-data text-accent">CTL</span>
        <span className="text-[9px] font-data text-ch-hr">ATL</span>
        <span className="text-[9px] font-data text-positive">TSB</span>
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="date"
              tick={{ fill: 'var(--text-4)', fontSize: 9, fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={false}
              interval={14}
            />
            <YAxis
              tick={{ fill: 'var(--text-4)', fontSize: 9, fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip
              contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--border-2)', borderRadius: 6, fontSize: 10, fontFamily: 'var(--font-mono)' }}
              labelStyle={{ color: 'var(--text-3)', fontSize: 9 }}
            />
            <Area
              type="monotone"
              dataKey="tsb"
              fill="var(--positive)"
              fillOpacity={0.08}
              stroke="var(--positive)"
              strokeWidth={1}
            />
            <Line
              type="monotone"
              dataKey="ctl"
              stroke="var(--accent)"
              strokeWidth={1.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="atl"
              stroke="var(--ch-hr)"
              strokeWidth={1}
              strokeDasharray="4 2"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
