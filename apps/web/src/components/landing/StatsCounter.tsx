'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const stats = [
  { value: 16, prefix: '', suffix: '', label: 'modelos fisiológicos' },
  { value: 83, prefix: '', suffix: '', label: 'tests automatizados' },
  { value: 0, prefix: '$', suffix: '', label: 'infraestructura mensual' },
];

export default function StatsCounter() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const numberRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      // Just show final values
      numberRefs.current.forEach((el, i) => {
        if (el) el.textContent = `${stats[i].prefix}${stats[i].value}${stats[i].suffix}`;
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
          el.textContent = `${stat.prefix}${Math.round(obj.val)}${stat.suffix}`;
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
