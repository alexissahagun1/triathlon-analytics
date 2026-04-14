'use client';

import { useEffect, useRef, useCallback } from 'react';

// Simplex-like noise using sin combinations (lightweight, no dependency)
function noise2D(x: number, y: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = noise2D(ix, iy);
  const n10 = noise2D(ix + 1, iy);
  const n01 = noise2D(ix, iy + 1);
  const n11 = noise2D(ix + 1, iy + 1);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbm(x: number, y: number): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < 4; i++) {
    value += amplitude * smoothNoise(x * frequency, y * frequency);
    amplitude *= 0.5;
    frequency *= 2;
  }
  return value;
}

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speed: number;
  life: number;
}

export default function FlowField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const rafRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const timeRef = useRef(0);
  const readyRef = useRef(false);

  const initParticles = useCallback((w: number, h: number) => {
    const count = Math.min(2500, Math.floor((w * h) / 400));
    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        speed: 0.3 + Math.random() * 0.7,
        life: Math.random() * 200 + 100,
      });
    }
    particlesRef.current = particles;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Respect reduced motion
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!readyRef.current) {
        initParticles(w, h);
        readyRef.current = true;
      }
    }

    resize();
    window.addEventListener('resize', resize);

    const handleMouse = (e: MouseEvent) => {
      const rect = canvas!.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    canvas.addEventListener('mousemove', handleMouse);

    // Get particle color from CSS variable
    const style = getComputedStyle(document.documentElement);
    const particleColor = style.getPropertyValue('--landing-particle').trim() || '#D4D0CB';
    const bgColor = style.getPropertyValue('--landing-bg').trim() || '#FAFAF9';

    function animate() {
      timeRef.current += 0.003;
      const t = timeRef.current;
      const particles = particlesRef.current;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // Semi-transparent overlay for trails
      ctx!.fillStyle = bgColor;
      ctx!.globalAlpha = 0.04;
      ctx!.fillRect(0, 0, w, h);
      ctx!.globalAlpha = 1;

      ctx!.strokeStyle = particleColor;
      ctx!.lineWidth = 0.8;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;

        // Flow field angle from noise
        const scale = 0.003;
        const angle = fbm(p.x * scale + t, p.y * scale + t) * Math.PI * 4;

        let vx = Math.cos(angle) * p.speed;
        let vy = Math.sin(angle) * p.speed;

        // Mouse repulsion
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          const force = (120 - dist) / 120;
          vx += (dx / dist) * force * 2;
          vy += (dy / dist) * force * 2;
        }

        p.x += vx;
        p.y += vy;
        p.life--;

        // Reset if out of bounds or dead
        if (p.x < -10 || p.x > w + 10 || p.y < -10 || p.y > h + 10 || p.life <= 0) {
          p.x = Math.random() * w;
          p.y = Math.random() * h;
          p.prevX = p.x;
          p.prevY = p.y;
          p.life = Math.random() * 200 + 100;
        }

        ctx!.globalAlpha = Math.min(p.life / 30, 1) * 0.12;
        ctx!.beginPath();
        ctx!.moveTo(p.prevX, p.prevY);
        ctx!.lineTo(p.x, p.y);
        ctx!.stroke();
      }

      rafRef.current = requestAnimationFrame(animate);
    }

    // Delay start for LCP
    const timer = setTimeout(() => {
      rafRef.current = requestAnimationFrame(animate);
    }, 100);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', handleMouse);
    };
  }, [initParticles]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.7 }}
      aria-hidden="true"
    />
  );
}
