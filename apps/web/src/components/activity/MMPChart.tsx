'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

interface BestEfforts {
  [key: string]: number;
}

interface MMPChartProps {
  bestEfforts: BestEfforts;
}

const durations: { key: string; label: string; secs: number }[] = [
  { key: '5s', label: '5s', secs: 5 },
  { key: '10s', label: '10s', secs: 10 },
  { key: '30s', label: '30s', secs: 30 },
  { key: '1min', label: '1min', secs: 60 },
  { key: '5min', label: '5min', secs: 300 },
  { key: '10min', label: '10min', secs: 600 },
  { key: '20min', label: '20min', secs: 1200 },
  { key: '30min', label: '30min', secs: 1800 },
  { key: '60min', label: '60min', secs: 3600 },
  { key: '90min', label: '90min', secs: 5400 },
];

export default function MMPChart({ bestEfforts }: MMPChartProps) {
  const data = durations
    .filter(d => bestEfforts[d.key])
    .map(d => ({
      label: d.label,
      watts: bestEfforts[d.key],
      secs: d.secs,
    }));

  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4">
      <h2 className="text-sm font-semibold text-text-primary mb-4">Mejores esfuerzos (MMP)</h2>

      {/* Quick reference */}
      <div className="flex flex-wrap gap-3 mb-4">
        {data.filter((_, i) => [3, 4, 6, 8].includes(i)).map(d => (
          <div key={d.label} className="text-center">
            <p className="text-xs text-text-muted">{d.label}</p>
            <p className="text-sm font-bold text-accent">{d.watts}W</p>
          </div>
        ))}
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: number) => [`${value}W`, 'Potencia']}
            />
            <Area
              dataKey="watts"
              fill="#00D4FF"
              fillOpacity={0.15}
              stroke="#00D4FF"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
