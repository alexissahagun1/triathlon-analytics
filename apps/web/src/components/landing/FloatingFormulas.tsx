'use client';

import { useEffect, useRef } from 'react';

/**
 * Floating science formulas and data curves — subtle animated background
 * that makes the page feel like a sports scientist's notebook come alive.
 *
 * Pure CSS animations, no GSAP dependency. Lightweight.
 */

const FORMULAS = [
  { text: 'NP = (Σ(P⁴)/n)^0.25', x: '8%', y: '15%', delay: '0s', duration: '25s' },
  { text: 'TSS = (t × NP × IF) / (FTP × 3600) × 100', x: '65%', y: '8%', delay: '3s', duration: '30s' },
  { text: 'IF = NP / FTP', x: '78%', y: '45%', delay: '7s', duration: '22s' },
  { text: 'W\'bal = W\' - Σ(W\'exp × e^(-(t-i)/τ))', x: '12%', y: '72%', delay: '5s', duration: '28s' },
  { text: 'Pw:HR = (EF₁ - EF₂) / EF₁', x: '55%', y: '82%', delay: '10s', duration: '26s' },
  { text: 'VLamax = W\' / (CP × τ)', x: '85%', y: '25%', delay: '2s', duration: '24s' },
  { text: 'DFA α1 → VT1 @ 0.75', x: '30%', y: '55%', delay: '8s', duration: '27s' },
  { text: 'CdA = P_aero / (½ρv³)', x: '42%', y: '92%', delay: '12s', duration: '23s' },
  { text: 'CTL = ewma(TSS, 42d)', x: '5%', y: '40%', delay: '6s', duration: '29s' },
  { text: 'FatMax @ VLamax ∩ VO₂max', x: '70%', y: '65%', delay: '4s', duration: '21s' },
];

// Mini SVG curves — power curves, lactate curves, HR traces
const CURVES = [
  { d: 'M0 20 C10 5, 20 3, 30 5 C40 8, 50 12, 60 18', x: '20%', y: '30%', delay: '1s', duration: '20s' },
  { d: 'M0 25 C8 22, 15 10, 25 6 C35 2, 45 8, 60 20', x: '75%', y: '70%', delay: '9s', duration: '24s' },
  { d: 'M0 15 L10 15 L15 5 L20 20 L25 8 L30 18 L35 10 L40 15 L50 15', x: '45%', y: '20%', delay: '4s', duration: '22s' }, // HR trace
  { d: 'M0 25 C15 24, 25 18, 35 10 C42 5, 50 3, 60 2', x: '10%', y: '85%', delay: '11s', duration: '26s' }, // Lactate curve
  { d: 'M0 5 L20 5 L22 20 L28 20 L30 12 L50 10', x: '60%', y: '40%', delay: '7s', duration: '23s' }, // Brick effect
];

export default function FloatingFormulas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches && containerRef.current) {
      containerRef.current.style.display = 'none';
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Floating formulas */}
      {FORMULAS.map((f, i) => (
        <span
          key={`f-${i}`}
          className="absolute font-data whitespace-nowrap select-none"
          style={{
            left: f.x,
            top: f.y,
            fontSize: '11px',
            color: 'var(--landing-text-secondary)',
            opacity: 0.06,
            animation: `floatFormula ${f.duration} ease-in-out ${f.delay} infinite alternate`,
          }}
        >
          {f.text}
        </span>
      ))}

      {/* Floating mini curves */}
      {CURVES.map((c, i) => (
        <svg
          key={`c-${i}`}
          viewBox="0 0 60 25"
          className="absolute select-none"
          style={{
            left: c.x,
            top: c.y,
            width: '80px',
            height: '32px',
            opacity: 0.05,
            animation: `floatFormula ${c.duration} ease-in-out ${c.delay} infinite alternate`,
          }}
        >
          <path
            d={c.d}
            fill="none"
            stroke="var(--landing-text-secondary)"
            strokeWidth={1}
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}
