'use client';

import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';

interface LRBalanceDynamic {
  timeSeries: Array<{ secs: number; leftPercent: number; rightPercent: number }>;
  byIntensity: Array<{ zone: string; leftPercent: number; rightPercent: number; sampleCount: number }>;
}

function fmtTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}m`;
}

export default function BalanceChart({ balance }: { balance: LRBalanceDynamic }) {
  return (
    <div className="space-y-6">
      {/* Time series */}
      <div>
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-2">
          Balance en el tiempo
        </span>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={balance.timeSeries} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <XAxis
                dataKey="secs"
                tickFormatter={fmtTime}
                tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[45, 55]}
                tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--surface-2)',
                  border: '1px solid var(--border-2)',
                  borderRadius: '4px',
                  fontSize: '10px',
                  fontFamily: 'var(--font-data)',
                }}
                labelFormatter={(v: any) => fmtTime(v as number)}
                formatter={(value, name) => [
                  `${Number(value).toFixed(1)}%`,
                  name === 'leftPercent' ? 'Izq' : 'Der',
                ]}
              />
              <ReferenceLine y={50} stroke="var(--border-2)" strokeDasharray="2 4" />
              <Line dataKey="leftPercent" stroke="var(--ch-cadence)" strokeWidth={1.2} dot={false} isAnimationActive={false} />
              <Line dataKey="rightPercent" stroke="var(--ch-speed)" strokeWidth={1.2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* By intensity */}
      <div>
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-2">
          Por intensidad
        </span>
        <div className="h-28">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={balance.byIntensity} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <XAxis
                type="number"
                domain={[44, 56]}
                tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="zone"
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
                  `${Number(value).toFixed(1)}%`,
                  name === 'leftPercent' ? 'Izq' : 'Der',
                ]}
              />
              <ReferenceLine x={50} stroke="var(--border-2)" strokeDasharray="2 4" />
              <Bar dataKey="leftPercent" fill="var(--ch-cadence)" fillOpacity={0.7} barSize={8} radius={[2, 2, 2, 2]} />
              <Bar dataKey="rightPercent" fill="var(--ch-speed)" fillOpacity={0.7} barSize={8} radius={[2, 2, 2, 2]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
