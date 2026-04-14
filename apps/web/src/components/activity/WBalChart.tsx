'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';

interface WBalResult {
  timeSeries: Array<{ secs: number; wBal: number }>;
  minWBal: number;
  timeBelow25Pct: number;
}

interface WBalChartProps {
  wBal: WBalResult;
  wPrime?: number;
}

function formatTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}m`;
}

export default function WBalChart({ wBal, wPrime = 20000 }: WBalChartProps) {
  const dangerLine = wPrime * 0.25;

  const data = wBal.timeSeries.map(p => ({
    ...p,
    wBalKJ: Math.round(p.wBal / 100) / 10,
    time: formatTime(p.secs),
  }));

  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-text-primary">W&apos;bal</h2>
        <div className="flex gap-4 text-xs text-text-muted">
          <span>Min: <span className="text-negative font-medium">{(wBal.minWBal / 1000).toFixed(1)}kJ</span></span>
          <span>Tiempo &lt;25%: <span className="text-warning font-medium">{Math.round(wBal.timeBelow25Pct / 60)}min</span></span>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <XAxis
              dataKey="secs"
              tickFormatter={formatTime}
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
              width={40}
              unit="kJ"
              tickFormatter={(v) => (v / 1000).toFixed(0)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelFormatter={(val) => formatTime(val as number)}
              formatter={(value: number) => [`${(value / 1000).toFixed(1)} kJ`, "W'bal"]}
            />
            <ReferenceLine
              y={dangerLine}
              stroke="var(--negative)"
              strokeDasharray="4 4"
              label={{ value: '25%', fontSize: 9, fill: 'var(--negative)' }}
            />
            <Area
              dataKey="wBal"
              fill="#00D4FF"
              fillOpacity={0.15}
              stroke="#00D4FF"
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
