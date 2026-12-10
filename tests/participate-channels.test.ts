// Participate, "Four ways to join in" (#channels): the heading and the 2 x 2 tiles are one centred
// block, the tiles sized to their content rather than stretched to fill the window (the md tile size,
// tests/tile-size.test.tsx), on a narrower centred grid; and every two-by-two tile grid is one column
// on phones. Source-level checks (jsdom has no layout); the measured sizes are in the change's
// screenshots.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/styles/pages.css', 'utf8');
const base = readFileSync('src/styles/base.css', 'utf8');
const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const page = readFileSync('src/views/community/participate/Page.tsx', 'utf8');

describe('Participate channel tiles', () => {
  it('the section is a content-sized fill stack with a centred heading', () => {
    expect(page).toMatch(/<Section id="channels"[^>]*className="ml-fill-stack ml-fill-stack--fit"/);
    expect(page).toMatch(/id="channels-title"\s+align="center"/);
    expect(page).toMatch(/<IconCards\s+layout="pairs"\s+size="md"/);
  });

  it('the fit stack caps and centres the grid and the lead', () => {
    expect(css).toMatch(
      /\.ml-fill-stack--fit \.ml-scards--pairs \{\s*width: 100%;\s*max-width: 1040px;\s*margin-inline: auto;\s*\}/,
    );
    expect(css).toMatch(/\.ml-fill-stack--fit \.ml-section-head--center \.ml-lead \{\s*max-width: 60ch;\s*\}/);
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
