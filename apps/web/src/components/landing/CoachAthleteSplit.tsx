'use client';

import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function CoachAthleteSplit() {
  const [view, setView] = useState<'athlete' | 'coach'>('athlete');
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    if (contentRef.current) {
      gsap.fromTo(
        contentRef.current,
        { opacity: 0.5 },
        { opacity: 1, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [view]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const section = sectionRef.current;
    if (!section) return;

    gsap.fromTo(
      section.querySelectorAll('.split-content'),
      { opacity: 0, y: 30 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.15,
        duration: 0.6,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 70%',
        },
      }
    );
  }, []);

  return (
    <section ref={sectionRef} className="landing-section">
      <div className="max-w-6xl mx-auto">
        <h2
          className="font-heading text-3xl md:text-5xl mb-4 split-content"
          style={{ color: 'var(--landing-text)' }}
        >
          COACH O ATLETA
        </h2>
        <p
          className="font-body text-lg mb-12 split-content"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Dos formas de ver los mismos datos.
        </p>

        {/* Toggle */}
        <div className="flex justify-center mb-12 split-content">
          <div
            className="inline-flex rounded-full p-1"
            style={{ background: 'var(--landing-surface)', border: '1px solid var(--landing-border)' }}
          >
            <button
              onClick={() => setView('athlete')}
              className="font-body text-sm px-6 py-2 rounded-full transition-all cursor-pointer"
              style={{
                background: view === 'athlete' ? 'var(--landing-text)' : 'transparent',
                color: view === 'athlete' ? 'var(--landing-bg)' : 'var(--landing-text-secondary)',
              }}
            >
              Atleta
            </button>
            <button
              onClick={() => setView('coach')}
              className="font-body text-sm px-6 py-2 rounded-full transition-all cursor-pointer"
              style={{
                background: view === 'coach' ? 'var(--landing-text)' : 'transparent',
                color: view === 'coach' ? 'var(--landing-bg)' : 'var(--landing-text-secondary)',
              }}
            >
              Coach
            </button>
          </div>
        </div>

        <div
          ref={contentRef}
          className="grid grid-cols-1 lg:grid-cols-2 gap-0 split-content rounded-lg overflow-hidden"
          style={{ border: '1px solid var(--landing-border)' }}
        >
          {/* Athlete view */}
          <div
            className="p-8 md:p-12"
            style={{
              background: view === 'athlete' ? 'var(--landing-surface)' : 'var(--landing-bg)',
              opacity: view === 'athlete' ? 1 : 0.5,
              transition: 'all 0.3s ease',
            }}
          >
            <p
              className="font-heading text-sm tracking-widest mb-6"
              style={{ color: 'var(--landing-accent)' }}
            >
              VISTA ATLETA
            </p>

            {/* Mini chart + explanation — interactive, data-forward */}
            <div className="mb-6">
              {/* Inline mini power curve */}
              <svg viewBox="0 0 240 60" className="w-full h-16 mb-3">
                <path d="M0 50 C20 48, 40 30, 60 18 C80 8, 100 6, 120 10 C140 14, 160 22, 180 30 C200 38, 220 44, 240 48" stroke="var(--landing-text)" strokeWidth={1.5} fill="none" strokeLinecap="round" />
                <path d="M0 50 C20 48, 40 30, 60 18 C80 8, 100 6, 120 10 C140 14, 160 22, 180 30 C200 38, 220 44, 240 48 L240 60 L0 60 Z" fill="var(--landing-text)" opacity={0.04} />
                {/* Peak marker */}
                <circle cx={100} cy={6} r={3} fill="var(--landing-accent)" />
                <line x1={100} y1={9} x2={100} y2={55} stroke="var(--landing-accent)" strokeWidth={0.5} strokeDasharray="2 2" />
                {/* Fade zone */}
                <rect x={160} y={0} width={80} height={60} fill="var(--landing-accent)" opacity={0.04} />
              </svg>

              <p className="font-data text-xs mb-1" style={{ color: 'var(--landing-text-secondary)' }}>
                <span style={{ color: 'var(--landing-accent)' }}>●</span> Pico: minuto 20 — aquí fue tu mejor momento
              </p>
            </div>

            {/* The 3 insights with real data */}
            <div className="space-y-4">
              <div className="flex gap-3">
                <span className="font-data text-xs mt-0.5" style={{ color: 'var(--landing-bike)' }}>▲</span>
                <p className="font-body text-sm leading-relaxed" style={{ color: 'var(--landing-text)', fontWeight: 300 }}>
                  <strong style={{ fontWeight: 500 }}>Tu pacing fue casi perfecto.</strong> Solo 3% de variación en potencia durante la subida principal. Eso es nivel profesional.
                </p>
              </div>
              <div className="flex gap-3">
                <span className="font-data text-xs mt-0.5" style={{ color: 'var(--landing-accent)' }}>◆</span>
                <p className="font-body text-sm leading-relaxed" style={{ color: 'var(--landing-text)', fontWeight: 300 }}>
                  <strong style={{ fontWeight: 500 }}>Tu eficiencia bajó 9.4% en la segunda mitad.</strong>{' '}
                  <span style={{ color: 'var(--landing-text-secondary)', borderBottom: '1px dashed var(--landing-border)', cursor: 'pointer' }}>¿Por qué?</span>{' '}
                  Tu corazón tuvo que bombear más para mantener la misma potencia.
                </p>
              </div>
              <div className="flex gap-3">
                <span className="font-data text-xs mt-0.5" style={{ color: '#DC2626' }}>▼</span>
                <p className="font-body text-sm leading-relaxed" style={{ color: 'var(--landing-text)', fontWeight: 300 }}>
                  <strong style={{ fontWeight: 500 }}>Paraste 28 minutos en el km 72.</strong> Después de eso, nunca recuperaste el ritmo. La próxima vez, intenta paradas de máximo 5 minutos.
                </p>
              </div>
            </div>

            <p className="font-body text-xs mt-6" style={{ color: 'var(--landing-text-secondary)' }}>
              Datos reales. Gráficas interactivas. Explicaciones que puedes tocar para profundizar.
            </p>
          </div>

          {/* Coach view */}
          <div
            className="p-8 md:p-12 lg:border-l"
            style={{
              background: view === 'coach' ? 'var(--landing-surface)' : 'var(--landing-bg)',
              opacity: view === 'coach' ? 1 : 0.5,
              transition: 'all 0.3s ease',
              borderTop: '1px solid var(--landing-border)',
              borderColor: 'var(--landing-border)',
            }}
          >
            <p
              className="font-heading text-sm tracking-widest mb-6"
              style={{ color: 'var(--landing-accent)' }}
            >
              VISTA COACH
            </p>

            {/* Dense metrics with inline sparklines */}
            <div className="space-y-3 mb-6">
              {[
                { metric: 'NP', value: '237W', sparkline: 'M0 8 L3 6 L6 4 L9 5 L12 7', rating: 'ok' },
                { metric: 'IF', value: '0.85', sparkline: 'M0 6 L3 4 L6 5 L9 6 L12 5', rating: 'ok' },
                { metric: 'VI', value: '1.27', sparkline: 'M0 4 L3 6 L6 8 L9 7 L12 9', rating: 'flag' },
                { metric: 'Pw:HR', value: '9.4%', sparkline: 'M0 3 L3 4 L6 6 L9 8 L12 10', rating: 'flag' },
                { metric: 'DI', value: '72', sparkline: 'M0 4 L3 5 L6 6 L9 8 L12 9', rating: 'flag' },
                { metric: 'W\'bal min', value: '4.2kJ', sparkline: 'M0 8 L3 6 L6 3 L9 2 L12 5', rating: 'ok' },
                { metric: 'ACWR', value: '1.15', sparkline: 'M0 6 L3 5 L6 7 L9 6 L12 6', rating: 'ok' },
              ].map(({ metric, value, sparkline, rating }) => (
                <div
                  key={metric}
                  className="flex items-center gap-3 py-1.5"
                  style={{ borderBottom: '1px solid var(--landing-border)' }}
                >
                  {/* Flag dot */}
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{
                    background: rating === 'flag' ? 'var(--landing-accent)' : 'var(--landing-bike)',
                  }} />
                  {/* Metric name */}
                  <span className="font-data text-xs w-16 flex-shrink-0" style={{ color: 'var(--landing-text-secondary)' }}>
                    {metric}
                  </span>
                  {/* Mini sparkline */}
                  <svg viewBox="0 0 12 12" className="w-8 h-3 flex-shrink-0">
                    <path d={sparkline} stroke={rating === 'flag' ? 'var(--landing-accent)' : 'var(--landing-text-secondary)'} strokeWidth={1} fill="none" strokeLinecap="round" />
                  </svg>
                  {/* Value */}
                  <span className="font-data text-xs ml-auto" style={{ color: 'var(--landing-text)' }}>
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <p className="font-body text-xs" style={{ color: 'var(--landing-text-secondary)' }}>
              Tooltips en cada métrica. Flags automáticos. Sparklines de tendencia. Acceso rápido a los 50 atletas del equipo.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
