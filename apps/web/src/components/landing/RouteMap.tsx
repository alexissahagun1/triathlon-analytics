'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Alpe d'Huez (D211) — real GPS coordinates from OSRM routing API
// Le Bourg-d'Oisans → Alpe d'Huez village, 13.7km, 21 hairpins
// 69 points, Douglas-Peucker simplified from 1090 raw road-snapped points
const ALPE_DHUEZ: [number, number][] = [
  [6.032068, 45.054003],
  [6.032478, 45.053055],
  [6.034995, 45.053083],
  [6.035373, 45.054733],
  [6.033684, 45.055901],
  [6.036071, 45.05803],
  [6.03805, 45.059184],
  [6.037023, 45.062722],
  [6.040115, 45.065172],
  [6.038697, 45.070248],
  [6.039019, 45.07182],
  [6.039294, 45.071786],
  [6.039343, 45.070474],
  [6.040836, 45.069225],
  [6.042055, 45.06644],
  [6.041743, 45.067613],
  [6.04198, 45.068016],
  [6.041986, 45.06741],
  [6.043278, 45.065956],
  [6.042676, 45.068866],
  [6.042906, 45.068146],
  [6.043982, 45.06722],
  [6.045871, 45.070012],
  [6.048165, 45.071903],
  [6.046668, 45.071073],
  [6.044266, 45.071027],
  [6.04653, 45.071702],
  [6.047796, 45.073459],
  [6.048507, 45.073677],
  [6.051268, 45.072508],
  [6.049688, 45.073961],
  [6.049369, 45.074763],
  [6.047628, 45.074904],
  [6.049824, 45.075173],
  [6.050291, 45.074458],
  [6.052177, 45.073255],
  [6.050199, 45.075891],
  [6.047279, 45.076574],
  [6.050813, 45.076438],
  [6.052444, 45.074776],
  [6.051626, 45.076819],
  [6.049477, 45.078048],
  [6.047814, 45.077929],
  [6.050043, 45.078404],
  [6.053428, 45.077088],
  [6.054663, 45.079173],
  [6.054936, 45.080683],
  [6.056704, 45.080176],
  [6.057237, 45.080443],
  [6.057125, 45.080787],
  [6.057889, 45.081667],
  [6.056339, 45.081956],
  [6.055968, 45.082882],
  [6.053833, 45.081962],
  [6.052539, 45.081934],
  [6.052712, 45.080723],
  [6.05237, 45.07995],
  [6.048866, 45.080696],
  [6.047507, 45.080254],
  [6.045287, 45.081171],
  [6.041544, 45.080266],
  [6.039607, 45.083834],
  [6.036847, 45.084569],
  [6.035722, 45.085773],
  [6.03612, 45.087829],
  [6.033684, 45.089638],
  [6.033572, 45.090723],
  [6.034337, 45.091635],
  [6.033976, 45.091776],
];

// Center on the middle of the climb
const CENTER: [number, number] = [6.045, 45.073];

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
        .setLngLat(ALPE_DHUEZ[0])
        .addTo(map);

      // Summit marker
      new maplibregl.Marker({ color: '#D45B45', scale: 0.4 })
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
      style={{ height: '200px' }}
      role="img"
      aria-label="Mapa de Alpe d'Huez — 21 horquillas, 13.7km de subida"
    />
  );
}
