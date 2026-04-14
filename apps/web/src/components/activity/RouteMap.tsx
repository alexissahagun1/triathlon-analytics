'use client';

import { useMemo, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';

interface Sample {
  lat: number;
  lon: number;
  watts: number;
  hr: number;
  alt: number;
  secs: number;
}

interface RouteMapProps {
  samples: Sample[];
  colorBy?: 'watts' | 'hr' | 'alt';
  highlightSecs?: number | null;
}

// Dynamic import to avoid SSR issues with Leaflet
const MapInner = dynamic(() => import('./RouteMapInner'), {
  ssr: false,
  loading: () => (
    <div className="h-64 sm:h-80 bg-bg-card border border-border-subtle rounded-xl flex items-center justify-center">
      <span className="text-sm text-text-muted">Cargando mapa...</span>
    </div>
  ),
});

export default function RouteMap({ samples, colorBy = 'watts', highlightSecs }: RouteMapProps) {
  return <MapInner samples={samples} colorBy={colorBy} highlightSecs={highlightSecs} />;
}
