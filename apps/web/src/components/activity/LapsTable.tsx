'use client';

interface LapMetrics {
  name: string;
  durationSecs: number;
  distanceKm: number;
  avgPower: number;
  avgHR: number;
  avgCadence: number;
  avgSpeed: number;
  elevGain: number;
}

function fmtDur(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export default function LapsTable({ laps }: { laps: LapMetrics[] }) {
  if (!laps?.length) return null;

  const cols = ['', 'Tiempo', 'Dist', 'Pot', 'FC', 'Cad', 'Vel', 'D+'];

  return (
    <div className="overflow-x-auto -mx-5 px-5">
      <table className="w-full text-[10px] font-data">
        <thead>
          <tr className="border-b border-border-1">
            {cols.map(c => (
              <th key={c} className="text-left py-2 pr-4 font-semibold text-text-4 tracking-wider uppercase text-[8px]">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {laps.map((lap, i) => (
            <tr key={i} className="border-b border-border-1 hover:bg-surface-1/30 transition-colors duration-100">
              <td className="py-2 pr-4 text-text-2 font-medium">{lap.name}</td>
              <td className="py-2 pr-4 text-text-3">{fmtDur(lap.durationSecs)}</td>
              <td className="py-2 pr-4 text-text-3">{lap.distanceKm.toFixed(1)}</td>
              <td className="py-2 pr-4 text-accent font-medium">{lap.avgPower}</td>
              <td className="py-2 pr-4 text-ch-hr">{lap.avgHR}</td>
              <td className="py-2 pr-4 text-text-3">{lap.avgCadence}</td>
              <td className="py-2 pr-4 text-text-3">{lap.avgSpeed.toFixed(1)}</td>
              <td className="py-2 text-positive">{lap.elevGain}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
