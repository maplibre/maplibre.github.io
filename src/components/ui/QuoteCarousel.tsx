'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { SmartLink } from './SmartLink';
import { ArrowRight, ArrowUpRight } from '@/components/site/Icons';
import { latestEntry } from '@/lib/observe';

export interface Quote {
  text: string;
  who: string;
  /** Where it was said — always linked; a quote without a source isn't shown. */
  source: string;
  href: string;
}

/**
 * Real quotes, one at a time. Crossfades every 7 s; pauses while hovered, focused or off-screen, and
 * never auto-advances for reduced-motion visitors. Every quote links to where it was said.
 * All quotes share one grid cell, so the panel keeps the height of the longest and nothing jumps.
 */
export function QuoteCarousel({
  quotes,
  label = 'What people say',
  interval = 7000,
}: {
  quotes: Quote[];
  label?: string;
  interval?: number;
}) {
  const items = quotes.filter((q) => q.href);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => setVisible(latestEntry(entries).isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !visible || items.length < 2) return;
    if (prefersReducedMotion()) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % items.length), interval);
    return () => window.clearTimeout(t);
  }, [i, paused, visible, items.length, interval]);

  return (
    <section
      ref={ref}
      className="ml-qcar"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
    >
      <div className="ml-qcar__stage" aria-live={paused ? 'polite' : 'off'}>
        {items.map((q, n) => (
          <figure
            key={q.who}
            className="ml-qcar__quote"
            data-active={n === i || undefined}
            aria-hidden={n !== i}
            aria-roledescription="slide"
            aria-label={`${n + 1} of ${items.length}`}
            // Hidden slides are inert, so their links aren't tabbable.
            inert={n !== i}
          >
            <blockquote>
              <p>“{q.text}”</p>
            </blockquote>
            <figcaption>
              <span className="ml-qcar__who">{q.who}</span>
              <SmartLink href={q.href} className="ml-qcar__src">
                {q.source}
                {q.href.startsWith('http') ? <ArrowUpRight size={13} /> : <ArrowRight size={13} />}
              </SmartLink>
            </figcaption>
          </figure>
        ))}
      </div>
      {items.length > 1 && (
        <div className="ml-qcar__nav">
          {items.map((q, n) => (
            <button
              key={q.who}
              type="button"
              className="ml-qcar__dot"
              aria-label={`Quote ${n + 1}: ${q.who}`}
              aria-current={n === i || undefined}
              onClick={() => setI(n)}
            >
              {n === i && !paused && visible && <span style={{ animationDuration: `${interval}ms` }} />}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
