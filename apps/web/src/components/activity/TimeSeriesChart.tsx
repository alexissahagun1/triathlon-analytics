'use client';

import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Brush,
  ReferenceLine,
} from 'recharts';

interface Sample {
  secs: number;
  watts: number;
  hr: number;
  cad: number;
  alt: number;
  temp: number;
  [key: string]: number;
}

interface TimeSeriesChartProps {
  samples: Sample[];
  laps?: { name: string; startSecs: number }[];
  onHover?: (secs: number | null) => void;
}

const channels = [
  { key: 'watts', label: 'Potencia', color: 'var(--ch-power)', unit: 'W' },
  { key: 'hr', label: 'FC', color: 'var(--ch-hr)', unit: 'bpm' },
  { key: 'cad', label: 'Cadencia', color: 'var(--ch-cadence)', unit: 'rpm' },
  { key: 'alt', label: 'Altitud', color: 'var(--ch-elevation)', unit: 'm', area: true },
  { key: 'temp', label: 'Temp', color: 'var(--ch-temp)', unit: '\u00b0C' },
];

function fmtTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}m`;
}

export default function TimeSeriesChart({ samples, laps, onHover }: TimeSeriesChartProps) {
  const [active, setActive] = useState<Set<string>>(new Set(['watts', 'hr', 'alt']));

  const toggle = (key: string) => {
    setActive(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const data = useMemo(() => samples, [samples]);
  const activeChannels = channels.filter(c => active.has(c.key));

  return (
    <div>
      {/* Channel selector — inline text toggles, not chunky chips */}
      <div className="flex items-center gap-3 mb-3">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4">Canales</span>
        {channels.map(c => (
          <button
            key={c.key}
            onClick={() => toggle(c.key)}
            className={`text-[10px] font-medium transition-all duration-200 ${
              active.has(c.key)
                ? 'font-semibold'
                : 'text-text-4 hover:text-text-3'
            }`}
            style={active.has(c.key) ? { color: c.color } : {}}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="h-56 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 4, right: 0, bottom: 0, left: 0 }}
            onMouseMove={(e: any) => {
              if (e?.activePayload?.[0] && onHover) onHover(e.activePayload[0].payload.secs);
            }}
            onMouseLeave={() => onHover?.(null)}
          >
            <XAxis
              dataKey="secs"
              tickFormatter={fmtTime}
              tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: 'var(--text-4)' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />

            {activeChannels.map((c, i) => (
              <YAxis
                key={c.key}
                yAxisId={c.key}
                orientation={i % 2 === 0 ? 'left' : 'right'}
                tick={{ fontSize: 9, fontFamily: 'var(--font-data)', fill: c.color }}
                axisLine={false}
                tickLine={false}
                width={36}
                hide={i >= 2}
              />
            ))}

            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--border-2)',
                borderRadius: '4px',
                fontSize: '10px',
                fontFamily: 'var(--font-data)',
                padding: '6px 10px',
              }}
              labelFormatter={(v: any) => fmtTime(v as number)}
              formatter={(value: any, name: any) => {
                const ch = channels.find(c => c.key === name);
                return [`${Math.round(value)} ${ch?.unit || ''}`, ch?.label || name];
              }}
            />

            {laps?.map((lap, i) => (
              <ReferenceLine
                key={i}
                x={lap.startSecs}
                yAxisId={activeChannels[0]?.key || 'watts'}
                stroke="var(--border-2)"
                strokeDasharray="2 4"
              />
            ))}

            {activeChannels.map(c =>
              c.area ? (
                <Area
                  key={c.key}
                  yAxisId={c.key}
                  dataKey={c.key}
                  fill={c.color}
                  fillOpacity={0.06}
                  stroke={c.color}
                  strokeWidth={1}
                  strokeOpacity={0.4}
                  dot={false}
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  key={c.key}
                  yAxisId={c.key}
                  dataKey={c.key}
                  stroke={c.color}
                  strokeWidth={1.2}
                  dot={false}
                  isAnimationActive={false}
                />
              )
            )}

            <Brush
              dataKey="secs"
              height={16}
              stroke="var(--border-2)"
              fill="var(--surface-1)"
              tickFormatter={fmtTime}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
