'use client';

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

interface MMPChartProps {
  bestEfforts: Record<string, number>;
}

const durations = [
  { key: '5s', label: '5s' }, { key: '10s', label: '10s' }, { key: '30s', label: '30s' },
  { key: '1min', label: '1\u2032' }, { key: '5min', label: '5\u2032' }, { key: '10min', label: '10\u2032' },
  { key: '20min', label: '20\u2032' }, { key: '30min', label: '30\u2032' }, { key: '60min', label: '60\u2032' },
  { key: '90min', label: '90\u2032' },
];

export default function MMPChart({ bestEfforts }: MMPChartProps) {
  const data = durations.filter(d => bestEfforts[d.key]).map(d => ({
    label: d.label,
    watts: bestEfforts[d.key],
  }));

  // Key efforts inline
  const highlights = ['1min', '5min', '20min', '60min'];

  return (
    <div>
      {/* Inline key values */}
      <div className="flex gap-6 mb-4">
        {highlights.map(k => {
          const d = durations.find(x => x.key === k);
          if (!d || !bestEfforts[k]) return null;
          return (
            <div key={k}>
              <span className="text-[9px] font-data text-text-4 block">{d.label}</span>
              <span className="text-[14px] font-data font-semibold text-accent">{bestEfforts[k]}W</span>
            </div>
          );
        })}
      </div>

      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--border-2)',
                borderRadius: '4px',
                fontSize: '10px',
                fontFamily: 'var(--font-data)',
              }}
              formatter={(value: any) => [`${value}W`, 'Potencia']}
            />
            <Area
              dataKey="watts"
              fill="var(--ch-power)"
              fillOpacity={0.08}
              stroke="var(--ch-power)"
              strokeWidth={1.5}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
