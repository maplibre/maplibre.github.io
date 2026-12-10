import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The home hero's copy sits straight over the live camera tour, with no backing behind it: the site
 * owner chose (2026-12-03) to remove the shade that used to sit behind the copy (a dark patch, then a
 * corner shade, a full-width gradient and a round corner shade), knowing that over bright frames
 * (snow on the Matterhorn, day-lit Manhattan) the copy then falls below WCAG AA, so
 * scripts/check-home-hero-contrast.mjs fails (exit 1) on those frames. Only the hero's vignette
 * darkens the map. This checks that no backing comes back unnoticed, and that the copy still lets
 * drags through to the map.
 */
const css = readFileSync(path.resolve(__dirname, '../src/styles/home.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const hero = readFileSync(path.resolve(__dirname, '../src/components/sections/Hero.tsx'), 'utf8');
const rule = (sel: string) => new RegExp(`(?:^|\\})\\s*${sel.replace(/[.:()]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
const decl = (body: string, prop: string) => new RegExp(`(?:^|;|\\{)\\s*${prop}\\s*:\\s*([^;]+);`).exec(body)?.[1].trim() ?? '';

describe('home hero: no backing behind the copy', () => {
  it('nothing is painted behind the copy: no backing on the copy or its layer, in any rule or media block', () => {
    expect(css).not.toMatch(/--hero-(scrim|shade)/);
    // every rule in the file, nested ones included: none that targets the copy, its parts or the
    // content layer (or their pseudo-elements) paints a fill, a backdrop or a filter
    const targets = /\.ml-hero__(copy|content|eyebrow|title|sub|ctas)\b/;
    const paints =
      /(^|;|\{)\s*(background(-color|-image)?|backdrop-filter|-webkit-backdrop-filter|filter|box-shadow|mask(-image)?)\s*:/;
    const offenders = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, sel, body]) => targets.test(sel) && paints.test(body))
      .map(([, sel]) => sel.trim());
    // the buttons inside .ml-hero__ctas have their own fill, which is not a backing
    expect(offenders.filter((sel) => !/\.ml-btn/.test(sel))).toEqual([]);
    expect(css).not.toMatch(/\.ml-hero__(copy|content)[^{,]*::?(before|after)/);
  });

  it('the copy is still wrapped (the contrast checker hides its children to see behind them)', () => {
    expect(hero).toMatch(/<div className="ml-hero__copy">/);
    expect(decl(rule('.ml-hero__copy'), 'width')).toBe('fit-content');
    // the copy sits above the hero's bottom edge by one variable (120px from 760px down)
    expect(decl(rule('.ml-hero__content'), 'inset')).toBe('auto 0 var(--hero-copy-bottom) 0');
    expect(css).toMatch(/@media \(max-width: 760px\) \{\s*\.ml-hero \{[^}]*--hero-copy-bottom: 120px;/);
  });

  it('only the buttons take the pointer: drags over the text reach the map', () => {
    expect(decl(rule('.ml-hero__content'), 'pointer-events')).toBe('none');
    expect(decl(rule('.ml-hero__ctas'), 'pointer-events')).toBe('auto');
    expect(css).not.toMatch(/\.ml-hero__content > \*\s*\{[^}]*pointer-events: auto/);
  });
});
