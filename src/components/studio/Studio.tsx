'use client';

/*
 * Quickstart Studio. One config drives the live GL JS preview, the device frame around it, and the
 * generated code for six targets: GL JS as HTML or React, MapLibre Native for iOS and Android,
 * React Native and Flutter. Options a native SDK lacks are tagged "Web" and, while a native target
 * is selected, left out of the preview too.
 *
 * Studio() holds the config, the UI state and the handlers. Plain modules beside it (no 'use client';
 * they are bundled into this island) hold the rest: useStudioMap (the live map, plus its restyling
 * and click-log state), useStudioShare (?studio= links and the "Link copied" state), useUrlHash (the
 * browser frame's hash), and the two halves StudioPanel (option tabs) and StudioStage (toolbar and
 * device preview), which receive one StudioState object (studioState.ts).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useInView } from '@/lib/hooks';
import { Chevron, Close, Copy } from '@/components/site/Icons';
import { StudioCode } from './StudioCode';
import { CommandPalette, type PaletteItem } from './CommandPalette';
import { TEMPLATES } from './templates';
import { useHistory } from './useHistory';
import { track } from '@/lib/analytics';
import { INITIAL, LANG_META, STYLES, TABS, TAB_KEYS, frameOf, roundTo, type Form, type Platform, type Tab } from './config';
import { DEVICES } from './devices';
import {
  DEMO_STYLE,
  TARGETS,
  citiesGeoJSON,
  dataPaint,
  generate,
  omitted,
  notGenerated,
  type Camera,
  type ControlId,
  type StudioConfig,
  type Target,
} from './codegen';
import { useDismiss } from './studioHooks';
import { useStudioMap } from './useStudioMap';
import { useStudioShare } from './useStudioShare';
import { useUrlHash } from './useUrlHash';
import { StudioPanel } from './StudioPanel';
import { StudioStage } from './StudioStage';
import type { StudioState } from './studioState';

/* ---------- Studio ---------- */

export function Studio() {
  const history = useHistory<StudioConfig>(INITIAL);
  const c = history.value;
  const setC = history.set;
  const [palette, setPalette] = useState(false);
  const [tplMenu, setTplMenu] = useState(false);
  const [moreMenu, setMoreMenu] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  // Phones: "Get code" floats at the bottom of the window only while the Studio covers that band
  const rootRef = useRef<HTMLDivElement>(null);
  const atBottom = useInView(rootRef, { rootMargin: '-88% 0px 0px 0px' });
  const tplRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>('init');
  const [langMenu, setLangMenu] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<Platform>('browser');
  const [form, setForm] = useState<Form>('phone');
  const [landscape, setLandscape] = useState(false);
  const frame = frameOf(device, form);
  const pickForm = (f: Form) => {
    setForm(f);
    setLandscape(f === 'tablet'); // tablets default to landscape, phones to portrait
  };
  const [target, setTarget] = useState<Target>('html');
  const [preset, setPreset] = useState<string | null>('World');
  const [open, setOpen] = useState<ControlId | null>(null);
  const [dragId, setDragId] = useState<ControlId | null>(null);
  const [styleDraft, setStyleDraft] = useState(DEMO_STYLE);
  const [codeOpen, setCodeOpen] = useState(false);
  const [styleErr, setStyleErr] = useState('');
  const [styleBusy, setStyleBusy] = useState(false);
  const [styleMenu, setStyleMenu] = useState(false);
  const [custom, setCustom] = useState(false);
  const styleMenuRef = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const cRef = useRef(c);
  cRef.current = c;

  const { map, status, load, restyling, clickLog } = useStudioMap({ container, screen, c, cRef, setC, setPreset });

  /** Preview the fly-in: jump out, then fly back to the start point. */
  const playFlyIn = () => {
    if (!map) return;
    const cam = cRef.current.camera;
    map.jumpTo({ zoom: 0.5, pitch: 0, bearing: 0 });
    map.flyTo({ ...cam, duration: 4000, essential: true });
  };

  /** Restrict the camera to the area currently on screen. */
  const captureBounds = () => {
    if (!map) return;
    const b = map.getBounds();
    const clampLat = (v: number) => Math.max(-85, Math.min(85, v));
    const w = Math.max(-180, b.getWest());
    const e = Math.min(180, b.getEast());
    if (e - w < 0.0001) return;
    val('maxBounds', [
      [roundTo(w, 4), roundTo(clampLat(b.getSouth()), 4)],
      [roundTo(e, 4), roundTo(clampLat(b.getNorth()), 4)],
    ]);
  };

  // Share: load a config from ?studio=… once, and copy links on demand.
  const { shared, share } = useStudioShare({ map, cRef, setC, setStyleDraft, setPreset });

  // URL hash, shown in the browser frame's address bar.
  const hash = useUrlHash(map, c.hash);

  useEffect(() => {
    if (!codeOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setCodeOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [codeOpen]);

  const code = useMemo(() => generate(target, c), [target, c]);

  // Data layer preview (re-added after every style load, like the generated code does).
  const dataKey = JSON.stringify(c.data);
  useEffect(() => {
    if (!map) return;
    const apply = () => {
      const d = cRef.current.data;
      if (map.getLayer('cities')) map.removeLayer('cities');
      if (map.getSource('cities')) map.removeSource('cities');
      if (!d.on) return;
      map.addSource('cities', { type: 'geojson', data: citiesGeoJSON() });
      map.addLayer({ id: 'cities', type: d.kind, source: 'cities', paint: dataPaint(cRef.current) } as Parameters<
        typeof map.addLayer
      >[0]);
    };
    if (map.isStyleLoaded()) apply();
    map.on('style.load', apply);
    return () => {
      map.off('style.load', apply);
    };
  }, [map, dataKey]);

  // After undo/redo, move the camera to match and keep the style field in step.
  useEffect(() => {
    if (!history.lastFromHistory.current) return;
    history.lastFromHistory.current = false;
    setStyleDraft(c.style);
    if (map) map.jumpTo(c.camera);
  }, [c, map, history.lastFromHistory]);

  /** Switch to a tab and flash the section with this heading. */
  const reveal = (t: Tab, heading?: string) => {
    setTab(t);
    if (!heading) return;
    window.setTimeout(() => {
      const sec = [...(paneRef.current?.querySelectorAll<HTMLElement>('.ml-studio__sec') ?? [])].find((el) =>
        el.querySelector('.ml-studio__h')?.textContent?.toLowerCase().startsWith(heading.toLowerCase()),
      );
      if (!sec) return;
      sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      sec.classList.remove('ml-studio__sec--flash');
      void sec.offsetWidth;
      sec.classList.add('ml-studio__sec--flash');
    }, 30);
  };

  /** Code line → the option that produced it. Most specific rules first. */
  const LINE_RULES: [RegExp, Tab, string][] = [
    [/maxBounds|Bounds|maximumScreenBounds/, 'more', 'Bounds'],
    [/cities|GeoJSON|GeoJson|addLayer|Layer\(|<Layer|addCircleLayer|HeatmapLayer|CircleLayer|heatmap|circle-/i, 'more', 'Data'],
    [/setSky/, 'more', 'Globe'],
    [/flyTo/, 'more', 'Animation'],
    [/console\.log|'click'/, 'more', 'Events'],
    [/FullscreenControl|GlobeControl|TerrainControl/, 'controls', 'Web only'],
    [/Control\(|compass|Compass|Logo|logo|ttribution|Scale|scale/, 'controls', 'Every platform'],
    [/Marker|marker|Annotation|annotation|addCircle\(|CircleOptions|selectMarker/, 'marker', 'Marker'],
    [/Popup|title|snippet|subtitle|callout/i, 'marker', 'Popup'],
    [/hash/, 'interaction', 'Browser'],
    [
      /interactive|Gesture|dragPan|dragRotate|scrollZoom|boxZoom|touch|keyboard|doubleClick|doubleTap|cooperative|isScrollEnabled|isZoomEnabled|isRotateEnabled|isPitchEnabled|pitchWithRotate/,
      'interaction',
      'Gestures',
    ],
    [/minZoom|maxZoom|ZoomLevel|ZoomPreference|MinMaxZoom/, 'init', 'Zoom range'],
    [/setProjection|globe|setTerrain|terrain|renderWorldCopies/, 'init', 'Projection'],
    [/style|Style|styleURL|mapStyle/, 'init', 'Style'],
    [/center|zoom|setCenter|target|CameraPosition|initialViewState|pitch|bearing|tilt|camera/, 'init', 'Camera'],
  ];
  const locate = (line: string) => {
    const rule = LINE_RULES.find(([re]) => re.test(line));
    if (!rule) return false;
    reveal(rule[1], rule[2]);
    return true;
  };

  /** Reset only the options owned by one tab. */
  const resetTab = (t: Tab) =>
    setC((p) => {
      const next = { ...p } as Record<string, unknown>;
      for (const k of TAB_KEYS[t]) next[k] = INITIAL[k];
      if (t === 'marker') next.popup = INITIAL.popup;
      return next as unknown as StudioConfig;
    });

  const applyTemplate = (id: string) => {
    const tpl = TEMPLATES.find((x) => x.id === id);
    if (!tpl) return;
    track('studio:template-applied', { template: id });
    const next = tpl.config(INITIAL);
    setTplMenu(false);
    setC(next);
    setStyleDraft(next.style);
    setCustom(false);
    setPreset(null);
    if (tpl.device) {
      const d = DEVICES.find((x) => x.id === tpl.device);
      if (d) {
        pickDevice(d);
        pickForm('phone');
      }
    }
    if (map) map.jumpTo(next.camera);
    if (next.flyIn) window.setTimeout(playFlyIn, 400);
  };

  // Keyboard: ⌘K search, ⌘Z / ⇧⌘Z undo-redo (not while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '');
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
      } else if (e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        if (e.shiftKey) history.redo();
        else history.undo();
      } else if (e.key.toLowerCase() === 'y' && !typing) {
        e.preventDefault();
        history.redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [history]);

  useDismiss(moreMenu, moreRef, setMoreMenu);

  useDismiss(tplMenu, tplRef, setTplMenu);
  const missing = useMemo(() => omitted(target, c), [target, c]);
  const notGen = useMemo(() => notGenerated(target, c), [target, c]);
  const t = TARGETS.find((x) => x.id === target)!;

  const set = <K extends keyof StudioConfig>(k: K, v: Partial<StudioConfig[K]>) =>
    setC((p) => ({ ...p, [k]: { ...(p[k] as object), ...v } }));
  const val = <K extends keyof StudioConfig>(k: K, v: StudioConfig[K]) => setC((p) => ({ ...p, [k]: v }));
  const setCtl = (id: ControlId, v: Partial<StudioConfig['controls'][ControlId]>) =>
    setC((p) => ({ ...p, controls: { ...p.controls, [id]: { ...p.controls[id], ...v } } }));
  const goTo = (label: string, cam: Camera) => {
    setPreset(label);
    setC((p) => (p.marker.on ? { ...p, marker: { ...p.marker, at: cam.center } } : p));
    if (map) map.flyTo({ ...cam, duration: 1800 });
    else setC((p) => ({ ...p, camera: cam }));
  };
  const nudge = (k: 'zoom' | 'pitch' | 'bearing', v: number) => {
    setPreset(null);
    if (map) map.jumpTo({ [k]: v });
    else setC((p) => ({ ...p, camera: { ...p.camera, [k]: v } }));
  };
  const pickDevice = (d: (typeof DEVICES)[number]) => {
    setDevice(d.id);
    if (d.forms && !DEVICES.find((x) => x.id === device)?.forms) pickForm('phone');
    if (d.target) setTarget(d.target);
  };
  /** Reorder controls: move `from` to where `to` is (drag), or one step up/down (keyboard). */
  const moveCtl = (from: ControlId, to: ControlId) =>
    setC((p) => {
      const o = p.order.filter((x) => x !== from);
      const i = p.order.indexOf(to);
      o.splice(i, 0, from);
      return { ...p, order: o };
    });
  const stepCtl = (id: ControlId, dir: -1 | 1) =>
    setC((p) => {
      const o = [...p.order];
      const i = o.indexOf(id);
      const j = i + dir;
      if (j < 0 || j >= o.length) return p;
      [o[i], o[j]] = [o[j], o[i]];
      return { ...p, order: o };
    });

  /** Choosing a language moves the preview to the matching platform (and vice versa, via pickDevice). */
  const pickTarget = (id: Target) => {
    setTarget(id);
    setLangMenu(false);
    const want: Platform | null =
      id === 'html' || id === 'react'
        ? 'browser'
        : id === 'ios'
          ? 'ios'
          : id === 'android'
            ? 'android'
            : device === 'ios' || device === 'android'
              ? null
              : 'ios';
    if (want && want !== device) {
      const d = DEVICES.find((x) => x.id === want);
      if (d) {
        setDevice(d.id);
        if (d.forms && !DEVICES.find((x) => x.id === device)?.forms) pickForm('phone');
      }
    }
  };
  useDismiss(langMenu, langMenuRef, setLangMenu);
  const current = STYLES.find((st) => st.url === c.style);
  const customMode = custom || !current;
  const pickStyle = (url: string) => {
    setStyleMenu(false);
    setCustom(false);
    setStyleErr('');
    setStyleDraft(url);
    val('style', url);
  };
  useDismiss(styleMenu, styleMenuRef, setStyleMenu);

  /** Check a pasted URL is a reachable MapLibre style (version 8) before switching to it. */
  const applyStyle = async () => {
    const s = styleDraft.trim();
    if (s === c.style) return setStyleErr('');
    if (!/^https?:\/\/\S+$/.test(s)) return setStyleErr('Enter a full https:// URL to a style JSON.');
    setStyleBusy(true);
    try {
      const res = await fetch(s);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { version?: number; layers?: unknown[] };
      if (json.version !== 8 || !Array.isArray(json.layers)) throw new Error('not a style');
      setStyleErr('');
      val('style', s);
    } catch (e) {
      setStyleErr(
        (e as Error).message === 'not a style'
          ? 'That URL isn’t a MapLibre style (expects "version": 8 and layers).'
          : 'Couldn’t load that style. Check the URL and that the server allows cross-origin requests.',
      );
    } finally {
      setStyleBusy(false);
    }
  };
  const reset = () => {
    setC(INITIAL);
    if (window.location.search.includes('studio=')) window.history.replaceState(null, '', window.location.pathname);
    setPreset('World');
    setStyleDraft(DEMO_STYLE);
    setStyleErr('');
    setCustom(false);
    map?.jumpTo(INITIAL.camera);
  };

  const paletteItems: PaletteItem[] = [
    ...[
      ['Style', 'init', 'Style', 'basemap demo tiles openfreemap liberty positron dark custom url'],
      ['Start point', 'init', 'Start point', 'preset location world europe japan alps'],
      ['Camera: zoom, pitch, bearing', 'init', 'Camera', 'tilt rotate'],
      ['Zoom range', 'init', 'Zoom range', 'min max'],
      ['Globe projection & terrain', 'init', 'Projection', '3d terrain globe world copies'],
      ['Interactive (static map)', 'interaction', 'Map', 'static disable'],
      ['Gestures', 'interaction', 'Gestures', 'pan zoom rotate tilt double tap keyboard cooperative'],
      ['URL hash', 'interaction', 'Browser', 'address bar'],
      [
        'Controls on every platform',
        'controls',
        'Every platform',
        'navigation compass user location geolocate scale logo attribution',
      ],
      ['Controls for the web only', 'controls', 'Web only', 'globe terrain'],
      ['Marker', 'marker', 'Marker', 'pin'],
      ['Marker appearance', 'marker', 'Appearance', 'colour color size rotate opacity'],
      ['Popup', 'marker', 'Popup', 'title text close anchor width'],
      ['Data layer', 'more', 'Data', 'geojson circles heatmap cities population data-driven'],
      ['Bounds', 'more', 'Bounds', 'restrict max bounds'],
      ['Atmosphere', 'more', 'Globe', 'sky space'],
      ['Fly-in animation', 'more', 'Animation', 'flyto'],
      ['Click events', 'more', 'Events', 'console log'],
    ].map(([label, t, h, k]) => ({ label, group: 'Option', keywords: k, run: () => reveal(t as Tab, h) })),
    ...TEMPLATES.map((tp) => ({
      label: `Template: ${tp.name}`,
      group: 'Template',
      keywords: tp.blurb,
      run: () => applyTemplate(tp.id),
    })),
    ...DEVICES.map((d) => ({ label: `Preview on ${d.label}`, group: 'Device', run: () => pickDevice(d) })),
    ...TARGETS.map((x) => ({
      label: `Show ${x.label} code`,
      group: 'Code',
      run: () => {
        pickTarget(x.id);
        setCodeOpen(true);
      },
    })),
    { label: 'Copy share link', group: 'Action', run: share },
    { label: 'Undo', group: 'Action', keywords: 'cmd z', run: history.undo },
    { label: 'Redo', group: 'Action', keywords: 'shift cmd z', run: history.redo },
    { label: 'Reset everything', group: 'Action', run: reset },
  ];

  /** Arrow keys move between tabs (WAI-ARIA tabs pattern). */
  const onTabsKey = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((x) => x.id === tab);
    const n =
      e.key === 'ArrowRight'
        ? i + 1
        : e.key === 'ArrowLeft'
          ? i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? TABS.length - 1
              : -2;
    if (n === -2) return;
    e.preventDefault();
    const next = TABS[(n + TABS.length) % TABS.length];
    setTab(next.id);
    (e.currentTarget.querySelector(`[data-tab="${next.id}"]`) as HTMLElement | null)?.focus();
  };

  const state: StudioState = {
    c,
    history,
    map,
    tab,
    setTab,
    onTabsKey,
    paneRef,
    resetTab,
    set,
    val,
    setCtl,
    styleMenu,
    setStyleMenu,
    styleMenuRef,
    current,
    customMode,
    custom,
    setCustom,
    pickStyle,
    styleDraft,
    setStyleDraft,
    styleErr,
    styleBusy,
    applyStyle,
    preset,
    goTo,
    nudge,
    playFlyIn,
    captureBounds,
    open,
    setOpen,
    dragId,
    setDragId,
    moveCtl,
    stepCtl,
    device,
    pickDevice,
    form,
    pickForm,
    landscape,
    setLandscape,
    frame,
    target,
    moreMenu,
    setMoreMenu,
    moreRef,
    tplMenu,
    setTplMenu,
    tplRef,
    applyTemplate,
    setPalette,
    shared,
    share,
    reset,
    codeOpen,
    setCodeOpen,
    hash,
    screen,
    container,
    status,
    load,
    restyling,
    clickLog,
  };

  return (
    <div ref={rootRef} className="ml-studio" data-code={codeOpen} data-float={atBottom || undefined}>
      <CommandPalette open={palette} onClose={() => setPalette(false)} items={paletteItems} />
      <StudioPanel state={state} />

      <StudioStage state={state} />

      <div
        id="studio-code"
        className="ml-studio__drawer"
        role="dialog"
        aria-modal="false"
        aria-label="Generated code"
        data-open={codeOpen}
        inert={!codeOpen ? true : undefined}
      >
        <header className="ml-studio__drawer-head">
          <h2 className="ml-studio__drawer-title">Get the code</h2>
          <button type="button" className="ml-studio__close" aria-label="Close code" onClick={() => setCodeOpen(false)}>
            <Close size={16} />
          </button>
        </header>
        <p className="ml-studio__h ml-studio__langlabel" id="studio-lang-label">
          Platform &amp; language
        </p>
        <div className="ml-studio__select" ref={langMenuRef}>
          <button
            type="button"
            className="ml-studio__select-btn"
            aria-haspopup="listbox"
            aria-expanded={langMenu}
            aria-labelledby="studio-lang-label"
            onClick={() => setLangMenu((o) => !o)}
          >
            <i className="ml-studio__lang" style={{ background: LANG_META[target].color }} aria-hidden>
              {LANG_META[target].badge}
            </i>
            <span>
              <strong>{LANG_META[target].name}</strong>
              <em>{LANG_META[target].sub}</em>
            </span>
            <Chevron size={14} />
          </button>
          {langMenu && (
            <ul
              className="ml-studio__select-list"
              role="listbox"
              aria-label="Code for"
              ref={(el) => el?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()}
              onKeyDown={(e) => {
                const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')];
                const i = items.indexOf(document.activeElement as HTMLElement);
                const n =
                  e.key === 'ArrowDown'
                    ? i + 1
                    : e.key === 'ArrowUp'
                      ? i - 1
                      : e.key === 'Home'
                        ? 0
                        : e.key === 'End'
                          ? items.length - 1
                          : -2;
                if (n === -2) return;
                e.preventDefault();
                items[Math.max(0, Math.min(items.length - 1, n))]?.focus();
              }}
            >
              {TARGETS.map((x) => (
                <li
                  key={x.id}
                  role="option"
                  aria-selected={target === x.id}
                  tabIndex={0}
                  onClick={() => pickTarget(x.id)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pickTarget(x.id))}
                >
                  <i className="ml-studio__lang" style={{ background: LANG_META[x.id].color }} aria-hidden>
                    {LANG_META[x.id].badge}
                  </i>
                  <span>
                    <strong>{LANG_META[x.id].name}</strong>
                    <em>{LANG_META[x.id].sub}</em>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="ml-studio__install">
          <span className="ml-studio__h">{t.installLang === 'text' ? 'Setup' : 'Install'}</span>
          <code>{t.install}</code>
          <button
            type="button"
            className="ml-studio__copy"
            onClick={() => navigator.clipboard?.writeText(t.install.replace(/^Swift Package: /, '')).catch(() => {})}
            aria-label="Copy install command"
            title="Copy"
          >
            <Copy size={14} />
          </button>
        </div>
        {missing.length > 0 && (
          <p className="ml-studio__missing">
            <span>Not available in {t.label}:</span> {missing.join(' · ')}
          </p>
        )}
        {notGen.length > 0 && (
          <p className="ml-studio__missing ml-studio__missing--soft">
            <span>Not generated for {t.label} (use the SDK API):</span> {notGen.join(' · ')}
          </p>
        )}
        <StudioCode code={code} lang={t.lang} file={t.file} onLocate={locate} />
        <p className="ml-studio__hint ml-studio__codehint">Click a line to jump to its option.</p>
      </div>
    </div>
  );
}
