// Dark surfaces are the near-black --ml-dark (#06070B), and flat: dark sections, heroes, the footer,
// dark bars, the stage behind maps and the dark product tiles. Navy (#111725) is the text colour on
// light, never a background. The browser side (computed colours on real pages) is checked by
// scripts/bg-ratio.mjs and scripts/check-bars.mjs.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');
const css = readdirSync('src/styles')
  .filter((f) => f.endsWith('.css'))
  .map((f) => [f, read(`src/styles/${f}`)] as const);

describe('dark surfaces: near-black and flat, never navy', () => {
  it('the dark theme, the stage, dark surfaces and the dark section bar are --ml-dark', () => {
    const t = read('src/styles/tokens.css');
    expect(t).toMatch(/--ml-dark: #06070b;/);
    const dark = t.slice(t.indexOf("[data-theme='dark'] {"));
    expect(dark.slice(0, 600)).toMatch(/--ml-bg: var\(--ml-dark\);/);
    expect(t).toMatch(/--ml-stage: var\(--ml-dark\);/);
    expect(t).toMatch(/--ml-surface-default-dark: var\(--ml-dark\);/);
    expect(t).toMatch(/--ml-section-bar-dark: color-mix\(in srgb, var\(--ml-dark\) 74%, transparent\);/);
    // every section-background role is White, Paper (gray) or dark
    for (const m of t.matchAll(/--ml-bg: var\(--ml-([a-z]+)-?\d*\);/g)) expect(['white', 'dark', 'gray']).toContain(m[1]);
  });

  it('no stylesheet paints a background or a bezel in navy', () => {
    for (const [f, s] of css) {
      if (f === 'tokens.css') continue;
      const lines = s.split('\n');
      let inBg = false;
      lines.forEach((l, i) => {
        const t = l.trim();
        if (/^background/.test(t)) inBg = !t.endsWith(';');
        // the logo previews on Brand assets show a navy checkerboard: a depicted thing, not a surface
        const depicted = /repeating-conic-gradient/.test(t);
        const isBg = (/^background/.test(t) || inBg || /solid var\(--ml-navy/.test(t)) && !depicted;
        if (isBg) expect(t, `${f}:${i + 1}`).not.toMatch(/--ml-navy-(800|900|950)/);
        if (inBg && t.endsWith(';') && !/^background/.test(t)) inBg = false;
      });
    }
  });

  // The home hero's starfield (behind the globe) is the one painted dark surface: a depicted night sky.
  it('dark sections are flat: no lighting layer on sections, heroes or the footer', () => {
    expect(readdirSync('src/styles')).not.toContain('lighting.css');
    expect(read('src/layouts/BaseLayout.astro')).not.toMatch(/lighting\.css/);
    expect(read('src/lib/seo.ts')).toMatch(/themeColor: '#000000'/);
  });

  it('the guidelines say near-black and flat for dark surfaces, navy for text', () => {
    const f = read('src/content/guidelines/foundations.ts');
    expect(f).toMatch(/\['--ml-bg', 'White #FFFFFF', 'dark #06070B', 'Page and section background'\]/);
    expect(f).toMatch(/Section backgrounds are flat: no glow, gradient or shadow on a section, hero, bar or the footer/);
    expect(f).toMatch(/Navy \(--ml-navy-900 #111725\) is the text colour on light, never a background/);
  });

  it('the bar and ratio checks are part of check:all', () => {
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.scripts['check:bars']).toMatch(/check-bars\.mjs/);
    expect(pkg.scripts['check:ratio']).toMatch(/bg-ratio\.mjs/);
    expect(pkg.scripts['check:all']).toMatch(/check:ratio/);
    expect(pkg.scripts['check:all']).toMatch(/check:bars/);
  });
});
