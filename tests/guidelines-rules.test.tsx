// @vitest-environment jsdom
// The design and brand guidelines (src/content/guidelines/*.ts, src/styles/tokens.css) held as tests.
// Rules are read from the guideline text and the tokens where they are stated there; each test
// quotes the rule it checks. A rule the site breaks today is an it.skip that names its finding in
// tests/FINDINGS.md (the task is tests only: the site is not changed here).
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { renderToString } from 'react-dom/server';
import { createElement, type ComponentType } from 'react';
import { SECTIONS as FOUNDATIONS } from '@/content/guidelines/foundations';
import { PageRoot } from '@/views/RootBody';

const ROOT = path.resolve(__dirname, '..');
const read = (p: string) => readFileSync(path.join(ROOT, p), 'utf8');
const files = (dir: string, ext: RegExp): string[] =>
  readdirSync(path.join(ROOT, dir)).flatMap((n) => {
    const rel = path.join(dir, n);
    return statSync(path.join(ROOT, rel)).isDirectory()
      ? n === 'generated' || n === 'node_modules'
        ? []
        : files(rel, ext)
      : ext.test(n)
        ? [rel]
        : [];
  });
const ruleText = (needle: RegExp) => {
  for (const s of FOUNDATIONS) for (const r of s.rules ?? []) if (needle.test(r.text)) return r.text;
  for (const s of FOUNDATIONS) if (needle.test(JSON.stringify(s))) return JSON.stringify(s).match(needle)?.[0] ?? '';
  return '';
};
const CSS = files('src/styles', /\.css$/);
const tokens = read('src/styles/tokens.css');

// The terms the inclusive-language rule names, built from parts so this file doesn't contain them
const TERMS = [
  ['mas', 'ter'],
  ['sla', 've'],
  ['white', 'list'],
  ['black', 'list'],
  ['white', 'day'],
  ['black', 'day'],
].map((p) => p.join(''));
const TERM_RE = new RegExp(`\\b(${TERMS.join('|')})s?\\b`, 'i');

describe('Colour', () => {
  it('states the rule this file checks', () => {
    const rule = ruleText(/Three section backgrounds, and nothing else/);
    expect(rule).toMatch(/dark \(--ml-dark #06070B\), White \(#FFFFFF\) and Paper \(--ml-gray-50 #F5F6F8\)/);
    expect(rule).toMatch(/Use dark for heroes, live maps, demos, stories and calls to action/);
    expect(rule).toMatch(/Navy \(--ml-navy-900 #111725\) is the text colour on light, never a background/);
  });

  it('dark sections are near-black (--ml-dark #06070B); the brand navy (#111725) is the text colour on light; White is the default', () => {
    expect(tokens).toMatch(/--ml-navy-900: #111725;/);
    expect(tokens).toMatch(/--ml-dark: #06070b;/);
    const dark = tokens.slice(tokens.indexOf("[data-theme='dark'] {"));
    expect(dark).toMatch(/--ml-bg: var\(--ml-dark\);/);
    expect(tokens).toMatch(/--ml-fg: var\(--ml-navy-900\);/);
    const root = tokens.slice(tokens.indexOf(':root {'), tokens.indexOf('}', tokens.indexOf(':root {')));
    expect(root).toMatch(/--ml-bg: var\(--ml-white\);/);
    // Paper is the light grey band
    expect(tokens).toMatch(/\[data-theme='paper'\] \{\s*--ml-bg: var\(--ml-gray-50\);/);
  });

  it('section themes are only light, paper or dark', () => {
    const used = new Set<string>();
    for (const f of files('src', /\.tsx$/))
      for (const m of read(f).matchAll(/data-theme="([a-z-]+)"|theme="([a-z-]+)"/g)) used.add(m[1] ?? m[2]);
    for (const t of used) expect(['light', 'paper', 'dark'], `theme "${t}"`).toContain(t);
  });

  // F-02: component stylesheets carried raw colour values instead of tokens. A colour the palette
  // has is always written as its token; raw values remain only for depicted things (device bezels,
  // code syntax, the colours inside illustrations), which are not part of the interface palette.
  it('component CSS never writes a palette colour as a raw hex (masks, where black means opaque, aside)', () => {
    const full = (h: string) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toLowerCase();
    const palette = new Set([...tokens.matchAll(/--ml-[\w-]+:\s*(#[0-9a-fA-F]{3,8})\s*;/g)].map((m) => full(m[1])));
    const raw = CSS.filter((f) => !/tokens\.css|fonts\.css|brand-guide\.css/.test(f)).flatMap((f) =>
      read(f)
        .split('\n')
        .filter((l) => !/mask/.test(l) && !/^\s*(\/\*|\*)/.test(l))
        .flatMap((l) => (l.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).filter((h) => palette.has(full(h))).map((h) => `${f}: ${h}`)),
    );
    expect(raw).toEqual([]);
  });
});

describe('Type', () => {
  it('Inter 400/500/600 and Alata 400 are self-hosted, and no other face or weight is', () => {
    const fonts = read('src/styles/fonts.css');
    const faces = new Set(
      [...fonts.matchAll(/font-family:([^;]+);font-style:normal;font-weight:(\d+)/g)].map((m) => `${m[1].trim()} ${m[2]}`),
    );
    expect([...faces].filter((f) => /Inter|Alata/.test(f)).sort()).toEqual(['Alata 400', 'Inter 400', 'Inter 500', 'Inter 600']);
  });

  it('weights in CSS use the weight tokens, never raw numbers', () => {
    for (const f of CSS.filter((x) => !/fonts\.css|tokens\.css/.test(x))) expect(read(f), f).not.toMatch(/font-weight:\s*\d/);
  });
  const svgWeights = () =>
    files('src', /\.tsx$/).flatMap((f) =>
      [...read(f).matchAll(/fontWeight[=:]\s*["']?(\d{3})/g)]
        .filter((m) => !['400', '500', '600'].includes(m[1]))
        .map((m) => `${f}: ${m[1]}`),
    );
  // F-07: an SVG label asks for weight 700, which isn't loaded (the browser fakes a bold)
  it.skip('F-07 · inline SVG text uses only the loaded Inter weights (400, 500, 600)', () => {
    expect(svgWeights()).toEqual([]);
  });
  it('inline SVG text uses only the loaded weights, except the one logged as F-07', () => {
    expect(svgWeights()).toEqual(['src/components/sections/ProjectCards.tsx: 700']);
  });
});

describe('Accessibility', () => {
  it('focus is always visible: a :focus-visible ring exists, and outlines are only removed where a replacement ring is given', () => {
    expect(read('src/styles/base.css')).toMatch(/:focus-visible \{[^}]*outline: [^;]*var\(--ml-focus\)/);
    for (const f of CSS) {
      const css = read(f);
      for (const m of css.matchAll(/([^{}]+)\{[^{}]*outline:\s*(none|0)\s*;[^{}]*\}/g)) {
        const sel = m[1].trim().split('\n').pop()!.trim();
        const base = sel.replace(/\s+input$/, '').replace(/:focus.*$/, '');
        // the same control, or its wrapper, shows a ring when focused
        const hasRing = new RegExp(`${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^{]*:(focus-visible|focus-within)`).test(css);
        expect(hasRing, `${f}: "${sel}" removes the outline without a focus ring`).toBe(true);
      }
    }
  });

  it('reduced motion: durations drop to 0, and scroll-driven reveals run only with no-preference', () => {
    expect(tokens).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*:root \{\s*--ml-duration-fast: 0ms;\s*--ml-duration-medium: 0ms;\s*--ml-duration-slow: 0ms;/,
    );
    expect(read('src/styles/base.css')).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*@supports \(animation-timeline: view\(\)\)/,
    );
  });

  // F-06: exploded.css animates the layer details and the sheet with no reduced-motion rule
  it.skip('F-06 · every stylesheet that defines keyframes also handles prefers-reduced-motion', () => {
    const missing = CSS.filter((f) => /@keyframes/.test(read(f)) && !/prefers-reduced-motion/.test(read(f)));
    expect(missing).toEqual([]);
  });
  it('every stylesheet that defines keyframes handles prefers-reduced-motion, except the one logged as F-06', () => {
    const missing = CSS.filter((f) => /@keyframes/.test(read(f)) && !/prefers-reduced-motion/.test(read(f)));
    expect(missing).toEqual(['src/styles/exploded.css']);
  });
});

describe('Brand', () => {
  it('logos match their background: the light-background logo never sits in a dark section, nor the dark one in a light section', async () => {
    const pages: [string, string][] = [
      ['/', 'Page'],
      ['/about/', 'about/Page'],
      ['/brand-assets/', 'brand-assets/Page'],
      ['/sponsors/', 'sponsors/Page'],
      ['/community/', 'community/Page'],
    ];
    for (const [route, view] of pages) {
      const mod = (await import(`@/views/${view}`)) as { default: ComponentType<object> };
      const html = renderToString(createElement(PageRoot, { pathname: route, view: mod.default, props: {} }));
      const doc = new DOMParser().parseFromString(html, 'text/html');
      for (const img of doc.querySelectorAll<HTMLImageElement>('img[src*="maplibre-logo-for-"]')) {
        // specimens show every variant on purpose (Brand assets): skip those inside a specimen tile
        if (img.closest('.ml-brand-asset, .ml-modes, .ml-lusage, .ml-bx-bgs, .ml-dtiles, .ml-bx-lockup')) continue;
        // the footer carries both logos; its CSS shows the one for its tone (checked below)
        if (img.closest('.ml-footer__logo')) continue;
        const theme = img.closest('[data-theme]')?.getAttribute('data-theme') ?? 'light';
        const src = img.getAttribute('src')!;
        if (/for-light-bg/.test(src)) expect(theme, `${route}: ${src} on ${theme}`).not.toBe('dark');
        if (/for-dark-bg/.test(src)) expect(['light', 'paper'], `${route}: ${src} on ${theme}`).not.toContain(theme);
      }
    }
  }, 30000); // renders whole pages

  it('the footer shows the dark-background logo on dark and the light one otherwise', () => {
    const site = read('src/styles/site.css');
    expect(site).toMatch(
      /\.ml-footer\[data-theme='dark'\] \.ml-footer__logo--light,\s*\.ml-footer:not\(\[data-theme='dark'\]\) \.ml-footer__logo--dark \{\s*display: none;/,
    );
  });

  it('product accent colours come from the 300 steps of the palette', async () => {
    const { projects } = await import('@/content/projects');
    const steps = new Map([...tokens.matchAll(/--ml-([a-z]+)-300: (#[0-9a-f]{6})/gi)].map((m) => [m[2].toLowerCase(), m[1]]));
    for (const p of projects) expect(steps.has(p.accent.toLowerCase()), `${p.slug}: ${p.accent}`).toBe(true);
  });
});

describe('Language', () => {
  const sources = [
    ...files('src', /\.(ts|tsx|astro|css|md|mdx)$/),
    ...files('scripts', /\.(mjs|py|ts)$/),
    ...files('tests', /\.(ts|tsx)$/),
    ...files('docs', /\.md$/),
    ...files('docs/history/scripts', /\.(mjs|py)$/),
    'README.md',
    'DEVELOPMENT.md',
    'DEPLOYMENT.md',
  ];
  const hits = (withUrls: boolean) =>
    sources.flatMap((f) =>
      read(f)
        .split('\n')
        .map((l, i) => [i + 1, withUrls ? l : l.replace(/https?:\/\/\S+/g, '')] as const)
        .filter(([, l]) => TERM_RE.test(l))
        .map(([n, l]) => `${f}:${n}: ${l.trim().slice(0, 80)}`),
    );

  it('inclusive language in code, copy and comments (outside third-party URLs)', () => {
    expect(hits(false)).toEqual([]);
  });

  // F-01: three links point at a third-party repository's branch by its old default-branch name
  it.skip('F-01 · no third-party URL names a branch with a non-inclusive term', () => {
    expect(hits(true)).toEqual([]);
  });
});
