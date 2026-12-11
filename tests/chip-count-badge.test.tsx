// The count on a filter chip ("2026 13" on News) is a small badge at the chip's rounded end: a circle
// concentric with it for one or two digits, a round-ended pill for more, readable on every chip
// state. One rule (.ml-chip__n, ChipCount) for every chip that shows a count: News categories and
// years, the ecosystem directory tabs on Products and Plugins & tools, and the Make with MapLibre
// category pills on Plugins & tools.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CategoryNav, PostList } from '@/components/content/PostList';
import { DirectoryStats } from '@/components/sections/DirectoryStats';
import { EcosystemDirectory } from '@/components/sections/EcosystemDirectory';
import { posts } from '@/content/site';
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
    // two 11 px semibold tabular digits are 16 px wide (measured in Chrome): they fit inside the
    // min-width less the side padding, so "13" is a circle, not a pill
    const side = px(/^0 (\d+px)$/.exec(decl(badge, 'padding'))?.[1] ?? '');
    expect(px(decl(badge, 'min-width')) - 2 * side).toBeGreaterThanOrEqual(16);
  });

  it('sets its digits one step below the chip name: 11 px, its own token, smaller than every other text size', () => {
    expect(decl(badge, 'font-size')).toBe('var(--ml-text-badge)');
    // every text token's smallest value (a clamp's first argument, a rem or a px size), in px
    const tokens = Object.fromEntries(
      [...read('src/styles/tokens.css').matchAll(/(--ml-text-[a-z0-9]+):\s*([^;]+);/g)].map((m) => {
        const v = /^(?:clamp\()?\s*([\d.]+)(rem|px)/.exec(m[2]);
        return [m[1], v ? Number(v[1]) * (v[2] === 'rem' ? 16 : 1) : NaN];
      }),
    );
    expect(Object.keys(tokens).length).toBeGreaterThan(10);
    expect(tokens['--ml-text-badge']).toBe(11);
    for (const [name, size] of Object.entries(tokens)) if (name !== '--ml-text-badge') expect(size).toBeGreaterThanOrEqual(12);
    // the badge token is for the badge alone
    const users = [...css.matchAll(/([^{}]*)\{[^}]*var\(--ml-text-badge\)/g)].map((m) => m[1].trim());
    expect(users).toEqual(['.ml-chip__n']);
  });

  it('is centred and fits inside the 36 px chip, so the chip keeps its height', () => {
    expect(decl(badge, 'display')).toBe('inline-flex');
    expect(decl(badge, 'align-items')).toBe('center');
    expect(decl(badge, 'justify-content')).toBe('center');
    const chip = px(decl(rule('.ml-chip'), 'height'));
    expect(chip).toBe(36);
    expect(px(decl(badge, 'height'))).toBeLessThan(chip - 8);
  });

  it('sits at the chip end, concentric with it: the end padding plus border is the same inset as top and bottom', () => {
    // inset = (chip height - badge height) / 2 on every side of the badge's rounded end
    const inset = (36 - px(decl(badge, 'height'))) / 2;
    expect(inset).toBe(5);
    // News chips (1 px border) and the ecosystem tabs (no border): the badge is the last child
    expect(px(decl(rule('.ml-chip:has(> .ml-chip__n:last-child)'), 'padding-inline-end')) + 1).toBe(inset);
    expect(decl(rule('.ml-chip'), 'border')).toMatch(/^1px /);
    expect(px(decl(rule('.ml-ecodir__tabs button:has(> .ml-chip__n:last-child)'), 'padding-inline-end'))).toBe(inset);
    expect(decl(rule('.ml-ecodir__tabs button'), 'border')).toBe('');
    // Make with MapLibre category pills: the badge leads, so the start padding is the inset
    expect(decl(rule('.ml-dir-cats__item'), 'padding')).toBe(`0 14px 0 ${inset}px`);
    // a chip with no count keeps its padding on both sides
    expect(decl(rule('.ml-chip'), 'padding')).toBe('0 14px');
    expect(decl(rule('.ml-ecodir__tabs button'), 'padding')).toBe('0 14px');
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
    // styles the badge is the badge itself; the others only move the chip's end padding (:has)
    const selectors = [...css.matchAll(/([^{}]*)\{([^}]*)\}/g)]
      .map((m) => [m[1].trim(), m[2]] as const)
      .filter(([sel]) => sel.includes('ml-chip__n'));
    expect(selectors.filter(([sel]) => !sel.includes(':has(')).map(([sel]) => sel)).toEqual(['.ml-chip__n']);
    for (const [sel, body] of selectors.filter(([s]) => s.includes(':has('))) {
      expect(sel).toMatch(/:has\(> \.ml-chip__n:last-child\)$/);
      expect(body.trim()).toMatch(/^padding-inline-end:\s*\d+px;?$/);
    }
  });

  it('is the only count style: every chip count is a ChipCount (no ml-ecodir__n or other copy)', () => {
    expect(css).not.toMatch(/\.ml-ecodir__n\b/);
    const offenders = sources('src').filter(
      (f) => /\}\s*<span className="ml-[a-z-]+__n">/.test(read(f)) || /<Tag>\{[\w.]*count\}<\/Tag>/i.test(read(f)),
    );
    expect(offenders).toEqual([]);
  });

  it('the ecosystem directory tabs take their fill from the section tone, so the count reads in paper and dark sections', () => {
    // a fixed gray-50 fill made the tab (name and count) 1.4:1 in a dark section and invisible in a paper one
    expect(decl(rule('.ml-ecodir__tabs button'), 'background')).toBe('var(--ml-bg-subtle)');
  });

  it('on News categories, News years and the ecosystem tabs the count is the last child, so the end padding applies', () => {
    const wrap = (el: ReturnType<typeof createElement>) =>
      renderToString(createElement(PathnameContext.Provider, { value: '/about/news/' }, el));
    const html = [
      wrap(createElement(CategoryNav, {})),
      wrap(createElement(PostList, { posts })),
      wrap(createElement(EcosystemDirectory)),
    ].join('');
    const badges = html.match(/class="ml-chip__n"/g)?.length ?? 0;
    expect(badges).toBeGreaterThan(10);
    // every badge is followed directly by the chip's closing tag
    expect(html.match(/<span class="ml-chip__n">\d+<\/span><\/(?:a|button)>/g)?.length).toBe(badges);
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
    // the count is the pill's first child: its start padding is the badge inset
    for (const item of items) expect(item.split('</a>')[0]).toMatch(/^[^>]*><span class="ml-chip__n">\d+<\/span>/);
  });
});
