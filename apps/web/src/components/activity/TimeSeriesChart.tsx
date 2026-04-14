'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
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
  kph: number;
  [key: string]: number;
}

interface TimeSeriesChartProps {
  samples: Sample[];
  laps?: { name: string; startSecs: number }[];
  onHover?: (secs: number | null) => void;
}

const channels = [
  { key: 'watts', label: 'Potencia', color: '#00D4FF', unit: 'W' },
  { key: 'hr', label: 'FC', color: '#F43F5E', unit: 'bpm' },
  { key: 'cad', label: 'Cadencia', color: '#F59E0B', unit: 'rpm' },
  { key: 'alt', label: 'Altitud', color: '#10B981', unit: 'm', isArea: true },
  { key: 'temp', label: 'Temp', color: '#8B5CF6', unit: 'C' },
];

function formatTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}`;
  return `${m}m`;
}

export default function TimeSeriesChart({ samples, laps, onHover }: TimeSeriesChartProps) {
  const [active, setActive] = useState<Set<string>>(new Set(['watts', 'hr', 'alt']));

  const toggle = (key: string) => {
    setActive(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const data = useMemo(() => samples.map(s => ({
    ...s,
    time: formatTime(s.secs),
  })), [samples]);

  const activeChannels = channels.filter(c => active.has(c.key));

  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4">
      {/* Channel toggles */}
      <div className="flex flex-wrap gap-2 mb-4">
        {channels.map(c => (
          <button
            key={c.key}
            onClick={() => toggle(c.key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
              active.has(c.key)
                ? 'border-transparent text-bg-primary'
                : 'border-border-subtle text-text-muted hover:text-text-secondary'
            }`}
            style={active.has(c.key) ? { backgroundColor: c.color } : {}}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="h-64 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            onMouseMove={(e) => {
              if (e?.activePayload?.[0] && onHover) {
                onHover(e.activePayload[0].payload.secs);
              }
            }}
            onMouseLeave={() => onHover?.(null)}
          >
            <XAxis
              dataKey="secs"
              tickFormatter={formatTime}
              tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
            />

            {activeChannels.map((c, i) => (
              <YAxis
                key={c.key}
                yAxisId={c.key}
                orientation={i % 2 === 0 ? 'left' : 'right'}
                tick={{ fontSize: 10, fill: c.color }}
                axisLine={false}
                tickLine={false}
                width={40}
                hide={i >= 2}
              />
            ))}

            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelFormatter={(val) => formatTime(val as number)}
              formatter={(value: number, name: string) => {
                const ch = channels.find(c => c.key === name);
                return [`${Math.round(value)} ${ch?.unit || ''}`, ch?.label || name];
              }}
            />

            {/* Lap lines */}
            {laps?.map((lap, i) => (
              <ReferenceLine
                key={i}
                x={lap.startSecs}
                yAxisId={activeChannels[0]?.key || 'watts'}
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
                label={{ value: lap.name, fontSize: 9, fill: 'var(--text-muted)' }}
              />
            ))}

            {activeChannels.map(c =>
              c.isArea ? (
                <Area
                  key={c.key}
                  yAxisId={c.key}
                  dataKey={c.key}
                  fill={c.color}
                  fillOpacity={0.1}
                  stroke={c.color}
                  strokeWidth={1}
                  dot={false}
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  key={c.key}
                  yAxisId={c.key}
                  dataKey={c.key}
                  stroke={c.color}
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              )
            )}

            <Brush
              dataKey="secs"
              height={20}
              stroke="var(--border-subtle)"
              fill="var(--bg-primary)"
              tickFormatter={formatTime}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
