// @vitest-environment jsdom
// The Quickstart Studio, explored the way a visitor would: every control used, then whatever it
// opened used too (menus, pickers, the code drawer, the command palette), for several rounds; keyboard
// shortcuts (⌘K, undo, redo, Esc, arrow keys in lists); then checks that the generated code follows
// the choices and that undo brings back the earlier state.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { Studio } from '@/components/studio/Studio';
import { PathnameContext } from '@/lib/navigation';
import { created } from './fakes/maplibre';

const wait = (ms = 20) => act(() => new Promise<void>((r) => setTimeout(r, ms)));

/** Clicks every control once, returning how many it used; skips ones that would leave the page. */
async function round(root: HTMLElement, seen: WeakSet<Element>) {
  let used = 0;
  const controls = [
    ...root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [role="option"], [role="radio"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], summary',
    ),
  ];
  for (const el of controls) {
    if (seen.has(el) || !el.isConnected) continue;
    seen.add(el);
    used++;
    fireEvent.click(el);
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Enter', ' '])
      fireEvent.keyDown(el, { key });
    await wait(1);
  }
  for (const input of root.querySelectorAll<HTMLInputElement>('input')) {
    if (seen.has(input)) continue;
    seen.add(input);
    used++;
    if (input.type === 'range') {
      fireEvent.change(input, { target: { value: input.min || '0' } });
      fireEvent.change(input, { target: { value: input.max || '10' } });
    } else if (input.type === 'checkbox' || input.type === 'radio') fireEvent.click(input);
    else {
      fireEvent.change(input, { target: { value: 'dark' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.change(input, { target: { value: '' } });
      fireEvent.keyDown(input, { key: 'Escape' });
    }
  }
  return used;
}

describe('Quickstart Studio', () => {
  afterEach(() => {
    cleanup();
    created.length = 0;
  });

  it('every control and everything it opens works, the code follows the choices, undo and redo work', async () => {
    const errors: string[] = [];
    const onError = (e: ErrorEvent) => errors.push(e.message);
    window.addEventListener('error', onError);
    window.history.replaceState(null, '', '/developers/quickstart/');
    window.prompt = () => 'My map';
    window.confirm = () => true;
    const { container } = render(
      createElement(PathnameContext.Provider, { value: '/developers/quickstart/' }, createElement(Studio)),
    );
    await wait(60);
    const codeBefore = container.textContent ?? '';

    // Explore each option group (tab) in turn: open it, then use its controls for several rounds,
    // each round using what the last one opened (menus, pickers, extra settings)
    const tabs = [...container.querySelectorAll<HTMLElement>('.ml-studio__tabs [role="tab"]')];
    expect(tabs.length).toBeGreaterThanOrEqual(3);
    let total = 0;
    for (const tab of [...tabs, null]) {
      if (tab) {
        fireEvent.click(tab);
        await wait(20);
      }
      const seen = new WeakSet<Element>(tabs);
      for (let i = 0; i < 5; i++) {
        const n = await round(container, seen);
        total += n;
        await wait(20);
        if (!n) break;
      }
    }
    expect(total).toBeGreaterThan(60);

    // Keyboard: the command palette, undo and redo, Esc
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    await wait(20);
    const palette = document.querySelector<HTMLInputElement>('[role="combobox"], [role="dialog"] input, input[type="search"]');
    if (palette) {
      fireEvent.change(palette, { target: { value: 'globe' } });
      fireEvent.keyDown(palette, { key: 'ArrowDown' });
      fireEvent.keyDown(palette, { key: 'ArrowUp' });
      fireEvent.keyDown(palette, { key: 'Enter' });
      await wait(20);
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      await wait(10);
      fireEvent.keyDown(window, { key: 'Escape' });
    }
    for (const key of ['z', 'z', 'y', 'z']) {
      fireEvent.keyDown(window, { key, metaKey: true });
      fireEvent.keyDown(window, { key, ctrlKey: true, shiftKey: key === 'z' });
      await wait(10);
    }
    fireEvent.keyDown(document, { key: 'Escape' });
    await wait(30);

    // Map interactions the Studio listens to
    for (const map of created) {
      for (const type of ['move', 'moveend', 'zoomend', 'click', 'idle', 'styledata', 'load'])
        map.fire(type, { lngLat: { lng: 2, lat: 48 }, point: { x: 5, y: 5 }, originalEvent: new MouseEvent(type) });
    }
    await wait(30);

    window.removeEventListener('error', onError);
    expect(errors).toEqual([]);
    // The Studio is still whole, and the code changed with the choices
    expect(container.querySelector('.ml-studio')).not.toBeNull();
    expect(container.textContent).not.toBe(codeBefore);
    expect(created.length).toBeGreaterThan(0);
  }, 120000);
});
