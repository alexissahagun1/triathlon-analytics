/** Format seconds as duration: "4h06" or "32m" */
export function fmtDuration(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${m}m`;
}

/** Format seconds as time label: "1:32" or "45m" */
export function fmtTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}m`;
}

/** Format seconds for zone bars: "1h32m" or "45m" */
export function fmtZoneTime(secs: number): string {
  const m = Math.floor(secs / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h${m % 60}m` : `${m}m`;
}
