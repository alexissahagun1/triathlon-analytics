'use client';

import { useState, useRef, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function ThreeLayerDemo() {
  const [layer, setLayer] = useState(1);
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const layer2Ref = useRef<HTMLDivElement>(null);
  const layer3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=100%',
      pin: true,
      pinSpacing: true,
    });

    return () => {
      ScrollTrigger.getAll().forEach((t) => {
        if (t.vars.trigger === section) t.kill();
      });
    };
  }, []);

  useEffect(() => {
    if (layer >= 2 && layer2Ref.current) {
      gsap.fromTo(
        layer2Ref.current,
        { opacity: 0, y: 20, height: 0 },
        { opacity: 1, y: 0, height: 'auto', duration: 0.5, ease: 'power2.out' }
      );
    }
    if (layer >= 3 && layer3Ref.current) {
      gsap.fromTo(
        layer3Ref.current,
        { opacity: 0, y: 20, height: 0 },
        { opacity: 1, y: 0, height: 'auto', duration: 0.5, ease: 'power2.out' }
      );
    }
  }, [layer]);

  return (
    <section
      ref={sectionRef}
      className="landing-section min-h-screen flex items-center"
    >
      <div className="max-w-4xl mx-auto w-full">
        <h2
          className="font-heading text-3xl md:text-5xl mb-4"
          style={{ color: 'var(--landing-text)' }}
        >
          3 CAPAS DE PROFUNDIDAD
        </h2>
        <p
          className="font-body mb-16 text-lg"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Cada métrica se explica. Sin jerga. Sin misterio.
        </p>

        <div
          ref={contentRef}
          className="rounded-lg p-8 md:p-12"
          style={{
            background: 'var(--landing-surface)',
            border: '1px solid var(--landing-border)',
          }}
        >
          {/* Layer 1: The metric */}
          <div className="mb-2">
            <p
              className="font-data text-6xl md:text-8xl font-semibold tracking-tight"
              style={{ color: 'var(--landing-text)' }}
            >
              237
              <span className="text-3xl md:text-4xl ml-2" style={{ color: 'var(--landing-text-secondary)' }}>
                W
              </span>
            </p>
            <p
              className="font-body text-sm mt-2"
              style={{ color: 'var(--landing-text-secondary)' }}
            >
              Potencia Normalizada
            </p>
          </div>

          {layer < 2 && (
            <button
              onClick={() => setLayer(2)}
              className="font-body mt-6 text-sm cursor-pointer transition-opacity hover:opacity-70"
              style={{ color: 'var(--landing-accent)', background: 'none', border: 'none', padding: 0 }}
            >
              ¿Qué significa? →
            </button>
          )}

          {/* Layer 2: Human explanation */}
          {layer >= 2 && (
            <div ref={layer2Ref} className="overflow-hidden">
              <div
                className="mt-8 pt-8"
                style={{ borderTop: '1px solid var(--landing-border)' }}
              >
                <p
                  className="font-body text-base md:text-lg leading-relaxed"
                  style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
                >
                  Es la potencia que hubieras mantenido si pedaleases perfectamente
                  constante. Como tu velocidad promedio, pero para la fuerza en los
                  pedales. Un número más alto que tu potencia media indica que tuviste
                  muchas variaciones — arranques, subidas, sprints.
                </p>

                {layer < 3 && (
                  <button
                    onClick={() => setLayer(3)}
                    className="font-body mt-6 text-sm cursor-pointer transition-opacity hover:opacity-70"
                    style={{ color: 'var(--landing-accent)', background: 'none', border: 'none', padding: 0 }}
                  >
                    Ver datos crudos →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Layer 3: Raw data */}
          {layer >= 3 && (
            <div ref={layer3Ref} className="overflow-hidden">
              <div
                className="mt-8 pt-8"
                style={{ borderTop: '1px solid var(--landing-border)' }}
              >
                <div className="font-data text-xs md:text-sm leading-loose" style={{ color: 'var(--landing-text-secondary)' }}>
                  <p style={{ color: 'var(--landing-text)' }}>
                    NP = (&#931;(30s_rolling_avg&#8308;) / n)<sup>0.25</sup> ={' '}
                    <span style={{ color: 'var(--landing-accent)' }}>237W</span>
                  </p>
                  <p className="mt-2">AP = 187W</p>
                  <p>IF = NP/FTP = 0.85</p>
                  <p>VI = NP/AP = 1.27</p>
                  <p className="mt-4 text-xs" style={{ color: 'var(--landing-text-secondary)', opacity: 0.6 }}>
                    Ref: Coggan & Allen, Training and Racing with a Power Meter
                  </p>
                </div>

                <button
                  onClick={() => setLayer(1)}
                  className="font-body mt-6 text-sm cursor-pointer transition-opacity hover:opacity-70"
                  style={{ color: 'var(--landing-text-secondary)', background: 'none', border: 'none', padding: 0 }}
                >
                  ← Volver
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
