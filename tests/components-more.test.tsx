// @vitest-environment jsdom
// The interactive components with the most behaviour, each mounted alone and explored (see
// helpers/explore.ts), with timers left to run: the hero tour, the brand guidelines' live maps and
// menus, the Martin demo, the style editor, the quote carousel, the product stack and the gallery.
// Plus the small runtime pieces: navigation, the HTML middleware, the island CSS step and the icons.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { created } from './fakes/maplibre';
import { explore, fireMapEvents, wait } from './helpers/explore';
import { PathnameContext, notFound, usePathname, useRouter } from '@/lib/navigation';

afterEach(() => {
  cleanup();
  created.length = 0;
  vi.useRealTimers();
});

const mount = (C: ComponentType<Record<string, unknown>>, props: Record<string, unknown> = {}) =>
  render(createElement(PathnameContext.Provider, { value: '/' }, createElement(C, props)));

/** Mounts a component, lets its maps load, explores it, lets timers run; fails on any error. */
async function exercise(
  name: string,
  C: ComponentType<Record<string, unknown>>,
  props: Record<string, unknown> = {},
  runFor = 200,
) {
  const errors: string[] = [];
  const onError = (e: ErrorEvent) => errors.push(`${name}: ${e.message}`);
  window.addEventListener('error', onError);
  const { container, unmount } = mount(C, props);
  await wait(60);
  fireMapEvents();
  const used = await explore(container);
  await wait(runFor);
  fireMapEvents();
  await wait(50);
  window.dispatchEvent(new Event('scroll'));
  window.dispatchEvent(new Event('resize'));
  document.dispatchEvent(new Event('visibilitychange'));
  await wait(20);
  unmount();
  window.removeEventListener('error', onError);
  expect(errors).toEqual([]);
  return { used, container };
}

describe('interactive components, explored', () => {
  it('Hero: the tour runs stop to stop, the controls pause and step it, nothing throws', async () => {
    const { Hero } = await import('@/components/sections/Hero');
    window.prompt = () => null;
    const r = await exercise('Hero', Hero as never, {}, 600);
    expect(r.used).toBeGreaterThan(3);
    expect(created.length).toBeGreaterThan(0);
  }, 30000);

  it('LiveDataMap: every view, theme and the time slider work', async () => {
    const { LiveDataMap } = await import('@/components/brand/LiveDataMap');
    const r = await exercise('LiveDataMap', LiveDataMap as never, {}, 400);
    expect(r.used).toBeGreaterThan(5);
  }, 30000);

  it('LiveDataMap: "Map + code" shows the code that draws the current view, beside the map', async () => {
    const { LiveDataMap } = await import('@/components/brand/LiveDataMap');
    const { container, getByRole } = mount(LiveDataMap as never);
    await wait(50);
    expect(container.querySelector('.ml-ldm__code')).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Map + code' }));
    const text = () => container.querySelector('.ml-ldm__code pre')?.textContent ?? '';
    expect(container.querySelector('.ml-ldm__body')?.hasAttribute('data-code')).toBe(true);
    // the default view is clusters on the light base map
    expect(text()).toContain("import maplibregl from 'maplibre-gl';");
    expect(text()).toContain('styles/positron');
    expect(text()).toContain("map.addSource('ldm-quakes'");
    expect(text()).toContain('cluster: true');
    expect(text()).toContain('map.addLayer({');
    // the base map follows the Light / Dark switch, and the code is valid JavaScript
    fireEvent.click(getByRole('button', { name: 'Dark' }));
    expect(text()).toContain('styles/dark');
    expect(() => new Function(text().replace(/^import .*$/m, ''))).not.toThrow();
    fireEvent.click(getByRole('button', { name: 'Map' }));
    expect(container.querySelector('.ml-ldm__code')).toBeNull();
  }, 30000);

  it('LiveDataMap: every technique, in every tone, has code that is valid JavaScript', async () => {
    const { snippet, TECHNIQUES } = await import('@/components/brand/LiveDataMap');
    for (const view of Object.keys(TECHNIQUES) as (keyof typeof TECHNIQUES)[]) {
      for (const dark of [false, true]) {
        const code = snippet(view, dark, 'Blue', 3);
        expect(() => new Function(code.replace(/^import .*$/m, '')), `${view} ${dark}`).not.toThrow();
        expect(code).toContain('map.addLayer(');
      }
    }
    expect(snippet('hexbin', false, 'Blue', 0)).toContain('hexbins.geojson');
  });

  it('LiveMapControls and LiveMenu: every control and menu item', async () => {
    const { LiveMapControls } = await import('@/components/brand/LiveMapControls');
    await exercise('LiveMapControls', LiveMapControls as never);
    const { LiveMenu, OPTIONS } = await import('@/components/brand/LiveMenu');
    const groups = [{ label: 'Style', items: OPTIONS.map((o) => ({ label: o, value: o })) }];
    await exercise('LiveMenu', LiveMenu as never, {
      groups,
      value: OPTIONS[0],
      onChange: () => {},
      tone: 'dark',
      label: 'Map style',
    });
  }, 30000);

  it('MartinDemo: switching measure, dates and hour re-queries the trips function', async () => {
    const { MartinDemo } = await import('@/components/demos/MartinDemo');
    const { container } = mount(MartinDemo as never);
    await wait(80);
    const map = created.at(-1)!;
    fireEvent.click(container.querySelectorAll('.ml-mdemo__measure')[2]);
    fireEvent.change(container.querySelector('input[type="date"]')!, { target: { value: '2017-02-01' } });
    fireEvent.change(container.querySelector('.ml-mdemo__hour input')!, { target: { value: '18' } });
    // the update is debounced while the visitor drags: wait for it (up to 3 s)
    const lastUrl = async (n: number) => {
      for (let i = 0; i < 60 && map.calls.filter((c) => c.name === 'setUrl').length < n; i++) await wait(50);
      return String(map.calls.filter((c) => c.name === 'setUrl').at(-1)?.args[1]);
    };
    const urls = [await lastUrl(1)];
    expect(urls.at(-1)).toBe('https://martin.maplibre.org/tiles/get_trips?date_from=2.1.2017&date_to=5.4.2017&hour=18');
    const vis = map.calls.filter((c) => c.name === 'setLayoutProperty' && c.args[1] === 'visibility');
    expect(vis.some((c) => c.args[0] === 'martin-trips-duration' && c.args[2] === 'visible')).toBe(true);
    // a "to" date before "from" is clamped to "from"
    const before = map.calls.filter((c) => c.name === 'setUrl').length;
    fireEvent.change(container.querySelectorAll('input[type="date"]')[1], { target: { value: '2017-01-15' } });
    expect(await lastUrl(before + 1)).toMatch(/date_from=2\.1\.2017&date_to=2\.1\.2017/);
  }, 30000);

  it('StyleEditor, QuoteCarousel, ProductStack, Gallery and Nav', async () => {
    const { StyleEditor } = await import('@/components/demos/StyleEditor');
    await exercise('StyleEditor', StyleEditor as never, {}, 300);
    const { QuoteCarousel } = await import('@/components/ui/QuoteCarousel');
    const quotes = [
      { quote: 'One', name: 'A', role: 'r', org: 'o', href: 'https://example.org/a' },
      { quote: 'Two', name: 'B', role: 'r', org: 'o', href: 'https://example.org/b' },
    ];
    const { container } = mount(QuoteCarousel as never, { quotes, interval: 30 });
    await wait(150);
    fireEvent.mouseEnter(container.firstElementChild!);
    await wait(60);
    fireEvent.mouseLeave(container.firstElementChild!);
    fireEvent.focus(container.firstElementChild!);
    fireEvent.blur(container.firstElementChild!, { relatedTarget: null });
    await wait(100);
    await explore(container);
    cleanup();
    const { ProductStack } = await import('@/components/sections/ProductStack');
    await exercise('ProductStack', ProductStack as never);
    const { Gallery } = await import('@/components/demos/gallery/Gallery');
    await exercise('Gallery', Gallery as never, {}, 300);
    const { Nav } = await import('@/components/site/Nav');
    await exercise('Nav', Nav as never, {}, 100);
  }, 60000);
});

describe('runtime pieces', () => {
  it('usePathname reads the page path from context, else from the location', () => {
    const Show = () => createElement('i', null, usePathname());
    expect(renderToString(createElement(PathnameContext.Provider, { value: '/a/' }, createElement(Show)))).toBe('<i>/a/</i>');
    window.history.replaceState(null, '', '/from-location/');
    expect(render(createElement(Show)).container.textContent).toBe('/from-location/');
  });

  it('useRouter navigates with full page loads; notFound never renders a page', () => {
    const assign = vi.fn();
    const replace = vi.fn();
    const loc = window.location;
    Object.defineProperty(window, 'location', { configurable: true, value: { ...loc, assign, replace, pathname: loc.pathname } });
    let router: ReturnType<typeof useRouter> | undefined;
    const Grab = () => ((router = useRouter()), null);
    render(createElement(Grab));
    router!.push('/x/');
    router!.replace('/y/');
    expect(assign).toHaveBeenCalledWith('/x/');
    expect(replace).toHaveBeenCalledWith('/y/');
    Object.defineProperty(window, 'location', { configurable: true, value: loc });
    expect(() => notFound()).toThrow(/not built/);
  });

  it('the middleware moves a moved page’s refresh and canonical into <head>', async () => {
    const { onRequest } = (await import('@/middleware')) as unknown as {
      onRequest: (ctx: unknown, next: () => Promise<Response>) => Promise<Response>;
    };
    const page =
      '<html><head><title>x</title></head><body><meta http-equiv="refresh" content="0;url=/new/"/><link rel="canonical" href="/new/"/><p>moved</p></body></html>';
    const html = await (await onRequest({}, async () => new Response(page, { headers: { 'content-type': 'text/html' } }))).text();
    expect(html).toMatch(/<meta http-equiv="refresh" content="0;url=\/new\/"\/><link rel="canonical" href="\/new\/"\/><\/head>/);
    expect(html.slice(html.indexOf('<body'))).not.toMatch(/http-equiv|rel="canonical"/);
    // no tags to move: unchanged; not HTML: passed through
    const plain = '<html><head></head><body><p>x</p></body></html>';
    expect(
      await (await onRequest({}, async () => new Response(plain, { headers: { 'content-type': 'text/html' } }))).text(),
    ).toBe(plain);
    const img = new Response('png', { headers: { 'content-type': 'image/png' } });
    expect(await onRequest({}, async () => img)).toBe(img);
  });

  it('the island CSS step expands sibling and child selectors through <ml-island>, only for site styles', async () => {
    const postcss = (await import('postcss')).default;
    const { islandSiblings } = await import('@/lib/islands/css');
    const css = '.a + .b { color: red } .c > .d { color: blue } @keyframes k { from { opacity: 0 } } .e { color: green }';
    const out = (await postcss([islandSiblings()]).process(css, { from: '/x/src/styles/site.css' })).css;
    expect(out).toContain('ml-island:has(> .a:last-child) + .b');
    expect(out).toContain('.a + ml-island > .b:first-child');
    expect(out).toMatch(/\.c > ml-island > \.d/);
    expect(out).toContain('.e { color: green }');
    const elsewhere = (await postcss([islandSiblings()]).process(css, { from: '/x/node_modules/lib.css' })).css;
    expect(elsewhere).toBe(css);
  });

  it('every icon renders an accessible-hidden SVG at the requested size', async () => {
    const icons = (await import('@/components/site/Icons')) as Record<string, ComponentType<{ size?: number }>>;
    const names = Object.keys(icons).filter((k) => /^[A-Z]/.test(k));
    expect(names.length).toBeGreaterThan(20);
    for (const n of names) {
      const html = renderToString(createElement(icons[n], { size: 20 }));
      expect(html, n).toMatch(/^<svg/);
      expect(html, n).toMatch(/aria-hidden="true"/);
      expect(html, n).toMatch(/width="20"/);
    }
  });
});
