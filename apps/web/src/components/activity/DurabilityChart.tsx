'use client';

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface DurabilityResult {
  firstThirdMMP: Record<string, number>;
  lastThirdMMP: Record<string, number>;
  decayPercent: Record<string, number>;
  durabilityIndex: number;
}

export default function DurabilityChart({ durability }: { durability: DurabilityResult }) {
  const keys = Object.keys(durability.firstThirdMMP);
  const data = keys.map(d => ({
    duration: d,
    first: durability.firstThirdMMP[d],
    last: durability.lastThirdMMP[d],
    decay: durability.decayPercent[d],
  }));

  const idxColor = durability.durabilityIndex >= 80 ? 'text-positive' :
    durability.durabilityIndex >= 60 ? 'text-warning' : 'text-danger';

  return (
    <div>
      {/* Score + decay summary */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-baseline gap-2">
          <span className={`text-[22px] font-data font-bold ${idxColor}`}>{durability.durabilityIndex}</span>
          <span className="text-[10px] text-text-4">/100</span>
        </div>
        <div className="flex gap-3">
          {data.map(d => (
            <div key={d.duration} className="text-right">
              <span className="text-[8px] font-data text-text-4 block">{d.duration}</span>
              <span className={`text-[10px] font-data font-medium ${d.decay < -10 ? 'text-danger' : d.decay < -5 ? 'text-warning' : 'text-positive'}`}>
                {d.decay.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="duration"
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
              formatter={(value, name) => [
                `${value}W`,
                name === 'first' ? '1er tercio' : 'Ultimo tercio',
              ]}
            />
            <Area dataKey="first" fill="var(--ch-power)" fillOpacity={0.08} stroke="var(--ch-power)" strokeWidth={1.5} />
            <Area dataKey="last" fill="var(--ch-speed)" fillOpacity={0.08} stroke="var(--ch-speed)" strokeWidth={1.5} strokeDasharray="4 2" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
