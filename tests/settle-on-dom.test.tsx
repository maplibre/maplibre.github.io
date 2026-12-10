// @vitest-environment jsdom
// SettleOn on About: a scroll down out of the hero that stops with #who's top in the last third of
// the window glides on to #who; everything else stays where the reader left it. #who's top is at
// 900 in a 900 px window; scrollTo starts a fake glide that lands 50 ms later. Runs twice: with
// scrollend (Chrome, Firefox) and with the scroll-debounce fallback (browsers without it).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { SettleOn } from '@/components/site/SettleOn';

let y = 0;
let reduced = false;
let glides = true; // scrollTo actually scrolls
const calls: number[] = [];
const H = 900;
const rect = (top: number, h = 40) =>
  ({ top, bottom: top + h, height: h, left: 0, right: 100, width: 100, x: 0, y: top, toJSON() {} }) as DOMRect;

function page() {
  document.body.innerHTML = `<header class="ml-nav"><a href="/" id="logo">MapLibre</a></header>
    <main><section id="hero"><a href="/about/mission/" id="cta">Our mission</a></section>
    <section id="who"><a href="/about/leadership/" id="tile">Leadership</a></section></main>`;
  document.getElementById('who')!.getBoundingClientRect = () => rect(900 - y, 900);
  document.querySelector('.ml-nav')!.getBoundingClientRect = () => rect(0, 100); // menu + bar
  document.getElementById('logo')!.getBoundingClientRect = () => rect(10, 30);
  document.getElementById('tile')!.getBoundingClientRect = () => rect(1000 - y);
}
/** the page scrolls to `to`, then stops (scrollend where the browser has it, else the debounce) */
function moveTo(to: number) {
  y = to;
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(350);
  window.dispatchEvent(new Event('scrollend'));
}
const fire = (type: string, init: Record<string, unknown> = {}) => window.dispatchEvent(Object.assign(new Event(type), init));
/** the reader scrolls to `to` with `how`, the scroll stops, and any glide it starts runs to its end */
function scroll(to: number, how: 'wheel' | 'keydown' | 'none' = 'wheel') {
  if (how === 'none') vi.advanceTimersByTime(1000);
  else fire(how);
  vi.advanceTimersByTime(10);
  moveTo(to);
  vi.advanceTimersByTime(500);
}

function suite(withScrollEnd: boolean) {
  let restore: (() => void) | undefined;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] });
    y = 0;
    reduced = false;
    glides = true;
    calls.length = 0;
    if (!withScrollEnd) {
      // hide onscrollend for this run (jsdom has it on a prototype)
      let o: object | null = window;
      while (o && !Object.prototype.hasOwnProperty.call(o, 'onscrollend')) o = Object.getPrototypeOf(o);
      if (o) {
        const owner = o;
        const d = Object.getOwnPropertyDescriptor(owner, 'onscrollend')!;
        delete (owner as Record<string, unknown>).onscrollend;
        restore = () => Object.defineProperty(owner, 'onscrollend', d);
      }
    }
    expect('onscrollend' in window).toBe(withScrollEnd);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: H });
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => y });
    vi.stubGlobal('matchMedia', (q: string) => ({
      get matches() {
        return q.includes('reduce') && reduced;
      },
      media: q,
      addEventListener() {},
      removeEventListener() {},
    }));
    window.scrollTo = ((o: ScrollToOptions) => {
      calls.push(o.top!);
      if (glides) setTimeout(() => moveTo(o.top!), 50);
    }) as typeof window.scrollTo;
    page();
    render(createElement(SettleOn, { id: 'who' }));
  });
  afterEach(() => {
    cleanup();
    restore?.();
    restore = undefined;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('one PageDown from the top glides on to #who, once', () => {
    scroll(728, 'keydown');
    expect(calls).toEqual([900]);
    expect(y).toBe(900);
  });
  it('a wheel notch into the last third glides on; one further away does not', () => {
    scroll(100);
    scroll(500);
    expect(calls).toEqual([]);
    scroll(600);
    expect(calls).toEqual([900]);
  });
  it('never pulls back: steps down and up from #who, and small steps inside the last third, stay', () => {
    scroll(728, 'keydown'); // glides to 900
    scroll(1000);
    scroll(900);
    scroll(800); // back up into the zone
    scroll(840); // a small step down inside it
    expect(calls).toEqual([900]);
    expect(y).toBe(840);
  });
  it('a scroll the reader did not make (restoration, find-in-page, a script) is left alone', () => {
    scroll(700, 'none');
    expect(calls).toEqual([]);
  });
  it('a key press long before a programmatic scroll does not make it the reader’s', () => {
    fire('keydown'); // e.g. Ctrl+F, then the find bar scrolls to a match much later
    vi.advanceTimersByTime(2000);
    moveTo(700);
    vi.advanceTimersByTime(500);
    expect(calls).toEqual([]);
  });
  it('nothing while a mouse button is down (a scrollbar drag)', () => {
    fire('pointerdown', { pointerType: 'mouse' });
    scroll(700);
    expect(calls).toEqual([]);
    fire('pointerup', { pointerType: 'mouse' });
    scroll(720); // a fresh scroll, started inside the zone: stays
    expect(calls).toEqual([]);
  });
  it('nothing while a finger rests on the screen, even after the browser cancels its pointer', () => {
    fire('touchstart');
    fire('pointerdown', { pointerType: 'touch' });
    fire('pointercancel', { pointerType: 'touch' }); // the browser takes the drag over for panning
    moveTo(700); // the finger rests: the scroll stops under it
    vi.advanceTimersByTime(500);
    expect(calls).toEqual([]);
    fire('touchend');
  });
  it('a touch fling out of the hero that stops in the last third glides on once the finger is up', () => {
    fire('touchstart');
    y = 300;
    fire('scroll');
    fire('touchend'); // momentum carries on
    moveTo(700);
    vi.advanceTimersByTime(500);
    expect(calls).toEqual([900]);
  });
  it('off for reduced motion', () => {
    reduced = true;
    scroll(728, 'keydown');
    expect(calls).toEqual([]);
  });
  it('keeps a keyboard-focused control in view: no glide that would push it under the top bars', () => {
    const cta = document.getElementById('cta')!;
    cta.getBoundingClientRect = () => rect(250 - (y - 728)); // on screen at 250 after the PageDown
    cta.focus();
    expect(cta.matches(':focus-visible')).toBe(true);
    scroll(728, 'keydown'); // a 172 px glide would put it at 78, under the 100 px bars
    expect(calls).toEqual([]);
  });
  it('a focused control off screen, in the fixed bars, or in #who does not block the glide', () => {
    const cta = document.getElementById('cta')!;
    cta.getBoundingClientRect = () => rect(-300);
    cta.focus();
    scroll(728, 'keydown');
    expect(calls).toEqual([900]);
    scroll(0, 'wheel');
    document.getElementById('logo')!.focus();
    scroll(728, 'keydown');
    document.getElementById('tile')!.focus();
    scroll(0, 'wheel');
    scroll(728, 'keydown');
    expect(calls).toEqual([900, 900, 900]);
  });
  it('lands where the anchor lands: html scroll-padding-top and #who scroll-margin-top are applied', () => {
    document.documentElement.style.scrollPaddingTop = '68px';
    document.getElementById('who')!.style.scrollMarginTop = '-68px';
    scroll(728, 'keydown');
    document.getElementById('who')!.style.scrollMarginTop = '0px';
    scroll(0, 'wheel');
    scroll(700, 'keydown'); // without the margin the rest is 68 px higher: 832
    document.documentElement.style.scrollPaddingTop = '';
    expect(calls).toEqual([900, 832]);
  });
  it('typing in a field is not reader input; a stuck press is released on blur', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.dispatchEvent(new Event('keydown', { bubbles: true }));
    vi.advanceTimersByTime(10);
    moveTo(728);
    vi.advanceTimersByTime(500);
    expect(calls).toEqual([]);
    scroll(0, 'wheel');
    fire('pointerdown', { pointerType: 'mouse' }); // e.g. a context menu swallows the release
    fire('blur');
    scroll(728, 'keydown');
    expect(calls).toEqual([900]);
  });
  it('a reader who takes over during the glide is judged on their own stop', () => {
    window.scrollTo = ((o: ScrollToOptions) => calls.push(o.top!)) as typeof window.scrollTo;
    scroll(728, 'keydown');
    scroll(500, 'wheel'); // the reader wheels back up at once: theirs, upward, stays
    scroll(650, 'wheel');
    expect(calls).toEqual([900, 900]);
  });
}

describe('SettleOn (scrollend)', () => suite(true));
describe('SettleOn (scroll-debounce fallback)', () => suite(false));
