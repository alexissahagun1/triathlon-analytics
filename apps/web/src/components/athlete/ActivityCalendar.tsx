'use client';

import { useMemo } from 'react';

interface Activity {
  id: string;
  sport: string;
  startTime: string;
}

interface ActivityCalendarProps {
  activities: Activity[];
  month?: Date;
}

const sportDotColors: Record<string, string> = {
  swim: 'bg-swim',
  bike: 'bg-bike',
  run: 'bg-run',
};

const dayNames = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];

export default function ActivityCalendar({ activities, month = new Date() }: ActivityCalendarProps) {
  const { days, startOffset } = useMemo(() => {
    const year = month.getFullYear();
    const m = month.getMonth();
    const totalDays = new Date(year, m + 1, 0).getDate();
    const firstDayOfWeek = new Date(year, m, 1).getDay();
    // Convert Sunday=0 to Monday=0 start
    const offset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    return { days: totalDays, startOffset: offset };
  }, [month]);

  const activityByDay = useMemo(() => {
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
  const isCurrentMonth = today.getMonth() === month.getMonth() && today.getFullYear() === month.getFullYear();

  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4">
      <h2 className="text-sm font-semibold text-text-primary mb-3">
        {month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
      </h2>

      {/* Day names header */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {dayNames.map(d => (
          <div key={d} className="text-[10px] text-text-muted text-center font-medium">
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Empty cells for offset */}
        {[...Array(startOffset)].map((_, i) => (
          <div key={`empty-${i}`} className="h-9" />
        ))}

        {/* Day cells */}
        {[...Array(days)].map((_, i) => {
          const day = i + 1;
          const sports = activityByDay.get(day) || [];
          const isToday = isCurrentMonth && today.getDate() === day;

          return (
            <div
              key={day}
              className={`h-9 rounded-lg flex flex-col items-center justify-center gap-0.5 text-xs transition-colors ${
                isToday
                  ? 'bg-accent/20 text-accent font-bold'
                  : sports.length > 0
                  ? 'bg-bg-card-hover text-text-primary'
                  : 'text-text-muted'
              }`}
            >
              <span className="text-[10px]">{day}</span>
              {sports.length > 0 && (
                <div className="flex gap-0.5">
                  {[...new Set(sports)].map(sport => (
                    <span
                      key={sport}
                      className={`w-1 h-1 rounded-full ${sportDotColors[sport] || 'bg-text-muted'}`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex gap-3 mt-3 pt-3 border-t border-border-subtle justify-center">
        {Object.entries({ swim: 'Natacion', bike: 'Ciclismo', run: 'Running' }).map(([sport, label]) => (
          <div key={sport} className="flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${sportDotColors[sport]}`} />
            <span className="text-[10px] text-text-muted">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
