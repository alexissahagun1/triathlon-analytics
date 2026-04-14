'use client';

import { useMemo, useState } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker } from 'react-leaflet';
import type { LatLngExpression } from 'leaflet';

interface Sample {
  lat: number;
  lon: number;
  watts: number;
  hr: number;
  alt: number;
  secs: number;
}

interface Props {
  samples: Sample[];
  colorBy: 'watts' | 'hr' | 'alt';
  highlightSecs?: number | null;
}

function interpolateColor(value: number, min: number, max: number): string {
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  // Blue -> Cyan -> Green -> Yellow -> Red
  const hue = (1 - ratio) * 240;
  return `hsl(${hue}, 85%, 55%)`;
}

export default function RouteMapInner({ samples, colorBy, highlightSecs }: Props) {
  const [activeColorBy, setActiveColorBy] = useState(colorBy);

  const validSamples = useMemo(
    () => samples.filter(s => s.lat !== 0 && s.lon !== 0),
    [samples]
  );

  const center = useMemo<LatLngExpression>(() => {
    if (validSamples.length === 0) return [40.4168, -3.7038];
    const mid = Math.floor(validSamples.length / 2);
    return [validSamples[mid].lat, validSamples[mid].lon];
  }, [validSamples]);

  const { segments, bounds } = useMemo(() => {
    const vals = validSamples.map(s => s[activeColorBy]);
    const min = Math.min(...vals);
    const max = Math.max(...vals);

    const segs: { positions: LatLngExpression[]; color: string }[] = [];
    for (let i = 0; i < validSamples.length - 1; i++) {
      const s = validSamples[i];
      const next = validSamples[i + 1];
      segs.push({
        positions: [[s.lat, s.lon], [next.lat, next.lon]],
        color: interpolateColor(s[activeColorBy], min, max),
      });
    }

    const lats = validSamples.map(s => s.lat);
    const lons = validSamples.map(s => s.lon);
    const b: [[number, number], [number, number]] = [
      [Math.min(...lats), Math.min(...lons)],
      [Math.max(...lats), Math.max(...lons)],
    ];

    return { segments: segs, bounds: b };
  }, [validSamples, activeColorBy]);

  const highlightPos = useMemo<LatLngExpression | null>(() => {
    if (highlightSecs == null || validSamples.length === 0) return null;
    const closest = validSamples.reduce((prev, curr) =>
      Math.abs(curr.secs - highlightSecs) < Math.abs(prev.secs - highlightSecs) ? curr : prev
    );
    return [closest.lat, closest.lon];
  }, [highlightSecs, validSamples]);

  if (validSamples.length < 2) {
    return (
      <div className="h-64 sm:h-80 bg-bg-card border border-border-subtle rounded-xl flex items-center justify-center">
        <span className="text-sm text-text-muted">Sin datos GPS</span>
      </div>
    );
  }

  const colorOptions = [
    { key: 'watts' as const, label: 'Potencia' },
    { key: 'hr' as const, label: 'FC' },
    { key: 'alt' as const, label: 'Altitud' },
  ];

  return (
    <div className="relative bg-bg-card border border-border-subtle rounded-xl overflow-hidden">
      {/* Color-by selector */}
      <div className="absolute top-3 right-3 z-[1000] flex gap-1 bg-bg-primary/90 backdrop-blur-sm rounded-lg p-1">
        {colorOptions.map(opt => (
          <button
            key={opt.key}
            onClick={() => setActiveColorBy(opt.key)}
            className={`text-[10px] font-medium px-2 py-1 rounded-md transition-colors ${
              activeColorBy === opt.key
                ? 'bg-accent text-bg-primary'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <MapContainer
        bounds={bounds}
        className="h-64 sm:h-80"
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
        {segments.map((seg, i) => (
          <Polyline key={i} positions={seg.positions} color={seg.color} weight={3} opacity={0.9} />
        ))}
        {highlightPos && (
          <CircleMarker
            center={highlightPos}
            radius={6}
            fillColor="#00D4FF"
            fillOpacity={1}
            color="#FFFFFF"
            weight={2}
          />
        )}
      </MapContainer>
    </div>
  );
}
