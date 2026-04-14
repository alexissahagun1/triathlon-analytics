'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const RouteMap = dynamic(() => import('@/components/landing/RouteMap'), {
  ssr: false,
  loading: () => (
    <div
      className="w-full rounded-lg map-loading-placeholder"
      style={{ height: '220px' }}
    />
  ),
});

export default function CoachAthleteSplit() {
  const [view, setView] = useState<'athlete' | 'coach'>('athlete');
  const [expandedInsight, setExpandedInsight] = useState<number | null>(null);
  const [expandedMetric, setExpandedMetric] = useState<string | null>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const exploreRef = useRef<HTMLDivElement>(null);
  const proRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const metricsRowRef = useRef<HTMLDivElement>(null);
  const prevView = useRef(view);

  // View toggle animation — crossfade with directional slide
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    if (!contentRef.current) return;

    const direction = view === 'coach' ? 1 : -1;

    gsap.fromTo(
      contentRef.current,
      { opacity: 0.6, x: direction * 20 },
      { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out' }
    );

    prevView.current = view;
  }, [view]);

  // Sparkline draw animation when switching to Pro
  useEffect(() => {
    if (view !== 'coach') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    // Small delay to let DOM update
    const timer = setTimeout(() => {
      if (!proRef.current) return;
      const sparklines = proRef.current.querySelectorAll('.sparkline-path');
      sparklines.forEach((path) => {
        const p = path as SVGPathElement;
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(p, {
          strokeDashoffset: 0,
          duration: 0.6,
          ease: 'power2.out',
        });
      });

      // Flag dots pulse once
      const dots = proRef.current.querySelectorAll('.flag-dot');
      gsap.fromTo(
        dots,
        { scale: 0, transformOrigin: 'center' },
        { scale: 1, duration: 0.3, stagger: 0.03, ease: 'back.out(2)' }
      );
    }, 50);

    return () => clearTimeout(timer);
  }, [view]);

  // Typewriter-stagger on metrics row when Explore is visible
  useEffect(() => {
    if (view !== 'athlete') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const timer = setTimeout(() => {
      if (!metricsRowRef.current) return;
      const items = metricsRowRef.current.children;
      gsap.set(items, { opacity: 0, y: 5 });
      gsap.to(items, {
        opacity: 1,
        y: 0,
        stagger: 0.08,
        duration: 0.4,
        ease: 'power2.out',
      });
    }, 50);

    return () => clearTimeout(timer);
  }, [view]);

  // Section entrance + heading word reveal
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      // SplitText heading — word reveal with back overshoot
      if (headingRef.current) {
        const split = new SplitText(headingRef.current, { type: 'words' });
        gsap.set(split.words, { opacity: 0, y: 40 });
        gsap.to(split.words, {
          opacity: 1,
          y: 0,
          stagger: 0.06,
          duration: 0.8,
          ease: 'back.out(1.2)',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
          },
        });
      }

      // Clip-path reveal on content blocks
      gsap.fromTo(
        section.querySelectorAll('.split-content'),
        { opacity: 0, y: 30, clipPath: 'inset(0 0 30% 0)' },
        {
          opacity: 1,
          y: 0,
          clipPath: 'inset(0 0 0% 0)',
          stagger: 0.15,
          duration: 0.7,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 70%',
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="landing-section">
      <div className="max-w-6xl mx-auto">
        <h2
          ref={headingRef}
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

        {/* Toggle with sliding background */}
        <div className="flex justify-center mb-12 split-content">
          <div
            className="toggle-pill inline-flex rounded-full p-1"
            style={{
              background: 'var(--landing-surface)',
              border: '1px solid var(--landing-border)',
            }}
          >
            <div
              className="toggle-bg"
              style={{
                left: view === 'athlete' ? '4px' : '50%',
                width: 'calc(50% - 4px)',
              }}
            />
            <button
              onClick={() => setView('athlete')}
              aria-pressed={view === 'athlete'}
              className="font-body text-sm px-6 py-2 rounded-full transition-colors duration-300 cursor-pointer"
              style={{
                color:
                  view === 'athlete'
                    ? 'var(--landing-bg)'
                    : 'var(--landing-text-secondary)',
                background: 'transparent',
              }}
            >
              Explore
            </button>
            <button
              onClick={() => setView('coach')}
              aria-pressed={view === 'coach'}
              className="font-body text-sm px-6 py-2 rounded-full transition-colors duration-300 cursor-pointer"
              style={{
                color:
                  view === 'coach'
                    ? 'var(--landing-bg)'
                    : 'var(--landing-text-secondary)',
                background: 'transparent',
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
            ref={exploreRef}
            className="p-8 md:p-12"
            style={{
              background:
                view === 'athlete'
                  ? 'var(--landing-surface)'
                  : 'var(--landing-bg)',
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

            {/* 3D route map */}
            <div className="mb-5">
              <RouteMap />
            </div>

            {/* Mini chart with data */}
            <div className="mb-5">
              <svg viewBox="0 0 240 60" className="w-full h-16 mb-2">
                <path
                  d="M0 50 C20 48, 40 30, 60 18 C80 8, 100 6, 120 10 C140 14, 160 22, 180 30 C200 38, 220 44, 240 48"
                  stroke="var(--landing-text)"
                  strokeWidth={1.5}
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M0 50 C20 48, 40 30, 60 18 C80 8, 100 6, 120 10 C140 14, 160 22, 180 30 C200 38, 220 44, 240 48 L240 60 L0 60 Z"
                  fill="var(--landing-text)"
                  opacity={0.04}
                />
                <circle cx={100} cy={6} r={3} fill="var(--landing-accent)" />
                <line
                  x1={100}
                  y1={9}
                  x2={100}
                  y2={55}
                  stroke="var(--landing-accent)"
                  strokeWidth={0.5}
                  strokeDasharray="2 2"
                />
                <rect
                  x={160}
                  y={0}
                  width={80}
                  height={60}
                  fill="var(--landing-accent)"
                  opacity={0.04}
                />
              </svg>
            </div>

            {/* Insights — clickable to expand */}
            <div className="space-y-3 mb-5">
              {[
                {
                  icon: '▲', color: 'var(--landing-bike)',
                  title: 'Pacing casi perfecto',
                  summary: '— solo 3% de variación en la subida.',
                  detail: 'Tu Variability Index fue 1.03 — casi perfecto. Significa que mantuviste potencia constante sin picos ni bajones. Los pros tienen VI de 1.02-1.05 en subidas.',
                },
                {
                  icon: '◆', color: 'var(--landing-accent)',
                  title: 'Eficiencia bajó 9.4%',
                  summary: 'en la segunda mitad.',
                  detail: 'Tu corazón tuvo que bombear más para mantener la misma potencia. En la primera mitad producías 1.65 watts por latido, en la segunda solo 1.49. Esto se llama desacoplamiento cardíaco y significa que tu resistencia aeróbica tiene margen de mejora.',
                },
                {
                  icon: '▼', color: '#DC2626',
                  title: '28 min detenido en km 72',
                  summary: '— no recuperaste el ritmo.',
                  detail: 'Después de la parada, tu potencia promedio cayó de 259W a 159W (-39%). Las paradas largas en altitud enfrían la musculatura y rompen el estado de esfuerzo sostenido. Intenta paradas de máximo 5 minutos.',
                },
              ].map((insight, i) => (
                <div key={i}>
                  <div
                    className="flex gap-3 cursor-pointer px-2 py-1.5 -mx-2 rounded-md"
                    onClick={() => setExpandedInsight(expandedInsight === i ? null : i)}
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandedInsight === i}
                    aria-label={`${insight.title} — ${expandedInsight === i ? 'colapsar' : 'expandir'} detalle`}
                    onKeyDown={(e) => e.key === 'Enter' && setExpandedInsight(expandedInsight === i ? null : i)}
                  >
                    <span className="font-data text-xs mt-0.5" style={{ color: insight.color }}>{insight.icon}</span>
                    <p className="font-body text-sm leading-relaxed" style={{ color: 'var(--landing-text)', fontWeight: 300 }}>
                      <strong style={{ fontWeight: 500 }}>{insight.title}</strong>{' '}
                      {insight.summary}{' '}
                      <span className="link-dashed" style={{ color: 'var(--landing-accent)', fontSize: '11px' }}>
                        {expandedInsight === i ? '▾' : '▸'}
                      </span>
                    </p>
                  </div>
                  {expandedInsight === i && (
                    <div
                      className="ml-6 mt-2 pl-3 font-body text-xs leading-relaxed"
                      style={{
                        color: 'var(--landing-text-secondary)',
                        fontWeight: 300,
                        borderLeft: `2px solid ${insight.color}`,
                        animation: 'fadeUp 0.3s ease-out',
                      }}
                    >
                      {insight.detail}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Metrics row — clickable to expand detail */}
            <div className="pt-4" style={{ borderTop: '1px solid var(--landing-border)' }}>
              <p className="font-data text-xs mb-3" style={{ color: 'var(--landing-text-secondary)' }}>
                Toca una métrica para ver más:
              </p>
              <div ref={metricsRowRef} className="flex flex-wrap gap-3 font-data text-xs">
                {[
                  { key: 'NP', value: '237W', detail: 'Potencia Normalizada — la potencia que hubieras mantenido pedaleando perfectamente constante.' },
                  { key: 'IF', value: '0.85', detail: 'Intensity Factor — qué tan duro fue relativo a tu umbral. 0.85 = esfuerzo sostenido alto.' },
                  { key: 'VI', value: '1.27', detail: 'Variability Index — qué tan constante fue tu esfuerzo. Más cerca de 1.0 = más parejo.', accent: true },
                  { key: 'TSS', value: '312', detail: 'Training Stress Score — carga total de la sesión. 312 = rodada muy exigente.' },
                ].map((m) => (
                  <div key={m.key}>
                    <button
                      className="px-2.5 py-1.5 rounded cursor-pointer transition-all hover:scale-105"
                      style={{
                        background: expandedMetric === m.key ? 'var(--landing-accent)' : 'var(--landing-surface)',
                        color: expandedMetric === m.key ? '#FFFFFF' : m.accent ? 'var(--landing-accent)' : 'var(--landing-text)',
                        border: `1px solid ${expandedMetric === m.key ? 'var(--landing-accent)' : 'var(--landing-border)'}`,
                      }}
                      onClick={() => setExpandedMetric(expandedMetric === m.key ? null : m.key)}
                    >
                      {m.key} <strong>{m.value}</strong>
                    </button>
                    {expandedMetric === m.key && (
                      <p
                        className="font-body text-xs mt-2 leading-relaxed"
                        style={{ color: 'var(--landing-text-secondary)', fontWeight: 300, animation: 'fadeUp 0.3s ease-out' }}
                      >
                        {m.detail}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pro mode */}
          <div
            ref={proRef}
            className="p-8 md:p-12 lg:border-l"
            style={{
              background:
                view === 'coach'
                  ? 'var(--landing-surface)'
                  : 'var(--landing-bg)',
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
                {
                  cat: 'Power',
                  metric: 'NP',
                  value: '237W',
                  trend: 'M0 8 L3 6 L6 4 L9 5 L12 7',
                  flag: '',
                },
                {
                  cat: '',
                  metric: 'AP',
                  value: '187W',
                  trend: 'M0 7 L3 6 L6 5 L9 6 L12 6',
                  flag: '',
                },
                {
                  cat: '',
                  metric: 'IF',
                  value: '0.85',
                  trend: 'M0 6 L3 5 L6 4 L9 5 L12 5',
                  flag: '',
                },
                {
                  cat: '',
                  metric: 'VI',
                  value: '1.27',
                  trend: 'M0 4 L3 5 L6 7 L9 8 L12 9',
                  flag: 'warn',
                },
                {
                  cat: '',
                  metric: 'TSS',
                  value: '312',
                  trend: 'M0 8 L3 7 L6 5 L9 4 L12 3',
                  flag: '',
                },
                {
                  cat: 'Endurance',
                  metric: 'Pw:HR',
                  value: '9.4%',
                  trend: 'M0 3 L3 4 L6 6 L9 8 L12 10',
                  flag: 'warn',
                },
                {
                  cat: '',
                  metric: 'EF',
                  value: '1.57',
                  trend: 'M0 4 L3 5 L6 5 L9 6 L12 7',
                  flag: '',
                },
                {
                  cat: '',
                  metric: 'DI',
                  value: '72/100',
                  trend: 'M0 4 L3 5 L6 6 L9 8 L12 9',
                  flag: 'warn',
                },
                {
                  cat: 'Threshold',
                  metric: 'DFA α1 @VT1',
                  value: '152bpm',
                  trend: 'M0 6 L3 5 L6 5 L9 4 L12 5',
                  flag: '',
                },
                {
                  cat: '',
                  metric: 'VLamax',
                  value: '0.38',
                  trend: 'M0 7 L3 6 L6 5 L9 6 L12 5',
                  flag: '',
                },
                {
                  cat: '',
                  metric: 'FatMax',
                  value: '185W',
                  trend: 'M0 6 L3 5 L6 4 L9 5 L12 4',
                  flag: '',
                },
                {
                  cat: 'Aero',
                  metric: 'CdA',
                  value: '0.245m²',
                  trend: 'M0 6 L3 6 L6 5 L9 5 L12 5',
                  flag: '',
                },
                {
                  cat: 'Risk',
                  metric: 'ACWR',
                  value: '1.15',
                  trend: 'M0 6 L3 5 L6 7 L9 6 L12 6',
                  flag: '',
                },
                {
                  cat: '',
                  metric: 'Monotony',
                  value: '1.3',
                  trend: 'M0 6 L3 5 L6 6 L9 5 L12 6',
                  flag: '',
                },
                {
                  cat: 'Fuel',
                  metric: 'Glycogen',
                  value: 'depleted km 82',
                  trend: 'M0 2 L3 4 L6 6 L9 9 L12 11',
                  flag: 'alert',
                },
              ].map(({ cat, metric, value, trend, flag }) => (
                <div key={metric}>
                  {cat && (
                    <p
                      className="font-heading text-[9px] tracking-[0.2em] pt-3 pb-1"
                      style={{
                        color: 'var(--landing-text-secondary)',
                        opacity: 0.5,
                      }}
                    >
                      {cat.toUpperCase()}
                    </p>
                  )}
                  <div
                    className="flex items-center gap-2 py-1.5"
                    style={{
                      borderBottom: '1px solid var(--landing-border)',
                    }}
                  >
                    <span
                      className="flag-dot w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{
                        background:
                          flag === 'alert'
                            ? '#DC2626'
                            : flag === 'warn'
                              ? 'var(--landing-accent)'
                              : 'var(--landing-bike)',
                      }}
                    />
                    <span
                      className="font-data text-[10px] w-20 flex-shrink-0"
                      style={{ color: 'var(--landing-text-secondary)' }}
                    >
                      {metric}
                    </span>
                    <svg
                      viewBox="0 0 12 12"
                      className="w-6 h-2.5 flex-shrink-0"
                    >
                      <path
                        className="sparkline-path"
                        d={trend}
                        stroke={
                          flag
                            ? 'var(--landing-accent)'
                            : 'var(--landing-text-secondary)'
                        }
                        strokeWidth={0.8}
                        fill="none"
                        strokeLinecap="round"
                        opacity={0.6}
                      />
                    </svg>
                    <span
                      className="font-data text-[10px] ml-auto"
                      style={{
                        color: flag
                          ? 'var(--landing-accent)'
                          : 'var(--landing-text)',
                      }}
                    >
                      {value}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p
              className="font-body text-xs"
              style={{ color: 'var(--landing-text-secondary)' }}
            >
              15 métricas. Sparklines de tendencia. Flags automáticos. Dashboard
              de triage para todo el equipo.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
