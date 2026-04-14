'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Muru's ride data — power curve that peaks ~273W then declines
const POWER_POINTS = [
  [0, 180], [5, 210], [10, 245], [15, 260], [20, 273], [25, 271],
  [30, 265], [35, 258], [40, 250], [45, 243], [50, 235], [55, 228],
  [60, 220], [65, 215], [70, 210], [75, 205], [80, 198], [85, 192],
  [90, 185], [95, 178], [100, 170],
];

function buildPath(width: number, height: number, padding: number): string {
  const xScale = (width - padding * 2) / 100;
  const yMin = 150;
  const yMax = 290;
  const yScale = (height - padding * 2) / (yMax - yMin);

  return POWER_POINTS.map(([x, y], i) => {
    const px = padding + x * xScale;
    const py = height - padding - (y - yMin) * yScale;
    return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(' ');
}

export default function PowerCurveReveal() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const path = pathRef.current;
    const section = sectionRef.current;
    if (!path || !section) return;

    const length = path.getTotalLength();
    gsap.set(path, {
      strokeDasharray: length,
      strokeDashoffset: length,
    });

    // Draw the path on scroll
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top 70%',
        end: 'bottom 30%',
        scrub: 1,
      },
    });

    tl.to(path, {
      strokeDashoffset: 0,
      duration: 1,
      ease: 'none',
    });

    // Colorize on completion
    tl.to(
      path,
      {
        stroke: 'var(--landing-accent)',
        duration: 0.3,
      },
      0.8
    );

    // Word-by-word text reveal
    if (textRef.current) {
      const text = textRef.current;
      const words = text.textContent!.split(' ');
      text.innerHTML = words
        .map((w) => `<span class="inline-block opacity-0 translate-y-2">${w}</span>`)
        .join(' ');

      const spans = text.querySelectorAll('span');
      gsap.to(spans, {
        opacity: 1,
        y: 0,
        stagger: 0.05,
        scrollTrigger: {
          trigger: section,
          start: 'top 50%',
          end: 'bottom 40%',
          scrub: 1,
        },
      });
    }

    return () => {
      ScrollTrigger.getAll().forEach((t) => {
        if (t.vars.trigger === section) t.kill();
      });
    };
  }, []);

  const svgW = 600;
  const svgH = 300;
  const d = buildPath(svgW, svgH, 40);

  return (
    <section ref={sectionRef} className="landing-section">
      <div className="max-w-6xl mx-auto">
        <h2
          className="font-heading text-3xl md:text-5xl mb-16"
          style={{ color: 'var(--landing-text)' }}
        >
          LOS DATOS NO MIENTEN
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="relative">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Grid lines */}
              {[180, 200, 220, 240, 260, 280].map((v) => {
                const y = svgH - 40 - ((v - 150) / 140) * (svgH - 80);
                return (
                  <g key={v}>
                    <line
                      x1={40}
                      y1={y}
                      x2={svgW - 40}
                      y2={y}
                      stroke="var(--landing-border)"
                      strokeWidth={0.5}
                    />
                    <text
                      x={34}
                      y={y + 4}
                      textAnchor="end"
                      className="font-data"
                      style={{ fontSize: '10px', fill: 'var(--landing-text-secondary)' }}
                    >
                      {v}
                    </text>
                  </g>
                );
              })}
              {/* Axis labels */}
              <text
                x={svgW / 2}
                y={svgH - 8}
                textAnchor="middle"
                className="font-data"
                style={{ fontSize: '10px', fill: 'var(--landing-text-secondary)' }}
              >
                Duración (min)
              </text>
              {/* Power curve */}
              <path
                ref={pathRef}
                d={d}
                fill="none"
                stroke="var(--landing-text)"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div>
            <p
              ref={textRef}
              className="font-body text-lg md:text-xl leading-relaxed"
              style={{
                color: 'var(--landing-text-secondary)',
                fontWeight: 300,
              }}
            >
              Tu motor aeróbico se cansó en la segunda mitad — perdiste 9.4% de eficiencia. El índice de durabilidad cayó de 0.94 a 0.85 después del minuto 50.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
