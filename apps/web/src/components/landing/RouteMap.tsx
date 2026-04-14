'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Ruta Boreal — Circuito JVC, Estadio Akron, Zapopan, Guadalajara
// 10km loop around Estadio Akron + Villa Panamericana
const RUTA_BOREAL: [number, number][] = [
  // Start — north of stadium, Av. del Bajio
  [-103.4680, 20.6850],
  [-103.4670, 20.6855],
  [-103.4655, 20.6858],
  [-103.4640, 20.6855],
  // East — heading south past stadium
  [-103.4620, 20.6845],
  [-103.4605, 20.6835],
  [-103.4590, 20.6820],
  [-103.4580, 20.6810],
  // Southeast — Villa Panamericana area
  [-103.4575, 20.6795],
  [-103.4570, 20.6780],
  [-103.4565, 20.6770],
  [-103.4555, 20.6755],
  // South — toward Av. Tepeyac
  [-103.4550, 20.6745],
  [-103.4555, 20.6735],
  [-103.4565, 20.6728],
  // Southwest — turning west
  [-103.4580, 20.6725],
  [-103.4600, 20.6728],
  [-103.4620, 20.6732],
  [-103.4640, 20.6738],
  // West side — heading north
  [-103.4660, 20.6745],
  [-103.4675, 20.6755],
  [-103.4690, 20.6770],
  [-103.4700, 20.6785],
  [-103.4705, 20.6800],
  [-103.4708, 20.6815],
  // Northwest — back to start
  [-103.4705, 20.6830],
  [-103.4698, 20.6840],
  [-103.4690, 20.6847],
  [-103.4680, 20.6850],
];

const CENTER: [number, number] = [-103.4630, 20.6790];

export default function RouteMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: CENTER,
      zoom: 14,
      pitch: 55,
      bearing: 30,
      attributionControl: false,
      interactive: true,
    });

    map.scrollZoom.disable();
    mapRef.current = map;

    map.on('load', () => {
      // Add 3D terrain if available
      map.addSource('terrain', {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        tileSize: 256,
        encoding: 'terrarium',
      });
      map.setTerrain({ source: 'terrain', exaggeration: 1.5 });

      // Route source with line metrics for gradient
      map.addSource('route', {
        type: 'geojson',
        lineMetrics: true,
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: RUTA_BOREAL,
          },
        },
      });

      // Glow layer (wider, transparent)
      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-width': 10,
          'line-color': '#D45B45',
          'line-opacity': 0.15,
          'line-blur': 6,
        },
      });

      // Main route line — gradient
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
            0.5, '#D45B45',
            1, '#16A34A',
          ],
        },
      });

      // Start/finish marker
      new maplibregl.Marker({ color: '#D45B45', scale: 0.5 })
        .setLngLat(RUTA_BOREAL[0])
        .addTo(map);

      // Slow auto-rotate for immersive feel
      let bearing = 30;
      let rafId = 0;
      let rotating = true;
      function rotate() {
        if (!rotating || !mapRef.current) return;
        bearing += 0.05;
        mapRef.current.setBearing(bearing);
        rafId = requestAnimationFrame(rotate);
      }

      // Start rotation after a short delay
      const timer = setTimeout(rotate, 1000);

      // Stop rotation on user interaction
      const stopRotation = () => {
        rotating = false;
        cancelAnimationFrame(rafId);
      };
      map.on('mousedown', stopRotation);
      map.on('touchstart', stopRotation);

      return () => {
        clearTimeout(timer);
        stopRotation();
      };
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
      style={{ height: '220px', boxShadow: 'var(--landing-shadow-card)' }}
      role="img"
      aria-label="Mapa 3D de ruta ciclista en Guadalajara"
    />
  );
}
