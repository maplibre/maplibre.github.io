'use client';

/**
 * One layer group of the exploded map (style, terrain, buildings, controls...) on a small live map of its own,
 * built from the same captured style as the 3D scene (./capture).
 */
import { useRef } from 'react';
import type { StyleSpecification } from 'maplibre-gl';
import { useMapLibre } from '@/lib/hooks';
import { STYLE } from '@/lib/mapStyles';
import { SCENE_VIEW, type MapLayerId } from '@/content/layers';
import { MapFrame } from '@/components/maps/MapFrame';
import { captureStyle, visibleFor } from './capture';

const DARK_BG = { id: 'demo-bg', type: 'background' as const, paint: { 'background-color': '#0e1219' } };

function demoStyle(style: StyleSpecification, id: MapLayerId): StyleSpecification {
  const full = captureStyle(style);
  if (id === 'controls') {
    return { ...style, layers: style.layers };
  }
  if (id === 'buildings') {
    const keep = style.layers.filter((l) => l.id === 'background' || l.id === 'water' || l.id === 'building-3d');
    return { ...style, layers: keep };
  }
  if (id === 'terrain') {
    return {
      ...full,
      layers: full.layers.filter((l) => l.id === 'cap-terrain-bg' || l.id === 'cap-hillshade'),
      terrain: { source: 'cap-dem', exaggeration: 2.5 },
    };
  }
  const layers = full.layers.filter((l) => visibleFor(id, l) && l.id !== 'cap-terrain-bg');
  return { ...full, layers: id === 'style' ? layers : [DARK_BG, ...layers] };
}

const PITCH: Partial<Record<MapLayerId, number>> = { terrain: 66, buildings: 60, controls: 45 };

/** A small, fully interactive MapLibre map that renders only the selected layer group. */
export function LayerDemo({ id }: { id: MapLayerId }) {
  const ref = useRef<HTMLDivElement>(null);
  const { status, load } = useMapLibre(ref, (ml, el) => {
    const map = new ml.Map({
      container: el,
      style: STYLE.liberty,
      center: SCENE_VIEW.center,
      zoom: id === 'terrain' ? 13.6 : 14.8,
      pitch: PITCH[id] ?? 0,
      bearing: id === 'terrain' ? -30 : id === 'buildings' ? 28 : 0,
      maxPitch: 80,
      cooperativeGestures: true,
      attributionControl: { compact: true },
      transformStyle: (_p, s) => demoStyle(s, id),
    });
    if (id === 'controls') {
      map.addControl(new ml.NavigationControl({ visualizePitch: true }), 'top-right');
      map.addControl(new ml.ScaleControl(), 'bottom-left');
      const popup = new ml.Popup({ closeButton: true, maxWidth: '220px' });
      map.on('click', (e) => {
        const f = map.queryRenderedFeatures(e.point).find((x) => x.properties?.name);
        const el2 = document.createElement('div');
        el2.textContent = f ? String(f.properties.name) : `${e.lngLat.lat.toFixed(4)}, ${e.lngLat.lng.toFixed(4)}`;
        popup.setLngLat(e.lngLat).setDOMContent(el2).addTo(map);
      });
      new ml.Marker({ color: '#285daa' }).setLngLat([-122.4058, 37.8024]).addTo(map);
    }
    return map;
  });
  return (
    <MapFrame
      ref={ref}
      status={status}
      load={load}
      className="ml-xpanel__demo"
      label="Interactive demo of the selected map layer"
    />
  );
}
