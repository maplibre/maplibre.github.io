import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { NAV_PROBE_Y, NAV_THEME_SCRIPT, parseColour, pickNavTheme, type ThemedBox } from '@/lib/navTheme';

const box = (top: number, bottom: number, theme?: string): ThemedBox => ({ top, bottom, height: bottom - top, theme });

/** Page shapes the menu meets: [name, sections in document order, expected theme]. */
const CASES: [string, ThemedBox[], 'dark' | 'light'][] = [
  ['dark hero under the bar (home)', [box(0, 900, 'dark'), box(900, 1800, 'light')], 'dark'],
  ['light page', [box(0, 1200, 'light')], 'light'],
  ['scrolled into a light section', [box(-900, 0, 'dark'), box(0, 900, 'light')], 'light'],
  ['scrolled to the dark section boundary', [box(-880, 20, 'light'), box(20, 900, 'dark')], 'dark'],
  ['dark hero below a section sub-bar (products)', [box(100, 1000, 'dark'), box(1000, 2000, 'light')], 'dark'],
  ['light page below a sub-bar (leadership)', [box(100, 1400, 'light')], 'light'],
  ['nested: a dark card inside a light section', [box(0, 2000, 'light'), box(-10, 400, 'dark')], 'dark'],
  ['hidden sections are ignored', [box(0, 0, 'dark'), box(100, 900, 'light')], 'light'],
  ['nothing declares a theme (404 without one)', [], 'light'],
];

describe('top menu colours', () => {
  it.each(CASES)('%s', (_name, boxes, want) => {
    expect(pickNavTheme(boxes)).toBe(want);
  });

  it('the pre-hydration script follows exactly the same rule', () => {
    for (const [name, boxes, want] of CASES) {
      const attrs: Record<string, string> = {};
      const logo = { src: 'https://x/brand/maplibre-logo-for-light-bg.svg' };
      const nav = {
        setAttribute: (k: string, v: string) => (attrs[k] = v),
        removeAttribute: (k: string) => delete attrs[k],
        querySelector: () => logo,
      };
      const sections = boxes.map((b) => ({
        getBoundingClientRect: () => b,
        getAttribute: () => b.theme ?? null,
      }));
      let onLoaded: (() => void) | undefined;
      const document = {
        querySelector: () => nav,
        querySelectorAll: () => sections,
        documentElement: {},
        addEventListener: (_: string, f: () => void) => (onLoaded = f),
      };
      class MutationObserver {
        observe() {}
        disconnect() {}
      }
      vm.runInNewContext(NAV_THEME_SCRIPT, { document, MutationObserver });
      onLoaded?.();
      if (boxes.some((b) => b.height)) expect(attrs['data-theme'], name).toBe(want);
      expect(attrs['data-pending'], `${name}: menu left hidden`).toBeUndefined();
      expect(logo.src.includes(want === 'dark' ? 'for-dark-bg' : 'for-light-bg'), `${name}: logo`).toBe(true);
    }
  });

  it('keeps the menu hidden only until a section exists, never past DOMContentLoaded', () => {
    const attrs: Record<string, string> = {};
    const nav = {
      setAttribute: (k: string, v: string) => (attrs[k] = v),
      removeAttribute: (k: string) => delete attrs[k],
      querySelector: () => null,
    };
    let onLoaded: (() => void) | undefined;
    const document = {
      querySelector: () => nav,
      querySelectorAll: () => [],
      documentElement: {},
      addEventListener: (_: string, f: () => void) => (onLoaded = f),
    };
    vm.runInNewContext(NAV_THEME_SCRIPT, {
      document,
      MutationObserver: class {
        observe() {}
        disconnect() {}
      },
    });
    expect(attrs['data-pending']).toBe(''); // nothing streamed in yet
    onLoaded?.();
    expect(attrs['data-pending']).toBeUndefined();
    expect(attrs['data-theme']).toBe('light');
  });

  it('probes just under the top of the bar', () => {
    expect(NAV_PROBE_Y).toBeGreaterThan(0);
    expect(NAV_PROBE_Y).toBeLessThan(52); // --ml-nav-height
  });

  it('re-checks after client-side navigation and when page content is swapped', () => {
    const nav = readFileSync('src/components/site/Nav.tsx', 'utf8');
    expect(nav).toMatch(/\}, \[pathname\]\);/); // an effect keyed on the route
    expect(nav).toMatch(/mo\.observe\(main, \{ childList: true, subtree: true \}\)/);
    expect(nav).toContain("attributeFilter: ['data-nav-theme']");
    expect(nav).toContain('data-theme={effectiveTheme}');
  });

  it('every page template, the 404 included, tells the menu its colours', () => {
    // Pages render through Section/PageHero/OverviewHero (which set data-nav-theme) or set it themselves.
    const files = [
      'src/views/not-found/Page.tsx',
      'src/components/ui/Section.tsx',
      'src/components/site/PageHero.tsx',
      'src/components/site/OverviewHero.tsx',
      'src/components/sections/Hero.tsx',
    ];
    for (const f of files) expect(readFileSync(f, 'utf8'), f).toMatch(/data-nav-theme/);
  });
  it('a card under the middle of the bar sets the tone; a card off to the side (a carousel) does not', () => {
    const section = { top: 0, bottom: 900, height: 900, theme: 'light', left: 0, right: 1440 };
    const middle = { top: 0, bottom: 400, height: 400, theme: 'dark', left: 300, right: 1100 };
    const aside = { top: 0, bottom: 400, height: 400, theme: 'dark', left: 1200, right: 2000 };
    expect(pickNavTheme([section, middle], NAV_PROBE_Y, 720)).toBe('dark');
    expect(pickNavTheme([section, aside], NAV_PROBE_Y, 720)).toBe('light');
    // without x (the inline script before hydration), boxes are not filtered sideways
    expect(pickNavTheme([section, aside])).toBe('dark');
  });
  it('reads colours as Chrome reports them, color-mix results included', () => {
    expect(parseColour('rgb(0, 0, 0)')).toEqual([0, 0, 0, 1]);
    expect(parseColour('rgba(255, 255, 255, 0.5)')).toEqual([255, 255, 255, 0.5]);
    expect(parseColour('color(srgb 1 1 1 / 0.74)')).toEqual([255, 255, 255, 0.74]);
    expect(parseColour('transparent')).toEqual([0, 0, 0, 0]);
  });
});

// @vitest-environment-free check: the live probe also reads the footer, so the menu turns dark over a
// dark footer at the end of a short page (it stayed light: the 404 page at 390 px)
import { describe as d2, expect as e2, it as i2 } from 'vitest';
import { readFileSync as rf } from 'node:fs';
d2('the nav tone probe', () => {
  i2('counts the footer as a section under the bar', () => {
    e2(rf('src/lib/navTheme.ts', 'utf8')).toMatch(
      /querySelectorAll<HTMLElement>\('main \[data-nav-theme\], \.ml-footer\[data-nav-theme\]'\)/,
    );
  });
});
