'use client';

import { useEffect } from 'react';
import { usePathname } from '@/lib/navigation';

/**
 * Scroll-driven reveals (CSS `animation-timeline: view()`) follow the scroll position, so on their
 * own they play backwards when you scroll up. Mounted once in the root layout, this makes every
 * view-timeline animation on the site one-way: when one reaches its end its element is marked
 * `data-revealed`, and CSS (base.css) moves that animation onto the document clock, already finished,
 * so it holds its final keyframe from then on.
 *
 * Opt-outs:
 *  - anything inside `[data-reverse-ok]` (the exploded "Inside a map" scene, which is meant to scrub);
 *  - `scroll(root)` timelines (page-top exit effects such as the hero copy lifting away), which
 *    aren't view timelines and are left untouched.
 */
// Not in TypeScript's DOM lib yet; present in Chromium and Safari 26+.
declare const ViewTimeline: { new (...args: never[]): AnimationTimeline; prototype: AnimationTimeline } | undefined;

export function RevealOnce() {
  const pathname = usePathname();
  useEffect(() => {
    if (typeof ViewTimeline === 'undefined') return;
    const VT = ViewTimeline;
    let raf = 0;
    let last = 0;
    const check = () => {
      raf = 0;
      last = performance.now();
      // At the very bottom, reveals whose range ends past the page end can't finish; started counts as done.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const done = (b: Animation) => (b.effect?.getComputedTiming().progress ?? 0) >= (atEnd ? 0.001 : 0.999);
      for (const a of document.getAnimations()) {
        if (!(a.timeline instanceof VT)) continue;
        const el = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
        if (!el || 'revealed' in el.dataset || el.closest('[data-reverse-ok]')) continue;
        if (!done(a)) continue;
        // Every view-timeline animation on the element has to be done before it's frozen.
        const all = el.getAnimations().filter((b) => b.timeline instanceof VT);
        if (all.every(done)) el.dataset.revealed = '';
      }
    };
    // Throttled: at most ~6 checks a second while scrolling, plus a trailing one.
    const onScroll = () => {
      if (raf) return;
      const wait = Math.max(0, 160 - (performance.now() - last));
      raf = window.setTimeout(() => requestAnimationFrame(check), wait);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    raf = window.setTimeout(check, 300);
    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(raf);
    };
  }, [pathname]);
  return null;
}
