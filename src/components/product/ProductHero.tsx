'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useScrollVar } from './scroll';

/** The visual starts this far below the copy's bottom edge (the measured --start is that edge plus it). */
export const GAP = 28;
/**
 * The shade between the visual and the copy (product.css) is fully dark once the scroll progress
 * reaches --shade-full: here, while the visual's top, at (1 - p) * start, is still half the gap below
 * the copy, so it never passes under the buttons or text before the shade is dark. Until the copy is
 * measured the shade stays fully dark (--shade-rest unset); once measured it is clear at the page top.
 */
export const shadeVars = (start: number) => ({ '--shade-full': GAP / 2 / start, '--shade-rest': 0 });

/**
 * Product hero: as the page scrolls (--p), the visual grows from below the copy to fill the screen.
 * The copy stays put and fully visible throughout, over the grown visual (product.css).
 */
export function ProductHero({
  eyebrow,
  title,
  tagline,
  actions,
  visual,
  tone = 'dark',
}: {
  eyebrow: string;
  title: string;
  tagline: string;
  actions: ReactNode;
  visual: ReactNode;
  tone?: 'dark' | 'light';
}) {
  const ref = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  useScrollVar(ref);
  // Start the visual below the measured copy, so at the top of the page it never covers the tagline or buttons.

  useEffect(() => {
    const el = copy.current;
    const root = ref.current;
    if (!el || !root) return;
    const measure = () => {
      if (!el.offsetHeight) return; // not laid out yet: keep the unmeasured (fully dark) shade
      const start = Math.round(el.offsetTop + el.offsetHeight + GAP);
      root.style.setProperty('--start', `${start}px`);
      for (const [k, v] of Object.entries(shadeVars(start))) root.style.setProperty(k, v.toFixed(4));
    };
    measure();
    // border-box: the copy's top padding follows the window height (product.css), and a content-box
    // observer misses it; the window resize covers a change above the copy
    const ro = new ResizeObserver(measure);
    ro.observe(el, { box: 'border-box' });
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return (
    <section ref={ref} className="ml-phero" data-scene data-theme={tone} data-nav-theme={tone}>
      <div className="ml-phero__sticky">
        <div ref={copy} className="ml-phero__copy ml-container">
          <p className="ml-phero__eyebrow">{eyebrow}</p>
          <h1 className="ml-phero__title">{title}</h1>
          <p className="ml-phero__tagline">{tagline}</p>
          <div className="ml-phero__actions">{actions}</div>
        </div>
        <div className="ml-phero__visual">{visual}</div>
      </div>
    </section>
  );
}
