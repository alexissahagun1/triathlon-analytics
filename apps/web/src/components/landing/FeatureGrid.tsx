'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    title: 'Durability Index',
    description: 'Compara tu curva de potencia fresca vs fatigada. Si a la hora 3 solo produces el 80% de la hora 1, tu durabilidad es 80.',
    svg: (
      <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
        {/* Fresh curve (high) */}
        <path d="M4 28 C12 8, 24 4, 40 6 C56 8, 68 14, 76 18" stroke="var(--landing-text)" strokeWidth={1.5} strokeLinecap="round" />
        {/* Fatigued curve (lower) */}
        <path d="M4 32 C12 18, 24 14, 40 16 C56 18, 68 24, 76 28" stroke="var(--landing-accent)" strokeWidth={1.5} strokeLinecap="round" strokeDasharray="3 2" />
        {/* Arrow showing decay */}
        <line x1={40} y1={6} x2={40} y2={16} stroke="var(--landing-text-secondary)" strokeWidth={0.8} opacity={0.5} />
        <text x={42} y={12} fontSize="5" fill="var(--landing-text-secondary)" opacity={0.6}>-20%</text>
      </svg>
    ),
  },
  {
    title: 'DFA α1',
    description: 'Detecta tus umbrales aeróbico y anaeróbico automáticamente en cada actividad, sin pisar un laboratorio.',
    svg: (
      <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
        {/* Alpha1 line descending with intensity */}
        <path d="M4 8 C16 10, 24 12, 32 16 C40 20, 48 26, 56 30 C62 33, 70 35, 76 36" stroke="var(--landing-text)" strokeWidth={1.5} strokeLinecap="round" />
        {/* VT1 threshold line at 0.75 */}
        <line x1={4} y1={20} x2={76} y2={20} stroke="var(--landing-bike)" strokeWidth={0.8} strokeDasharray="2 2" />
        <text x={54} y={19} fontSize="5" fill="var(--landing-bike)">VT1</text>
        {/* VT2 threshold line at 0.50 */}
        <line x1={4} y1={30} x2={76} y2={30} stroke="var(--landing-accent)" strokeWidth={0.8} strokeDasharray="2 2" />
        <text x={36} y={29} fontSize="5" fill="var(--landing-accent)">VT2</text>
      </svg>
    ),
  },
  {
    title: 'VLamax',
    description: 'Tu tasa glucolítica máxima. Baja = mejor para resistencia. Alta = mejor sprinter. Decide tu nutrición y pacing.',
    svg: (
      <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
        {/* Two stacked bars: carbs vs fat */}
        <rect x={8} y={4} width={14} height={32} rx={2} fill="var(--landing-accent)" opacity={0.2} />
        <rect x={8} y={18} width={14} height={18} rx={2} fill="var(--landing-accent)" opacity={0.5} />
        <text x={15} y={14} fontSize="4.5" fill="var(--landing-text-secondary)" textAnchor="middle">FAT</text>
        <text x={15} y={30} fontSize="4.5" fill="var(--landing-accent)" textAnchor="middle">CHO</text>
        {/* Arrow showing ratio */}
        <path d="M28 20 L36 20" stroke="var(--landing-text-secondary)" strokeWidth={0.8} markerEnd="url(#arrow)" />
        {/* Lactate curve */}
        <path d="M40 34 C48 32, 52 28, 56 20 C60 12, 64 6, 72 4" stroke="var(--landing-text)" strokeWidth={1.5} strokeLinecap="round" />
        <text x={58} y={38} fontSize="4.5" fill="var(--landing-text-secondary)">Watts →</text>
        <text x={74} y={8} fontSize="4.5" fill="var(--landing-accent)">La</text>
      </svg>
    ),
  },
  {
    title: 'Glycogen Depletion',
    description: 'Estima cuándo se vacían tus reservas de energía. Predice el "muro" antes de que llegue.',
    svg: (
      <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
        {/* Fuel gauge depleting over time */}
        <rect x={4} y={8} width={72} height={4} rx={2} fill="var(--landing-border)" />
        <rect x={4} y={8} width={50} height={4} rx={2} fill="var(--landing-bike)" opacity={0.6} />
        {/* Time markers */}
        <line x1={50} y1={6} x2={50} y2={16} stroke="var(--landing-accent)" strokeWidth={0.8} strokeDasharray="1 1" />
        <text x={50} y={22} fontSize="4.5" fill="var(--landing-accent)" textAnchor="middle">km 82</text>
        {/* Declining curve below */}
        <path d="M4 28 C20 28, 30 29, 42 30 C50 31, 56 34, 62 36 C66 37, 72 38, 76 38" stroke="var(--landing-text)" strokeWidth={1.2} strokeLinecap="round" />
        <text x={4} y={38} fontSize="4" fill="var(--landing-text-secondary)">450g</text>
        <text x={66} y={34} fontSize="4" fill="var(--landing-accent)">0g</text>
      </svg>
    ),
  },
  {
    title: 'CdA Estimation',
    description: 'Tu coeficiente aerodinámico calculado desde potencia, velocidad y GPS. Sin túnel de viento.',
    svg: (
      <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
        {/* Streamline shape (aero profile) */}
        <path d="M10 20 C16 12, 28 8, 40 8 C52 8, 64 12, 70 20 C64 28, 52 32, 40 32 C28 32, 16 28, 10 20" stroke="var(--landing-text)" strokeWidth={1.2} fill="var(--landing-text)" opacity={0.06} />
        {/* Wind lines */}
        <line x1={4} y1={16} x2={14} y2={16} stroke="var(--landing-text-secondary)" strokeWidth={0.6} opacity={0.4} />
        <line x1={2} y1={20} x2={12} y2={20} stroke="var(--landing-text-secondary)" strokeWidth={0.6} opacity={0.4} />
        <line x1={4} y1={24} x2={14} y2={24} stroke="var(--landing-text-secondary)" strokeWidth={0.6} opacity={0.4} />
        {/* CdA value */}
        <text x={40} y={22} fontSize="7" fill="var(--landing-text)" textAnchor="middle" fontFamily="var(--font-mono)">0.245</text>
        <text x={40} y={28} fontSize="4" fill="var(--landing-text-secondary)" textAnchor="middle">m²</text>
      </svg>
    ),
  },
  {
    title: 'Brick Effect',
    description: 'Cuánto te cuesta la transición bike→run. Mide el penalty en pace y cuánto tardas en estabilizarte.',
    svg: (
      <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
        {/* Bike segment (steady) */}
        <path d="M4 14 L24 14" stroke="var(--landing-bike)" strokeWidth={1.5} strokeLinecap="round" />
        {/* T2 transition zone */}
        <rect x={24} y={4} width={8} height={32} fill="var(--landing-accent)" opacity={0.08} />
        <text x={28} y={38} fontSize="4" fill="var(--landing-accent)" textAnchor="middle">T2</text>
        {/* Run segment (spike then recovery) */}
        <path d="M32 26 C36 28, 40 24, 48 20 C56 16, 64 14, 76 14" stroke="var(--landing-run)" strokeWidth={1.5} strokeLinecap="round" />
        {/* Penalty arrow */}
        <line x1={32} y1={14} x2={32} y2={26} stroke="var(--landing-text-secondary)" strokeWidth={0.6} strokeDasharray="1 1" />
        <text x={34} y={22} fontSize="4" fill="var(--landing-text-secondary)">+45s/km</text>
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
          className="font-body text-lg mb-10"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Cada número te dice algo útil. Sin términos confusos. Sin misterio.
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
