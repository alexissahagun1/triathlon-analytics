'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Alpe d'Huez — one of the most iconic cycling climbs in the world
// 21 hairpin bends, 13.8km, 1,071m elevation gain
const ALPE_DHUEZ: [number, number][] = [
  [6.0710, 45.0540], // Le Bourg-d'Oisans (start)
  [6.0720, 45.0560],
  [6.0735, 45.0585],
  [6.0715, 45.0610], // Hairpin 21
  [6.0740, 45.0630],
  [6.0720, 45.0655], // Hairpin 19
  [6.0750, 45.0675],
  [6.0730, 45.0700], // Hairpin 17
  [6.0755, 45.0720],
  [6.0735, 45.0745], // Hairpin 15
  [6.0760, 45.0765],
  [6.0740, 45.0790], // Hairpin 13
  [6.0765, 45.0810],
  [6.0745, 45.0830], // Hairpin 11
  [6.0770, 45.0850],
  [6.0750, 45.0870], // Hairpin 9
  [6.0775, 45.0890],
  [6.0760, 45.0910], // Hairpin 7
  [6.0780, 45.0935],
  [6.0765, 45.0955], // Hairpin 5
  [6.0785, 45.0975],
  [6.0770, 45.0995], // Hairpin 3
  [6.0790, 45.1015],
  [6.0775, 45.1030], // Hairpin 1
  [6.0785, 45.1045],
  [6.0795, 45.1060], // Alpe d'Huez summit
];

const CENTER: [number, number] = [6.0750, 45.0800];

export default function RouteMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      center: CENTER,
      zoom: 12.5,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      interactive: true,
    });

    map.scrollZoom.disable();
    mapRef.current = map;

    map.on('load', () => {
      // Route source
      map.addSource('route', {
        type: 'geojson',
        lineMetrics: true,
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: ALPE_DHUEZ,
          },
        },
      });

      // Route glow
      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-width': 8,
          'line-color': '#D45B45',
          'line-opacity': 0.12,
          'line-blur': 4,
        },
      });

      // Main route line — gradient green to coral (start to summit)
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-width': 3,
          'line-gradient': [
            'interpolate',
            ['linear'],
            ['line-progress'],
            0, '#16A34A',
            0.5, '#EA580C',
            1, '#D45B45',
          ],
        },
      });

      // Start marker (green)
      new maplibregl.Marker({ color: '#16A34A', scale: 0.5 })
        .setLngLat(ALPE_DHUEZ[0])
        .addTo(map);

      // Summit marker (coral)
      new maplibregl.Marker({ color: '#D45B45', scale: 0.5 })
        .setLngLat(ALPE_DHUEZ[ALPE_DHUEZ.length - 1])
        .addTo(map);
    });

    return () => {
      mapRef.current = null;
      map.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full rounded-lg overflow-hidden"
      style={{ height: '220px' }}
      role="img"
      aria-label="Mapa de Alpe d'Huez — subida icónica del ciclismo profesional"
    />
  );
}
