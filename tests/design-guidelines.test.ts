import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BRAND_COLORS, BRAND_TYPEFACE } from '@/content/brand';
import { GROUPS, GUIDE, guidelinesMarkdown, tablesOf } from '@/content/designGuidelines';
import { projects as PROJECTS } from '@/content/projects';
import { MODES } from '@/components/brand/ModeGrid';
import { glassFor } from '@/lib/mapStyles';

const tokensCss = readFileSync('src/styles/tokens.css', 'utf8');
const token = (name: string) =>
  tokensCss
    .match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]
    .trim()
    .toLowerCase();

describe('design guidelines', () => {
  it('lists colour tokens with the values the CSS actually uses', () => {
    const colour = GUIDE.find((s) => s.id === 'colour')!;
    const palette = tablesOf(colour).find((t) => t.title === 'Palette')!;
    for (const [name, value] of palette.rows) expect(token(name), name).toBe(value.toLowerCase());
    // every role is defined, and each hex in the roles table is the value of the palette step it names
    const roles = tablesOf(colour).find((t) => t.title === 'Colour roles')!;
    for (const [name, ...cells] of roles.rows) {
      expect(tokensCss.includes(`${name}:`), name).toBe(true);
      for (const c of cells.slice(0, 2)) {
        const m = c.match(/^(\w+-\d+) (#[0-9A-F]{6})$/);
        if (m) expect(token(`--ml-${m[1]}`), c).toBe(m[2].toLowerCase());
      }
    }
  });

  it('uses exactly the brand colours of Brand assets, and the site tokens agree with them', () => {
    const brand = GUIDE.find((s) => s.id === 'brand')!;
    expect(brand.table!.rows.map((r) => r[1])).toEqual(BRAND_COLORS.map((c) => c.hex));
    expect(token('--ml-blue-500')).toBe('#285daa'); // Primary
    expect(token('--ml-blue-300')).toBe('#95befa'); // Accent
    expect(token('--ml-navy-900')).toBe('#111725'); // Background (dark)
    expect(token('--ml-white')).toBe('#ffffff');
  });

  it('names the brand typeface and only tokens that exist', () => {
    const md = guidelinesMarkdown();
    expect(md).toContain(BRAND_TYPEFACE.name);
    // CSS variables only (not BEM modifiers such as .btn--ghost); families like --ml-text-* are skipped
    for (const t of md.match(/(?<![\w.-])--[a-z][a-z0-9-]*/g) ?? []) {
      if (t.endsWith('-') || ['--ml-space-1', '--ml-space-10'].includes(t)) continue;
      if (/^--ml-(text|leading|tracking|radius|ease|duration|blue|navy|gray)$/.test(t)) continue;
      if (['--a', '--btn-bg'].includes(t)) continue; // the examples of component-private variables
      expect(tokensCss.includes(`${t}:`), `${t} is not defined in tokens.css`).toBe(true);
    }
  });

  it('defines every global token once, with the --ml- prefix, and uses no other global token', () => {
    const defs = [...tokensCss.matchAll(/^\s+(--[a-z0-9-]+):/gm)].map((m) => m[1]);
    const root = tokensCss.slice(tokensCss.indexOf(':root'), tokensCss.indexOf('}', tokensCss.indexOf(':root')));
    const rootDefs = [...root.matchAll(/^\s+(--[a-z0-9-]+):/gm)].map((m) => m[1]);
    expect(new Set(rootDefs).size, 'a token is defined twice').toBe(rootDefs.length);
    for (const d of defs) expect(d, d).toMatch(/^--ml-/);
    // no two palette tokens hold the same colour
    const values = [...root.matchAll(/^\s+(--ml-[a-z0-9-]+):\s*(#[0-9a-f]{6});/gim)].map((m) => m[2].toLowerCase());
    expect(new Set(values).size, 'two tokens share a colour value').toBe(values.length);
  });

  it('allows exactly three Inter weights and one Alata weight, and the CSS uses no other', () => {
    expect(token('--ml-weight-regular')).toBe('400');
    expect(token('--ml-weight-medium')).toBe('500');
    expect(token('--ml-weight-semibold')).toBe('600');
    const css = [
      'base',
      'site',
      'home',
      'pages',
      'product',
      'heroes',
      'content',
      'studio',
      'exploded',
      'brand-guide',
      'not-found',
      'motion',
    ]
      .map((f) => readFileSync(`src/styles/${f}.css`, 'utf8'))
      .join('\n');
    expect(css).not.toMatch(/font-weight:\s*\d/); // only weight tokens
    // display type is Alata Regular: no rule sets the display face with a heavier weight
    for (const block of css.match(/\{[^{}]*\}/g) ?? [])
      if (/var\(--ml-font-(display|brand)\)/.test(block) && /font-weight/.test(block))
        expect(block, block.slice(0, 80)).toMatch(/font-weight:\s*var\(--ml-weight-regular\)/);
  });

  it('builds the palette from the brand: every brand colour is a palette step', () => {
    const values = [...tokensCss.matchAll(/:\s*(#[0-9a-f]{6});/gi)].map((m) => m[1].toLowerCase());
    for (const c of BRAND_COLORS) expect(values, c.name).toContain(c.hex.toLowerCase());
    expect(tokensCss).toContain(`'${BRAND_TYPEFACE.name}'`);
  });

  it('exports every section to Markdown, with unique anchors and three rule levels', () => {
    const md = guidelinesMarkdown();
    expect(new Set(GUIDE.map((s) => s.id)).size).toBe(GUIDE.length);
    for (const s of GUIDE) {
      expect(md, s.id).toContain(`## ${s.title}`);
      expect(s.rules.length, s.id).toBeGreaterThan(0);
    }
    expect(md).toMatch(/\*\*Must:\*\*/);
    expect(md).toMatch(/\*\*Should:\*\*/);
    expect(md).toMatch(/\*\*Avoid:\*\*/);
    expect(md).toContain('/brand-assets/');
  });

  it('follows its own writing rules', () => {
    const banned = /\b(blazing|seamless(ly)?|effortless(ly)?|supercharge|cutting-edge|game-changer)\b/i;
    for (const s of GUIDE) {
      expect(s.summary, s.id).not.toMatch(banned);
      for (const r of s.rules) if (r.level !== 'avoid') expect(r.text, s.id).not.toMatch(banned);
    }
  });

  it('Brand assets and the guidelines link to each other, and both read the shared brand data', () => {
    const brandPage = readFileSync('src/views/brand-assets/Page.tsx', 'utf8');
    const guidePage = readFileSync('src/components/brand/GuidePage.tsx', 'utf8');
    expect(brandPage).toContain('/design-guidelines/');
    expect(brandPage).toContain('/design-guidelines/#colour');
    expect(brandPage).toContain('/design-guidelines/#typography');
    expect(brandPage).toContain("from '@/content/brand'");
    expect(guidePage).toContain('links.brandAssets');
    expect(guidePage).toContain('/design-guidelines.md');
    for (const id of ['colour', 'typography']) expect(GUIDE.some((s) => s.id === id)).toBe(true);
  });

  it('is in the About menu, right below Brand assets, and in the footer', () => {
    const nav = readFileSync('src/components/site/nav-data.ts', 'utf8');
    expect(nav.indexOf("'Design guidelines'")).toBeGreaterThan(nav.indexOf("'Brand assets'"));
    expect(readFileSync('src/components/site/Footer.tsx', 'utf8')).toContain('links.designGuidelines');
  });

  it('puts every section in exactly one part of the guide', () => {
    const ids = GROUPS.flatMap((g) => g.ids);
    expect(new Set(ids).size, 'a section is listed twice').toBe(ids.length);
    expect([...ids].sort()).toEqual(GUIDE.map((s) => s.id).sort());
  });

  it('takes every product accent from the 300 steps of the palette', () => {
    const steps = ['blue', 'violet', 'green', 'amber'].map((h) => token(`--ml-${h}-300`));
    for (const p of PROJECTS) if (p.accent) expect(steps, p.slug).toContain(p.accent.toLowerCase());
  });

  it('shows the current top-menu area as full-strength Semibold text, as the Navigation rule says', () => {
    const site = readFileSync('src/styles/site.css', 'utf8');
    const rule = site.slice(site.indexOf(".ml-nav__trigger[data-active='true'] {"));
    const body = rule.slice(0, rule.indexOf('}'));
    expect(body).toContain('var(--ml-fg)');
    expect(body).toContain('var(--ml-weight-semibold)');
  });

  it('does not pair red and green for routes, and uses palette tokens for data categories', () => {
    const md = guidelinesMarkdown();
    expect(md).not.toMatch(/start points green, destinations red/);
    expect(md).toContain('--ml-blue-500, --ml-green-500, --ml-amber-500, --ml-violet-500, --ml-pink-500');
  });

  it('has four modes, the same in the guide, the samples and the tokens', () => {
    const surfaces = GUIDE.find((s) => s.id === 'surfaces')!;
    const modes = tablesOf(surfaces).find((t) => t.title === 'The four modes')!;
    expect(modes.rows.map((r) => r[0])).toEqual(['default-light', 'default-dark', 'glass-light', 'glass-dark']);
    expect(MODES.map((m) => m.id)).toEqual(['default-light', 'default-dark', 'glass-light', 'glass-dark']);
    for (const id of ['default-light', 'default-dark', 'glass-light', 'glass-dark'])
      expect(tokensCss).toContain(`[data-surface='${id}']`);
    expect(tokensCss).not.toMatch(/blue-light|blue-dark/);
  });

  it('takes glass tone from the map style, with one overlay glass that never changes', () => {
    expect(glassFor('positron')).toBe('glass-light');
    expect(glassFor('liberty')).toBe('glass-light');
    expect(glassFor('bright')).toBe('glass-light');
    expect(glassFor('dark')).toBe('glass-dark');
    // dense enough for white text over a white map (≥ 0.6 alpha of navy-900 for 4.5:1)
    const overlay = token('--ml-surface-glass-overlay');
    expect(overlay).toBe('rgba(17, 23, 37, 0.72)'); // navy-900 at 72 %
    expect(tokensCss).toContain("[data-surface='glass-overlay']");
  });
});
