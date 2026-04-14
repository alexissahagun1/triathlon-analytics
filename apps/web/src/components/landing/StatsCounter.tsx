'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const stats = [
  { value: 16, prefix: '', suffix: '', label: 'modelos de análisis', decimals: 0 },
  { value: 3, prefix: '', suffix: '', label: 'deportes integrados', decimals: 0 },
  { value: 0, prefix: '', suffix: '', label: 'TESTS DE LABORATORIO NECESARIOS', decimals: 0 },
];

export default function StatsCounter() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const numberRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const underlineRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      numberRefs.current.forEach((el, i) => {
        if (el) {
          const s = stats[i];
          const formatted = s.decimals ? s.value.toFixed(s.decimals) : s.value.toString();
          el.textContent = `${s.prefix}${formatted}${s.suffix}`;
        }
      });
      return;
    }

    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const counters = numberRefs.current;

      counters.forEach((el, i) => {
        if (!el) return;
        const stat = stats[i];

        const obj = { val: 0 };
        gsap.to(obj, {
          val: stat.value,
          duration: 2,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 70%',
          },
          onUpdate: () => {
            const formatted = stat.decimals
              ? obj.val.toFixed(stat.decimals)
              : Math.round(obj.val).toString();
            el.textContent = `${stat.prefix}${formatted}${stat.suffix}`;
          },
          onComplete: () => {
            // Scale bounce on completion
            gsap.fromTo(
              el,
              { scale: 1.08 },
              { scale: 1, duration: 0.4, ease: 'elastic.out(1, 0.4)' }
            );
            // Animate underline
            const underline = underlineRefs.current[i];
            if (underline) {
              underline.classList.add('visible');
            }
          },
        });
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="landing-section">
      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-16 text-center">
          {stats.map((stat, i) => (
            <div key={i}>
              <span
                ref={(el) => {
                  numberRefs.current[i] = el;
                }}
                className="font-data text-6xl md:text-7xl font-semibold block"
                style={{ color: 'var(--landing-text)', display: 'inline-block' }}
              >
                {stat.prefix}0{stat.suffix}
              </span>
              <div
                ref={(el) => {
                  underlineRefs.current[i] = el;
                }}
                className="stat-underline mx-auto mt-2"
                style={{ width: '40px' }}
              />
              <span
                className="font-heading text-sm tracking-widest mt-4 block"
                style={{ color: 'var(--landing-text-secondary)' }}
              >
                {stat.label.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
