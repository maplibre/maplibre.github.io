'use client';

import { useEffect, useRef, useState } from 'react';
import { useMapLibre } from '@/lib/hooks';
import { STYLE, TERRAIN_SOURCE } from '@/lib/mapStyles';
import { MapFrame } from '@/components/maps/MapFrame';

/**
 * The four modes, each with its base map and its own marker colour, so a marker always stands out
 * from both the map and the chrome around it (see "Markers per mode" in the guidelines).
 */
const SURFACES = [
  { id: 'default-light', label: 'Default light', base: 'positron', relief: false, marker: '#285daa' }, // blue-500, Primary
  { id: 'default-dark', label: 'Default dark', base: 'dark', relief: false, marker: '#95befa' }, // blue-300, Accent
  // Glass needs detail behind it to show its blur: the busier Liberty style, and Dark with hillshade
  { id: 'glass-light', label: 'Glass light', base: 'liberty', relief: false, marker: '#111725' }, // navy-900, brand dark
  { id: 'glass-dark', label: 'Glass dark', base: 'dark', relief: true, marker: '#ffffff' }, // white
] as const;
type Surface = (typeof SURFACES)[number]['id'];

const MATTERHORN: [number, number] = [7.6586, 45.9763];

/** GeolocateControl's seven states: the classes GL JS puts on the button, and what the puck shows. */
const GEO_STATES = [
  { id: 'off', label: 'Off', cls: [], puck: 'none' },
  { id: 'waiting', label: 'Waiting', cls: ['maplibregl-ctrl-geolocate-waiting'], puck: 'none' },
  { id: 'tracking', label: 'Tracking', cls: ['maplibregl-ctrl-geolocate-active'], puck: 'live' },
  { id: 'paused', label: 'Paused', cls: ['maplibregl-ctrl-geolocate-background'], puck: 'live' },
  { id: 'error', label: 'Error, tracking', cls: ['maplibregl-ctrl-geolocate-active-error'], puck: 'stale' },
  { id: 'error-paused', label: 'Error, paused', cls: ['maplibregl-ctrl-geolocate-background-error'], puck: 'stale' },
  { id: 'unavailable', label: 'Unavailable', cls: [], puck: 'none', disabled: true },
] as const;
type GeoState = (typeof GEO_STATES)[number]['id'];
const GEO_CLASSES = GEO_STATES.flatMap((g) => g.cls as readonly string[]);

/** A Layers button and a drawing toolbar, as plugins add them, so every control icon is on the map. */
function extraControls() {
  const button = (cls: string, label: string, extra: Partial<HTMLButtonElement> = {}) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.title = label;
    b.setAttribute('aria-label', label);
    Object.assign(b, extra);
    return b;
  };
  const layers = document.createElement('div');
  layers.className = 'maplibregl-ctrl maplibregl-ctrl-group';
  const lb = button('ml-ctrl-layers', 'Layers');
  lb.innerHTML = '<span class="maplibregl-ctrl-icon" aria-hidden="true"></span>';
  layers.append(lb);
  const draw = document.createElement('div');
  draw.className = 'maplibregl-ctrl maplibregl-ctrl-group';
  const tools: [string, string][] = [
    ['mapbox-gl-draw_line', 'Draw a line'],
    ['mapbox-gl-draw_polygon', 'Draw a polygon'],
    ['mapbox-gl-draw_point', 'Place a point'],
  ];
  for (const [c, l] of tools) {
    const b = button(`mapbox-gl-draw_ctrl-draw-btn ${c}`, l);
    // one drawing tool at a time; pressing the active one again stops drawing
    b.addEventListener('click', () => {
      const on = !b.classList.contains('active');
      draw.querySelectorAll('.active').forEach((x) => x.classList.remove('active'));
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    b.setAttribute('aria-pressed', 'false');
    draw.append(b);
  }
  draw.append(button('mapbox-gl-draw_ctrl-draw-btn mapbox-gl-draw_trash', 'Delete selection'));
  draw.append(button('mapbox-gl-draw_ctrl-draw-btn mapbox-gl-draw_combine', 'Combine features'));
  draw.append(
    button('mapbox-gl-draw_ctrl-draw-btn mapbox-gl-draw_uncombine', 'Split features (nothing to split)', { disabled: true }),
  );
  const control = (el: HTMLElement) => ({ onAdd: () => el, onRemove: () => el.remove() });
  return { layers: control(layers), draw: control(draw) };
}
const CERVINIA: [number, number] = [7.6304, 45.9338];

/**
 * A live MapLibre GL JS map with the standard controls, a marker and a popup, styled by the design
 * system. Switch the surface to see each mode: light modes on Positron (Liberty under glass), dark
 * modes on Dark (with hillshade under glass).
 */
export function LiveMapControls() {
  const container = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [surface, setSurface] = useState<Surface>('default-light');
  const [geo, setGeo] = useState<GeoState>('tracking');
  const puckRef = useRef<HTMLDivElement | null>(null);
  const mode = SURFACES.find((s) => s.id === surface)!;

  const { map, ml, status, load } = useMapLibre(
    container,
    (lib, el) => {
      const m = new lib.Map({
        container: el,
        style: STYLE.positron,
        center: MATTERHORN,
        zoom: 11.6,
        pitch: 55,
        bearing: -30,
        maxZoom: 18,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
      m.addControl(new lib.NavigationControl({ visualizePitch: true }), 'top-right');
      m.addControl(new lib.GeolocateControl({}), 'top-right');
      m.addControl(new lib.GlobeControl(), 'top-right');
      const extra = extraControls();
      m.addControl(extra.layers, 'top-right');
      m.addControl(extra.draw, 'top-left');
      return m;
    },
    true,
    { park: true },
  );

  // Marker and popup, and the terrain control once a style has loaded.
  useEffect(() => {
    if (!map || !ml) return;
    const popup = new ml.Popup({ closeButton: false, closeOnClick: false, className: 'ml-lmc__popup' }).setHTML(
      '<strong>Matterhorn</strong><span>4,478 m · Pennine Alps</span>',
    );
    const marker = new ml.Marker({ color: '#285daa' }).setLngLat(MATTERHORN).setPopup(popup).addTo(map);
    marker.togglePopup();
    // A demo location puck in Breuil-Cervinia, drawn with GeolocateControl's own classes (accuracy circle,
    // dot) and the optional heading, so the puck can be seen without sharing a real location.
    const puckEl = document.createElement('div');
    puckEl.className = 'ml-ldemo-puck';
    puckEl.setAttribute('aria-label', 'Example location in Breuil-Cervinia, facing north-east');
    puckEl.innerHTML =
      '<span class="maplibregl-user-location-accuracy-circle" style="width:56px;height:56px"></span>' +
      '<span class="ml-puck__heading" style="--heading:40deg"></span>' +
      '<span class="maplibregl-user-location-dot"></span>';
    const puck = new ml.Marker({ element: puckEl }).setLngLat(CERVINIA).addTo(map);
    puckRef.current = puckEl;
    const terrain = new ml.TerrainControl({ source: 'lmc-dem', exaggeration: 1.3 });
    const addDem = () => {
      if (!map.getSource('lmc-dem')) map.addSource('lmc-dem', TERRAIN_SOURCE);
    };
    map.on('style.load', addDem);
    if (map.isStyleLoaded()) addDem();
    map.addControl(terrain, 'top-right');
    return () => {
      map.off('style.load', addDem);
      marker.remove();
      puck.remove();
      // The map may already be gone (parked or unmounted), and with it the control's map reference.
      try {
        if (map.hasControl(terrain)) map.removeControl(terrain);
      } catch {
        /* nothing left to remove */
      }
    };
  }, [map, ml]);

  // Each mode's base map; glass dark adds hillshade so the glass has relief to blur.
  useEffect(() => {
    if (!map) return;
    const relief = () => {
      if (!mode.relief || map.getLayer('lmc-relief')) return;
      if (!map.getSource('lmc-hs')) map.addSource('lmc-hs', TERRAIN_SOURCE);
      const firstSymbol = map.getStyle().layers?.find((l) => l.type === 'symbol')?.id;
      map.addLayer(
        {
          id: 'lmc-relief',
          type: 'hillshade',
          source: 'lmc-hs',
          paint: { 'hillshade-exaggeration': 0.6, 'hillshade-shadow-color': '#000000', 'hillshade-highlight-color': '#3a4458' },
        },
        firstSymbol,
      );
    };
    map.once('style.load', relief);
    // diff: false reloads in full, so style.load fires even when only the relief changes
    map.setStyle(STYLE[mode.base], { diff: false });
    return () => {
      map.off('style.load', relief);
    };
  }, [map, mode.base, mode.relief]);

  // The chosen geolocate state: GL JS's classes on the real button, and the puck to match.
  useEffect(() => {
    if (!map) return;
    const state = GEO_STATES.find((g) => g.id === geo)!;
    const apply = () => {
      const btn = map.getContainer().querySelector<HTMLButtonElement>('.maplibregl-ctrl-geolocate');
      if (btn) {
        btn.classList.remove(...GEO_CLASSES);
        btn.classList.add(...(state.cls as readonly string[]));
        btn.disabled = 'disabled' in state && state.disabled === true;
      }
      const puck = puckRef.current;
      if (puck) {
        puck.style.display = state.puck === 'none' ? 'none' : '';
        puck
          .querySelector('.maplibregl-user-location-dot')
          ?.classList.toggle('maplibregl-user-location-dot-stale', state.puck === 'stale');
      }
    };
    apply();
    // GeolocateControl checks support asynchronously and may reset the button: apply again once settled
    map.once('idle', apply);
    const t = window.setTimeout(apply, 1500);
    return () => {
      map.off('idle', apply);
      window.clearTimeout(t);
    };
  }, [map, geo]);

  // Each mode has its own marker colour.
  useEffect(() => {
    if (!map) return;
    const svg = map.getContainer().querySelector<SVGSVGElement>('.maplibregl-marker svg');
    svg?.querySelector('path')?.setAttribute('fill', mode.marker);
    // The marker's centre dot (its last circle) is white; on a white marker it turns brand dark.
    const dots = svg?.querySelectorAll('circle');
    dots?.[dots.length - 1]?.setAttribute('fill', mode.marker === '#ffffff' ? '#111725' : '#ffffff');
  }, [map, mode.marker, ml]);

  return (
    <div className="ml-lmc" ref={wrap} data-map-surface={surface} data-popup-surface={surface}>
      <div className="ml-segmented" role="group" aria-label="Surface">
        {SURFACES.map((s) => (
          <button key={s.id} type="button" aria-pressed={surface === s.id} onClick={() => setSurface(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="ml-segmented ml-lmc__states" role="group" aria-label="Geolocate state">
        {GEO_STATES.map((g) => (
          <button key={g.id} type="button" aria-pressed={geo === g.id} onClick={() => setGeo(g.id)}>
            {g.label}
          </button>
        ))}
      </div>
      <MapFrame
        ref={container}
        status={status}
        load={load}
        label="Live map with MapLibre controls, a marker and a popup"
        className="ml-lmc__map"
      />
      <p className="ml-lmc__note">
        Live MapLibre GL JS: zoom, compass, geolocate, globe and terrain controls, attribution, a marker with its popup and a
        location puck (in Breuil-Cervinia, with accuracy and heading). Press globe or terrain to switch them, pick a geolocate
        state above the map, and try the drawing tools (top left) and the Layers button. Each mode has its own marker colour.
      </p>
    </div>
  );
}
