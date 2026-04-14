'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';

interface DurabilityResult {
  firstThirdMMP: Record<string, number>;
  lastThirdMMP: Record<string, number>;
  decayPercent: Record<string, number>;
  durabilityIndex: number;
}

interface DurabilityChartProps {
  durability: DurabilityResult;
}

export default function DurabilityChart({ durability }: DurabilityChartProps) {
  const durations = Object.keys(durability.firstThirdMMP);

  const data = durations.map(d => ({
    duration: d,
    firstThird: durability.firstThirdMMP[d],
    lastThird: durability.lastThirdMMP[d],
    decay: durability.decayPercent[d],
  }));

  const indexColor = durability.durabilityIndex >= 80 ? 'text-positive' :
    durability.durabilityIndex >= 60 ? 'text-warning' : 'text-negative';

  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-text-primary">Durabilidad</h2>
        <div className="text-right">
          <span className={`text-lg font-bold ${indexColor}`}>{durability.durabilityIndex}</span>
          <span className="text-xs text-text-muted">/100</span>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <XAxis
              dataKey="duration"
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
              width={40}
              unit="W"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value, name) => [
                `${value}W`,
                name === 'firstThird' ? 'Primer tercio' : 'Ultimo tercio',
              ]}
            />
            <Legend
              formatter={(value: string) => value === 'firstThird' ? 'Primer tercio' : 'Ultimo tercio'}
              wrapperStyle={{ fontSize: '11px' }}
            />
            <Area dataKey="firstThird" fill="#00D4FF" fillOpacity={0.15} stroke="#00D4FF" strokeWidth={2} />
            <Area dataKey="lastThird" fill="#F59E0B" fillOpacity={0.15} stroke="#F59E0B" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Decay percentages */}
      <div className="flex flex-wrap gap-3 mt-3 pt-3 border-t border-border-subtle">
        {data.map(d => (
          <div key={d.duration} className="text-center">
            <p className="text-[10px] text-text-muted">{d.duration}</p>
            <p className={`text-xs font-bold ${d.decay < -10 ? 'text-negative' : d.decay < -5 ? 'text-warning' : 'text-positive'}`}>
              {d.decay.toFixed(1)}%
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
