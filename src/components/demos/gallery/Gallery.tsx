'use client';

/*
 * The examples gallery: one live map and a list of demos (demos.ts). Picking a demo restyles or
 * rebuilds the map and runs the demo's own setup, and each demo can flip to its code (a short
 * snippet, or the full HTML, JS and CSS from pages.ts, loaded only when asked for). The map starts
 * only when the gallery comes near the viewport.
 */

import '@maplibre/maplibre-gl-geocoder/dist/maplibre-gl-geocoder.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { StyleSpecification } from 'maplibre-gl';
import { useInView, useMapLibre, useReducedMotion } from '@/lib/hooks';
import { example as exampleUrl, links } from '@/content/links';
import { MapFrame } from '@/components/maps/MapFrame';
import { CodeBlock } from '@/components/site/CodeBlock';
import { ArrowUpRight, Chevron, CodeIcon, MapIcon } from '@/components/site/Icons';
import { demos, groupOf, type DemoOption } from './demos';
import type { FullSource } from './pages';
import { SmartLink, ArrowLink } from '@/components/ui';
import { onTabKeys, tabProps } from '@/lib/tabs';

const identity = (_p: StyleSpecification | undefined, n: StyleSpecification) => n;

export function Gallery() {
  const wrap = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const near = useInView(wrap, { rootMargin: '400px', once: true });
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [options, setOptions] = useState<DemoOption[]>([]);
  const [selectedOpt, setSelectedOpt] = useState(0);
  const [status, setStatus] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [file, setFile] = useState<'snippet' | 'html' | 'js' | 'css'>('html');
  const [restyling, setRestyling] = useState(false);
  /** Whether the active demo's details are unfolded in the list. */
  const [open, setOpen] = useState(true);
  const cleanupRef = useRef<(() => void) | undefined>(undefined);
  const genRef = useRef(0);
  /** The demo the current map was created with: its style is already on, no restyle needed. */
  const builtFor = useRef<string | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  const demo = demos[active];
  // The full page sources (a large module) load only when someone flips a card to its code.
  const [sources, setSources] = useState<typeof import('./pages') | null>(null);
  useEffect(() => {
    if (showCode && !sources) void import('./pages').then(setSources);
  }, [showCode, sources]);
  const full: FullSource | null = useMemo(
    () => (sources ? sources.fullSource(demo.id, demo.title) : null),
    [sources, demo.id, demo.title],
  );

  const {
    map,
    ml,
    status: mapStatus,
    load,
  } = useMapLibre(
    container,
    (lib, el) => {
      // Use the open demo, which after parking and restoring may not be the first.
      const first = demos[activeRef.current];
      builtFor.current = first.transform ? null : first.id;
      return new lib.Map({
        container: el,
        style: first.style,
        ...first.camera,
        cooperativeGestures: true,
        // Zoom stops at building level: closer than that the demos' data has nothing more to show.
        maxZoom: 18,
        maxPitch: 80,
        attributionControl: { compact: true },
        transformStyle: identity,
      });
    },
    near,
    { park: true },
  );

  // On demo change: tear down the old one, load the new style, then run its setup.
  useEffect(() => {
    if (!map || !ml) return;
    const gen = ++genRef.current;
    cleanupRef.current?.();
    cleanupRef.current = undefined;
    setStatus('');
    setSelectedOpt(0);
    setOptions(demo.options ?? []);

    const run = () => {
      if (gen !== genRef.current) return;
      setRestyling(false);
      const rt = demo.setup?.({ map, ml, reduced, setStatus: (t) => gen === genRef.current && setStatus(t) });
      if (rt) {
        cleanupRef.current = rt.cleanup;
        if (rt.options) setOptions(rt.options);
      }
    };

    const isFirstLoad = builtFor.current === demo.id;
    builtFor.current = null;
    if (isFirstLoad) run();
    else {
      setRestyling(true);
      map.once('style.load', run);
      map.setStyle(demo.style, {
        diff: false,
        transformStyle: demo.transform ? (_p, n) => demo.transform!(n) : identity,
      });
    }
    if (reduced) map.jumpTo(demo.camera);
    else map.flyTo({ ...demo.camera, duration: 2200, essential: false });

    return () => {
      map.off('style.load', run);
      setRestyling(false);
      // Switching demo or parking the map: stop this demo's loops, timers and fetches now.
      cleanupRef.current?.();
      cleanupRef.current = undefined;
    };
  }, [active, map, ml, reduced, demo]);

  useEffect(() => () => cleanupRef.current?.(), []);
  // The map's bottom-right controls' height (the ⓘ credits among them), so the options row rises above the credits
  // while the visitor has them open, never under them (home.css); the ⓘ button itself stays where it was clicked
  useEffect(() => {
    const ctrls = map?.getContainer().querySelector<HTMLElement>('.maplibregl-ctrl-bottom-right');
    const face = container.current?.closest<HTMLElement>('.ml-gallery__face');
    if (!ctrls || !face) return;
    const set = () => face.style.setProperty('--gallery-credits-h', `${ctrls.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(ctrls);
    return () => ro.disconnect();
  }, [map]);

  const onKeyTabs = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!(e.target as HTMLElement).classList.contains('ml-gallery__tab')) return;
    e.preventDefault();
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    const next = (active + dir + demos.length) % demos.length;
    setActive(next);
    setOpen(true);
    document.getElementById(`demo-tab-${demos[next].id}`)?.focus();
  };

  return (
    <div ref={wrap} className="ml-gallery">
      <div className="ml-gallery__main">
        <div className="ml-gallery__stage ml-fx-scale-in">
          {/* Flip card: the live map on the front, its code on the back */}
          <div className="ml-gallery__flip" data-flipped={showCode}>
            <div className="ml-gallery__face ml-gallery__face--front" aria-hidden={showCode} inert={showCode}>
              <MapFrame
                ref={container}
                status={mapStatus}
                load={load}
                busy={restyling}
                className="ml-gallery__map"
                label={`Live demo: ${demo.title}`}
              />
              <button
                type="button"
                className="ml-gallery__flipbtn"
                onClick={() => setShowCode(true)}
                aria-label={`Show the code for ${demo.title}`}
                title="Show code"
              >
                <CodeIcon size={18} />
              </button>
              <div className="ml-gallery__overlay">
                {options.length > 0 && (
                  <div className="ml-segmented ml-gallery__options" role="group" aria-label={`${demo.title} options`}>
                    {options.map((o, i) => (
                      <button
                        key={o.label}
                        type="button"
                        aria-pressed={selectedOpt === i}
                        onClick={() => {
                          if (!map) return;
                          setSelectedOpt(i);
                          const apply = () => {
                            try {
                              o.run(map);
                            } catch (err) {
                              console.warn('[gallery] option failed', err);
                            }
                          };
                          // Options act on the style, so wait for it if it is still loading.
                          if (map.isStyleLoaded()) apply();
                          else map.once('idle', apply);
                        }}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                )}
                {status && (
                  <p className="ml-gallery__status" aria-live="polite">
                    <span className="ml-hero__live-dot" aria-hidden /> {status}
                  </p>
                )}
              </div>
            </div>

            {/* The back is always the dark panel, so its text uses the dark-theme colours even in a light section */}
            <div className="ml-gallery__face ml-gallery__face--back" data-theme="dark" aria-hidden={!showCode} inert={!showCode}>
              <div className="ml-gallery__backhead">
                <div>
                  <p className="ml-gallery__backk">{demo.title}</p>
                  <p className="ml-small ml-muted">
                    {full
                      ? 'The complete page in three files, with no build step. You can also download it as one index.html.'
                      : 'The core of this demo, as you would write it with MapLibre GL JS.'}
                  </p>
                </div>
                <button
                  type="button"
                  className="ml-gallery__flipbtn ml-gallery__flipbtn--back"
                  onClick={() => setShowCode(false)}
                  aria-label="Back to the live map"
                  title="Back to map"
                >
                  <MapIcon size={18} />
                </button>
              </div>
              {full && (
                <div className="ml-gallery__files">
                  <div className="ml-gallery__filetabs" role="tablist" aria-label="Source files">
                    {(
                      [
                        ['html', 'index.html'],
                        ['js', 'main.js'],
                        ['css', 'style.css'],
                        ['snippet', 'Key lines'],
                      ] as const
                    ).map(([k, label], i, all) => (
                      <button
                        key={k}
                        type="button"
                        {...tabProps(
                          'gallery-file',
                          i,
                          all.findIndex(([f]) => f === file),
                          'gallery-file-panel',
                        )}
                        className="ml-gallery__filetab"
                        onClick={() => setFile(k)}
                        onKeyDown={(e) => onTabKeys(e, i, all.length, (to) => setFile(all[to][0]), 'gallery-file')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="ml-btn ml-btn--sm ml-btn--ghost"
                    onClick={() => {
                      const url = URL.createObjectURL(new Blob([full.single], { type: 'text/html' }));
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `maplibre-${demo.id}.html`;
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }}
                  >
                    Download index.html
                  </button>
                </div>
              )}
              <div
                id="gallery-file-panel"
                role={full ? 'tabpanel' : undefined}
                // Fills the card below the file tabs, like the code block it holds.
                style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}
              >
                {full && file !== 'snippet' ? (
                  <CodeBlock
                    key={`${demo.id}-${file}`}
                    code={full[file]}
                    lang={file === 'js' ? 'ts' : file}
                    title={file === 'html' ? 'index.html' : file === 'js' ? 'main.js' : 'style.css'}
                    className="ml-gallery__code"
                  />
                ) : (
                  <CodeBlock code={demo.code} lang="ts" title={`${demo.id}.js`} className="ml-gallery__code" />
                )}
              </div>
              <ArrowLink href={exampleUrl(demo.example)}>Full example: {demo.exampleLabel}</ArrowLink>
            </div>
          </div>
        </div>
        {/* Narrow screens: the list becomes a row of chips, so the open item's details sit under the map */}
        <div className="ml-gallery__panel ml-gallery__panel--narrow">
          <p className="ml-gallery__blurb">{demo.blurb}</p>
        </div>
        <SmartLink className="ml-gallery__more ml-link-arrow" href={links.gljsExamples}>
          More examples in the MapLibre GL JS docs <ArrowUpRight size={13} />
        </SmartLink>
      </div>

      <div className="ml-gallery__side">
        <ul className="ml-gallery__tabs" aria-label="MapLibre capabilities" onKeyDown={onKeyTabs}>
          {demos.map((d, i) => {
            const isOpen = i === active && open;
            const group = groupOf(d.id);
            return (
              <li key={d.id} className="ml-gallery__item" data-active={i === active || undefined}>
                <button
                  id={`demo-tab-${d.id}`}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`demo-panel-${d.id}`}
                  aria-current={i === active || undefined}
                  className="ml-gallery__tab"
                  onClick={() => {
                    // A new demo opens with its details; clicking the open one again folds them away.
                    if (i === active) setOpen((o) => !o);
                    else {
                      setActive(i);
                      setOpen(true);
                    }
                  }}
                >
                  <span className="ml-gallery__tab-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="ml-gallery__tab-title">{d.title}</span>
                  <span className="ml-gallery__tag" data-group={group}>
                    {group}
                  </span>
                  <Chevron size={14} className="ml-gallery__chev" />
                </button>
                <div
                  id={`demo-panel-${d.id}`}
                  role="region"
                  aria-labelledby={`demo-tab-${d.id}`}
                  className="ml-gallery__acc"
                  data-open={isOpen || undefined}
                  inert={!isOpen}
                >
                  <div className="ml-gallery__acc-inner">
                    <p className="ml-gallery__blurb">{d.blurb}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
