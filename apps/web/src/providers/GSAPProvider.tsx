'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { Observer } from 'gsap/Observer';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, Observer);

// Custom eases for organic motion
CustomEase.create('snap', 'M0,0 C0.14,0.25 0.2,1 0.3,1 0.4,1 0.5,1 1,1');
CustomEase.create('softBounce', 'M0,0 C0.2,0 0.3,1.1 0.5,1 0.7,0.95 0.8,1 1,1');

export default function GSAPProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    return () => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  return <>{children}</>;
}
