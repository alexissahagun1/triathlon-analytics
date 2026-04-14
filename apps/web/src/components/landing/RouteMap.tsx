'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Circuito JVC — Estadio Akron, Zapopan, Guadalajara
// Real GPS coordinates from OpenStreetMap
const JVC_LOOP: [number, number][] = [
  // Start — southeast corner
  [-103.4613, 20.6796],
  [-103.4627, 20.6797],
  [-103.4640, 20.6800],
  [-103.4648, 20.6804],
  [-103.4666, 20.6805],
  [-103.4679, 20.6805],
  [-103.4682, 20.6806],
  [-103.4683, 20.6815],
  // West side — going north
  [-103.4684, 20.6810],
  [-103.4695, 20.6818],
  [-103.4700, 20.6825],
  [-103.4704, 20.6838],
  [-103.4704, 20.6853],
  [-103.4703, 20.6868],
  [-103.4704, 20.6879],
  [-103.4707, 20.6881],
  // North diagonal — going northeast
  [-103.4703, 20.6886],
  [-103.4692, 20.6894],
  [-103.4675, 20.6906],
  [-103.4667, 20.6912],
  [-103.4628, 20.6941],
  [-103.4619, 20.6945],
  // Return south — northeast to east
  [-103.4620, 20.6948],
  [-103.4634, 20.6938],
  [-103.4648, 20.6928],
  [-103.4668, 20.6913],
  [-103.4679, 20.6905],
  [-103.4704, 20.6887],
  [-103.4709, 20.6884],
  // East side — back south to start
  [-103.4601, 20.6848],
  [-103.4641, 20.6849],
  [-103.4649, 20.6853],
  [-103.4660, 20.6853],
  [-103.4670, 20.6851],
  [-103.4678, 20.6846],
  [-103.4683, 20.6836],
  [-103.4683, 20.6815],
  // Close the loop
  [-103.4613, 20.6796],
];

const CENTER: [number, number] = [-103.4660, 20.6870];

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
            coordinates: JVC_LOOP,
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
        .setLngLat(JVC_LOOP[0])
        .addTo(map);

      // Slow auto-rotate for immersive feel
      let bearing = 30;
      function rotate() {
        if (!mapRef.current) return;
        bearing += 0.05;
        mapRef.current.setBearing(bearing);
        requestAnimationFrame(rotate);
      }

      // Start rotation after a short delay
      const timer = setTimeout(rotate, 1000);

      // Stop rotation on user interaction
      map.on('mousedown', () => {
        mapRef.current = null; // stops the rotate loop
      });
      map.on('touchstart', () => {
        mapRef.current = null;
      });

      return () => clearTimeout(timer);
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
    />
  );
}
