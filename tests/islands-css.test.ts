import { describe, expect, it } from 'vitest';
import { expandSelector } from '@/lib/islands/css';

describe('sibling selectors across island wrappers', () => {
  it('adds the forms that look through one wrapper on either side', () => {
    expect(expandSelector('.ml-devnav + .ml-page-hero')).toEqual([
      '.ml-devnav + .ml-page-hero',
      'ml-island:has(> .ml-devnav:last-child) + .ml-page-hero',
      '.ml-devnav + ml-island > .ml-page-hero:first-child',
      'ml-island:has(> .ml-devnav:last-child) + ml-island > .ml-page-hero:first-child',
    ]);
  });
  it('keeps what comes before and after, and pseudo-elements last', () => {
    expect(expandSelector('.a .b + .c::before')[2]).toBe('.a .b + ml-island > .c:first-child::before');
    expect(expandSelector(".ml-section[data-theme='dark'] + .ml-section:not(.x)")[1]).toBe(
      "ml-island:has(> .ml-section[data-theme='dark']:last-child) + .ml-section:not(.x)",
    );
  });
  it('looks through a wrapper for child selectors and :has(> …)', () => {
    expect(expandSelector('.ml-ohero__stage > .ml-faces-wall')).toEqual([
      '.ml-ohero__stage > .ml-faces-wall',
      '.ml-ohero__stage > ml-island > .ml-faces-wall',
    ]);
    expect(expandSelector('.s:has(> .w)')).toEqual(['.s:has(> .w, > ml-island > .w)']);
    expect(expandSelector('html:has(main > .ml-hero) .ml-nav')).toEqual([
      'html:has(main > .ml-hero, main > ml-island > .ml-hero) .ml-nav',
    ]);
    expect(expandSelector('main > :is(.a, #b)')[1]).toBe('main > ml-island > :is(.a, #b)');
  });
  it('leaves plain selectors alone', () => {
    expect(expandSelector('.a .b')).toEqual(['.a .b']);
  });
});
