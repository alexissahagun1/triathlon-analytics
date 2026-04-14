'use client';

import dynamic from 'next/dynamic';
import Footer from '@/components/landing/Footer';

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

export default function LandingPage() {
  return (
    <>
      {/* Section 1: Hero */}
      <section className="relative min-h-screen flex flex-col">
        {/* Nav */}
        <nav className="relative z-10 flex items-center justify-between px-6 md:px-10 py-6">
          <p className="font-heading text-xl tracking-wider">
            <span style={{ color: 'var(--landing-text)' }}>TIBU</span>
            <span style={{ color: 'var(--landing-accent)' }}>AI</span>
          </p>
          <a
            href="#pricing"
            className="font-body text-sm px-6 py-2.5 rounded-full transition-opacity hover:opacity-90"
            style={{ background: 'var(--landing-accent)', color: '#FFFFFF' }}
          >
            Empieza gratis
          </a>
        </nav>

        {/* Hero content */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <h1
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
            className="font-body text-sm mt-10 px-8 py-3.5 rounded-full transition-opacity hover:opacity-90 inline-block"
            style={{ background: 'var(--landing-accent)', color: '#FFFFFF' }}
          >
            Empieza gratis
          </a>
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

      {/* Section 2: Los datos no mienten */}
      <PowerCurveReveal />

      {/* Section 3: 3 capas de profundidad */}
      <ThreeLayerDemo />

      {/* Section 4: Lo que ninguna plataforma tiene */}
      <FeatureGrid />

      {/* Section 5: Coach o atleta */}
      <CoachAthleteSplit />

      {/* Section 6: Stats counter */}
      <StatsCounter />

      {/* Section 7: Pricing */}
      <div id="pricing">
        <Pricing />
      </div>

      {/* Section 8: Footer */}
      <Footer />
    </>
  );
}
