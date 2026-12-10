import type { Map as MlMap } from 'maplibre-gl';
import { MUNICH_ROUTE } from '@/content/munich-route';

/**
 * The platform previews' map helpers: the area it may move in and the in-car night look (a dark, quiet map so the route and the next turn stand out).
 */

/** The box around the route the map may move in (about 1.5 km across), so it never wanders off. */
export function routeBounds(pad = 0.01): [[number, number], [number, number]] {
  const xs = MUNICH_ROUTE.map((c) => c[0]);
  const ys = MUNICH_ROUTE.map((c) => c[1]);
  return [
    [Math.min(...xs) - pad, Math.min(...ys) - pad * 0.7],
    [Math.max(...xs) + pad, Math.max(...ys) + pad * 0.7],
  ];
}

// The night look: near-black ground, dark grey roads with lighter major roads, dim buildings, muted
// labels, deep blue-grey water. Colours are the map's own data colours, not page chrome.
const NIGHT = {
  ground: '#0d0f12',
  area: '#14171b',
  park: '#122019',
  water: '#16222e',
  road: '#30353d',
  major: '#454b55',
  building: '#23272d',
  label: '#a9afb8',
  halo: '#0d0f12',
};

type Paint = Parameters<MlMap['setPaintProperty']>[1];
type Value = Parameters<MlMap['setPaintProperty']>[2];
type Saved = [layer: string, prop: Paint, value: Value][];

/** Turns the night look on (returns what it changed, to undo) or, given that, back off. */
export function nightLook(map: MlMap, undo?: Saved): Saved | undefined {
  if (undo) {
    for (const [id, prop, v] of undo) if (map.getLayer(id)) map.setPaintProperty(id, prop, v);
    return undefined;
  }
  const saved: Saved = [];
  const set = (id: string, prop: Paint, v: Value) => {
    saved.push([id, prop, map.getPaintProperty(id, prop) as Value]);
    map.setPaintProperty(id, prop, v);
  };
  for (const l of map.getStyle()?.layers ?? []) {
    if (l.id.startsWith('plat-route')) continue;
    const sl = (l as { 'source-layer'?: string })['source-layer'] ?? '';
    if (l.type === 'background') set(l.id, 'background-color', NIGHT.ground);
    else if (l.type === 'fill')
      set(
        l.id,
        'fill-color',
        sl === 'water'
          ? NIGHT.water
          : sl === 'park' || /grass|wood|forest|park/.test(l.id)
            ? NIGHT.park
            : sl === 'building'
              ? NIGHT.building
              : NIGHT.area,
      );
    else if (l.type === 'fill-extrusion') {
      set(l.id, 'fill-extrusion-color', NIGHT.building);
      set(l.id, 'fill-extrusion-opacity', 0.92);
    } else if (l.type === 'line')
      set(
        l.id,
        'line-color',
        sl === 'waterway' ? NIGHT.water : /motorway|trunk|primary|secondary/.test(l.id) ? NIGHT.major : NIGHT.road,
      );
    else if (l.type === 'symbol') {
      if (map.getLayoutProperty(l.id, 'text-field') != null) {
        set(l.id, 'text-color', NIGHT.label);
        set(l.id, 'text-halo-color', NIGHT.halo);
      }
      if (map.getLayoutProperty(l.id, 'icon-image') != null) set(l.id, 'icon-opacity', 0.7);
    }
  }
  return saved;
}
