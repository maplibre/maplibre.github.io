// @vitest-environment jsdom
// ProductHero measures its copy and writes --start (where the visual starts) and the shade's timing
// (--shade-full, --shade-rest) to the hero, and re-measures when the copy's border box changes (its
// top padding follows the window height) or the window resizes. tests/product-hero-shade.test.ts
// checks what the CSS does with them.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { GAP, ProductHero, shadeVars } from '@/components/product/ProductHero';

let observed: { cb: ResizeObserverCallback; el?: Element; opts?: ResizeObserverOptions }[] = [];
class FakeRO {
  cb: ResizeObserverCallback;
  el?: Element;
  opts?: ResizeObserverOptions;
  constructor(cb: ResizeObserverCallback) {
    this.cb = cb;
    observed.push(this);
  }
  observe(el: Element, opts?: ResizeObserverOptions) {
    this.el = el;
    this.opts = opts;
  }
  unobserve() {}
  disconnect() {}
}
class FakeIO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  observed = [];
});

describe('ProductHero writes the shade timing next to --start', () => {
  it('measures the copy, writes --start, --shade-full and --shade-rest, and re-measures on resize', () => {
    vi.stubGlobal('ResizeObserver', FakeRO);
    vi.stubGlobal('IntersectionObserver', FakeIO);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    let bottom = 400;
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('ml-phero__copy') ? 40 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('ml-phero__copy') ? bottom - 40 : 0;
    });
    const { container } = render(<ProductHero eyebrow="E" title="T" tagline="L" actions={<a href="#a">A</a>} visual={<div />} />);
    const root = container.querySelector<HTMLElement>('.ml-phero')!;
    const expectFor = (b: number) => {
      const start = b + GAP;
      expect(root.style.getPropertyValue('--start')).toBe(`${start}px`);
      expect(Number(root.style.getPropertyValue('--shade-full'))).toBeCloseTo(shadeVars(start)['--shade-full'], 4);
      expect(root.style.getPropertyValue('--shade-rest')).toBe('0.0000');
    };
    expectFor(400);
    // the copy is observed by its border box (its padding changes with the window height)
    const ro = observed.find((o) => o.el?.classList.contains('ml-phero__copy'))!;
    expect(ro.opts?.box).toBe('border-box');
    bottom = 460;
    act(() => ro.cb([], ro as unknown as ResizeObserver));
    expectFor(460);
    bottom = 380;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expectFor(380);
  });
  it('does not write a measurement while the copy has no size (the shade stays fully dark)', () => {
    vi.stubGlobal('ResizeObserver', FakeRO);
    vi.stubGlobal('IntersectionObserver', FakeIO);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(0);
    const { container } = render(<ProductHero eyebrow="E" title="T" tagline="L" actions={null} visual={<div />} />);
    const root = container.querySelector<HTMLElement>('.ml-phero')!;
    expect(root.style.getPropertyValue('--start')).toBe('');
    expect(root.style.getPropertyValue('--shade-rest')).toBe('');
  });
});
