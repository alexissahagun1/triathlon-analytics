'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const stats = [
  { value: 16, prefix: '', suffix: '', label: 'modelos de análisis', decimals: 0 },
  { value: 3, prefix: '', suffix: '', label: 'deportes integrados', decimals: 0 },
  { value: 99, prefix: '$', suffix: '', label: 'MXN al mes. sin contratos.', decimals: 0 },
];

export default function StatsCounter() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const numberRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      // Just show final values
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
          const formatted = stat.decimals ? obj.val.toFixed(stat.decimals) : Math.round(obj.val).toString();
          el.textContent = `${stat.prefix}${formatted}${stat.suffix}`;
        },
      });
    });

    return () => {
      ScrollTrigger.getAll().forEach((t) => {
        if (t.vars.trigger === section) t.kill();
      });
    };
  }, []);

  return (
    <section ref={sectionRef} className="landing-section">
      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-16 text-center">
          {stats.map((stat, i) => (
            <div key={i}>
              <span
                ref={(el) => { numberRefs.current[i] = el; }}
                className="font-data text-6xl md:text-7xl font-semibold block"
                style={{ color: 'var(--landing-text)' }}
              >
                {stat.prefix}0{stat.suffix}
              </span>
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
