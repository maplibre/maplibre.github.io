// Participate, "Four ways to join in" (#channels): the same section and tiles as Sponsors and
// Contribute "#ways" (the lg tile size, tests/tile-size.test.tsx): a full-width Paper fill stack with
// a left-aligned heading, the tiles sized to their content rather than stretched to fill the window;
// and every two-by-two tile grid is one column on phones. Source-level checks (jsdom has no layout);
// the measured sizes are in the change's screenshots.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/styles/pages.css', 'utf8');
const base = readFileSync('src/styles/base.css', 'utf8');
const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const page = readFileSync('src/views/community/participate/Page.tsx', 'utf8');
const sponsors = readFileSync('src/components/sections/Sponsorship.tsx', 'utf8');

describe('Participate channel tiles', () => {
  it('the section is the same fill stack as Sponsors #ways, with a left-aligned heading and lg tiles', () => {
    // the <Section …> and <SectionHeader …/> tags of a section, attributes in any order
    const tag = (src: string, name: string, id: string) =>
      src.match(new RegExp(`<${name}\\b(?:[^>]*?)\\bid="${id}"[^>]*>`))?.[0] ?? '';
    const attrs = (t: string) => Object.fromEntries([...t.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    const mine = attrs(tag(page, 'Section', 'channels'));
    const ref = attrs(tag(sponsors, 'Section', 'ways'));
    for (const k of ['theme', 'width', 'className']) expect(mine[k], k).toBe(ref[k]);
    expect(mine.className).toBe('ml-fill-stack');
    // the heading: no alignment of its own, like Sponsors (left-aligned by default)
    expect(tag(page, 'SectionHeader', 'channels-title')).not.toBe('');
    expect(attrs(tag(page, 'SectionHeader', 'channels-title')).align).toBeUndefined();
    expect(attrs(tag(sponsors, 'SectionHeader', 'ways-title')).align).toBeUndefined();
    expect(page).toMatch(/<IconCards\s+layout="pairs"\s+size="lg"/);
  });

  it('the narrow centred grid of the old fit stack is gone', () => {
    expect(css).not.toMatch(/\.ml-fill-stack--fit/);
    expect(page).not.toMatch(/ml-fill-stack--fit/);
  });

  it('the overrides come after what they override, at the same selector prefix', () => {
    // the container rules live in base.css, which the layout loads before pages.css
    expect(base).toMatch(/main:has\(\[data-snap\]\) \.ml-fill-stack > \.ml-container \{\s*display: flex;/);
    expect(layout.indexOf("'@/styles/base.css'")).toBeGreaterThan(-1);
    expect(layout.indexOf("'@/styles/pages.css'")).toBeGreaterThan(layout.indexOf("'@/styles/base.css'"));
  });

  it('two-by-two tiles go to one column on phones, after the rule that sets two', () => {
    const two = css.indexOf('.ml-scards--pairs {\n  grid-template-columns: repeat(2, minmax(0, 1fr));');
    const one = css.search(/@media \(max-width: 560px\) \{\s*\.ml-scards--pairs \{\s*grid-template-columns: minmax\(0, 1fr\);/);
    expect(two).toBeGreaterThan(-1);
    expect(one).toBeGreaterThan(two);
  });
});
