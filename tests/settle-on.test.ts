import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { settleOnto } from '@/lib/snap';

// About at 1440x900: #who rests at 900 (its top on the window's top edge)
const to = 900;
const vh = 900;

describe('settleOnto (About: a scroll down out of the hero settles on #who)', () => {
  it('a downward scroll from above the last third that stops inside it glides on', () => {
    expect(settleOnto(0, 728, to, vh)).toBe(true); // one PageDown from the top
    expect(settleOnto(500, 600, to, vh)).toBe(true); // a wheel notch into the last third
  });
  it('a downward scroll that stops further away stays put', () => {
    expect(settleOnto(0, 100, to, vh)).toBe(false); // one wheel notch from the top
    expect(settleOnto(0, 599, to, vh)).toBe(false);
  });
  it('small steps inside the last third stay small', () => {
    expect(settleOnto(650, 690, to, vh)).toBe(false); // an arrow key from a rest in the zone
    expect(settleOnto(600, 700, to, vh)).toBe(false);
  });
  it('never pulls back: upward scrolls, and scrolls from or past the section, stay put', () => {
    expect(settleOnto(900, 1000, to, vh)).toBe(false); // a notch down from #who
    expect(settleOnto(900, 800, to, vh)).toBe(false); // a notch up from #who
    expect(settleOnto(1500, 850, to, vh)).toBe(false); // back up into the hero
    expect(settleOnto(500, 500, to, vh)).toBe(false); // no movement
    expect(settleOnto(0, 900, to, vh)).toBe(false); // already there
    expect(settleOnto(0, 950, to, vh)).toBe(false); // a little past it: left alone
  });
});

describe('About #who: one window tall, settled onto, the anchor lands on the same spot', () => {
  const about = readFileSync('src/views/about/Page.tsx', 'utf8');
  const base = readFileSync('src/styles/base.css', 'utf8');
  it('the section is a Section fill and the page mounts SettleOn for it', () => {
    expect(about).toMatch(/<Section id="who" width="wide" fill>/);
    expect(about).toMatch(/<SettleOn id="who" \/>/);
  });
  it('no root scroll-snap anywhere (proximity snapping pulls small wheel steps back in Chrome)', () => {
    for (const f of ['base.css', 'pages.css', 'home.css', 'product.css', 'site.css'])
      expect(readFileSync(`src/styles/${f}`, 'utf8')).not.toMatch(/html[^{]*\{[^}]*scroll-snap-type:\s*y/);
  });
  it('#who cancels the anchor padding so /about/#who puts its top on the window edge', () => {
    expect(base).toMatch(/main > #who\.ml-fill \{\s*scroll-margin-top: calc\(-1 \* var\(--ml-anchor-pad\)\);/);
    expect(base).toMatch(/scroll-padding-top: var\(--ml-anchor-pad\)/);
  });
});

describe('Overview tile grid: every tile has the same text hierarchy', () => {
  const pages = readFileSync('src/styles/pages.css', 'utf8');
  it('no tile size hides its line or gets its own headline size', () => {
    expect(pages).not.toMatch(/\.ml-scard__b \{\s*display: none/);
    expect(pages).not.toMatch(/\.ml-scards--bento[^{]*li\[data-rows='1'\][^{]*\.ml-scard__t \{/);
    expect(pages).not.toMatch(/\.ml-scards--bento[^{]*li\[data-cols='1'\]\[data-rows='1'\] \.ml-scard__t \{/);
  });
});
