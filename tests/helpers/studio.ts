// Studio configs for the codegen, share-link and template tests: the default and one with every option on.
import { INITIAL } from '@/components/studio/config';
import type { StudioConfig } from '@/components/studio/codegen';

/** Deep-cloned default config, safe to mutate per test. */
export const base = (): StudioConfig => structuredClone(INITIAL);

/** A config with every option switched on / away from its default. */
export function everything(): StudioConfig {
  const c = base();
  c.style = 'https://tiles.openfreemap.org/styles/dark';
  c.camera = { center: [11.39, 47.27], zoom: 11.5, pitch: 62, bearing: -30 };
  c.minZoom = 2;
  c.maxZoom = 18;
  for (const k of Object.keys(c.controls) as (keyof StudioConfig['controls'])[]) c.controls[k].on = true;
  c.controls.attribution.position = 'top-right';
  c.nav = { showZoom: true, showCompass: true, visualizePitch: true };
  c.geolocate = { trackUserLocation: true };
  c.scale = { unit: 'imperial' };
  c.marker = {
    on: true,
    at: [11.39, 47.27],
    color: '#e5484d',
    scale: 1.4,
    rotation: 30,
    opacity: 0.8,
    alignMap: true,
    draggable: true,
  };
  c.popup = {
    title: "It's <MapLibre>",
    text: 'Alps & "terrain"',
    openOnLoad: true,
    closeButton: false,
    closeOnClick: false,
    maxWidth: 320,
    anchor: 'top',
  };
  c.globe = true;
  c.terrain = true;
  c.sky = true;
  c.flyIn = true;
  c.logClicks = true;
  c.maxBounds = [
    [5, 44],
    [17, 50],
  ];
  c.data = { on: true, kind: 'circle', color: '#ff9f43', radius: 7, sizeBy: true };
  c.gestures = { pan: true, zoom: true, rotate: false, pitch: false, doubleClickZoom: false, keyboard: false };
  c.cooperativeGestures = true;
  c.renderWorldCopies = false;
  c.hash = true;
  return c;
}
