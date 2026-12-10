import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The pinned product hero (components/product/ProductHero, on /products/ and every /products/<slug>/):
 * scrolling writes the hero's progress to --p and the visual grows from below the copy to fill the
 * screen. The copy (eyebrow, title, tagline, buttons) used to fade out and lift away with --p, so on
 * scrolling back up to the grown lineup the top half of the screen was empty. The copy now stays put
 * and fully visible; the browser check is scripts/check-phero-copy.mjs.
 */
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const dir = path.resolve(__dirname, '../src/styles');
const sheets = readdirSync(dir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => ({ file: f, text: strip(readFileSync(path.join(dir, f), 'utf8')) }));
const css = sheets.find((s) => s.file === 'product.css')!.text;
/** Every innermost declaration block in all style sheets, with its selector list. */
const rules = sheets.flatMap(({ file, text }) =>
  [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ file, selector: m[1].trim(), body: m[2] })),
);
/** Blocks whose selector list is exactly `selector` (product.css, any @media). */
const blocks = (selector: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].trim() === selector).map((m) => m[2]);
const decl = (body: string, prop: string) => new RegExp(`(?:^|;|\\s)${prop}\\s*:\\s*([^;]+);`).exec(body)?.[1].trim();
/** Properties that could fade, hide or move the copy, and the only values a rule may give them. */
const ALLOWED: Record<string, RegExp> = {
  opacity: /^1$/,
  transform: /^none$/,
  translate: /^(none|0)$/,
  scale: /^(none|1)$/,
  rotate: /^(none|0)$/,
  visibility: /^visible$/,
  filter: /^none$/,
  'clip-path': /^none$/,
  mask: /^none$/,
  'mask-image': /^none$/,
  'content-visibility': /^visible$/,
  animation: /^none$/,
  'animation-name': /^none$/,
  'animation-timeline': /^(auto|none)$/,
  display: /^(grid|flex|block)$/,
  height: /^(auto|calc\(.*\))$/,
};

describe('product hero: the copy stays while the visual grows', () => {
  it('no rule in any style sheet fades, hides or moves the copy, its parts or its pinned container', () => {
    const copySel = /ml-phero__(copy|eyebrow|title|tagline|actions|sticky)(?![\w-]*::?(before|after))(?![\w-])/;
    const touching = rules.filter((r) =>
      r.selector.split(',').some((s) => copySel.test(s.trim()) && !/::?(before|after)/.test(s)),
    );
    expect(touching.length).toBeGreaterThan(0);
    for (const r of touching) {
      expect(r.body, `${r.file} ${r.selector}`).not.toMatch(/var\(--p\)/);
      for (const [prop, ok] of Object.entries(ALLOWED)) {
        const v = decl(r.body, prop);
        if (v !== undefined) expect(v, `${r.file} ${r.selector} ${prop}`).toMatch(ok);
      }
      // no text part made transparent (the title's own gradient fill is the one exception)
      const color = decl(r.body, 'color');
      if (color === 'transparent') expect(r.selector).toBe('.ml-phero__title');
      if (color === 'transparent') expect(r.body).toMatch(/background-clip: text/);
    }
    // and no script or inline style touches the copy
    const hero = readFileSync('src/components/product/ProductHero.tsx', 'utf8');
    expect(hero).not.toMatch(/copy\.current[^;]*\.style/);
    expect(hero.match(/<div ref=\{copy\}[^>]*>/)?.[0]).not.toMatch(/style=/);
  });

  it('the visual grows exactly as before (scale and slide from below the copy)', () => {
    const visual = blocks('.ml-phero__visual')
      .map((b) => decl(b, 'transform'))
      .filter(Boolean);
    expect(visual).toEqual([
      'translateY(calc((1 - var(--p)) * var(--start, 60%))) scale(calc(0.6 + var(--p) * 0.4))',
      'translateY(calc((1 - var(--p)) * var(--start, 60%))) scale(calc(0.8 + var(--p) * 0.2))',
      'none',
    ]);
    expect(decl(blocks('.ml-phero__visual')[0], 'border-radius')).toBe('calc((1 - var(--p)) * 44px)');
    expect(decl(blocks('.ml-phero__visual')[0], 'transform-origin')).toBe('50% 0');
    // the same runway, so the same scroll distance drives the growth
    const hero = blocks('.ml-phero').map((b) => decl(b, 'height'));
    expect(hero).toEqual(['210vh', '170vh', 'auto']);
    expect(readFileSync('src/components/product/scroll.ts', 'utf8')).toContain(
      'const p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : r.top <= 0 ? 1 : 0;',
    );
  });

  it('a translucent shade between the grown visual and the copy keeps the copy readable, and never catches clicks', () => {
    const [shade] = blocks('.ml-phero__sticky::before');
    // fully dark before the visual reaches the copy (tests/product-hero-shade.test.ts)
    expect(decl(shade, 'opacity')).toBe('max(var(--shade-rest, 1), min(1, calc(var(--p) / var(--shade-full, 0.02))))');
    expect(decl(shade, 'pointer-events')).toBe('none');
    // never fully opaque: every colour stop lets the visual show through
    const stops = [...shade.matchAll(/var\(--ml-dark\) (\d+)%/g)].map((m) => Number(m[1]));
    expect(stops.length).toBeGreaterThan(0);
    for (const s of stops) expect(s).toBeLessThan(100);
    // every visual block sits under the shade, and the copy over it
    const z = Number(decl(shade, 'z-index'));
    for (const b of blocks('.ml-phero__visual')) {
      const vz = decl(b, 'z-index');
      if (vz !== undefined) expect(Number(vz)).toBeLessThan(z);
    }
    // every copy block stays at or above the shade (equal z-index: the copy comes later, so it paints on top)
    for (const b of blocks('.ml-phero__copy')) {
      const cz = decl(b, 'z-index');
      if (cz !== undefined) expect(Number(cz)).toBeGreaterThanOrEqual(z);
    }
    expect(decl(blocks('.ml-phero__copy')[0], 'z-index')).toBe(String(z));
  });

  it('reduced motion: the hero is static, with no shade over the visual', () => {
    const reduced = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(reduced).toMatch(/\.ml-phero__sticky \{[^}]*position: relative;/);
    expect(reduced).toMatch(/\.ml-phero__sticky::before \{[^}]*display: none;/);
  });
});

describe('home hero: the copy stays while the map moves back', () => {
  const motion = sheets.find((x) => x.file === 'motion.css')!.text;
  it('no rule ties the copy layers or the tour dock to the scroll progress (--hp)', () => {
    const touching = rules.filter((r) => /ml-hero__(layer|dock|content|title|sub|eyebrow|ctas)(?![\w-])/.test(r.selector));
    for (const r of touching) expect(r.body, `${r.file} ${r.selector}`).not.toMatch(/var\(--hp\)|var\(--depth/);
  });
  it('the map still moves back as the hero leaves', () => {
    expect(motion).toMatch(/\.ml-hero__map \{[^}]*translate: 0 calc\(var\(--hp\) \* 30vh\);/);
  });
});
