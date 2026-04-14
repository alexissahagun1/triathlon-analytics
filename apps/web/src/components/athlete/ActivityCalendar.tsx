'use client';

import { useMemo } from 'react';

interface Activity {
  id: string;
  sport: string;
  startTime: string;
}

const sportDot: Record<string, string> = { swim: 'bg-ch-swim', bike: 'bg-ch-bike', run: 'bg-ch-run' };
const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export default function ActivityCalendar({ activities, month = new Date() }: { activities: Activity[]; month?: Date }) {
  const { totalDays, offset } = useMemo(() => {
    const y = month.getFullYear();
    const m = month.getMonth();
    const total = new Date(y, m + 1, 0).getDate();
    const first = new Date(y, m, 1).getDay();
    return { totalDays: total, offset: first === 0 ? 6 : first - 1 };
  }, [month]);

  const byDay = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const act of activities) {
      const d = new Date(act.startTime);
      if (d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear()) {
        const day = d.getDate();
        if (!map.has(day)) map.set(day, []);
        map.get(day)!.push(act.sport);
      }
    }
    return map;
  }, [activities, month]);

  const today = new Date();
  const isCurrent = today.getMonth() === month.getMonth() && today.getFullYear() === month.getFullYear();

  return (
    <div>
      <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-3">
        {month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
      </span>

      <div className="grid grid-cols-7 gap-0.5">
        {days.map(d => (
          <div key={d} className="text-[8px] font-data text-text-4 text-center pb-1">{d}</div>
        ))}

        {[...Array(offset)].map((_, i) => <div key={`e${i}`} />)}

        {[...Array(totalDays)].map((_, i) => {
          const day = i + 1;
          const sports = byDay.get(day) || [];
          const isToday = isCurrent && today.getDate() === day;

          return (
            <div
              key={day}
              className={`h-8 rounded flex flex-col items-center justify-center gap-0.5 text-[9px] font-data transition-colors ${
                isToday ? 'bg-accent-dim text-accent font-bold' :
                sports.length > 0 ? 'bg-surface-2 text-text-2' : 'text-text-4'
              }`}
            >
              {day}
              {sports.length > 0 && (
                <div className="flex gap-px">
                  {[...new Set(sports)].map(s => (
                    <span key={s} className={`w-1 h-1 rounded-full ${sportDot[s] || 'bg-text-4'}`} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
