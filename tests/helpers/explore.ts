// Uses a rendered UI the way a curious visitor would, for several rounds: every control clicked and
// keyed, every input typed into and every slider moved, each round reaching what the last one opened.
// Map events are fired on every fake map between rounds, so map-driven handlers run too.
import { act, fireEvent } from '@testing-library/react';
import { created } from '../fakes/maplibre';

export const wait = (ms = 20) => act(() => new Promise<void>((r) => setTimeout(r, ms)));

const CONTROLS =
  'button:not([disabled]), [role="option"], [role="radio"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], [role="slider"], summary, [tabindex="0"]';

export function fireMapEvents() {
  const feature = {
    type: 'Feature',
    id: 1,
    properties: { mag: 4.5, name: 'x', cluster: true, cluster_id: 1, point_count: 4, title: 't', time: 1 },
    geometry: { type: 'Point', coordinates: [1, 1] },
    layer: { id: 'l' },
    source: 's',
  };
  for (const map of created)
    for (const type of [
      'load',
      'style.load',
      'styledata',
      'idle',
      'move',
      'moveend',
      'zoom',
      'zoomend',
      'rotate',
      'pitch',
      'data',
      'sourcedata',
      'render',
      'click',
      'mousemove',
      'mouseenter',
      'mouseleave',
      'mousedown',
      'mouseup',
      'touchstart',
      'contextmenu',
      'dragstart',
      'drag',
      'dragend',
      'error',
    ])
      map.fire(type, {
        lngLat: { lng: 1, lat: 1, wrap: () => ({ lng: 1, lat: 1 }), toArray: () => [1, 1] },
        point: { x: 10, y: 10 },
        features: [feature],
        originalEvent: new MouseEvent('click'),
        sourceId: 's',
        isSourceLoaded: true,
        error: { message: 'test: tile 404', status: 404 },
      });
}

export async function explore(root: HTMLElement, rounds = 4) {
  const seen = new WeakSet<Element>();
  let total = 0;
  for (let r = 0; r < rounds; r++) {
    let used = 0;
    for (const el of [...root.querySelectorAll<HTMLElement>(CONTROLS)]) {
      if (seen.has(el) || !el.isConnected) continue;
      seen.add(el);
      used++;
      fireEvent.pointerEnter(el);
      fireEvent.mouseEnter(el);
      fireEvent.focus(el);
      fireEvent.click(el);
      for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '])
        fireEvent.keyDown(el, { key });
      fireEvent.mouseLeave(el);
      fireEvent.blur(el);
    }
    for (const input of [
      ...root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea'),
    ]) {
      if (seen.has(input)) continue;
      seen.add(input);
      used++;
      if (input instanceof HTMLSelectElement) {
        for (const o of [...input.options]) fireEvent.change(input, { target: { value: o.value } });
      } else if (input.type === 'range') {
        const range = input as HTMLInputElement;
        for (const v of [range.min || '0', range.max || '10']) fireEvent.change(range, { target: { value: v } });
      } else if (input.type === 'checkbox' || input.type === 'radio') fireEvent.click(input);
      else if (input.type === 'date') fireEvent.change(input, { target: { value: '2017-03-01' } });
      else {
        fireEvent.change(input, {
          target: { value: input instanceof HTMLTextAreaElement ? '{"version":8,"sources":{},"layers":[]}' : 'map' },
        });
        fireEvent.keyDown(input, { key: 'Enter' });
        fireEvent.change(input, { target: { value: input instanceof HTMLTextAreaElement ? 'not json' : '' } });
      }
    }
    fireMapEvents();
    await wait(30);
    total += used;
    if (!used) break;
  }
  return total;
}
