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

interface LapsTableProps {
  laps: LapMetrics[];
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function LapsTable({ laps }: LapsTableProps) {
  if (!laps || laps.length === 0) return null;

  return (
    <div className="bg-bg-card border border-border-subtle rounded-xl p-4 overflow-x-auto">
      <h2 className="text-sm font-semibold text-text-primary mb-3">Vueltas</h2>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-text-muted border-b border-border-subtle">
            <th className="text-left py-2 pr-3 font-medium">Vuelta</th>
            <th className="text-right py-2 px-2 font-medium">Tiempo</th>
            <th className="text-right py-2 px-2 font-medium">Dist</th>
            <th className="text-right py-2 px-2 font-medium">Pot</th>
            <th className="text-right py-2 px-2 font-medium">FC</th>
            <th className="text-right py-2 px-2 font-medium">Cad</th>
            <th className="text-right py-2 px-2 font-medium">Vel</th>
            <th className="text-right py-2 pl-2 font-medium">Desn+</th>
          </tr>
        </thead>
        <tbody>
          {laps.map((lap, i) => (
            <tr key={i} className="border-b border-border-subtle/50 hover:bg-bg-card-hover transition-colors">
              <td className="py-2 pr-3 font-medium text-text-primary">{lap.name}</td>
              <td className="text-right py-2 px-2 text-text-secondary font-mono">{formatDuration(lap.durationSecs)}</td>
              <td className="text-right py-2 px-2 text-text-secondary font-mono">{lap.distanceKm.toFixed(1)}km</td>
              <td className="text-right py-2 px-2 text-accent font-mono font-medium">{lap.avgPower}W</td>
              <td className="text-right py-2 px-2 text-negative font-mono">{lap.avgHR}bpm</td>
              <td className="text-right py-2 px-2 text-text-secondary font-mono">{lap.avgCadence}</td>
              <td className="text-right py-2 px-2 text-text-secondary font-mono">{lap.avgSpeed.toFixed(1)}</td>
              <td className="text-right py-2 pl-2 text-positive font-mono">{lap.elevGain}m</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
