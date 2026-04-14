'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const Check = () => (
  <svg viewBox="0 0 16 16" className="w-4 h-4 inline-block" style={{ color: 'var(--landing-text)' }}>
    <path d="M3 8.5L6.5 12L13 4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Dash = () => (
  <svg viewBox="0 0 16 16" className="w-4 h-4 inline-block" style={{ color: 'var(--landing-border)' }}>
    <line x1={4} y1={8} x2={12} y2={8} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
  </svg>
);

const tiers = [
  {
    name: 'Free',
    price: '$0',
    period: 'MXN para siempre',
    features: [
      { text: 'Análisis de actividad básico', included: true },
      { text: 'Potencia normalizada + IF', included: true },
      { text: 'Smart Insights (3/mes)', included: true },
      { text: 'Durability Index', included: false },
      { text: 'DFA α1 / VLamax', included: false },
      { text: 'Exportación de datos', included: false },
    ],
    cta: 'Empieza gratis',
    highlighted: false,
  },
  {
    name: 'Athlete',
    price: '$99',
    period: 'MXN/mes',
    features: [
      { text: 'Todo en Free', included: true },
      { text: 'Smart Insights ilimitados', included: true },
      { text: 'Durability Index', included: true },
      { text: 'DFA α1 / VLamax', included: true },
      { text: 'Glycogen + CdA', included: true },
      { text: 'Exportación de datos', included: false },
    ],
    cta: 'Comenzar prueba',
    highlighted: true,
  },
  {
    name: 'Elite',
    price: '$199',
    period: 'MXN/mes',
    features: [
      { text: 'Todo en Athlete', included: true },
      { text: '16 modelos completos', included: true },
      { text: 'Brick Effect (triatlón)', included: true },
      { text: 'Exportación CSV/JSON', included: true },
      { text: 'API access', included: true },
      { text: 'Soporte prioritario', included: true },
    ],
    cta: 'Comenzar prueba',
    highlighted: false,
  },
];

export default function Pricing() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      // SplitText heading — char reveal
      if (headingRef.current) {
        const split = new SplitText(headingRef.current, { type: 'chars' });
        gsap.set(split.chars, { opacity: 0, y: 30, scale: 0.9 });
        gsap.to(split.chars, {
          opacity: 1,
          y: 0,
          scale: 1,
          stagger: { each: 0.03, from: 'center' },
          duration: 0.7,
          ease: 'back.out(1.2)',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
          },
        });
      }

      // Pricing columns — stagger from center with clip-path
      const cols = section.querySelectorAll('.pricing-col');
      gsap.fromTo(
        cols,
        { opacity: 0, y: 40, clipPath: 'inset(10% 0 10% 0)' },
        {
          opacity: 1,
          y: 0,
          clipPath: 'inset(0% 0 0% 0)',
          stagger: { each: 0.12, from: 'center' },
          duration: 0.8,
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
      <div className="max-w-5xl mx-auto">
        <h2
          ref={headingRef}
          className="font-heading text-3xl md:text-5xl mb-4 text-center"
          style={{ color: 'var(--landing-text)' }}
        >
          PRECIOS
        </h2>
        <p
          className="font-body text-lg mb-16 text-center"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Sin sorpresas. Sin contratos.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-0" style={{ border: '1px solid var(--landing-border)', borderRadius: '8px', overflow: 'hidden' }}>
          {tiers.map((tier, i) => (
            <div
              key={tier.name}
              className={`pricing-col p-8 md:p-10 ${tier.highlighted ? 'pricing-highlight' : ''}`}
              style={{
                background: tier.highlighted ? 'var(--landing-surface)' : 'var(--landing-bg)',
                borderRight: i < 2 ? '1px solid var(--landing-border)' : 'none',
              }}
            >
              <p
                className="font-heading text-sm tracking-widest mb-6"
                style={{ color: tier.highlighted ? 'var(--landing-accent)' : 'var(--landing-text-secondary)' }}
              >
                {tier.name.toUpperCase()}
              </p>

              <div className="mb-8">
                <span
                  className="font-data text-4xl md:text-5xl font-semibold"
                  style={{ color: 'var(--landing-text)' }}
                >
                  {tier.price}
                </span>
                <span
                  className="font-body text-sm ml-1"
                  style={{ color: 'var(--landing-text-secondary)' }}
                >
                  {tier.period}
                </span>
              </div>

              <ul className="space-y-3 mb-10">
                {tier.features.map((f) => (
                  <li key={f.text} className="flex items-center gap-3">
                    {f.included ? <Check /> : <Dash />}
                    <span
                      className="font-body text-sm"
                      style={{
                        color: f.included ? 'var(--landing-text)' : 'var(--landing-text-secondary)',
                        fontWeight: 300,
                        opacity: f.included ? 1 : 0.5,
                      }}
                    >
                      {f.text}
                    </span>
                  </li>
                ))}
              </ul>

              <Link
                href={tier.name === 'Free' ? '/signup' : `/signup?plan=${tier.name.toLowerCase()}`}
                className={`font-body text-sm w-full py-3 rounded-full cursor-pointer transition-all hover:opacity-90 hover:scale-105 block text-center ${tier.highlighted ? 'cta-glow' : ''}`}
                style={{
                  background: tier.highlighted ? 'var(--landing-accent)' : 'transparent',
                  color: tier.highlighted ? '#FFFFFF' : 'var(--landing-text)',
                  border: tier.highlighted ? 'none' : '1px solid var(--landing-border)',
                }}
              >
                {tier.cta}
              </Link>
            </div>
          ))}
        </div>

        <p
          className="font-body text-sm text-center mt-8"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          TrainingPeaks cobra $230 MXN/mes por menos.
        </p>
      </div>
    </section>
  );
}
