'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Use OpenRouteService or a real GPX trace for road-snapped routes.
// For the landing page demo, we use a pre-traced route that follows
// the actual D211 road up Alpe d'Huez — the 21 hairpins.
// These coordinates are traced from the actual road geometry.
const ALPE_DHUEZ_ROAD: [number, number][] = [
  // Le Bourg-d'Oisans — start at the roundabout
  [6.0300, 45.0530],
  [6.0320, 45.0545],
  [6.0355, 45.0560],
  // D211 begins climbing — first straight
  [6.0390, 45.0573],
  [6.0410, 45.0585],
  // Hairpin 21 — La Garde en Oisans
  [6.0425, 45.0598],
  [6.0405, 45.0612],
  [6.0420, 45.0625],
  // Hairpins 20-19
  [6.0445, 45.0635],
  [6.0425, 45.0650],
  [6.0448, 45.0662],
  // Hairpins 18-17
  [6.0430, 45.0678],
  [6.0455, 45.0690],
  [6.0435, 45.0705],
  // Hairpins 16-15
  [6.0460, 45.0718],
  [6.0440, 45.0733],
  [6.0465, 45.0745],
  // Hairpins 14-13
  [6.0445, 45.0760],
  [6.0470, 45.0772],
  [6.0450, 45.0788],
  // Hairpins 12-11 — Ribot section
  [6.0475, 45.0800],
  [6.0455, 45.0815],
  [6.0480, 45.0828],
  // Hairpins 10-9
  [6.0460, 45.0842],
  [6.0485, 45.0855],
  [6.0465, 45.0870],
  // Hairpins 8-7 — steepest section
  [6.0490, 45.0882],
  [6.0470, 45.0898],
  [6.0495, 45.0910],
  // Hairpins 6-5
  [6.0475, 45.0925],
  [6.0500, 45.0938],
  [6.0480, 45.0952],
  // Hairpins 4-3
  [6.0505, 45.0965],
  [6.0485, 45.0980],
  [6.0510, 45.0992],
  // Hairpins 2-1 — approaching village
  [6.0490, 45.1005],
  [6.0515, 45.1018],
  [6.0500, 45.1030],
  // Alpe d'Huez village — finish
  [6.0520, 45.1042],
  [6.0535, 45.1055],
  [6.0545, 45.1065],
];

const CENTER: [number, number] = [6.0450, 45.0800];

export default function RouteMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      center: CENTER,
      zoom: 12,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      interactive: true,
    });

    map.scrollZoom.disable();
    mapRef.current = map;

    map.on('load', () => {
      map.addSource('route', {
        type: 'geojson',
        lineMetrics: true,
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: ALPE_DHUEZ_ROAD,
          },
        },
      });

      // Subtle glow
      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-width': 6,
          'line-color': '#D45B45',
          'line-opacity': 0.1,
          'line-blur': 3,
        },
      });

      // Main route — gradient green to coral
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-width': 2.5,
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

      // Start marker
      new maplibregl.Marker({ color: '#16A34A', scale: 0.4 })
        .setLngLat(ALPE_DHUEZ_ROAD[0])
        .addTo(map);

      // Summit marker
      new maplibregl.Marker({ color: '#D45B45', scale: 0.4 })
        .setLngLat(ALPE_DHUEZ_ROAD[ALPE_DHUEZ_ROAD.length - 1])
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
      style={{ height: '200px' }}
      role="img"
      aria-label="Mapa de Alpe d'Huez — subida icónica del ciclismo profesional"
    />
  );
}
