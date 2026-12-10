import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HERO_END_SCRIPT } from '@/lib/heroEnd';

/** A page whose hero ends `bottom` px below the top of the window, scrolled by `scrollY`. */
function run({ hero, bottom = 0, scrollY = 0 }: { hero: boolean; bottom?: number; scrollY?: number }) {
  const props: Record<string, string> = {};
  const main = { style: { setProperty: (k: string, v: string) => (props[k] = v) } };
  const heroEl = { getBoundingClientRect: () => ({ bottom }), closest: () => main };
  const document = {
    querySelector: () => (hero ? heroEl : null),
  };
  vm.runInNewContext(HERO_END_SCRIPT, { document, scrollY, Math });
  return props;
}

describe('the hero-end script (runs before first paint)', () => {
  it('sets --ml-hero-end on <main> to the bottom of the page hero, in page coordinates', () => {
    expect(run({ hero: true, bottom: 508.6, scrollY: 0 })).toEqual({ '--ml-hero-end': '509px' });
    expect(run({ hero: true, bottom: 100, scrollY: 400 })).toEqual({ '--ml-hero-end': '500px' });
  });
  it('does nothing without a page hero', () => {
    expect(run({ hero: false })).toEqual({});
  });
  it('runs first inside the .ml-snap-join section on both pages that have one', () => {
    for (const page of ['src/views/community/contribute/Page.tsx', 'src/views/community/participate/Page.tsx']) {
      const src = readFileSync(page, 'utf8');
      const join = src.indexOf('className="ml-snap-join">');
      const script = src.indexOf('<HeroEndScript />');
      expect(join, page).toBeGreaterThan(src.indexOf('<PageHero'));
      // after the section's opening tag (so the :has(> .ml-snap-join) hero rules already apply) and before its content
      expect(script, page).toBeGreaterThan(join);
      expect(script, page).toBeLessThan(src.indexOf('<SectionHeader', join));
    }
  });
});
