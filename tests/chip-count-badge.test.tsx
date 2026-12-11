// The count on a filter chip ("2026 13" on News) is a small badge: a circle for one or two digits, a
// round-ended pill for more, readable on every chip state. One rule (.ml-chip__n, ChipCount) for
// every chip that shows a count: News categories and years, the ecosystem directory tabs on Products
// and Plugins & tools, and the Make with MapLibre category pills on Plugins & tools.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DirectoryStats } from '@/components/sections/DirectoryStats';
import { EcosystemDirectory } from '@/components/sections/EcosystemDirectory';
import { PathnameContext } from '@/lib/navigation';

const read = (p: string) => readFileSync(p, 'utf8');
const css = readdirSync('src/styles')
  .filter((f) => f.endsWith('.css'))
  .map((f) => read(join('src/styles', f)))
  .join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '');
/** The declarations of every rule whose selector list is exactly `sel`. */
const rule = (sel: string) =>
  [...css.matchAll(new RegExp(`(?:^|[}\\s])${sel.replace(/[.:()[\]'=]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'g'))]
    .map((m) => m[1])
    .join(';');
const decl = (body: string, prop: string) => new RegExp(`(?:^|[;{\\s])${prop}\\s*:\\s*([^;]+)`).exec(body)?.[1].trim() ?? '';
const px = (v: string) => Number(/^(\d+(?:\.\d+)?)px$/.exec(v)?.[1] ?? NaN);
const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : /\.(tsx?|astro)$/.test(f) ? [p] : [];
  });

describe('chip count badge', () => {
  const badge = rule('.ml-chip__n');

  it('is a circle for 1-2 digits and a round-ended pill beyond: min-width = height, pill radius, side padding', () => {
    const h = px(decl(badge, 'height'));
    expect(h).toBeGreaterThanOrEqual(18);
    expect(px(decl(badge, 'min-width'))).toBe(h);
    expect(decl(badge, 'border-radius')).toBe('var(--ml-radius-pill)');
    expect(decl(badge, 'box-sizing')).toBe('border-box');
    expect(decl(badge, 'padding')).toMatch(/^0 \d+px$/);
    expect(decl(badge, 'line-height')).toBe('1');
    // two 12 px semibold tabular digits are 16 px wide (measured in Chrome): they fit inside the
    // min-width less the side padding, so "13" is a circle, not a pill
    const side = px(/^0 (\d+px)$/.exec(decl(badge, 'padding'))?.[1] ?? '');
    expect(px(decl(badge, 'min-width')) - 2 * side).toBeGreaterThanOrEqual(16);
  });

  it('is centred and fits inside the 36 px chip, so the chip keeps its height', () => {
    expect(decl(badge, 'display')).toBe('inline-flex');
    expect(decl(badge, 'align-items')).toBe('center');
    expect(decl(badge, 'justify-content')).toBe('center');
    const chip = px(decl(rule('.ml-chip'), 'height'));
    expect(chip).toBe(36);
    expect(px(decl(badge, 'height'))).toBeLessThan(chip - 8);
  });

  it('is a tint of the chip text colour, so it follows every chip state and section tone with no override', () => {
    expect(decl(badge, 'background')).toMatch(/^color-mix\(in srgb, currentColor (\d+)%, transparent\)$/);
    const pct = Number(/currentColor (\d+)%/.exec(decl(badge, 'background'))?.[1]);
    // 16 % keeps the count at 5.2:1 or more on the plain, hovered, pressed and disabled chips in
    // light, paper and dark sections (gray-600 on a plain chip in a paper section is the lowest);
    // 18 % is 5.1:1 there, and the margin above 4.5:1 is gone by about 25 %.
    expect(pct).toBeGreaterThanOrEqual(10);
    expect(pct).toBeLessThanOrEqual(18);
    expect(decl(badge, 'color')).toBe('');
    expect(decl(badge, 'opacity')).toBe('');
    // no state- or context-specific badge rule that could fall out of step: the only selector that
    // names the badge is the badge itself
    const selectors = [...css.matchAll(/([^{}]*)\{/g)].map((m) => m[1].trim()).filter((s) => s.includes('ml-chip__n'));
    expect(selectors).toEqual(['.ml-chip__n']);
  });

  it('is the only count style: every chip count is a ChipCount (no ml-ecodir__n or other copy)', () => {
    expect(css).not.toMatch(/\.ml-ecodir__n\b/);
    const offenders = sources('src').filter(
      (f) => /\}\s*<span className="ml-[a-z-]+__n">/.test(read(f)) || /<Tag>\{[\w.]*count\}<\/Tag>/i.test(read(f)),
    );
    expect(offenders).toEqual([]);
  });

  it('the ecosystem directory tabs render their counts as ChipCount badges', () => {
    const html = renderToString(
      createElement(PathnameContext.Provider, { value: '/developers/plugins-and-tools/' }, createElement(EcosystemDirectory)),
    );
    const [from, to] = [html.indexOf('ml-ecodir__tabs'), html.indexOf('ml-ecodir__grid')];
    expect(from).toBeGreaterThan(-1);
    expect(to).toBeGreaterThan(from);
    const tabs = html.slice(from, to);
    expect(tabs.match(/<button/g)?.length).toBeGreaterThan(1);
    expect(tabs.match(/class="ml-chip__n"/g)?.length).toBe(tabs.match(/<button/g)?.length);
  });

  it('the Make with MapLibre category pills render their counts as ChipCount badges', () => {
    const html = renderToString(
      createElement(PathnameContext.Provider, { value: '/developers/plugins-and-tools/' }, createElement(DirectoryStats)),
    );
    const items = html.split('class="ml-dir-cats__item"').slice(1);
    expect(items.length).toBeGreaterThan(1);
    for (const item of items) expect(item.split('</a>')[0]).toMatch(/^[^]*?<span class="ml-chip__n">\d+<\/span>/);
  });
});
