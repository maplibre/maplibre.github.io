'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/** A figure like "15", "2020", "12.1k" or "98%": its number, decimals and the text around it. */
function parse(value: string) {
  const m = /^(\D*?)(\d+(?:\.\d+)?)(\D*)$/.exec(value.trim());
  if (!m) return null;
  return { pre: m[1], n: Number(m[2]), decimals: (m[2].split('.')[1] ?? '').length, post: m[3] };
}

/**
 * A stat figure that counts up from 0 the first time it comes into view (about 1.2 s, easing out).
 * The server renders the final value, so the page reads right without JavaScript and to crawlers;
 * values that aren't a plain number ("v6.18.0", "BSD") and visitors who prefer reduced motion get
 * the value as it is. The width never jumps: the final value reserves the space.
 */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const parsed = parse(value);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || !parsed || prefersReducedMotion()) return;
    const { pre, n, decimals, post } = parsed;
    const fmt = (x: number) => `${pre}${x.toFixed(decimals)}${post}`;
    setShown(fmt(0));
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return; // one-shot: any entry in view starts it
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / 1200);
          setShown(fmt(n * (1 - (1 - p) ** 3)));
          if (p < 1) raf = requestAnimationFrame(step);
          else setShown(value);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `parsed` is rebuilt from `value` on every render; listing it would restart the count each render
  }, [value]);

  return (
    <span ref={ref} className="ml-countup" data-value={value}>
      {/* the final value holds the width; the counting figure is drawn over it */}
      <span className="ml-countup__space" aria-hidden>
        {value}
      </span>
      <span className="ml-countup__n" aria-hidden={shown !== value || undefined}>
        {shown}
      </span>
      {shown !== value && <span className="ml-sr-only">{value}</span>}
    </span>
  );
}
