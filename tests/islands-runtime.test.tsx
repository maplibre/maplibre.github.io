// @vitest-environment jsdom
// The island runtime end to end: the build plugin turns a 'use client' module's components into
// islands (server build only), the server Boundary renders an island with its props, shared values
// and useId prefix, and the browser hydrator wakes each island at the right moment: at once when it
// is on screen or renders nothing, when focused or pressed, and when the page is idle after load.
import { afterAll, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement, useState } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { islands } from '@/lib/islands/plugin';
import { islandWrap, registry } from '@/lib/islands/wrap';
import { IslandPage } from '@/lib/islands/server';
import { IslandProviders, useSharedValues } from '@/lib/islands/shared';
import { PathnameContext } from '@/lib/navigation';

const ROOT = path.resolve(__dirname, '..');

describe('the build plugin', () => {
  const p = islands() as unknown as {
    configResolved(c: { root: string }): void;
    resolveId(id: string): string | undefined;
    load(id: string): string | undefined;
    transform(code: string, id: string, o?: { ssr?: boolean }): { code: string } | undefined;
  };
  p.configResolved({ root: ROOT });

  it('lists every client module behind a virtual module, as lazy imports', () => {
    const id = p.resolveId('virtual:ml-islands');
    expect(id).toBe('\0virtual:ml-islands');
    expect(p.resolveId('react')).toBeUndefined();
    const code = p.load(id!)!;
    expect(code).toMatch(/^export const islands = \{/);
    expect(code).toContain('"src/components/site/Nav.tsx": () => import("/src/components/site/Nav.tsx")');
    expect(p.load('something-else')).toBeUndefined();
  });

  it('wraps exported components of client modules in the server build only', () => {
    const file = path.join(ROOT, 'src/components/site/Nav.tsx');
    const code = readFileSync(file, 'utf8');
    expect(p.transform(code, file, { ssr: false })).toBeUndefined();
    const out = p.transform(code, file, { ssr: true })!.code;
    expect(out).toMatch(/^import \{ islandWrap as __mlIsland \} from '\/src\/lib\/islands\/wrap';/);
    expect(out).toMatch(/export const Nav = __mlIsland\("src\/components\/site\/Nav\.tsx#Nav", Nav\$ml as never\);/);
    expect(out).toMatch(/function Nav\$ml/);
  });

  it('wraps const components too, and leaves context providers in place', () => {
    const file = path.join(ROOT, 'src/components/footnotes/FootnoteRef.tsx');
    const out = p.transform(readFileSync(file, 'utf8'), file, { ssr: true })!.code;
    expect(out).toMatch(/export const FootnoteScope = FootnoteScope\$ml;/);
  });

  it('lists the client modules that start a map or 3D scene, so idle hydration can skip them', () => {
    const code = p.load('\0virtual:ml-islands')!;
    const heavy = JSON.parse(/^export const heavy = new Set\((\[.*\])\);$/m.exec(code)![1]) as string[];
    // Map and 3D islands, directly or through a component they render
    for (const f of [
      'src/components/sections/Hero.tsx',
      'src/components/maps/LiveMap.tsx',
      'src/components/exploded/ExplodedSection.tsx',
      'src/components/demos/gallery/Gallery.tsx',
      'src/components/content/CommunityMap.tsx',
    ])
      expect(heavy).toContain(f);
    // Light islands that only use the shared hooks module (useInView, useGitHub) or import map types
    for (const f of [
      'src/components/sections/Community.tsx',
      'src/components/site/Nav.tsx',
      'src/components/ui/RepoLine.tsx',
      'src/components/site/TileCache.tsx',
    ])
      expect(heavy).not.toContain(f);
  });

  it('ignores server modules and client modules without components', () => {
    const server = path.join(ROOT, 'src/lib/seo.ts');
    expect(p.transform(readFileSync(server, 'utf8'), server, { ssr: true })).toBeUndefined();
    const client = path.join(ROOT, 'src/components/site/Nav.tsx');
    expect(p.transform(`'use client';\nexport const x = 1;\n`, client, { ssr: true })).toBeUndefined();
  });
});

function Counter({ label, start = 0 }: { label: string; start?: number }) {
  const [n, setN] = useState(start);
  const shared = useSharedValues();
  return (
    <button type="button" data-path={String(shared.pathname)} onClick={() => setN(n + 1)}>
      {label} {n}
    </button>
  );
}
const Island = islandWrap('tests/Counter.tsx#Counter', Counter as never);

describe('the server boundary', () => {
  it('renders an island with its props, the shared values and a per-island useId prefix', () => {
    const html = renderToString(
      createElement(
        IslandPage,
        null,
        createElement(
          PathnameContext.Provider,
          { value: '/about/' },
          createElement('div', null, createElement(Island, { label: 'A', start: 2 }), createElement(Island, { label: 'B' })),
        ),
      ),
    );
    const islandsOut = [
      ...html.matchAll(/<ml-island data-id="([^"]+)" data-props="([^"]+)" data-shared="([^"]+)" data-prefix="([^"]+)">/g),
    ];
    expect(islandsOut).toHaveLength(2);
    expect(islandsOut[0][1]).toBe('tests/Counter.tsx#Counter');
    expect(islandsOut[0][4]).toBe('i0-');
    expect(islandsOut[1][4]).toBe('i1-');
    // props travel in the serializer's format (plain objects tagged $o)
    expect(JSON.parse(islandsOut[0][2].replace(/&quot;/g, '"'))).toEqual({ $o: { label: 'A', start: 2 } });
    expect(JSON.parse(islandsOut[0][3].replace(/&quot;/g, '"')).pathname).toBe('/about/');
    // its HTML is rendered inside, with the shared value
    expect(html.replace(/<!-- -->/g, '')).toMatch(/data-path="\/about\/"[^>]*>A 2<\/button>/);
    expect(registry.get('tests/Counter.tsx#Counter')).toBe(Counter);
  });

  it('renders client components directly inside an island (no nested islands)', () => {
    const html = renderToString(
      <IslandProviders values={{ pathname: '/x/' }}>{createElement(Island, { label: 'C' })}</IslandProviders>,
    );
    expect(html).not.toContain('<ml-island');
    expect(html.replace(/<!-- -->/g, '')).toMatch(/>C 0</);
  });

  it('refuses client components it does not know', () => {
    const Unknown = () => null;
    const Parent = islandWrap('tests/Parent.tsx#Parent', (({ child }: { child: unknown }) => child) as never);
    registry.delete('tests/Child.tsx#Child');
    const Child = Object.assign(() => null, { __islandId: 'tests/Child.tsx#Child' });
    expect(() =>
      renderToString(createElement(IslandPage, null, createElement(Parent, { child: createElement(Child as never) }))),
    ).toThrow(/unknown client component/);
    void Unknown;
  });
});

import { heavy as heavyModules, islands as clientModules } from './fakes/virtual-islands';
let lightLoads = 0;
clientModules['tests/Counter.tsx'] = async () => {
  lightLoads++;
  return { Counter: Counter as never };
};
// A heavy module whose chunk fails to load (offline, or removed by a redeploy)
const BrokenIsland = islandWrap('tests/Broken.tsx#Counter', Counter as never);
let brokenLoads = 0;
clientModules['tests/Broken.tsx'] = async () => {
  brokenLoads++;
  throw new Error('chunk failed');
};
// The same component, registered as a module that starts a map or 3D scene
const HeavyIsland = islandWrap('tests/Heavy.tsx#Counter', Counter as never);
let heavyLoads = 0;
clientModules['tests/Heavy.tsx'] = async () => {
  heavyLoads++;
  return { Counter: Counter as never };
};
heavyModules.add('tests/Heavy.tsx');
heavyModules.add('tests/Broken.tsx');

describe('the browser hydrator', () => {
  const server = (label: string, I = Island) =>
    renderToString(
      createElement(IslandPage, null, createElement(PathnameContext.Provider, { value: '/p/' }, createElement(I, { label }))),
    );
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  afterAll(() => {
    document.body.innerHTML = '';
  });

  it('hydrates islands on screen at once, others on focus or press, and the light rest when idle after load', async () => {
    // One island on screen, two far below (their buttons report a box far down the page), and a far
    // heavy one (a map or 3D scene)
    document.body.innerHTML = `<div id="a">${server('near')}</div><div id="b">${server('far')}</div><div id="c">${server('late')}</div><div id="d">${server('map', HeavyIsland)}</div><div id="e">${server('scene', HeavyIsland)}</div><div id="f">${server('broken', BrokenIsland)}</div>`;
    const far = (id: string) => {
      const btn = document.querySelector<HTMLElement>(`#${id} button`)!;
      btn.getBoundingClientRect = () =>
        ({ top: 5000, bottom: 5040, height: 40, width: 100, left: 0, right: 100, x: 0, y: 5000, toJSON() {} }) as DOMRect;
      return btn;
    };
    const near = document.querySelector<HTMLElement>('#a button')!;
    near.getBoundingClientRect = () =>
      ({ top: 10, bottom: 50, height: 40, width: 100, left: 0, right: 100, x: 0, y: 10, toJSON() {} }) as DOMRect;
    const b = far('b');
    const c = far('c');
    const d = far('d');
    const e = far('e');
    const f = far('f');
    // The hydrator watches far islands; this observer reports nothing until asked
    const observed: Element[] = [];
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
      observe(el: Element) {
        observed.push(el);
      }
      unobserve() {}
      disconnect() {}
    };
    await import('@/lib/islands/client');
    await wait(50);
    // On screen: hydrated (a click counts)
    near.click();
    await wait(10);
    expect(document.querySelector('#a button')!.textContent).toBe('near 1');
    // Far away: still static HTML, being watched
    expect(observed).toContain(b);
    expect(document.querySelector('#b button')!.textContent).toBe('far 0');
    // A press wakes it
    b.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await wait(50);
    document.querySelector<HTMLElement>('#b button')!.click();
    await wait(10);
    expect(document.querySelector('#b button')!.textContent).toBe('far 1');
    // The last one hydrates once the page has loaded and gone idle (3 s after load)
    expect(lightLoads).toBe(2);
    window.dispatchEvent(new Event('load'));
    await wait(3300);
    // Loaded by the idle pass itself, before any click on it (a click would also wake it)
    expect(lightLoads).toBe(3);
    document.querySelector<HTMLElement>('#c button')!.click();
    await wait(10);
    expect(c.isConnected ? document.querySelector('#c button')!.textContent : '').toBe('late 1');
    // The heavy ones are still static HTML after idle: idle hydration never fetches a map or 3D scene
    expect(observed).toContain(d);
    expect(observed).toContain(e);
    expect(heavyLoads).toBe(0);
    // Reaching one by keyboard (focus) wakes it, and it then works
    e.focus();
    e.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await wait(50);
    expect(heavyLoads).toBe(1);
    document.querySelector<HTMLElement>('#e button')!.click();
    await wait(10);
    expect(document.querySelector('#e button')!.textContent).toBe('scene 1');
    // A bare click with no focus or press first (screen reader, voice control) wakes it too, and the
    // press is not lost: it is repeated once the island has hydrated
    d.click();
    await wait(100);
    expect(heavyLoads).toBe(2);
    expect(document.querySelector('#d button')!.textContent).toBe('map 1');
    // Once hydrated, a click is React's alone: counted once, never repeated
    document.querySelector<HTMLElement>('#d button')!.click();
    await wait(50);
    expect(document.querySelector('#d button')!.textContent).toBe('map 2');
    // A click on an island whose chunk fails to load is tried once and never repeated in a loop
    expect(brokenLoads).toBe(0);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    let clicks = 0;
    f.addEventListener('click', () => clicks++);
    f.click();
    await wait(150);
    expect(brokenLoads).toBe(1);
    expect(clicks).toBe(1);
    expect(errors).toHaveBeenCalledTimes(1);
    errors.mockRestore();
  }, 10000);
});
