/**
 * The Studio's live GL JS preview: creates the map and keeps it in step with the config (canvas size,
 * camera sync, projection and terrain, style, controls, marker and popup, gestures, click log).
 * Plain module (no 'use client'): it is bundled with the Studio island that calls it.
 *
 * The effects run in the order they are declared here, and Studio() calls this hook at a fixed point
 * in its body, so their order relative to the Studio's other effects is part of the contract.
 * The refs and setters passed in never change identity, so listing them as effect dependencies
 * never re-runs an effect.
 */
import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { IControl, Marker } from 'maplibre-gl';
import { useMapLibre } from '@/lib/hooks';
import { INITIAL, roundTo } from './config';
import { DEMO_STYLE, TERRAIN_URL, type StudioConfig } from './codegen';

interface Options {
  /** The element the map is created in. */
  container: RefObject<HTMLDivElement | null>;
  /** The device screen around the map; the canvas follows its size. */
  screen: RefObject<HTMLDivElement | null>;
  /** The current config. */
  c: StudioConfig;
  /** Always the latest config, for handlers that outlive a render. */
  cRef: RefObject<StudioConfig>;
  /** Records a config change (an undo step). */
  setC: (next: StudioConfig | ((p: StudioConfig) => StudioConfig)) => void;
  /** Clears the start-point preset when the visitor moves the map themselves. */
  setPreset: Dispatch<SetStateAction<string | null>>;
}

/** Creates the preview map and applies the config to it; returns the map, its status and preview-only state. */
export function useStudioMap({ container, screen, c, cRef, setC, setPreset }: Options) {
  const { map, ml, status, load } = useMapLibre(
    container,
    (lib, el) => new lib.Map({ container: el, style: DEMO_STYLE, ...INITIAL.camera, attributionControl: false, maxPitch: 85 }),
  );

  // Keep the canvas sized to the device screen while frames animate between sizes.
  useEffect(() => {
    if (!map || !screen.current) return;
    const ro = new ResizeObserver(() => map.resize());
    ro.observe(screen.current);
    return () => ro.disconnect();
  }, [map, screen]);

  // The map is the source of truth for the start point: drag, zoom or tilt it and the code follows.
  useEffect(() => {
    if (!map) return;
    const sync = (e: { originalEvent?: unknown }) => {
      const ctr = map.getCenter();
      setC((p) => ({
        ...p,
        camera: {
          center: [roundTo(ctr.lng, 4), roundTo(ctr.lat, 4)],
          zoom: roundTo(map.getZoom(), 2),
          pitch: roundTo(map.getPitch(), 0),
          bearing: roundTo(map.getBearing(), 0),
        },
      }));
      if (e.originalEvent) setPreset(null);
    };
    const place = (e: { lngLat: { lng: number; lat: number } }) => {
      if (cRef.current.marker.on)
        setC((p) => ({ ...p, marker: { ...p.marker, at: [roundTo(e.lngLat.lng, 4), roundTo(e.lngLat.lat, 4)] } }));
    };
    map.on('moveend', sync);
    map.on('click', place);
    return () => {
      map.off('moveend', sync);
      map.off('click', place);
    };
  }, [map, setC, cRef, setPreset]);

  // Projection and terrain belong to the style, so re-apply them whenever a style finishes loading.
  const styleKey = `${c.globe}|${c.terrain}|${c.exaggeration}|${c.controls.terrain.on}|${c.sky}`;
  useEffect(() => {
    if (!map) return;
    const apply = () => {
      const s = cRef.current;
      map.setProjection({ type: s.globe ? 'globe' : 'mercator' });
      const need = s.terrain || s.controls.terrain.on;
      if (need && !map.getSource('terrain')) map.addSource('terrain', { type: 'raster-dem', url: TERRAIN_URL, tileSize: 256 });
      map.setTerrain(s.terrain ? { source: 'terrain', exaggeration: s.exaggeration } : null);
      if (!need && map.getSource('terrain')) map.removeSource('terrain');
      map.setSky(
        s.sky
          ? {
              'sky-color': '#0b1d3a',
              'horizon-color': '#9ec9ff',
              'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
            }
          : {},
      );
    };
    if (map.isStyleLoaded()) apply();
    map.on('style.load', apply);
    return () => {
      map.off('style.load', apply);
    };
  }, [map, styleKey, cRef]);

  const loadedStyle = useRef(DEMO_STYLE);
  const [restyling, setRestyling] = useState(false);
  useEffect(() => {
    if (!map || loadedStyle.current === c.style) return;
    loadedStyle.current = c.style;
    setRestyling(true);
    const done = () => setRestyling(false);
    map.once('style.load', done);
    map.once('error', done);
    map.setStyle(c.style);
    return () => {
      map.off('style.load', done);
      map.off('error', done);
      setRestyling(false);
    };
  }, [map, c.style]);

  // Controls, rebuilt in the generated code's order whenever their config changes.
  const ctlKey = JSON.stringify([c.controls, c.nav, c.geolocate, c.scale, c.attribution, c.exaggeration, c.order]);
  useEffect(() => {
    if (!map || !ml) return;
    const s0 = cRef.current;
    const added: IControl[] = [];
    const order = s0.order;
    for (const id of order) {
      const s = s0.controls[id];
      // Fullscreen is never shown in the preview (it doesn't work inside the page); old share links may still name it
      if (!s.on || id === 'fullscreen' || (id === 'navigation' && !s0.nav.showZoom && !s0.nav.showCompass)) continue;
      const inst: IControl =
        id === 'navigation'
          ? new ml.NavigationControl(s0.nav)
          : id === 'geolocate'
            ? new ml.GeolocateControl(s0.geolocate)
            : id === 'scale'
              ? new ml.ScaleControl(s0.scale)
              : id === 'globe'
                ? new ml.GlobeControl()
                : id === 'terrain'
                  ? new ml.TerrainControl({ source: 'terrain', exaggeration: s0.exaggeration })
                  : id === 'logo'
                    ? new ml.LogoControl()
                    : new ml.AttributionControl(s0.attribution);
      map.addControl(inst, s.position);
      added.push(inst);
    }
    return () => added.forEach((i) => map.hasControl(i) && map.removeControl(i));
  }, [map, ml, ctlKey, cRef]);

  // Marker + popup
  const mk = useRef<Marker | null>(null);
  useEffect(() => {
    mk.current?.remove();
    mk.current = null;
    const m0 = c.marker;
    if (!map || !ml || !m0.on) return;
    const m = new ml.Marker({
      color: m0.color,
      scale: m0.scale,
      rotation: m0.rotation,
      opacity: String(m0.opacity),
      rotationAlignment: m0.alignMap ? 'map' : 'auto',
      pitchAlignment: m0.alignMap ? 'map' : 'auto',
      draggable: m0.draggable,
    }).setLngLat(m0.at);
    const p0 = c.popup;
    const title = p0.title.trim();
    const text = p0.text.trim();
    if (title || text) {
      const pop = new ml.Popup({
        closeButton: p0.closeButton,
        closeOnClick: p0.closeOnClick,
        maxWidth: `${p0.maxWidth}px`,
        anchor: p0.anchor === 'auto' ? undefined : p0.anchor,
      });
      // Built with DOM nodes (not HTML strings) so typed text can never inject markup.
      const el = document.createElement('div');
      if (title) el.appendChild(Object.assign(document.createElement('strong'), { textContent: title }));
      if (text) el.appendChild(Object.assign(document.createElement('p'), { textContent: text }));
      pop.setDOMContent(el);
      m.setPopup(pop);
    }
    m.addTo(map);
    if ((title || text) && p0.openOnLoad) m.togglePopup();
    m.on('dragend', () => {
      const p = m.getLngLat();
      setC((s) => ({ ...s, marker: { ...s.marker, at: [roundTo(p.lng, 4), roundTo(p.lat, 4)] } }));
    });
    mk.current = m;
  }, [map, ml, c.marker, c.popup, setC]);

  // Gestures and other Map options
  useEffect(() => {
    if (!map) return;
    const g = c.interactive
      ? c.gestures
      : { pan: false, zoom: false, rotate: false, pitch: false, doubleClickZoom: false, keyboard: false };
    const tog = (h: { enable: () => void; disable: () => void }, on: boolean) => (on ? h.enable() : h.disable());
    tog(map.dragPan, g.pan);
    tog(map.scrollZoom, g.zoom);
    tog(map.boxZoom, g.zoom);
    tog(map.touchZoomRotate, g.zoom);
    if (g.zoom && !g.rotate) map.touchZoomRotate.disableRotation();
    else if (g.zoom) map.touchZoomRotate.enableRotation();
    tog(map.dragRotate, g.rotate);
    tog(map.touchPitch, g.pitch);
    tog(map.doubleClickZoom, g.zoom && g.doubleClickZoom);
    tog(map.keyboard, g.keyboard);
    tog(map.cooperativeGestures, c.interactive && c.cooperativeGestures);
    map.setRenderWorldCopies(c.renderWorldCopies);
    map.setMinZoom(c.minZoom);
    map.setMaxZoom(c.maxZoom);
    map.setMaxBounds(c.maxBounds ?? null);
  }, [map, c.interactive, c.gestures, c.cooperativeGestures, c.renderWorldCopies, c.minZoom, c.maxZoom, c.maxBounds]);

  // Click logging: shown as a small toast on the stage (the generated code logs to the console).
  const [clickLog, setClickLog] = useState('');
  useEffect(() => {
    if (!map || !c.logClicks) return;
    let t = 0;
    const onClick = (e: { lngLat: { lng: number; lat: number } }) => {
      setClickLog(`Clicked at [${roundTo(e.lngLat.lng, 5)}, ${roundTo(e.lngLat.lat, 5)}]`);
      window.clearTimeout(t);
      t = window.setTimeout(() => setClickLog(''), 2600);
    };
    map.on('click', onClick);
    return () => {
      map.off('click', onClick);
      window.clearTimeout(t);
      setClickLog('');
    };
  }, [map, c.logClicks]);

  return { map, status, load, restyling, clickLog };
}
