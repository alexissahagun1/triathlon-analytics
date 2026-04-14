'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const footer = footerRef.current;
    if (!footer) return;

    const ctx = gsap.context(() => {
      const children = footer.querySelector('.max-w-4xl')?.children;
      if (!children) return;

      gsap.fromTo(
        children,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.6,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: footer,
            start: 'top 90%',
          },
        }
      );
    }, footer);

    return () => ctx.revert();
  }, []);

  return (
    <footer
      ref={footerRef}
      className="py-20 px-6 text-center"
      style={{ borderTop: '1px solid var(--landing-border)' }}
    >
      <div className="max-w-4xl mx-auto">
        <p className="font-heading text-2xl mb-3" style={{ color: 'var(--landing-text)' }}>
          <span>TIBU</span>
          <span style={{ color: 'var(--landing-accent)' }}>AI</span>
        </p>
        <p
          className="font-body text-sm mb-6"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          El análisis que usan los pros, para todos.
        </p>
        <a
          href="https://tibu-ai.vercel.app"
          className="font-data text-xs transition-colors hover:opacity-70"
          style={{ color: 'var(--landing-text-secondary)' }}
          aria-label="Ir a TibuAI"
        >
          tibu-ai.vercel.app
        </a>
      </div>
    </footer>
  );
}
