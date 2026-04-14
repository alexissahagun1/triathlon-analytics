'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Footer from '@/components/landing/Footer';

gsap.registerPlugin(ScrollTrigger);

const FlowField = dynamic(() => import('@/components/landing/FlowField'), {
  ssr: false,
});
const PowerCurveReveal = dynamic(
  () => import('@/components/landing/PowerCurveReveal'),
  { ssr: false }
);
const ThreeLayerDemo = dynamic(
  () => import('@/components/landing/ThreeLayerDemo'),
  { ssr: false }
);
const FeatureGrid = dynamic(
  () => import('@/components/landing/FeatureGrid'),
  { ssr: false }
);
const CoachAthleteSplit = dynamic(
  () => import('@/components/landing/CoachAthleteSplit'),
  { ssr: false }
);
const StatsCounter = dynamic(
  () => import('@/components/landing/StatsCounter'),
  { ssr: false }
);
const Pricing = dynamic(() => import('@/components/landing/Pricing'), {
  ssr: false,
});

function SectionDivider() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const el = ref.current;
    if (!el) return;

    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      onEnter: () => el.classList.add('visible'),
      once: true,
    });

    return () => {
      ScrollTrigger.getAll().forEach((t) => {
        if (t.vars.trigger === el) t.kill();
      });
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10">
      <div ref={ref} className="section-divider" />
    </div>
  );
}

export default function LandingPage() {
  const heroContentRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const dataStripRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const ctx = gsap.context(() => {
      // Scroll progress bar
      if (scrollProgressRef.current) {
        ScrollTrigger.create({
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            scrollProgressRef.current?.style.setProperty(
              '--scroll-progress',
              String(self.progress)
            );
          },
        });
      }

      // Hero headline parallax — moves slower than flow field
      if (headlineRef.current) {
        gsap.to(headlineRef.current, {
          y: 80,
          ease: 'none',
          scrollTrigger: {
            trigger: headlineRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.3,
          },
        });
      }

      // Data preview strip — staggered fade-up on load (immediate, not scroll)
      if (dataStripRef.current) {
        const items = dataStripRef.current.children;
        gsap.set(items, { opacity: 0, y: 20 });
        gsap.to(items, {
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.6,
          ease: 'power2.out',
          delay: 0.3,
        });
      }
    });

    return () => ctx.revert();
  }, []);

  return (
    <>
      {/* Scroll progress bar */}
      <div ref={scrollProgressRef} className="scroll-progress" />

      {/* Section 1: Hero */}
      <section className="relative min-h-[85vh] flex flex-col">
        {/* Nav */}
        <nav className="relative z-10 flex items-center justify-between px-6 md:px-10 py-6">
          <p className="font-heading text-xl tracking-wider">
            <span style={{ color: 'var(--landing-text)' }}>TIBU</span>
            <span style={{ color: 'var(--landing-accent)' }}>AI</span>
          </p>
          <a
            href="#pricing"
            className="cta-glow font-body text-sm px-6 py-2.5 rounded-full transition-opacity hover:opacity-90"
            style={{ background: 'var(--landing-accent)', color: '#FFFFFF' }}
          >
            Empieza gratis
          </a>
        </nav>

        {/* Hero content */}
        <div
          ref={heroContentRef}
          className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center"
        >
          <h1
            ref={headlineRef}
            className="font-heading text-4xl sm:text-5xl md:text-7xl lg:text-8xl max-w-5xl leading-[0.95]"
            style={{ color: 'var(--landing-text)' }}
          >
            EL ANALISIS QUE USAN
            <br />
            LOS PROS, PARA TODOS
          </h1>
          <p
            className="font-body text-lg md:text-xl mt-6 max-w-xl"
            style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
          >
            16 modelos de fisiologia deportiva. Explicados en tu idioma.
          </p>
          <a
            href="#pricing"
            className="cta-glow font-body text-sm mt-10 px-8 py-3.5 rounded-full transition-opacity hover:opacity-90 inline-block"
            style={{ background: 'var(--landing-accent)', color: '#FFFFFF' }}
          >
            Empieza gratis
          </a>

          {/* Data preview strip — shows this isn't just a marketing page */}
          <div
            ref={dataStripRef}
            className="mt-16 flex items-center gap-8 md:gap-12 font-data text-xs tracking-wider"
            style={{ color: 'var(--landing-text-secondary)' }}
          >
            <div className="text-center">
              <span
                className="block text-2xl md:text-3xl font-semibold"
                style={{ color: 'var(--landing-text)' }}
              >
                237<span className="text-sm ml-0.5">W</span>
              </span>
              <span className="uppercase tracking-widest">NP</span>
            </div>
            <div
              style={{
                width: '1px',
                height: '40px',
                background: 'var(--landing-border)',
              }}
            />
            <div className="text-center">
              <span
                className="block text-2xl md:text-3xl font-semibold"
                style={{ color: 'var(--landing-text)' }}
              >
                9.4<span className="text-sm ml-0.5">%</span>
              </span>
              <span className="uppercase tracking-widest">Decoupling</span>
            </div>
            <div
              style={{
                width: '1px',
                height: '40px',
                background: 'var(--landing-border)',
              }}
            />
            <div className="text-center">
              <span
                className="block text-2xl md:text-3xl font-semibold"
                style={{ color: 'var(--landing-text)' }}
              >
                72
              </span>
              <span className="uppercase tracking-widest">Durability</span>
            </div>
            <div
              className="hidden md:block"
              style={{
                width: '1px',
                height: '40px',
                background: 'var(--landing-border)',
              }}
            />
            <div className="hidden md:block text-center">
              <span
                className="block text-2xl md:text-3xl font-semibold"
                style={{ color: 'var(--landing-swim)' }}
              >
                S
              </span>
              <span className="uppercase tracking-widest">Swim</span>
            </div>
            <div className="hidden md:block text-center">
              <span
                className="block text-2xl md:text-3xl font-semibold"
                style={{ color: 'var(--landing-bike)' }}
              >
                B
              </span>
              <span className="uppercase tracking-widest">Bike</span>
            </div>
            <div className="hidden md:block text-center">
              <span
                className="block text-2xl md:text-3xl font-semibold"
                style={{ color: 'var(--landing-run)' }}
              >
                R
              </span>
              <span className="uppercase tracking-widest">Run</span>
            </div>
          </div>
        </div>

        {/* Flow field canvas — sits behind content */}
        <div className="absolute inset-0 overflow-hidden">
          {/* CSS gradient fallback before JS loads */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 50% 60%, var(--landing-border) 0%, var(--landing-bg) 70%)`,
              opacity: 0.3,
            }}
          />
          <FlowField />
        </div>

        {/* Fade into next section */}
        <div
          className="absolute bottom-0 left-0 right-0 h-40"
          style={{
            background: `linear-gradient(to bottom, transparent, var(--landing-bg))`,
          }}
        />
      </section>

      <SectionDivider />

      {/* Section 2: Los datos no mienten */}
      <PowerCurveReveal />

      <SectionDivider />

      {/* Section 3: 3 capas de profundidad */}
      <ThreeLayerDemo />

      <SectionDivider />

      {/* Section 4: Lo que ninguna plataforma tiene */}
      <FeatureGrid />

      <SectionDivider />

      {/* Section 5: Coach o atleta */}
      <CoachAthleteSplit />

      <SectionDivider />

      {/* Section 6: Stats counter */}
      <StatsCounter />

      <SectionDivider />

      {/* Section 7: Pricing */}
      <div id="pricing">
        <Pricing />
      </div>

      {/* Section 8: Footer */}
      <Footer />
    </>
  );
}
