'use client';

import { prefersReducedMotion } from '@/lib/motion';

/**
 * "Scroll" hint for scroll-driven scenes: a drawn mouse with a rolling wheel and a short label.
 * Clicking advances the page by most of a viewport, so the scene still plays out step by step.
 */
export function ScrollCue({
  label = 'Scroll',
  hidden = false,
  className = '',
}: {
  label?: string;
  hidden?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`ml-scrollcue ${className}`}
      data-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      onClick={() => {
        const reduce = prefersReducedMotion();
        window.scrollBy({ top: Math.round(window.innerHeight * 0.8), behavior: reduce ? 'auto' : 'smooth' });
      }}
    >
      <span className="ml-scrollcue__mouse" aria-hidden>
        <span />
      </span>
      {label}
    </button>
  );
}
