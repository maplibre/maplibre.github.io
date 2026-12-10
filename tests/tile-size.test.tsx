// @vitest-environment jsdom
// Two-by-two tiles with a tile size (IconCards layout="pairs" size="lg"): one component and one size
// draw the four-card sets on Participate (#channels), Contribute and Sponsors (#ways), so the three
// look the same (Sponsors is the reference). The tiles keep their content size (at least the size's
// height) instead of stretching to fill the window, and keep the width their section gives them. jsdom has no layout: the component is rendered, the CSS
// and the pages are checked at source level; the measured sizes are in the change's screenshots.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { IconCards, type IconCard } from '@/components/site/SectionCards';

const css = readFileSync('src/styles/pages.css', 'utf8');
const items: IconCard[] = (['code', 'book', 'chat', 'route'] as const).map((icon, i) => ({
  href: `/x/${i}/`,
  label: `Label ${i}`,
  title: `Title ${i}`,
  body: `Body ${i}`,
  cta: `Go ${i}`,
  icon,
}));
const grid = (props: Partial<Parameters<typeof IconCards>[0]>) =>
  render(createElement(IconCards, { items, label: 'Four ways', layout: 'pairs', ...props })).container.querySelector('ul')!;

describe('IconCards tile size', () => {
  afterEach(cleanup);

  it('a sized pairs grid carries its size; the tiles keep their copy, links, icons and accents', () => {
    for (const size of ['lg'] as const) {
      const ul = grid({ size });
      expect(ul.className).toBe('ml-scards ml-scards--bento ml-scards--pairs');
      expect(ul.dataset.size).toBe(size);
      expect(ul.dataset.n).toBe('4');
      const lis = [...ul.querySelectorAll<HTMLElement>(':scope > li')];
      expect(lis).toHaveLength(4);
      lis.forEach((li, i) => {
        expect(li.querySelector('a')?.getAttribute('href')).toBe(`/x/${i}/`);
        expect(li.querySelector('.ml-eyebrow')?.textContent).toBe(`Label ${i}`);
        expect(li.querySelector('.ml-scard__t')?.textContent).toBe(`Title ${i}`);
        expect(li.querySelector('.ml-scard__art svg')).not.toBeNull();
        expect(li.style.getPropertyValue('--a')).toMatch(/^var\(--ml-(blue|violet|green|amber)-300\)$/);
      });
      cleanup();
    }
  });

  it('no size, or a layout other than pairs: no data-size (Community overview and every other grid unchanged)', () => {
    expect(grid({}).hasAttribute('data-size')).toBe(false);
    cleanup();
    expect(grid({ layout: 'bento', size: 'lg' }).hasAttribute('data-size')).toBe(false);
    cleanup();
    expect(grid({ layout: 'row', size: 'lg' }).hasAttribute('data-size')).toBe(false);
  });

  it('lg sets the padding, minimum height and corner-mark inset; it is the only size', () => {
    const block = (s: string) => css.match(new RegExp(`\\.ml-scards--pairs\\[data-size='${s}'\\] \\{([^}]*)\\}`))![1];
    expect(css.match(/\.ml-scards--pairs\[data-size='[a-z]+'\] \{/g)).toEqual([".ml-scards--pairs[data-size='lg'] {"]);
    expect(block('lg')).toMatch(/--tile-pad: 34px 38px;/);
    expect(block('lg')).toMatch(/--tile-mark: 32px;/);
    expect(block('lg')).toMatch(/--tile-min: clamp\(260px, min\(20vw, 30svh\), 300px\);/);
    expect(css).toMatch(
      /main:has\(\[data-snap\]\) \.ml-fill-stack \.ml-scards--pairs\[data-size\] > li > \.ml-scard \{\s*min-height: var\(--tile-min\);\s*padding: var\(--tile-pad\);/,
    );
  });

  it('a sized grid takes its content height inside a full-screen section, and the section its content', () => {
    expect(css).toMatch(
      /main:has\(\[data-snap\]\) \.ml-fill-stack > \.ml-container:has\(> \.ml-scards--pairs\[data-size\]\) \{\s*height: auto;\s*\}/,
    );
    expect(css).toMatch(
      /main:has\(\[data-snap\]\) \.ml-fill-stack > \.ml-container > \.ml-scards--pairs\[data-size\] \{\s*flex: none;\s*height: auto;\s*grid-template-rows: none;\s*grid-auto-rows: auto;\s*\}/,
    );
    // after the fill-stack rules it overrides
    expect(css.indexOf('.ml-fill-stack > .ml-container > .ml-scards--pairs[data-size] {')).toBeGreaterThan(
      css.indexOf('main:has([data-snap]) .ml-fill-stack :is(.ml-scards--pairs, .ml-scards--rows) {'),
    );
    expect(css.indexOf('.ml-fill-stack .ml-scards--pairs[data-size] > li > .ml-scard {')).toBeGreaterThan(
      css.indexOf('main:has([data-snap]) .ml-fill-stack .ml-scards--bento > li > .ml-scard {'),
    );
  });
});

describe('tile size on short windows and below the desktop', () => {
  const media = (q: string) => {
    const at = css.indexOf(
      `@media ${q} {\n  main:has([data-snap]) .ml-fill-stack > .ml-container > .ml-scards--pairs[data-size]`,
    );
    const alt = at > -1 ? at : css.indexOf(`@media ${q} {\n  .ml-scards--pairs[data-size]`);
    expect(alt, q).toBeGreaterThan(-1);
    return css.slice(alt, css.indexOf('\n}\n', alt));
  };
  it('short windows: the tiles go compact, with a height from the window, at the fill-stack prefix', () => {
    const short = media('(max-height: 880px) and (min-width: 961px)');
    expect(short).toMatch(
      /main:has\(\[data-snap\]\) \.ml-fill-stack \.ml-scards--pairs\[data-size\] > li > \.ml-scard \{\s*min-height: min\(26svh, 230px\);\s*padding: 20px 26px;/,
    );
  });
  it('tablets and phones: a sized tile keeps more padding than the base tile', () => {
    expect(media('(max-width: 960px)')).toMatch(/\.ml-scards--pairs\[data-size\] > li > \.ml-scard \{\s*padding: 28px;/);
  });
});

describe('the four-card sets use the shared sized tiles', () => {
  const uses = (file: string, label: string, size: string) => {
    const src = readFileSync(file, 'utf8');
    expect(src, file).toMatch(new RegExp(`<IconCards\\s+layout="pairs"\\s+size="${size}"\\s+label="${label}"`));
  };
  it('Participate, Contribute and Sponsors: all lg', () => {
    uses('src/views/community/participate/Page.tsx', 'Ways to take part', 'lg');
    uses('src/views/community/contribute/Page.tsx', 'Ways to contribute', 'lg');
    uses('src/components/sections/Sponsorship.tsx', 'Ways to sponsor', 'lg');
  });
  it('all three sit in the same full-width Paper fill stack with a left-aligned heading (as Sponsors)', () => {
    const participate = readFileSync('src/views/community/participate/Page.tsx', 'utf8');
    expect(participate).toMatch(
      /<Section id="channels" theme="paper" width="wide" labelledBy="channels-title" className="ml-fill-stack">/,
    );
    expect(participate).not.toMatch(/id="channels-title"\s+align="center"/);
    expect(css).not.toMatch(/ml-fill-stack--fit/);
    expect(readFileSync('src/views/community/contribute/Page.tsx', 'utf8')).toMatch(
      /<Section id="ways" theme="paper" width="wide" labelledBy="ways-title" className="ml-fill-stack">/,
    );
    expect(readFileSync('src/components/sections/Sponsorship.tsx', 'utf8')).toMatch(
      /<Section id="ways" theme="paper" width="wide" labelledBy="ways-title" className="ml-fill-stack">/,
    );
  });
});

describe('every four-card heading has a lead under it', () => {
  // the <SectionHeader …/> of a section (attributes in any order) and its lead
  const lead = (file: string, id: string) => {
    const tag = readFileSync(file, 'utf8').match(new RegExp(`<SectionHeader\\b[^>]*?\\bid="${id}"[^>]*/>`))?.[0] ?? '';
    return tag.match(/\blead="([^"]*)"/)?.[1] ?? '';
  };
  const sections = [
    ['src/views/community/participate/Page.tsx', 'channels-title'],
    ['src/views/community/contribute/Page.tsx', 'ways-title'],
    ['src/components/sections/Sponsorship.tsx', 'ways-title'],
  ] as const;
  it('Participate, Contribute and Sponsors: a lead of one or two sentences', () => {
    for (const [file, id] of sections) {
      const l = lead(file, id);
      expect(l.trim(), file).not.toBe('');
      const sentences = l.split(/(?<=[.!?])\s+/).filter(Boolean).length;
      expect(sentences, file).toBeGreaterThanOrEqual(1);
      expect(sentences, file).toBeLessThanOrEqual(2);
    }
  });
  it('Contribute #ways: its lead names the four ways on its cards', () => {
    const l = lead('src/views/community/contribute/Page.tsx', 'ways-title');
    for (const w of ['bug', 'docs', 'triage', 'roadmap']) expect(l, w).toContain(w);
  });
});
