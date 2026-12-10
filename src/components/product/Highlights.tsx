'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface Highlight {
  title: string;
  body: string;
  art: ReactNode;
  tone?: 'dark' | 'light' | 'accent';
}

/** Horizontally snapping card carousel with previous/next buttons and progress dots. */
export function Highlights({ id, heading, items }: { id?: string; heading: string; items: Highlight[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      const card = el.firstElementChild as HTMLElement | null;
      if (!card) return;
      const w = card.offsetWidth + 20;
      setActive(Math.min(items.length - 1, Math.round(el.scrollLeft / w)));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [items.length]);

  const go = (i: number) => {
    const el = track.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: 'smooth' });
  };

  return (
    <section id={id} className="ml-phigh" data-nav-theme="light" aria-roledescription="carousel" aria-label={heading}>
      <div className="ml-container ml-container--wide ml-phigh__head">
        <h2 className="ml-phigh__title">{heading}</h2>
        <div className="ml-phigh__paddles">
          <button
            type="button"
            onClick={() => go(Math.max(0, active - 1))}
            disabled={active === 0}
            aria-label="Previous highlight"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(Math.min(items.length - 1, active + 1))}
            disabled={active === items.length - 1}
            aria-label="Next highlight"
          >
            ›
          </button>
        </div>
      </div>
      <ul
        ref={track}
        className="ml-phigh__track"
        tabIndex={0}
        aria-label="Highlight cards. Scroll sideways or use the arrow buttons."
      >
        {items.map((h, i) => (
          <li
            key={h.title}
            className={`ml-phigh__card ml-phigh__card--${h.tone ?? 'dark'}`}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
          >
            <div className="ml-phigh__text">
              <h3>{h.title}</h3>
              <p>{h.body}</p>
            </div>
            <div className="ml-phigh__art" aria-hidden>
              {h.art}
            </div>
          </li>
        ))}
      </ul>
      <div className="ml-phigh__dots" role="tablist" aria-label="Choose highlight">
        {items.map((h, i) => (
          <button
            key={h.title}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={h.title}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </section>
  );
}
