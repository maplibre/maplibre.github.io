'use client';

import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { latestEntry } from '@/lib/observe';

/**
 * Writes the scroll progress (0 to 1) of `ref` through its pinned runway to the CSS variable --p.
 * Progress runs from the element's top meeting the viewport top to its bottom meeting the viewport bottom;
 * updates are batched per frame and skipped while the element is offscreen.
 */

export function useScrollVar(ref: RefObject<HTMLElement | null>, { staticValue = 1 }: { staticValue?: number } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.style.setProperty('--p', String(staticValue));
      return;
    }
    let raf = 0;
    let visible = true;
    let lastP = -1;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      const p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : r.top <= 0 ? 1 : 0;
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;
      el.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver((entries) => {
      visible = latestEntry(entries).isIntersecting;
      if (visible) onScroll();
    });
    io.observe(el);
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ref, staticValue]);
}
