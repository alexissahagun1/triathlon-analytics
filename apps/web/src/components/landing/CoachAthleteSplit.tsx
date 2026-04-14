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
            <p
              className="font-body text-lg leading-relaxed mb-6"
              style={{ color: 'var(--landing-text)', fontWeight: 300 }}
            >
              &ldquo;Tu sesión de hoy fue más dura de lo que parece. Aunque la potencia
              media fue moderada, la variabilidad fue alta — tu cuerpo trabajó como si
              hubieras hecho 15 watts más.&rdquo;
            </p>
            <p
              className="font-body text-sm"
              style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
            >
              Narrativa clara, sin números intimidantes. Ideal para entender qué pasó y
              qué hacer mañana.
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
            <table className="w-full text-sm">
              <tbody className="font-data">
                {[
                  ['NP', '237W', ''],
                  ['AP', '187W', ''],
                  ['VI', '1.27', 'flag'],
                  ['IF', '0.85', ''],
                  ['TSS', '112', ''],
                  ['Durability', '0.85', 'flag'],
                  ['DFA α1 @VT1', '0.72', ''],
                ].map(([metric, value, flag]) => (
                  <tr
                    key={metric}
                    style={{ borderBottom: '1px solid var(--landing-border)' }}
                  >
                    <td className="py-2" style={{ color: 'var(--landing-text-secondary)' }}>
                      {metric}
                    </td>
                    <td className="py-2 text-right" style={{ color: 'var(--landing-text)' }}>
                      {value}
                    </td>
                    <td className="py-2 pl-3 w-6">
                      {flag && (
                        <svg viewBox="0 0 12 12" className="w-3 h-3" style={{ color: 'var(--landing-accent)' }}>
                          <circle cx={6} cy={6} r={4} fill="currentColor" />
                        </svg>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p
              className="font-body text-sm mt-6"
              style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
            >
              Tabla densa con flags automáticos. Para quienes prefieren escanear datos
              rápido.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
