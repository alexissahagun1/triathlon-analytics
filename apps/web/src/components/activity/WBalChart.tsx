'use client';

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';

interface WBalResult {
  timeSeries: Array<{ secs: number; wBal: number }>;
  minWBal: number;
  timeBelow25Pct: number;
}

function fmtTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}m`;
}

export default function WBalChart({ wBal, wPrime = 20000 }: { wBal: WBalResult; wPrime?: number }) {
  const dangerLine = wPrime * 0.25;

  return (
    <div>
      <div className="flex gap-6 mb-3">
        <div>
          <span className="text-[9px] font-data text-text-4 block">Min</span>
          <span className="text-[13px] font-data font-semibold text-danger">{(wBal.minWBal / 1000).toFixed(1)}kJ</span>
        </div>
        <div>
          <span className="text-[9px] font-data text-text-4 block">&lt;25%</span>
          <span className="text-[13px] font-data font-semibold text-warning">{Math.round(wBal.timeBelow25Pct / 60)}min</span>
        </div>
      </div>

      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={wBal.timeSeries} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="secs"
              tickFormatter={fmtTime}
              tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
              axisLine={false}
              tickLine={false}
              width={36}
              tickFormatter={v => `${(v / 1000).toFixed(0)}`}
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
              formatter={(value: any) => [`${(Number(value) / 1000).toFixed(1)} kJ`, "W'bal"]}
            />
            <ReferenceLine y={dangerLine} stroke="var(--danger)" strokeDasharray="3 4" strokeOpacity={0.5} />
            <Area
              dataKey="wBal"
              fill="var(--ch-power)"
              fillOpacity={0.06}
              stroke="var(--ch-power)"
              strokeWidth={1.2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
