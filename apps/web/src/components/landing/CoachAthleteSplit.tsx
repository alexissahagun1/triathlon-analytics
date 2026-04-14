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
          DOS MODOS. TUS DATOS.
        </h2>
        <p
          className="font-body text-lg mb-12 split-content"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Explora tus datos a tu nivel. Cambia de modo cuando quieras.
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
              Explore
            </button>
            <button
              onClick={() => setView('coach')}
              className="font-body text-sm px-6 py-2 rounded-full transition-all cursor-pointer"
              style={{
                background: view === 'coach' ? 'var(--landing-text)' : 'transparent',
                color: view === 'coach' ? 'var(--landing-bg)' : 'var(--landing-text-secondary)',
              }}
            >
              Pro
            </button>
          </div>
        </div>

        <div
          ref={contentRef}
          className="grid grid-cols-1 lg:grid-cols-2 gap-0 split-content rounded-lg overflow-hidden"
          style={{ border: '1px solid var(--landing-border)' }}
        >
          {/* Explore mode */}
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
              EXPLORE
            </p>

            {/* Mini chart with data */}
            <div className="mb-5">
              <svg viewBox="0 0 240 60" className="w-full h-16 mb-2">
                <path d="M0 50 C20 48, 40 30, 60 18 C80 8, 100 6, 120 10 C140 14, 160 22, 180 30 C200 38, 220 44, 240 48" stroke="var(--landing-text)" strokeWidth={1.5} fill="none" strokeLinecap="round" />
                <path d="M0 50 C20 48, 40 30, 60 18 C80 8, 100 6, 120 10 C140 14, 160 22, 180 30 C200 38, 220 44, 240 48 L240 60 L0 60 Z" fill="var(--landing-text)" opacity={0.04} />
                <circle cx={100} cy={6} r={3} fill="var(--landing-accent)" />
                <line x1={100} y1={9} x2={100} y2={55} stroke="var(--landing-accent)" strokeWidth={0.5} strokeDasharray="2 2" />
                <rect x={160} y={0} width={80} height={60} fill="var(--landing-accent)" opacity={0.04} />
              </svg>
            </div>

            {/* Insights with data + explanation */}
            <div className="space-y-4 mb-5">
              <div className="flex gap-3">
                <span className="font-data text-xs mt-0.5" style={{ color: 'var(--landing-bike)' }}>▲</span>
                <p className="font-body text-sm leading-relaxed" style={{ color: 'var(--landing-text)', fontWeight: 300 }}>
                  <strong style={{ fontWeight: 500 }}>Pacing casi perfecto</strong> — solo 3% de variación en la subida.
                </p>
              </div>
              <div className="flex gap-3">
                <span className="font-data text-xs mt-0.5" style={{ color: 'var(--landing-accent)' }}>◆</span>
                <p className="font-body text-sm leading-relaxed" style={{ color: 'var(--landing-text)', fontWeight: 300 }}>
                  <strong style={{ fontWeight: 500 }}>Eficiencia bajó 9.4%</strong> en la segunda mitad.{' '}
                  <span style={{ color: 'var(--landing-accent)', borderBottom: '1px dashed var(--landing-accent)', cursor: 'pointer' }}>¿Por qué?</span>
                </p>
              </div>
              <div className="flex gap-3">
                <span className="font-data text-xs mt-0.5" style={{ color: '#DC2626' }}>▼</span>
                <p className="font-body text-sm leading-relaxed" style={{ color: 'var(--landing-text)', fontWeight: 300 }}>
                  <strong style={{ fontWeight: 500 }}>28 min detenido en km 72</strong> — no recuperaste el ritmo.
                </p>
              </div>
            </div>

            {/* Toggle to go deeper — shows Explore can access Pro data too */}
            <div className="pt-4" style={{ borderTop: '1px solid var(--landing-border)' }}>
              <p className="font-data text-xs mb-2" style={{ color: 'var(--landing-text-secondary)' }}>
                ¿Quieres más detalle? Toca cualquier métrica.
              </p>
              <div className="flex gap-4 font-data text-xs" style={{ color: 'var(--landing-text-secondary)' }}>
                <span>NP <strong style={{ color: 'var(--landing-text)' }}>237W</strong></span>
                <span>IF <strong style={{ color: 'var(--landing-text)' }}>0.85</strong></span>
                <span>VI <strong style={{ color: 'var(--landing-accent)' }}>1.27</strong></span>
                <span>TSS <strong style={{ color: 'var(--landing-text)' }}>312</strong></span>
              </div>
            </div>
          </div>

          {/* Pro mode */}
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
              PRO
            </p>

            {/* Full metrics table with sparklines + flags */}
            <div className="space-y-0 mb-4">
              {[
                { cat: 'Power', metric: 'NP', value: '237W', trend: 'M0 8 L3 6 L6 4 L9 5 L12 7', flag: '' },
                { cat: '', metric: 'AP', value: '187W', trend: 'M0 7 L3 6 L6 5 L9 6 L12 6', flag: '' },
                { cat: '', metric: 'IF', value: '0.85', trend: 'M0 6 L3 5 L6 4 L9 5 L12 5', flag: '' },
                { cat: '', metric: 'VI', value: '1.27', trend: 'M0 4 L3 5 L6 7 L9 8 L12 9', flag: 'warn' },
                { cat: '', metric: 'TSS', value: '312', trend: 'M0 8 L3 7 L6 5 L9 4 L12 3', flag: '' },
                { cat: 'Endurance', metric: 'Pw:HR', value: '9.4%', trend: 'M0 3 L3 4 L6 6 L9 8 L12 10', flag: 'warn' },
                { cat: '', metric: 'EF', value: '1.57', trend: 'M0 4 L3 5 L6 5 L9 6 L12 7', flag: '' },
                { cat: '', metric: 'DI', value: '72/100', trend: 'M0 4 L3 5 L6 6 L9 8 L12 9', flag: 'warn' },
                { cat: 'Threshold', metric: 'DFA α1 @VT1', value: '152bpm', trend: 'M0 6 L3 5 L6 5 L9 4 L12 5', flag: '' },
                { cat: '', metric: 'VLamax', value: '0.38', trend: 'M0 7 L3 6 L6 5 L9 6 L12 5', flag: '' },
                { cat: '', metric: 'FatMax', value: '185W', trend: 'M0 6 L3 5 L6 4 L9 5 L12 4', flag: '' },
                { cat: 'Aero', metric: 'CdA', value: '0.245m²', trend: 'M0 6 L3 6 L6 5 L9 5 L12 5', flag: '' },
                { cat: 'Risk', metric: 'ACWR', value: '1.15', trend: 'M0 6 L3 5 L6 7 L9 6 L12 6', flag: '' },
                { cat: '', metric: 'Monotony', value: '1.3', trend: 'M0 6 L3 5 L6 6 L9 5 L12 6', flag: '' },
                { cat: 'Fuel', metric: 'Glycogen', value: 'depleted km 82', trend: 'M0 2 L3 4 L6 6 L9 9 L12 11', flag: 'alert' },
              ].map(({ cat, metric, value, trend, flag }) => (
                <div key={metric}>
                  {cat && (
                    <p className="font-heading text-[9px] tracking-[0.2em] pt-3 pb-1" style={{ color: 'var(--landing-text-secondary)', opacity: 0.5 }}>
                      {cat.toUpperCase()}
                    </p>
                  )}
                  <div
                    className="flex items-center gap-2 py-1.5"
                    style={{ borderBottom: '1px solid var(--landing-border)' }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{
                      background: flag === 'alert' ? '#DC2626' : flag === 'warn' ? 'var(--landing-accent)' : 'var(--landing-bike)',
                    }} />
                    <span className="font-data text-[10px] w-20 flex-shrink-0" style={{ color: 'var(--landing-text-secondary)' }}>
                      {metric}
                    </span>
                    <svg viewBox="0 0 12 12" className="w-6 h-2.5 flex-shrink-0">
                      <path d={trend} stroke={flag ? 'var(--landing-accent)' : 'var(--landing-text-secondary)'} strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.6} />
                    </svg>
                    <span className="font-data text-[10px] ml-auto" style={{ color: flag ? 'var(--landing-accent)' : 'var(--landing-text)' }}>
                      {value}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="font-body text-xs" style={{ color: 'var(--landing-text-secondary)' }}>
              15 métricas. Sparklines de tendencia. Flags automáticos. Dashboard de triage para todo el equipo.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
