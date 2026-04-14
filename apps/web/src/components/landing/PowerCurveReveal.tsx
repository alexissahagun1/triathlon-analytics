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

function getPeakPosition(width: number, height: number, padding: number) {
  const xScale = (width - padding * 2) / 100;
  const yMin = 150;
  const yMax = 290;
  const yScale = (height - padding * 2) / (yMax - yMin);
  // Peak is at index 4: [20, 273]
  const px = padding + 20 * xScale;
  const py = height - padding - (273 - yMin) * yScale;
  return { x: px, y: py };
}

export default function PowerCurveReveal() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const gridRef = useRef<SVGGElement>(null);
  const dotsRef = useRef<SVGGElement>(null);
  const peakDotRef = useRef<SVGCircleElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const path = pathRef.current;
    const section = sectionRef.current;
    if (!path || !section) return;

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

        const innerSpans = headingRef.current.querySelectorAll(
          'span > span'
        );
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

      // Grid lines fade in first
      if (gridRef.current) {
        const lines = gridRef.current.children;
        gsap.set(lines, { opacity: 0 });
        gsap.to(lines, {
          opacity: 1,
          stagger: 0.06,
          duration: 0.4,
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
          },
        });
      }

      // Path draw
      const length = path.getTotalLength();
      gsap.set(path, {
        strokeDasharray: length,
        strokeDashoffset: length,
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 80%',
          end: 'top 20%',
          scrub: 0.5,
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

      // Animated dots that travel along the path
      if (dotsRef.current) {
        const dots = dotsRef.current.querySelectorAll('circle');
        dots.forEach((dot, i) => {
          gsap.to(dot, {
            motionPath: {
              path: path,
              align: path,
              alignOrigin: [0.5, 0.5],
            },
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              end: 'top 20%',
              scrub: 0.5,
            },
            delay: i * 0.15,
          });
        });
        // Fallback: animate dots along with scrub using offset on path
        dots.forEach((dot, i) => {
          const startOffset = i * 0.12;
          gsap.fromTo(
            dot,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.1,
              scrollTrigger: {
                trigger: section,
                start: `top ${85 - i * 5}%`,
              },
            }
          );

          // Use GSAP to move dot along path progress
          const obj = { progress: 0 };
          gsap.to(obj, {
            progress: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              end: 'top 20%',
              scrub: 0.5,
              onUpdate: (self) => {
                const p = Math.min(
                  1,
                  Math.max(0, self.progress - startOffset) / (1 - startOffset)
                );
                const point = path.getPointAtLength(p * length);
                dot.setAttribute('cx', String(point.x));
                dot.setAttribute('cy', String(point.y));
              },
            },
          });
        });
      }

      // Peak pulsing dot — show after curve completes
      if (peakDotRef.current) {
        gsap.set(peakDotRef.current, { opacity: 0, scale: 0, transformOrigin: 'center' });
        gsap.to(peakDotRef.current, {
          opacity: 1,
          scale: 1,
          duration: 0.4,
          ease: 'back.out(2)',
          scrollTrigger: {
            trigger: section,
            start: 'top 25%',
          },
        });
      }

      // Blur-to-clear text reveal
      if (textRef.current) {
        const text = textRef.current;
        const words = text.textContent!.split(' ');
        text.innerHTML = words
          .map(
            (w) =>
              `<span style="display:inline-block;opacity:0;filter:blur(6px);transform:translateY(8px)">${w}</span>`
          )
          .join(' ');

        const spans = text.querySelectorAll('span');
        gsap.to(spans, {
          opacity: 1,
          filter: 'blur(0px)',
          y: 0,
          stagger: 0.04,
          duration: 0.5,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 60%',
            end: 'top 20%',
            scrub: 0.5,
          },
        });
      }
    }, section);

    return () => ctx.revert();
  }, []);

  const svgW = 600;
  const svgH = 300;
  const d = buildPath(svgW, svgH, 40);
  const peak = getPeakPosition(svgW, svgH, 40);

  return (
    <section ref={sectionRef} className="landing-section">
      <div className="max-w-6xl mx-auto">
        <h2
          ref={headingRef}
          className="font-heading text-3xl md:text-5xl mb-8"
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
              <g ref={gridRef}>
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
                        style={{
                          fontSize: '10px',
                          fill: 'var(--landing-text-secondary)',
                        }}
                      >
                        {v}
                      </text>
                    </g>
                  );
                })}
              </g>
              {/* Axis labels */}
              <text
                x={svgW / 2}
                y={svgH - 8}
                textAnchor="middle"
                className="font-data"
                style={{
                  fontSize: '10px',
                  fill: 'var(--landing-text-secondary)',
                }}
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
              {/* Traveling dots */}
              <g ref={dotsRef}>
                {[0, 1, 2].map((i) => (
                  <circle
                    key={i}
                    cx={40}
                    cy={svgH - 40}
                    r={3}
                    fill="var(--landing-accent)"
                    opacity={0}
                  />
                ))}
              </g>
              {/* Peak pulsing dot */}
              <circle
                ref={peakDotRef}
                cx={peak.x}
                cy={peak.y}
                r={5}
                fill="var(--landing-accent)"
              >
                <animate
                  attributeName="r"
                  values="4;6;4"
                  dur="2s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.8;1;0.8"
                  dur="2s"
                  repeatCount="indefinite"
                />
              </circle>
              {/* Peak label */}
              <text
                x={peak.x + 10}
                y={peak.y - 8}
                className="font-data"
                style={{
                  fontSize: '11px',
                  fill: 'var(--landing-accent)',
                  fontWeight: 600,
                }}
              >
                273W
              </text>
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
