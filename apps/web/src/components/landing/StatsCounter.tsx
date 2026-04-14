'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const stats = [
  { value: 16, prefix: '', suffix: '', label: 'modelos de análisis', decimals: 0 },
  { value: 3, prefix: '', suffix: '', label: 'deportes integrados', decimals: 0 },
  { value: 0, prefix: '', suffix: '', label: 'TESTS DE LABORATORIO NECESARIOS', decimals: 0 },
];

export default function StatsCounter() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const numberRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const underlineRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      numberRefs.current.forEach((el, i) => {
        if (el) {
          const s = stats[i];
          const formatted = s.decimals ? s.value.toFixed(s.decimals) : s.value.toLocaleString('es-MX');
          el.textContent = `${s.prefix}${formatted}${s.suffix}`;
        }
      });
      return;
    }

    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const counters = numberRefs.current;

      // SplitText on labels — char reveal after counter completes
      labelRefs.current.forEach((label) => {
        if (!label) return;
        const split = new SplitText(label, { type: 'chars' });
        gsap.set(split.chars, { opacity: 0, y: 10 });
        gsap.to(split.chars, {
          opacity: 1,
          y: 0,
          stagger: 0.03,
          duration: 0.5,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 70%',
          },
          delay: 1.5,
        });
      });

      counters.forEach((el, i) => {
        if (!el) return;
        const stat = stats[i];

        // Start with scale down for dramatic entrance
        gsap.set(el, { scale: 0.8, opacity: 0 });

        const obj = { val: 0 };
        gsap.to(obj, {
          val: stat.value,
          duration: 2.2,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 70%',
          },
          onStart: () => {
            gsap.to(el, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.5)' });
          },
          onUpdate: () => {
            const formatted = stat.decimals
              ? obj.val.toFixed(stat.decimals)
              : Math.round(obj.val).toLocaleString('es-MX');
            el.textContent = `${stat.prefix}${formatted}${stat.suffix}`;
          },
          onComplete: () => {
            // Elastic bounce when number lands
            gsap.fromTo(
              el,
              { scale: 1.1 },
              { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.3)' }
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
                ref={(el) => {
                  labelRefs.current[i] = el;
                }}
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
