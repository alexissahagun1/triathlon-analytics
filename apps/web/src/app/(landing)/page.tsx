'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Footer from '@/components/landing/Footer';

gsap.registerPlugin(ScrollTrigger, SplitText);

const FlowField = dynamic(() => import('@/components/landing/FlowField'), {
  ssr: false,
});
const PowerCurveReveal = dynamic(
  () => import('@/components/landing/PowerCurveReveal'),
  { ssr: false, loading: () => <div style={{ minHeight: '400px' }} /> }
);
const ThreeLayerDemo = dynamic(
  () => import('@/components/landing/ThreeLayerDemo'),
  { ssr: false, loading: () => <div style={{ minHeight: '400px' }} /> }
);
const FeatureGrid = dynamic(
  () => import('@/components/landing/FeatureGrid'),
  { ssr: false, loading: () => <div style={{ minHeight: '400px' }} /> }
);
const CoachAthleteSplit = dynamic(
  () => import('@/components/landing/CoachAthleteSplit'),
  { ssr: false, loading: () => <div style={{ minHeight: '400px' }} /> }
);
const StatsCounter = dynamic(
  () => import('@/components/landing/StatsCounter'),
  { ssr: false, loading: () => <div style={{ minHeight: '200px' }} /> }
);
const Pricing = dynamic(() => import('@/components/landing/Pricing'), {
  ssr: false,
  loading: () => <div style={{ minHeight: '400px' }} />,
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
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const dataStripRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef<HTMLDivElement>(null);
  const heroCtaRef = useRef<HTMLAnchorElement>(null);
  const navCtaRef = useRef<HTMLAnchorElement>(null);

  // Magnetic hover effect for CTA buttons
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const cleanups: (() => void)[] = [];

    [heroCtaRef.current, navCtaRef.current].forEach((el) => {
      if (!el) return;
      const onMove = (e: MouseEvent) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        gsap.to(el, { x: x * 0.2, y: y * 0.2, duration: 0.3, ease: 'power2.out' });
      };
      const onLeave = () => {
        gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      };
      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        el.removeEventListener('mousemove', onMove);
        el.removeEventListener('mouseleave', onLeave);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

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

      // SplitText on hero headline — char-by-char reveal
      if (headlineRef.current) {
        const split = new SplitText(headlineRef.current, { type: 'chars,words' });
        gsap.set(split.chars, { opacity: 0, y: 40, rotateX: -40 });
        gsap.to(split.chars, {
          opacity: 1,
          y: 0,
          rotateX: 0,
          stagger: 0.02,
          duration: 0.8,
          ease: 'expo.out',
          delay: 0.1,
        });

        // Parallax — moves slower than flow field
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

      // Subtitle blur-to-clear reveal
      if (subtitleRef.current) {
        gsap.fromTo(
          subtitleRef.current,
          { opacity: 0, y: 20, filter: 'blur(8px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out', delay: 0.6 }
        );
      }

      // Data preview strip — staggered from center with expo easing
      if (dataStripRef.current) {
        const items = dataStripRef.current.children;
        gsap.set(items, { opacity: 0, y: 20, scale: 0.95 });
        gsap.to(items, {
          opacity: 1,
          y: 0,
          scale: 1,
          stagger: { each: 0.08, from: 'center' },
          duration: 0.7,
          ease: 'back.out(1.2)',
          delay: 0.8,
        });
      }

      // (removed scroll velocity skew — distracting)
    });

    return () => ctx.revert();
  }, []);

  return (
    <>
      {/* Scroll progress bar */}
      <div ref={scrollProgressRef} className="scroll-progress" />

      {/* Section 1: Hero */}
      <section className="relative min-h-[85vh] flex flex-col overflow-hidden">
        {/* Photo strip background — swim/bike/run/finish, blurred + desaturated */}
        <div className="absolute inset-0 z-0">
          <div className="flex h-full">
            {[
              'https://images.unsplash.com/photo-1628689529124-3e0db67e984c?w=800&q=60&auto=format',
              'https://images.unsplash.com/photo-1510005294384-c03e247f0542?w=800&q=60&auto=format',
              'https://images.unsplash.com/photo-1533547477463-bcffb9ef386d?w=800&q=60&auto=format',
              'https://images.unsplash.com/photo-1596460658047-1826d5921c56?w=800&q=60&auto=format',
            ].map((src, i) => (
              <div key={i} className="flex-1 h-full overflow-hidden">
                <img
                  src={src}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-cover"
                  style={{ filter: 'blur(8px) saturate(0.15) brightness(0.7)', transform: 'scale(1.1)' }}
                  loading="eager"
                />
              </div>
            ))}
          </div>
          {/* Gradient overlay for text legibility */}
          <div
            className="absolute inset-0"
            style={{
              background: `
                linear-gradient(to bottom, var(--landing-bg) 0%, transparent 20%, transparent 70%, var(--landing-bg) 100%),
                linear-gradient(to right, var(--landing-bg) 0%, transparent 15%, transparent 85%, var(--landing-bg) 100%)
              `,
              opacity: 0.85,
            }}
          />
          {/* Center vignette for text area */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 50% 45%, var(--landing-bg) 20%, transparent 70%)`,
              opacity: 0.7,
            }}
          />
        </div>
        {/* Nav */}
        <nav className="relative z-10 flex items-center justify-between px-6 md:px-10 py-6">
          <p className="font-heading text-xl tracking-wider">
            <span style={{ color: 'var(--landing-text)' }}>TIBU</span>
            <span style={{ color: 'var(--landing-accent)' }}>AI</span>
          </p>
          <a
            ref={navCtaRef}
            href="#pricing"
            className="cta-glow font-body text-sm px-6 py-2.5 rounded-full transition-opacity hover:opacity-90"
            style={{ background: 'var(--landing-accent)', color: '#FFFFFF', display: 'inline-block' }}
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
            style={{ color: 'var(--landing-text)', perspective: '600px' }}
          >
            EL ANÁLISIS QUE USAN
            <br />
            LOS PROS, PARA TODOS
          </h1>
          <p
            ref={subtitleRef}
            className="font-body text-lg md:text-xl mt-6 max-w-xl"
            style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
          >
            16 modelos de fisiología deportiva. Explicados en tu idioma.
          </p>
          <a
            ref={heroCtaRef}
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
      <div>
        <PowerCurveReveal />
      </div>

      <SectionDivider />

      {/* Section 3: 3 capas de profundidad */}
      <div>
        <ThreeLayerDemo />
      </div>

      <SectionDivider />

      {/* Section 4: Lo que ninguna plataforma tiene */}
      <div>
        <FeatureGrid />
      </div>

      <SectionDivider />

      {/* Section 5: Coach o atleta */}
      <div>
        <CoachAthleteSplit />
      </div>

      <SectionDivider />

      {/* Section 6: Stats counter */}
      <div>
        <StatsCounter />
      </div>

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
