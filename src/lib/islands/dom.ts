import { expandSelector } from './css';

/**
 * DOM lookups that see through island wrappers. Each island sits in an <ml-island> element
 * (display: contents), so a selector such as `main > section` no longer finds a section that an
 * island renders, and `lastElementChild` can return the wrapper instead of the section. Use these
 * instead of writing child combinators or walking children by hand (tests/regressions.test.ts
 * checks that nothing bypasses them).
 */

/** The selector plus its forms that look through one island wrapper (the same rule the CSS uses). */
export function islandSelector(selector: string): string {
  return selector
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap(expandSelector)
    .join(', ');
}

/** The last element child, looking inside island wrappers. */
export function lastChildThroughIslands(el: Element | null | undefined): HTMLElement | null {
  let last = (el?.lastElementChild as HTMLElement | null) ?? null;
  while (last?.tagName === 'ML-ISLAND') last = last.lastElementChild as HTMLElement | null;
  return last;
}
