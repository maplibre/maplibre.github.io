'use client';

import { useEffect } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * One document-level listener that feeds the pointer position to any [data-spotlight] element under
 * it (as --mx / --my), so cards can paint a soft light that follows the cursor. Pure enhancement:
 * nothing renders, touch devices and reduced-motion users see the static cards.
 */
export function Spotlight() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover)').matches) return;
    let raf = 0;
    let last: PointerEvent | null = null;
    const paint = () => {
      raf = 0;
      const e = last;
      const el = e && (e.target as Element | null)?.closest?.<HTMLElement>('[data-spotlight]');
      if (!e || !el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
