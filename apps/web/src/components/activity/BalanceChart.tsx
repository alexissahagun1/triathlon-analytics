'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';

interface LRBalanceDynamic {
  timeSeries: Array<{ secs: number; leftPercent: number; rightPercent: number }>;
  byIntensity: Array<{ zone: string; leftPercent: number; rightPercent: number; sampleCount: number }>;
}

interface BalanceChartProps {
  balance: LRBalanceDynamic;
}

function formatTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}m`;
}

export default function BalanceChart({ balance }: BalanceChartProps) {
  const timeData = balance.timeSeries.map(p => ({
    ...p,
    time: formatTime(p.secs),
  }));

  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4 space-y-6">
      <h2 className="text-sm font-semibold text-text-primary">Balance L/R</h2>

      {/* Time series */}
      <div>
        <h3 className="text-xs text-text-muted mb-2">A lo largo del tiempo</h3>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeData}>
              <XAxis
                dataKey="secs"
                tickFormatter={formatTime}
                tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[45, 55]}
                tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                axisLine={false}
                tickLine={false}
                width={30}
                unit="%"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                labelFormatter={(val) => formatTime(val as number)}
                formatter={(value, name) => [
                  `${Number(value).toFixed(1)}%`,
                  name === 'leftPercent' ? 'Izquierda' : 'Derecha',
                ]}
              />
              <ReferenceLine y={50} stroke="var(--border-subtle)" strokeDasharray="3 3" />
              <Line dataKey="leftPercent" stroke="#3B82F6" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              <Line dataKey="rightPercent" stroke="#F59E0B" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* By intensity */}
      <div>
        <h3 className="text-xs text-text-muted mb-2">Por intensidad</h3>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={balance.byIntensity} layout="vertical">
              <XAxis
                type="number"
                domain={[44, 56]}
                tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                axisLine={false}
                tickLine={false}
                unit="%"
              />
              <YAxis
                type="category"
                dataKey="zone"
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
                formatter={(value, name) => [
                  `${Number(value).toFixed(1)}%`,
                  name === 'leftPercent' ? 'Izq' : 'Der',
                ]}
              />
              <ReferenceLine x={50} stroke="var(--border-subtle)" strokeDasharray="3 3" />
              <Bar dataKey="leftPercent" fill="#3B82F6" fillOpacity={0.8} barSize={10} />
              <Bar dataKey="rightPercent" fill="#F59E0B" fillOpacity={0.8} barSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
