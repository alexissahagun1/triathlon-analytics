'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function ThreeLayerDemo() {
  const [layer, setLayer] = useState(1);
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const layer2Ref = useRef<HTMLDivElement>(null);
  const layer3Ref = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const countedRef = useRef(false);

  // Count animation on scroll
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const section = sectionRef.current;
    const numEl = numberRef.current;
    if (!section || !numEl) return;

    const ctx = gsap.context(() => {
      // Heading word reveal
      if (headingRef.current) {
        const text = headingRef.current.textContent!;
        const words = text.split(' ');
        headingRef.current.innerHTML = words
          .map(
            (w) =>
              `<span style="display:inline-block;overflow:hidden;vertical-align:top"><span style="display:inline-block;transform:translateY(100%)">${w}</span></span>`
          )
          .join(' ');

        const innerSpans = headingRef.current.querySelectorAll('span > span');
        gsap.to(innerSpans, {
          y: 0,
          stagger: 0.06,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
          },
        });
      }

      // Count 0 → 237
      const obj = { val: 0 };
      gsap.to(obj, {
        val: 237,
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 70%',
          onEnter: () => {
            if (countedRef.current) return;
            countedRef.current = true;
          },
        },
        onUpdate: () => {
          numEl.textContent = String(Math.round(obj.val));
        },
        onComplete: () => {
          // Subtle scale bounce when done
          gsap.fromTo(
            numEl,
            { scale: 1.05 },
            { scale: 1, duration: 0.3, ease: 'elastic.out(1, 0.5)' }
          );
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  // Layer transitions
  const expandLayer = useCallback(
    (ref: React.RefObject<HTMLDivElement | null>) => {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (!ref.current) return;

      if (mq.matches) {
        gsap.set(ref.current, { opacity: 1, height: 'auto' });
        return;
      }

      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 20, height: 0, scale: 0.98, filter: 'blur(4px)' },
        {
          opacity: 1,
          y: 0,
          height: 'auto',
          scale: 1,
          filter: 'blur(0px)',
          duration: 0.6,
          ease: 'power2.out',
        }
      );
    },
    []
  );

  useEffect(() => {
    if (layer >= 2) expandLayer(layer2Ref);
    if (layer >= 3) {
      expandLayer(layer3Ref);

      // Typewriter effect for raw data formulas
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq.matches) return;

      if (layer3Ref.current) {
        const lines = layer3Ref.current.querySelectorAll('.formula-line');
        gsap.set(lines, { opacity: 0, x: -10 });
        gsap.to(lines, {
          opacity: 1,
          x: 0,
          stagger: 0.12,
          duration: 0.4,
          ease: 'power2.out',
          delay: 0.3,
        });
      }
    }
  }, [layer, expandLayer]);

  return (
    <section ref={sectionRef} className="landing-section">
      <div className="max-w-4xl mx-auto w-full">
        <h2
          ref={headingRef}
          className="font-heading text-3xl md:text-5xl mb-4"
          style={{ color: 'var(--landing-text)' }}
        >
          3 CAPAS DE PROFUNDIDAD
        </h2>
        <p
          className="font-body mb-16 text-lg"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Toca cualquier número y te explica qué significa. Tan simple o tan
          profundo como quieras.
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
              <span ref={numberRef}>0</span>
              <span
                className="text-3xl md:text-4xl ml-2"
                style={{ color: 'var(--landing-text-secondary)' }}
              >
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
              style={{
                color: 'var(--landing-accent)',
                background: 'none',
                border: 'none',
                padding: 0,
              }}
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
                  style={{
                    color: 'var(--landing-text-secondary)',
                    fontWeight: 300,
                  }}
                >
                  Es la potencia que hubieras mantenido si pedaleases
                  perfectamente constante. Como tu velocidad promedio, pero para
                  la fuerza en los pedales. Un número más alto que tu potencia
                  media indica que tuviste muchas variaciones — arranques,
                  subidas, sprints.
                </p>

                {layer < 3 && (
                  <button
                    onClick={() => setLayer(3)}
                    className="font-body mt-6 text-sm cursor-pointer transition-opacity hover:opacity-70"
                    style={{
                      color: 'var(--landing-accent)',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                    }}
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
                <div
                  className="font-data text-xs md:text-sm leading-loose"
                  style={{ color: 'var(--landing-text-secondary)' }}
                >
                  <p
                    className="formula-line"
                    style={{ color: 'var(--landing-text)' }}
                  >
                    NP = (&#931;(30s_rolling_avg&#8308;) / n)
                    <sup>0.25</sup> ={' '}
                    <span style={{ color: 'var(--landing-accent)' }}>237W</span>
                  </p>
                  <p className="formula-line mt-2">AP = 187W</p>
                  <p className="formula-line">IF = NP/FTP = 0.85</p>
                  <p className="formula-line">VI = NP/AP = 1.27</p>
                  <p
                    className="formula-line mt-4 text-xs"
                    style={{
                      color: 'var(--landing-text-secondary)',
                      opacity: 0.6,
                    }}
                  >
                    Ref: Coggan & Allen, Training and Racing with a Power Meter
                  </p>
                </div>

                <button
                  onClick={() => setLayer(1)}
                  className="font-body mt-6 text-sm cursor-pointer transition-opacity hover:opacity-70"
                  style={{
                    color: 'var(--landing-text-secondary)',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                  }}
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
