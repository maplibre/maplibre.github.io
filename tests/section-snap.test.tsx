// @vitest-environment jsdom
// SectionSnap, the wheel and trackpad paging on the showcase pages: one swipe pages once (its
// momentum tail is absorbed, a noisy one too), a pause or a new accelerating swipe pages again,
// map zoom (Ctrl/⌘-wheel) and sideways wheels pass through, and tall chapters scroll natively.
// Pages are four 900 px sections in a 900 px window; scrollTo moves a fake scroll position.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { SectionSnap } from '@/components/site/SectionSnap';

let y = 0;
let now = 0;
const H = 900;

function page(heights: number[], join: number[] = []) {
  document.body.innerHTML = '';
  const main = document.createElement('main');
  let top = 0;
  for (const h of heights) {
    const s = document.createElement('section');
    if (join.includes(main.children.length)) s.className = 'ml-snap-join';
    const t = top;
    s.getBoundingClientRect = () =>
      ({ top: t - y, height: h, bottom: t - y + h, left: 0, right: 1440, width: 1440, x: 0, y: t - y, toJSON() {} }) as DOMRect;
    main.appendChild(s);
    top += h;
  }
  document.body.appendChild(main);
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: top });
}

/** a wheel event `ms` after the last one */
function wheel(deltaY: number, ms = 16, extra: Partial<WheelEventInit> = {}) {
  // real time passes between events: running glides advance (their frames move the clock too)
  vi.advanceTimersByTime(ms);
  now += ms;
  const e = { deltaY, cancelable: true, bubbles: true, ...extra } as WheelEventInit;
  // from the page under the pointer, as a real wheel; it bubbles to the window listener
  const ev = new WheelEvent('wheel', e);
  Object.defineProperty(ev, 'timeStamp', { value: now });
  (document.querySelector('main > section') ?? document.body).dispatchEvent(ev);
  return ev;
}

/** a trackpad swipe: a ramp up, then a decaying (optionally noisy) momentum tail */
function swipe(dir = 1, noise = 0) {
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const d of [3, 6, 10, 16, 24, 32, 40]) wheel(d * dir);
  for (let d = 40; d > 0.8; d *= 0.96) wheel(d * (1 - noise / 2 + rnd() * noise) * dir);
}

/** lets every glide finish */
function settle() {
  for (let i = 0; i < 70; i++) {
    now += 16;
    vi.advanceTimersByTime(16);
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  y = 0;
  now = 0;
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: H });
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => y });
  window.scrollTo = ((o: ScrollToOptions) => {
    y = o.top ?? y;
  }) as typeof window.scrollTo;
  // rAF on the fake clock; performance.now follows it
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(now), 16) as unknown as number);
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const mount = () => render(createElement(SectionSnap, { selector: 'main > section' }));

describe('SectionSnap', () => {
  it('pages one section per swipe, down and back up, with a clean or a noisy momentum tail', () => {
    page([H, H, H, H]);
    mount();
    const stops: number[] = [];
    for (let i = 0; i < 3; i++) {
      swipe(1, i === 1 ? 0.3 : 0);
      settle();
      stops.push(y);
    }
    expect(stops).toEqual([900, 1800, 2700]);
    swipe(-1, 0.3);
    settle();
    expect(y).toBe(1800);
  });

  it('a small nudge waits for intent; a classic mouse wheel notch pages at once', () => {
    page([H, H, H]);
    mount();
    wheel(4);
    settle();
    expect(y).toBe(0);
    wheel(3, 400, { deltaMode: 1 }); // lines, not pixels
    settle();
    expect(y).toBe(900);
  });

  it('a new swipe on top of the old momentum pages again', () => {
    page([H, H, H, H]);
    mount();
    swipe(1);
    // no pause: a second swipe accelerates out of the tail
    for (const d of [2, 4, 8, 16, 28, 40, 48, 56, 60]) wheel(d, 30);
    settle();
    expect(y).toBe(1800);
  });

  it('leaves map zoom, sideways wheels and scrollable panels alone', () => {
    page([H, H]);
    mount();
    expect(wheel(60, 400, { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(wheel(5, 400, { deltaX: 60 }).defaultPrevented).toBe(false);
    settle();
    expect(y).toBe(0);
  });

  it('scrolls a tall chapter natively and pages on at its end', () => {
    page([H, 2400, H]);
    y = 900; // at the top of the tall chapter
    mount();
    expect(wheel(60, 400).defaultPrevented).toBe(false); // native, inside the chapter
    y = 900 + 2400 - H; // scrolled to its end
    wheel(60, 400);
    settle();
    expect(y).toBe(3300);
  });

  it('pages a short hero and the section that shares its screen as one', () => {
    page([400, 500, H, H], [1]);
    mount();
    swipe(1);
    settle();
    expect(y).toBe(900);
  });

  it('does nothing under reduced motion', () => {
    const mm = window.matchMedia;
    window.matchMedia = ((q: string) => ({ ...mm(q), matches: /reduce/.test(q) })) as typeof window.matchMedia;
    page([H, H]);
    mount();
    expect(wheel(60, 400).defaultPrevented).toBe(false);
    window.matchMedia = mm;
  });
});
