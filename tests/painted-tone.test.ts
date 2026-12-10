// @vitest-environment jsdom
// The top menu and the section bar read the colour painted under them (lib/navTheme paintedTone):
// only a surface across most of the bar (80 % of the width) sets the tone, so a card under the bar's
// middle never flips it; pictures leave it to the section.
import { afterEach, describe, expect, it } from 'vitest';
import { paintedTone } from '@/lib/navTheme';

const width = (el: Element, w: number) =>
  (el.getBoundingClientRect = () =>
    ({ width: w, height: 100, top: 0, left: 0, right: w, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect);

describe('painted tone under the bars', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('a black card in a white section leaves the bars light; a full-width black band turns them dark', () => {
    document.body.innerHTML =
      '<main><section data-nav-theme="light" style="background: rgb(255, 255, 255)"><div class="card" style="background: rgb(0, 0, 0)"><p>t</p></div></section><section class="band" style="background: rgb(0, 0, 0)"><p>b</p></section></main>';
    const section = document.querySelector('section')!;
    const card = document.querySelector('.card')!;
    const band = document.querySelector('.band')!;
    width(section, innerWidth);
    width(card, innerWidth * 0.4);
    width(band, innerWidth);
    document.elementsFromPoint = () => [card.querySelector('p')!];
    expect(paintedTone(10, 10)).toBe('light');
    document.elementsFromPoint = () => [band.querySelector('p')!];
    expect(paintedTone(10, 10)).toBe('dark');
  });

  it('a full-width black tile on a phone does turn the bars dark, icons included', () => {
    document.body.innerHTML =
      '<main><section style="background: rgb(255, 255, 255)"><a class="tile" style="background: rgb(0, 0, 0)"><svg><path d="M0 0h1"></path></svg></a></section></main>';
    const tile = document.querySelector('.tile')!;
    width(tile, innerWidth * 0.9);
    document.elementsFromPoint = () => [document.querySelector('path')!];
    expect(paintedTone(10, 10)).toBe('dark');
  });

  it('a map or canvas leaves the tone to the section', () => {
    document.body.innerHTML = '<main><section style="background: rgb(255, 255, 255)"><canvas></canvas></section></main>';
    document.elementsFromPoint = () => [document.querySelector('canvas')!];
    expect(paintedTone(10, 10)).toBeNull();
  });
});
