'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* ─── Animated SVG components for each feature ─── */

function DurabilitySVG({ visible }: { visible: boolean }) {
  const freshRef = useRef<SVGPathElement>(null);
  const fatiguedRef = useRef<SVGPathElement>(null);
  const gapRef = useRef<SVGLineElement>(null);

  useEffect(() => {
    if (!visible) return;
    const fresh = freshRef.current;
    const fatigued = fatiguedRef.current;
    if (!fresh || !fatigued) return;

    [fresh, fatigued].forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(p, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.out' });
    });
  }, [visible]);

  return (
    <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
      <path
        ref={freshRef}
        d="M4 28 C12 8, 24 4, 40 6 C56 8, 68 14, 76 18"
        stroke="var(--landing-text)"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <path
        ref={fatiguedRef}
        d="M4 32 C12 18, 24 14, 40 16 C56 18, 68 24, 76 28"
        stroke="var(--landing-accent)"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeDasharray="3 2"
      />
      <line
        ref={gapRef}
        x1={40}
        y1={6}
        x2={40}
        y2={16}
        stroke="var(--landing-text-secondary)"
        strokeWidth={0.8}
        opacity={0.5}
        style={{
          animation: visible ? 'pulse-gap 2s ease-in-out infinite' : 'none',
        }}
      />
      <text
        x={42}
        y={12}
        fontSize="5"
        fill="var(--landing-text-secondary)"
        opacity={0.6}
      >
        -20%
      </text>
    </svg>
  );
}

function DFASvg({ visible }: { visible: boolean }) {
  const waveRef = useRef<SVGPathElement>(null);
  const vt1Ref = useRef<SVGLineElement>(null);
  const vt2Ref = useRef<SVGLineElement>(null);

  useEffect(() => {
    if (!visible) return;
    [vt1Ref, vt2Ref].forEach((ref, i) => {
      const line = ref.current;
      if (!line) return;
      gsap.fromTo(
        line,
        { strokeDasharray: '72', strokeDashoffset: '72' },
        { strokeDashoffset: 0, duration: 0.8, delay: 0.3 + i * 0.2, ease: 'power2.out' }
      );
    });
  }, [visible]);

  return (
    <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
      <path
        ref={waveRef}
        d="M4 8 C16 10, 24 12, 32 16 C40 20, 48 26, 56 30 C62 33, 70 35, 76 36"
        stroke="var(--landing-text)"
        strokeWidth={1.5}
        strokeLinecap="round"
        style={{
          animation: visible ? 'oscillate-wave 3s ease-in-out infinite' : 'none',
        }}
      />
      <line
        ref={vt1Ref}
        x1={4}
        y1={20}
        x2={76}
        y2={20}
        stroke="var(--landing-bike)"
        strokeWidth={0.8}
        strokeDasharray="2 2"
      />
      <text x={54} y={19} fontSize="5" fill="var(--landing-bike)">
        VT1
      </text>
      <line
        ref={vt2Ref}
        x1={4}
        y1={30}
        x2={76}
        y2={30}
        stroke="var(--landing-accent)"
        strokeWidth={0.8}
        strokeDasharray="2 2"
      />
      <text x={36} y={29} fontSize="5" fill="var(--landing-accent)">
        VT2
      </text>
    </svg>
  );
}

function VLamaxSVG({ visible }: { visible: boolean }) {
  const bar1Ref = useRef<SVGRectElement>(null);
  const bar2Ref = useRef<SVGRectElement>(null);
  const curveRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!visible) return;
    // Bars fill from bottom
    if (bar1Ref.current) {
      gsap.fromTo(
        bar1Ref.current,
        { attr: { height: 0, y: 36 } },
        { attr: { height: 18, y: 18 }, duration: 0.8, ease: 'power2.out' }
      );
    }
    if (bar2Ref.current) {
      gsap.fromTo(
        bar2Ref.current,
        { attr: { height: 0, y: 36 } },
        { attr: { height: 32, y: 4 }, duration: 0.8, delay: 0.15, ease: 'power2.out' }
      );
    }
    // Lactate curve draws
    if (curveRef.current) {
      const len = curveRef.current.getTotalLength();
      gsap.set(curveRef.current, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(curveRef.current, { strokeDashoffset: 0, duration: 1, delay: 0.4, ease: 'power2.out' });
    }
  }, [visible]);

  return (
    <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
      <rect
        ref={bar2Ref}
        x={8}
        y={4}
        width={14}
        height={32}
        rx={2}
        fill="var(--landing-accent)"
        opacity={0.2}
      />
      <rect
        ref={bar1Ref}
        x={8}
        y={18}
        width={14}
        height={18}
        rx={2}
        fill="var(--landing-accent)"
        opacity={0.5}
      />
      <text
        x={15}
        y={14}
        fontSize="4.5"
        fill="var(--landing-text-secondary)"
        textAnchor="middle"
      >
        FAT
      </text>
      <text
        x={15}
        y={30}
        fontSize="4.5"
        fill="var(--landing-accent)"
        textAnchor="middle"
      >
        CHO
      </text>
      <path
        d="M28 20 L36 20"
        stroke="var(--landing-text-secondary)"
        strokeWidth={0.8}
      />
      <path
        ref={curveRef}
        d="M40 34 C48 32, 52 28, 56 20 C60 12, 64 6, 72 4"
        stroke="var(--landing-text)"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <text x={58} y={38} fontSize="4.5" fill="var(--landing-text-secondary)">
        Watts →
      </text>
      <text x={74} y={8} fontSize="4.5" fill="var(--landing-accent)">
        La
      </text>
    </svg>
  );
}

function GlycogenSVG({ visible }: { visible: boolean }) {
  const fuelRef = useRef<SVGRectElement>(null);
  const markerRef = useRef<SVGLineElement>(null);
  const curveRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!visible) return;
    // Fuel bar depletes
    if (fuelRef.current) {
      gsap.fromTo(
        fuelRef.current,
        { attr: { width: 60 } },
        { attr: { width: 12 }, duration: 3, ease: 'power1.in', repeat: -1, yoyo: true }
      );
    }
    // Marker pulses
    if (markerRef.current) {
      gsap.to(markerRef.current, {
        opacity: 0.3,
        duration: 1,
        ease: 'power1.inOut',
        repeat: -1,
        yoyo: true,
      });
    }
    // Curve draws
    if (curveRef.current) {
      const len = curveRef.current.getTotalLength();
      gsap.set(curveRef.current, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(curveRef.current, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.out' });
    }
  }, [visible]);

  return (
    <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
      <rect x={4} y={8} width={72} height={4} rx={2} fill="var(--landing-border)" />
      <rect
        ref={fuelRef}
        x={4}
        y={8}
        width={50}
        height={4}
        rx={2}
        fill="var(--landing-bike)"
        opacity={0.6}
      />
      <line
        ref={markerRef}
        x1={50}
        y1={6}
        x2={50}
        y2={16}
        stroke="var(--landing-accent)"
        strokeWidth={0.8}
        strokeDasharray="1 1"
      />
      <text
        x={50}
        y={22}
        fontSize="4.5"
        fill="var(--landing-accent)"
        textAnchor="middle"
      >
        km 82
      </text>
      <path
        ref={curveRef}
        d="M4 28 C20 28, 30 29, 42 30 C50 31, 56 34, 62 36 C66 37, 72 38, 76 38"
        stroke="var(--landing-text)"
        strokeWidth={1.2}
        strokeLinecap="round"
      />
      <text x={4} y={38} fontSize="4" fill="var(--landing-text-secondary)">
        450g
      </text>
      <text x={66} y={34} fontSize="4" fill="var(--landing-accent)">
        0g
      </text>
    </svg>
  );
}

function CdASVG({ visible }: { visible: boolean }) {
  return (
    <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
      <path
        d="M10 20 C16 12, 28 8, 40 8 C52 8, 64 12, 70 20 C64 28, 52 32, 40 32 C28 32, 16 28, 10 20"
        stroke="var(--landing-text)"
        strokeWidth={1.2}
        fill="var(--landing-text)"
        opacity={0.06}
        style={{
          animation: visible ? 'breathe-scale 4s ease-in-out infinite' : 'none',
          transformOrigin: 'center',
        }}
      />
      {/* Wind lines — flowing continuously */}
      {[16, 20, 24].map((y, i) => (
        <line
          key={y}
          x1={2}
          y1={y}
          x2={14}
          y2={y}
          stroke="var(--landing-text-secondary)"
          strokeWidth={0.6}
          opacity={0.4}
          style={{
            animation: visible
              ? `flow-wind 1.5s ease-in-out ${i * 0.3}s infinite`
              : 'none',
          }}
        />
      ))}
      <text
        x={40}
        y={22}
        fontSize="7"
        fill="var(--landing-text)"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
      >
        0.245
      </text>
      <text
        x={40}
        y={28}
        fontSize="4"
        fill="var(--landing-text-secondary)"
        textAnchor="middle"
      >
        m²
      </text>
    </svg>
  );
}

function BrickSVG({ visible }: { visible: boolean }) {
  const bikeRef = useRef<SVGPathElement>(null);
  const t2Ref = useRef<SVGRectElement>(null);
  const runRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!visible) return;

    // Sequential: bike draws → T2 flashes → run draws
    const bikePath = bikeRef.current;
    const t2 = t2Ref.current;
    const runPath = runRef.current;
    if (!bikePath || !t2 || !runPath) return;

    const bikeLen = bikePath.getTotalLength();
    const runLen = runPath.getTotalLength();

    gsap.set(bikePath, { strokeDasharray: bikeLen, strokeDashoffset: bikeLen });
    gsap.set(t2, { opacity: 0 });
    gsap.set(runPath, { strokeDasharray: runLen, strokeDashoffset: runLen });

    const tl = gsap.timeline();
    tl.to(bikePath, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out' });
    tl.to(t2, { opacity: 0.15, duration: 0.15 });
    tl.to(t2, { opacity: 0.08, duration: 0.15 });
    tl.to(t2, { opacity: 0.15, duration: 0.15 });
    tl.to(t2, { opacity: 0.08, duration: 0.15 });
    tl.to(runPath, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.out' }, '-=0.1');
  }, [visible]);

  return (
    <svg viewBox="0 0 80 40" fill="none" className="w-20 h-10">
      <path
        ref={bikeRef}
        d="M4 14 L24 14"
        stroke="var(--landing-bike)"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <rect
        ref={t2Ref}
        x={24}
        y={4}
        width={8}
        height={32}
        fill="var(--landing-accent)"
        opacity={0.08}
      />
      <text x={28} y={38} fontSize="4" fill="var(--landing-accent)" textAnchor="middle">
        T2
      </text>
      <path
        ref={runRef}
        d="M32 26 C36 28, 40 24, 48 20 C56 16, 64 14, 76 14"
        stroke="var(--landing-run)"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <line
        x1={32}
        y1={14}
        x2={32}
        y2={26}
        stroke="var(--landing-text-secondary)"
        strokeWidth={0.6}
        strokeDasharray="1 1"
      />
      <text x={34} y={22} fontSize="4" fill="var(--landing-text-secondary)">
        +45s/km
      </text>
    </svg>
  );
}

/* ─── Feature data ─── */

const features = [
  {
    title: 'Durability Index',
    description:
      'Compara tu curva de potencia fresca vs fatigada. Si a la hora 3 solo produces el 80% de la hora 1, tu durabilidad es 80.',
    SvgComponent: DurabilitySVG,
  },
  {
    title: 'DFA α1',
    description:
      'Detecta tus umbrales aeróbico y anaeróbico automáticamente en cada actividad, sin pisar un laboratorio.',
    SvgComponent: DFASvg,
  },
  {
    title: 'VLamax',
    description:
      'Tu tasa glucolítica máxima. Baja = mejor para resistencia. Alta = mejor sprinter. Decide tu nutrición y pacing.',
    SvgComponent: VLamaxSVG,
  },
  {
    title: 'Glycogen Depletion',
    description:
      'Estima cuándo se vacían tus reservas de energía. Predice el "muro" antes de que llegue.',
    SvgComponent: GlycogenSVG,
  },
  {
    title: 'CdA Estimation',
    description:
      'Tu coeficiente aerodinámico calculado desde potencia, velocidad y GPS. Sin túnel de viento.',
    SvgComponent: CdASVG,
  },
  {
    title: 'Brick Effect',
    description:
      'Cuánto te cuesta la transición bike→run. Mide el penalty en pace y cuánto tardas en estabilizarte.',
    SvgComponent: BrickSVG,
  },
];

export default function FeatureGrid() {
  const gridRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const visibleCells = useRef<Set<number>>(new Set());
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const grid = gridRef.current;
    if (!grid) return;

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
            trigger: grid,
            start: 'top 85%',
          },
        });
      }

      const items = grid.querySelectorAll('.feature-cell');
      gsap.set(items, { opacity: 0, y: 30 });

      ScrollTrigger.batch(items, {
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            stagger: 0.1,
            duration: 0.6,
            ease: 'power2.out',
          });
          // Track which cells are visible to trigger SVG animations
          batch.forEach((el) => {
            const idx = Array.from(items).indexOf(el);
            if (idx !== -1) visibleCells.current.add(idx);
          });
          // Force re-render for SVG animations by dispatching a custom event
          grid.dispatchEvent(new CustomEvent('cells-visible'));
        },
        start: 'top 85%',
      });
    }, grid);

    return () => ctx.revert();
  }, []);

  // Use IntersectionObserver for SVG animation triggers
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const observers: IntersectionObserver[] = [];
    cellRefs.current.forEach((cell, i) => {
      if (!cell) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            visibleCells.current.add(i);
            // Trigger re-render via data attribute
            cell.setAttribute('data-visible', 'true');
            observer.disconnect();
          }
        },
        { threshold: 0.3 }
      );
      observer.observe(cell);
      observers.push(observer);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <section className="landing-section">
      <div className="max-w-6xl mx-auto">
        <h2
          ref={headingRef}
          className="font-heading text-3xl md:text-5xl mb-4"
          style={{ color: 'var(--landing-text)' }}
        >
          LO QUE NINGUNA PLATAFORMA TIENE
        </h2>
        <p
          className="font-body text-lg mb-10"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          Cada número te dice algo útil. Sin términos confusos. Sin misterio.
        </p>

        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px"
          style={{ background: 'var(--landing-border)' }}
        >
          {features.map((f, i) => (
            <FeatureCell
              key={i}
              feature={f}
              index={i}
              cellRef={(el) => {
                cellRefs.current[i] = el;
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureCell({
  feature,
  index,
  cellRef,
}: {
  feature: (typeof features)[0];
  index: number;
  cellRef: (el: HTMLDivElement | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isVisible = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisible.current) {
          isVisible.current = true;
          el.setAttribute('data-anim', 'true');
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // We need state for re-render. Use a simple approach.
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new MutationObserver(() => {
      if (el.getAttribute('data-anim') === 'true') {
        setAnimating(true);
      }
    });
    observer.observe(el, { attributes: true, attributeFilter: ['data-anim'] });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={(el) => {
        ref.current = el;
        cellRef(el);
      }}
      className={`feature-cell p-8 ${index < 2 ? 'md:col-span-1 lg:col-span-1' : ''}`}
      style={{ background: 'var(--landing-bg)' }}
    >
      <div className="mb-4" style={{ color: 'var(--landing-text-secondary)' }}>
        <feature.SvgComponent visible={animating} />
      </div>
      <h3
        className="font-heading text-lg mb-2"
        style={{ color: 'var(--landing-text)' }}
      >
        {feature.title}
      </h3>
      <p
        className="font-body text-sm"
        style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
      >
        {feature.description}
      </p>
    </div>
  );
}
