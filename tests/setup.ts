// Shared test setup. Node tests run as before; jsdom tests (files starting with
// `// @vitest-environment jsdom`) get the browser APIs jsdom lacks, a fake MapLibre and an offline
// fetch, so no test touches the network or the GPU.
import { vi } from 'vitest';

vi.mock('@react-three/fiber', () => import('./fakes/r3f'));

vi.mock('maplibre-gl', async () => {
  const fake = await import('./fakes/maplibre');
  return { ...fake.default, default: fake.default };
});

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const w = window as unknown as Record<string, unknown>;

  // Everything is "in view" at once, so lazy islands, maps and reveals start
  class IO {
    cb: IntersectionObserverCallback;
    constructor(cb: IntersectionObserverCallback) {
      this.cb = cb;
    }
    observe(el: Element) {
      const r = {
        top: 0,
        left: 0,
        bottom: 800,
        right: 1280,
        width: 1280,
        height: 800,
        x: 0,
        y: 0,
        toJSON() {},
      } as DOMRectReadOnly;
      setTimeout(
        () =>
          this.cb(
            [
              {
                isIntersecting: true,
                intersectionRatio: 1,
                target: el,
                boundingClientRect: r,
                intersectionRect: r,
                rootBounds: r,
                time: 0,
              },
            ],
            this as unknown as IntersectionObserver,
          ),
        0,
      );
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  w.IntersectionObserver ??= IO;
  w.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.matchMedia ??= (q: string) => ({
    matches: false,
    media: q,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  });
  w.requestIdleCallback ??= (fn: () => void) => setTimeout(fn, 1);
  w.cancelIdleCallback ??= (id: number) => clearTimeout(id);
  w.scrollTo = () => {};
  URL.createObjectURL ??= () => 'blob:test';
  URL.revokeObjectURL ??= () => {};
  const d = document as unknown as Record<string, unknown>;
  d.elementsFromPoint ??= () => [];
  d.elementFromPoint ??= () => null;
  Element.prototype.scrollIntoView ??= function () {};
  Element.prototype.scrollTo ??= function () {};
  (HTMLElement.prototype as unknown as { showPopover?: () => void }).showPopover ??= function () {};
  (HTMLElement.prototype as unknown as { hidePopover?: () => void }).hidePopover ??= function () {};
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
  HTMLMediaElement.prototype.play = function () {
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () {};

  // WebGL: enough of a context for "is WebGL 2 available?" checks; 2D: a no-op drawing context
  const ctx2d = new Proxy(
    {},
    {
      get: (_t, k) =>
        k === 'getImageData' || k === 'createImageData'
          ? () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 })
          : k === 'measureText'
            ? () => ({ width: 10 })
            : k === 'canvas'
              ? document.createElement('canvas')
              : () => undefined,
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = function (kind: string) {
    if (kind === '2d') return ctx2d;
    if (kind === 'webgl2' || kind === 'webgl') return { getExtension: () => null, getParameter: () => 0 };
    return null;
  } as typeof HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';

  // Offline fetch: map styles, TileJSON, the GitHub API and the site's own data files get small,
  // well-formed answers; anything else is a 404. Tests can replace it with vi.spyOn(globalThis, 'fetch').
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    // Like a real request, it takes a moment, and an abort before it answers rejects it
    await new Promise((r) => setTimeout(r, 0));
    if (init?.signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError');
    if (/styles?\/|style\.json|\/style$/.test(url)) {
      const { fakeStyle } = await import('./fakes/maplibre');
      return json(fakeStyle());
    }
    if (/api\.github\.com\/repos\/[^/]+\/[^/]+\/contributors/.test(url))
      return json([
        { login: 'mapper', type: 'User', avatar_url: '/a.png', html_url: 'https://github.com/mapper', contributions: 12 },
        { login: 'bot', type: 'Bot', avatar_url: '/b.png', html_url: 'https://github.com/bot', contributions: 3 },
      ]);
    if (/api\.github\.com\/repos\/[^/]+\/[^/]+\/releases/.test(url))
      return json([
        {
          tag_name: 'v1.2.3',
          name: 'v1.2.3',
          published_at: '2026-10-01T00:00:00Z',
          html_url: 'https://github.com/maplibre/x/releases/tag/v1.2.3',
        },
      ]);
    if (/api\.github\.com\/repos\//.test(url))
      return json({
        stargazers_count: 1234,
        forks_count: 56,
        open_issues_count: 7,
        subscribers_count: 8,
        pushed_at: '2026-11-01T00:00:00Z',
      });
    if (/api\.github\.com/.test(url)) return json([]);
    if (/\.geojson|geojson/.test(url)) return json({ type: 'FeatureCollection', features: [] });
    if (/tiles\.json|tilejson|get_trips\?/.test(url))
      return json({ tilejson: '3.0.0', tiles: ['https://example.invalid/{z}/{x}/{y}'] });
    if (/\.json(\?|$)/.test(url)) return json({});
    return new Response('', { status: 404 });
  }) as typeof fetch;

  // Quiet the "not implemented" noise jsdom prints for navigation and canvas
  const err = console.error;
  console.error = (...a: unknown[]) => {
    const m = String(a[0] ?? '');
    if (/Not implemented: (navigation|HTMLCanvasElement|window\.scrollTo)/.test(m)) return;
    err(...a);
  };
}
