// @vitest-environment jsdom
// Every page mounted in a browser-like DOM (jsdom, fake MapLibre, offline fetch) and used the way a
// visitor would: every button and tab clicked, tabs walked with the arrow keys, menu triggers
// hovered, inputs typed into, selects and sliders changed, the page scrolled, resized and wheeled,
// Esc pressed. Effects and handlers run for real. A page passes if nothing throws, React reports no
// error, and the page is still whole afterwards (its <main>, menu and footer still there).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, type ComponentType } from 'react';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { PageRoot } from '@/views/RootBody';

const VIEWS = path.resolve(__dirname, '../src/views');
const pageFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? pageFiles(p) : n === 'Page.tsx' ? [p] : [];
  });
const routeOf = (file: string, params: Record<string, string> = {}) => {
  const parts = path
    .relative(VIEWS, path.dirname(file))
    .split(path.sep)
    .filter(Boolean)
    .map((s) => s.replace(/^\[(.+)\]$/, (_, k) => params[k] ?? k));
  if (parts[0] === 'not-found') return '/404.html';
  return `/${parts.join('/')}${parts.length ? '/' : ''}`;
};

const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));

/** Uses every control on the page once. */
export async function useEverything(root: HTMLElement) {
  // Hover the menu triggers and anything with hover behaviour
  for (const el of root.querySelectorAll<HTMLElement>('.ml-nav__trigger, [data-trigger], li')) {
    fireEvent.mouseEnter(el);
    fireEvent.pointerEnter(el);
  }
  await wait(5);
  // Tabs: click each, then walk with the arrow keys and Home/End
  for (const tab of root.querySelectorAll<HTMLElement>('[role="tab"]')) {
    fireEvent.click(tab);
    for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) fireEvent.keyDown(tab, { key });
  }
  await wait(5);
  // Inputs, selects, sliders, checkboxes
  for (const input of root.querySelectorAll<HTMLInputElement>('input')) {
    if (input.type === 'checkbox' || input.type === 'radio') fireEvent.click(input);
    else if (input.type === 'range') fireEvent.change(input, { target: { value: input.max || '1' } });
    else if (input.type === 'date') fireEvent.change(input, { target: { value: '2017-03-01' } });
    else if (input.type === 'color') fireEvent.input(input, { target: { value: '#336699' } });
    else {
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: 'map' } });
      fireEvent.input(input, { target: { value: 'map' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });
    }
  }
  for (const sel of root.querySelectorAll<HTMLSelectElement>('select')) {
    const opt = sel.options[sel.options.length - 1];
    if (opt) fireEvent.change(sel, { target: { value: opt.value } });
  }
  for (const ta of root.querySelectorAll<HTMLTextAreaElement>('textarea'))
    fireEvent.change(ta, { target: { value: '{"version": 8, "sources": {}, "layers": []}' } });
  await wait(5);
  // Every button once (twice for toggles), then Esc to close whatever opened
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
  for (const b of buttons) {
    if (!b.isConnected) continue;
    fireEvent.click(b);
    if (b.getAttribute('aria-expanded') === 'true' || b.getAttribute('aria-pressed') === 'true') fireEvent.click(b);
  }
  await wait(5);
  for (const d of root.querySelectorAll<HTMLDetailsElement>('details')) {
    d.open = !d.open;
    d.dispatchEvent(new Event('toggle'));
  }
  fireEvent.keyDown(document, { key: 'Escape' });
  fireEvent.keyDown(window, { key: 'Escape' });
  fireEvent.keyDown(document, { key: 'k', metaKey: true });
  fireEvent.keyDown(document, { key: '/', target: document.body });
  // Scroll, wheel, resize, touch
  window.dispatchEvent(new Event('scroll'));
  // (a real wheel event always targets an element under the pointer)
  const under = root.querySelector('main section') ?? document.body;
  fireEvent.wheel(under, { deltaY: 120 });
  fireEvent.wheel(under, { deltaY: -120 });
  fireEvent.wheel(under, { deltaX: 80, deltaY: 1 });
  fireEvent.wheel(under, { deltaY: 120, ctrlKey: true });
  window.dispatchEvent(new Event('resize'));
  fireEvent.touchStart(window);
  fireEvent.touchEnd(window);
  fireEvent.pointerDown(root);
  fireEvent.focusIn(root);
  await wait(20);
}

describe('every page works when used', () => {
  const errors: string[] = [];
  const onError = (e: ErrorEvent) => errors.push(`${e.message} ${(e.error?.stack ?? '').split('\n').slice(1, 4).join(' | ')}`);
  afterEach(() => {
    cleanup();
    window.removeEventListener('error', onError);
    errors.length = 0;
    vi.restoreAllMocks();
  });

  for (const file of pageFiles(VIEWS)) {
    const name = path.relative(VIEWS, file);
    it(
      name,
      async () => {
        window.addEventListener('error', onError);
        const reactErrors: string[] = [];
        const spy = vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => {
          const m = a.map(String).join(' ');
          // jsdom noise, and React's note about the inline <script> tags: those run only because this
          // test renders the whole page on the client (the site renders it on the server)
          if (/Not implemented|act\(|Could not parse CSS|Encountered a script tag/.test(m)) return;
          reactErrors.push(m.slice(0, 300));
        });
        const mod = (await import(file)) as {
          default: ComponentType<{ params?: Record<string, string> }>;
          generateStaticParams?: () => Record<string, string>[];
        };
        const params = mod.generateStaticParams?.()[0] ?? {};
        const route = routeOf(file, params);
        window.history.replaceState(null, '', route);
        const { container } = render(createElement(PageRoot, { pathname: route, view: mod.default, props: { params } }));
        await wait(30);
        await useEverything(container);
        await wait(30);
        spy.mockRestore();
        expect(errors, `${route}: uncaught errors`).toEqual([]);
        expect(reactErrors, `${route}: errors reported`).toEqual([]);
        expect(container.querySelector('main'), route).not.toBeNull();
        expect(container.querySelector('.ml-nav'), route).not.toBeNull();
        expect(container.querySelector('.ml-footer'), route).not.toBeNull();
      },
      60000,
    );
  }
});
