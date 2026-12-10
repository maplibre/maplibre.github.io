/**
 * One-shot reduced-motion check for code that runs in the browser (effects, event handlers). Use it
 * where the answer is read once when an animation starts; a component that must follow the setting
 * as it changes uses `useReducedMotion()` from src/lib/hooks.ts instead.
 */

/** True if the visitor asked for reduced motion right now. Browser only: it reads `window.matchMedia`. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
