// @vitest-environment jsdom
// An IntersectionObserver can hand one callback several entries for the same element, oldest first:
// a quick wheel or snap glide that leaves an element and comes back within a frame or two delivers
// [left, back in view] together. Reading only the first entry (`([e]) => …`) then records the stale
// "left" state. In the pinned product hero (useScrollVar) that froze the scroll progress at 1 after
// scrolling past the hero and wheeling back: the lineup stayed fully grown and no longer followed
// the scroll. Every single-element observer now reads the newest entry (lib/observe.ts).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { useRef } from 'react';
import { useScrollVar } from '@/components/product/scroll';
import { useInView } from '@/lib/hooks';

type Cb = (entries: Partial<IntersectionObserverEntry>[]) => void;
let observers: { cb: Cb; el?: Element }[] = [];
class FakeIO {
  cb: Cb;
  constructor(cb: Cb) {
    this.cb = cb;
    observers.push(this);
  }
  el?: Element;
  observe(el: Element) {
    this.el = el;
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
const batch = (...inView: boolean[]) =>
  act(() => {
    for (const o of observers) o.cb(inView.map((v) => ({ isIntersecting: v, intersectionRatio: v ? 1 : 0, target: o.el })));
  });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  observers = [];
});

describe('single-element observers read the newest entry of a batch', () => {
  it('useScrollVar: after a batch [left, back in view] the hero still follows the scroll', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    let frames: FrameRequestCallback[] = [];
    const flush = () => {
      const due = frames;
      frames = [];
      for (const f of due) f(0);
    };
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    let y = 0;
    function Hero() {
      const ref = useRef<HTMLElement>(null);
      useScrollVar(ref);
      return <section ref={ref} data-testid="hero" />;
    }
    const { getByTestId } = render(<Hero />);
    const hero = getByTestId('hero');
    // a 2 x innerHeight runway starting at the page top
    const run = window.innerHeight;
    hero.getBoundingClientRect = () => ({ top: -y, height: 2 * run, bottom: 2 * run - y }) as DOMRect;
    const scrollTo = (to: number) =>
      act(() => {
        y = to;
        window.dispatchEvent(new Event('scroll'));
        flush();
      });
    scrollTo(run);
    expect(hero.style.getPropertyValue('--p')).toBe('1.0000');
    // past the hero, then a glide back delivers both states in one batch
    batch(false);
    batch(false, true);
    act(flush);
    scrollTo(run / 2);
    expect(hero.style.getPropertyValue('--p')).toBe('0.5000');
    scrollTo(run / 4);
    expect(hero.style.getPropertyValue('--p')).toBe('0.2500');
  });

  it('useInView: a batch [out, in] ends in view, and [in, out] ends out of view', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    const seen: boolean[] = [];
    function Probe() {
      const ref = useRef<HTMLDivElement>(null);
      seen.push(useInView(ref));
      return <div ref={ref} />;
    }
    render(<Probe />);
    batch(false, true);
    expect(seen.at(-1)).toBe(true);
    batch(true, false);
    expect(seen.at(-1)).toBe(false);
  });

  it('useInView once: a fast fling through ([in, out]) still counts as seen', () => {
    vi.stubGlobal('IntersectionObserver', FakeIO);
    const seen: boolean[] = [];
    function Probe() {
      const ref = useRef<HTMLDivElement>(null);
      seen.push(useInView(ref, { once: true }));
      return <div ref={ref} />;
    }
    render(<Probe />);
    batch(true, false);
    expect(seen.at(-1)).toBe(true);
  });

  it('no observer in src reads only the first entry of a batch', () => {
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? files(p) : /\.(tsx?|astro)$/.test(f) ? [p] : [];
      });
    // `([e]) =>`, `function ([e])`, `entries[0]` and `const [e] = entries` all read the oldest entry
    const FIRST = /new IntersectionObserver\(\s*(?:function\s*)?\(\s*\[|\bentries\[0\]|const \[\w+\] = entries\b/;
    const offenders = files('src').filter((f) => FIRST.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
