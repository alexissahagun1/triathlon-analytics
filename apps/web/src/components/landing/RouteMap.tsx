'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const ROUTE_COORDS: [number, number][] = [
  [-103.549, 20.435], [-103.551, 20.433], [-103.555, 20.430],
  [-103.560, 20.425], [-103.570, 20.418], [-103.580, 20.410],
  [-103.590, 20.400], [-103.600, 20.395], [-103.610, 20.388],
  [-103.620, 20.380], [-103.625, 20.375], [-103.630, 20.370],
  [-103.635, 20.365], [-103.640, 20.360], [-103.642, 20.358],
];

// Midpoint for centering
const CENTER: [number, number] = [
  ROUTE_COORDS.reduce((s, c) => s + c[0], 0) / ROUTE_COORDS.length,
  ROUTE_COORDS.reduce((s, c) => s + c[1], 0) / ROUTE_COORDS.length,
];

export default function RouteMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: CENTER,
      zoom: 11,
      pitch: 60,
      bearing: -20,
      attributionControl: false,
      interactive: true,
    });

    // Disable scroll zoom so it doesn't hijack page scroll
    map.scrollZoom.disable();

    mapRef.current = map;

    map.on('load', () => {
      // Add route as GeoJSON source with lineMetrics for gradient
      map.addSource('route', {
        type: 'geojson',
        lineMetrics: true,
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: ROUTE_COORDS,
          },
        },
      });

      // Route line — gradient from bike green to coral
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-width': 3.5,
          'line-gradient': [
            'interpolate',
            ['linear'],
            ['line-progress'],
            0, '#16A34A',
            1, '#D45B45',
          ],
        },
      });

      // Start marker
      new maplibregl.Marker({ color: '#16A34A', scale: 0.6 })
        .setLngLat(ROUTE_COORDS[0])
        .addTo(map);

      // End marker
      new maplibregl.Marker({ color: '#D45B45', scale: 0.6 })
        .setLngLat(ROUTE_COORDS[ROUTE_COORDS.length - 1])
        .addTo(map);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full rounded-lg overflow-hidden"
      style={{ height: '200px' }}
    />
  );
}
