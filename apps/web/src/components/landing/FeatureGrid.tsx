'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    title: 'Durability Index',
    description: 'Cuánto cae tu rendimiento con la fatiga acumulada.',
    svg: (
      <svg viewBox="0 0 40 24" fill="none" className="w-10 h-6">
        <path
          d="M2 4 C8 5, 14 8, 20 12 C26 16, 32 19, 38 22"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <line x1={2} y1={22} x2={38} y2={22} stroke="currentColor" strokeWidth={0.5} opacity={0.3} />
      </svg>
    ),
  },
  {
    title: 'DFA α1',
    description: 'Variabilidad cardíaca para detectar umbrales sin test de lactato.',
    svg: (
      <svg viewBox="0 0 40 24" fill="none" className="w-10 h-6">
        <path
          d="M2 12 C5 6, 8 18, 11 12 C14 6, 17 18, 20 12 C23 6, 26 18, 29 12 C32 6, 35 18, 38 12"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <line x1={2} y1={16} x2={38} y2={16} stroke="currentColor" strokeWidth={0.5} strokeDasharray="2 2" opacity={0.4} />
      </svg>
    ),
  },
  {
    title: 'VLamax',
    description: 'Tu capacidad glucolítica — clave para ajustar nutrición y pacing.',
    svg: (
      <svg viewBox="0 0 40 24" fill="none" className="w-10 h-6">
        <rect x={4} y={8} width={6} height={14} rx={1} stroke="currentColor" strokeWidth={1.5} fill="none" />
        <rect x={14} y={4} width={6} height={18} rx={1} stroke="currentColor" strokeWidth={1.5} fill="none" />
        <line x1={14} y1={14} x2={20} y2={14} stroke="currentColor" strokeWidth={0.5} opacity={0.4} />
        <rect x={28} y={12} width={6} height={10} rx={1} stroke="currentColor" strokeWidth={1.5} fill="none" />
      </svg>
    ),
  },
  {
    title: 'Glycogen Depletion',
    description: 'Estimación de reservas de glucógeno en tiempo real.',
    svg: (
      <svg viewBox="0 0 40 24" fill="none" className="w-10 h-6">
        <rect x={6} y={4} width={28} height={16} rx={3} stroke="currentColor" strokeWidth={1.5} />
        <rect x={8} y={6} width={12} height={12} rx={1.5} fill="currentColor" opacity={0.25} />
        <line x1={4} y1={22} x2={36} y2={22} stroke="currentColor" strokeWidth={0.5} opacity={0.2} />
      </svg>
    ),
  },
  {
    title: 'CdA Estimation',
    description: 'Coeficiente aerodinámico estimado desde datos de campo.',
    svg: (
      <svg viewBox="0 0 40 24" fill="none" className="w-10 h-6">
        <path
          d="M4 18 C8 18, 10 6, 20 6 C30 6, 34 14, 38 14"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <path
          d="M20 6 L24 4 M20 6 L24 8"
          stroke="currentColor"
          strokeWidth={1}
          strokeLinecap="round"
          opacity={0.5}
        />
      </svg>
    ),
  },
  {
    title: 'Brick Effect',
    description: 'Impacto del ciclismo en tu ritmo de carrera — clave en triatlón.',
    svg: (
      <svg viewBox="0 0 40 24" fill="none" className="w-10 h-6">
        <path
          d="M2 8 L18 8"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <path
          d="M18 8 C20 8, 20 16, 22 16"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <path
          d="M22 16 L38 12"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <circle cx={18} cy={8} r={2} fill="currentColor" opacity={0.3} />
      </svg>
    ),
  },
];

export default function FeatureGrid() {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const grid = gridRef.current;
    if (!grid) return;

    const items = grid.querySelectorAll('.feature-cell');
    gsap.set(items, { opacity: 0, y: 30 });

    ScrollTrigger.batch(items, {
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.6,
          ease: 'power2.out',
        });
      },
      start: 'top 85%',
    });

    return () => {
      ScrollTrigger.getAll().forEach((t) => {
        if (t.vars.trigger === grid) t.kill();
      });
    };
  }, []);

  return (
    <section className="landing-section">
      <div className="max-w-6xl mx-auto">
        <h2
          className="font-heading text-3xl md:text-5xl mb-4"
          style={{ color: 'var(--landing-text)' }}
        >
          LO QUE NINGUNA PLATAFORMA TIENE
        </h2>
        <p
          className="font-body text-lg mb-16"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Modelos fisiológicos que otros solo mencionan. Nosotros los calculamos.
        </p>

        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px"
          style={{ background: 'var(--landing-border)' }}
        >
          {features.map((f, i) => (
            <div
              key={i}
              className={`feature-cell p-8 ${
                i < 2 ? 'md:col-span-1 lg:col-span-1' : ''
              }`}
              style={{ background: 'var(--landing-bg)' }}
            >
              <div className="mb-4" style={{ color: 'var(--landing-text-secondary)' }}>
                {f.svg}
              </div>
              <h3
                className="font-heading text-lg mb-2"
                style={{ color: 'var(--landing-text)' }}
              >
                {f.title}
              </h3>
              <p
                className="font-body text-sm"
                style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
              >
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
