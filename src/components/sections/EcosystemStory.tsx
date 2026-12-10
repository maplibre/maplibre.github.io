'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { projects } from '@/content/projects';
import { useInView, useMapLibre, useReducedMotion } from '@/lib/hooks';
import type { MLMap } from '@/lib/maplibre';
import { STYLE } from '@/lib/mapStyles';
import { MapFrame } from '@/components/maps/MapFrame';
import { Github, Pause, Play } from '@/components/site/Icons';
import { ButtonLink, SectionHeader } from '@/components/ui';
import { FootnoteRef } from '@/components/footnotes';
import { latestEntry } from '@/lib/observe';
import { GRID_SRC, HOLD, RAW, SRC, STEPS, gridFor, rawLayers } from './ecosystemStorySteps';

/**
 * "How a map is made": one live map, five projects. Each step puts the map into the state that
 * project is responsible for, from served tiles (Martin) to the same style in a phone frame (Native).
 *
 * Steps advance on a timer while the section is in view, restart from the first step each time you
 * scroll down to it, and choosing a step pauses autoplay until the play button is pressed.
 */
export function EcosystemStory() {
  const reduced = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const near = useInView(section, { once: true, rootMargin: '600px' });

  const [active, setActiveState] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [tiles, setTiles] = useState<string[]>([]);
  const [snippet, setSnippet] = useState('');
  const baseIds = useRef<string[]>([]);
  const bgColor = useRef<string>('#f8f4f0');
  const wasInView = useRef(false);
  const spin = useRef(0);

  const { map, status, load } = useMapLibre(
    container,
    (ml, el) => {
      const m = new ml.Map({
        container: el,
        style: STYLE.liberty,
        center: STEPS[0].camera.center,
        zoom: STEPS[0].camera.zoom,
        interactive: false,
        attributionControl: { compact: true },
      });
      m.once('load', () => {
        const style = m.getStyle();
        baseIds.current = style.layers.filter((l) => l.id !== 'background').map((l) => l.id);
        const bg = style.layers.find((l) => l.id === 'background');
        if (bg && bg.type === 'background' && typeof bg.paint?.['background-color'] === 'string') {
          bgColor.current = bg.paint['background-color'];
        }
        const water = style.layers.find((l) => l.id === 'water');
        if (water) {
          const { id, type, paint } = water as { id: string; type: string; paint?: unknown };
          setSnippet(JSON.stringify({ id, type, source: SRC, 'source-layer': 'water', paint }, null, 2));
        }
        rawLayers().forEach((l) => m.addLayer(l));
        m.addSource(GRID_SRC, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        m.addLayer({
          id: 'estory-grid-line',
          type: 'line',
          source: GRID_SRC,
          filter: ['==', ['geometry-type'], 'LineString'],
          layout: { visibility: 'none' },
          paint: { 'line-color': '#ffb86b', 'line-width': 1, 'line-opacity': 0.7, 'line-dasharray': [3, 2] },
        });
        m.addLayer({
          id: 'estory-grid-label',
          type: 'symbol',
          source: GRID_SRC,
          filter: ['==', ['geometry-type'], 'Point'],
          layout: {
            visibility: 'none',
            'text-field': ['get', 'id'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
            'text-anchor': 'top-left',
            'text-allow-overlap': true,
          },
          paint: { 'text-color': '#ffb86b', 'text-halo-color': '#070b14', 'text-halo-width': 1.5 },
        });
      });
      // Keep the canvas in step with the frame as it morphs between browser and phone.
      const ro = new ResizeObserver(() => {
        try {
          m.resize();
        } catch {
          ro.disconnect();
        }
      });
      ro.observe(el);
      m.once('remove', () => ro.disconnect());
      return m;
    },
    near,
    { park: true },
  );

  /** Put the map into the state of a step. */
  const apply = useCallback(
    (m: MLMap, i: number) => {
      const raw = i <= 1;
      for (const id of baseIds.current) {
        if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', raw ? 'none' : 'visible');
      }
      for (const r of RAW) {
        if (m.getLayer(r.id)) m.setLayoutProperty(r.id, 'visibility', raw ? 'visible' : 'none');
        if (m.getLayer(r.id) && r.type === 'line')
          m.setPaintProperty(r.id, 'line-opacity', i === 0 ? 0.35 : r.layer === 'building' ? 0.55 : 0.85);
      }
      m.setPaintProperty('background', 'background-color', raw ? '#070b14' : bgColor.current);
      for (const id of ['estory-grid-line', 'estory-grid-label']) {
        if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', i === 0 ? 'visible' : 'none');
      }
      const cam = STEPS[i].camera;
      if (reduced) m.jumpTo(cam);
      else m.flyTo({ ...cam, duration: 2200, curve: 1.3, essential: true });
    },
    [reduced],
  );

  useEffect(() => {
    if (map) apply(map, active);
  }, [map, active, apply]);

  // Keep the tile grid in step with the camera.
  useEffect(() => {
    if (!map || active !== 0) return;
    const update = () => (map.getSource(GRID_SRC) as unknown as { setData(d: unknown): void } | undefined)?.setData(gridFor(map));
    update();
    map.on('moveend', update);
    return () => {
      map.off('moveend', update);
    };
  }, [map, active]);

  // Live tile requests (step 1).
  useEffect(() => {
    if (!map) return;
    let queue: string[] = [];
    let t = 0;
    const onData = (e: { sourceId?: string; tile?: { tileID?: { canonical: { z: number; x: number; y: number } } } }) => {
      const c = e.tile?.tileID?.canonical;
      if (e.sourceId !== SRC || !c) return;
      queue.push(`${c.z}/${c.x}/${c.y}`);
      if (!t)
        t = window.setTimeout(() => {
          // Take the batch before clearing: React may run the updater later.
          const batch = queue.reverse();
          queue = [];
          setTiles((prev) => [...batch, ...prev].slice(0, 6));
          t = 0;
        }, 250);
    };
    map.on('sourcedata', onData);
    return () => {
      map.off('sourcedata', onData);
      window.clearTimeout(t);
    };
  }, [map]);

  // In view: the story plays on its own timer (no scroll-driven steps). Coming into view from
  // above — scrolling down to it — always starts again at the first product.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = latestEntry(entries);
        const inView = e.intersectionRatio >= 0.55;
        if (inView && !wasInView.current && e.boundingClientRect.top > -window.innerHeight * 0.25) setActiveState(0);
        wasInView.current = inView;
        setPinned(inView);
      },
      { threshold: [0, 0.55, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Time: advance while pinned and playing.
  useEffect(() => {
    if (reduced || !playing || !pinned) return;
    const t = window.setTimeout(() => setActiveState((a) => (a + 1) % STEPS.length), HOLD);
    return () => window.clearTimeout(t);
  }, [active, playing, pinned, reduced]);

  // Slow orbit on the 3D steps.
  useEffect(() => {
    cancelAnimationFrame(spin.current);
    // Only while the section is on screen: no frames spent orbiting a map nobody sees.
    if (!map || reduced || active < 3 || !pinned) return;
    const tick = () => {
      if (!map.isMoving()) map.setBearing(map.getBearing() + 0.04);
      spin.current = requestAnimationFrame(tick);
    };
    spin.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(spin.current);
  }, [map, active, reduced, pinned]);

  const choose = (i: number) => {
    setPlaying(false);
    setActiveState(i);
  };

  const step = STEPS[active];

  return (
    <section
      ref={section}
      id="ecosystem"
      className="ml-estory"
      data-scene
      data-theme="dark"
      data-nav-theme="dark"
      data-showcase
      aria-labelledby="eco-title"
      style={{ ['--steps' as string]: STEPS.length }}
    >
      <div className="ml-estory__sticky">
        <div className="ml-container ml-container--wide">
          <SectionHeader
            as="header"
            className="ml-estory__head"
            size="display"
            id="eco-title"
            titleClassName="ml-estory__h"
            leadClassName="ml-estory__lead"
            eyebrow="Products and ecosystem"
            title={
              <>
                Five products, <br />
                <span className="ml-muted">from tiles to pixels.</span>
              </>
            }
            lead={
              <>
                Open-source products that work well together and just as well on their own, from serving tiles to rendering them
                on any device.
                <FootnoteRef k="eco-demo" />
              </>
            }
          />
        </div>
        <div className="ml-estory__inner ml-container ml-container--wide">
          <div className="ml-estory__copy">
            <div className="ml-estory__railbar">
              <ol className="ml-estory__rail" aria-label="Steps">
                {STEPS.map((s, i) => {
                  const p = projects.find((x) => x.slug === s.slug)!;
                  return (
                    <li key={s.slug}>
                      <button
                        type="button"
                        className="ml-estory__stepbtn"
                        aria-current={i === active ? 'step' : undefined}
                        onClick={() => choose(i)}
                        style={{ ['--c' as string]: p.accent }}
                      >
                        <span className="ml-estory__bar" aria-hidden>
                          <span
                            key={`${i}-${active}-${playing}-${pinned}`}
                            data-run={i === active && playing && pinned && !reduced}
                            style={{ animationDuration: `${HOLD}ms` }}
                          />
                        </span>
                        <span className="ml-estory__stepverb">{s.verb}</span>
                        <span className="ml-estory__stepname">{p.short}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {playing && !reduced && (
                <p className="ml-estory__next" aria-live="off">
                  Next up: <b>{projects.find((x) => x.slug === STEPS[(active + 1) % STEPS.length].slug)?.short}</b>
                </p>
              )}
              <button
                type="button"
                className="ml-estory__play"
                onClick={() => setPlaying((v) => !v)}
                aria-label={playing ? 'Pause the walkthrough' : 'Play the walkthrough'}
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
              </button>
            </div>

            {/* Announce only steps the reader picks, not the auto-advance every few seconds */}
            <div className="ml-estory__panels" aria-live={playing ? 'off' : 'polite'}>
              {STEPS.map((st, i) => {
                const pr = projects.find((x) => x.slug === st.slug)!;
                const on = i === active;
                return (
                  <article
                    key={st.slug}
                    className="ml-estory__panel"
                    data-active={on}
                    aria-hidden={!on}
                    inert={!on}
                    style={{ ['--c' as string]: pr.accent }}
                  >
                    <p className="ml-estory__k">
                      <span className="ml-estory__num">{String(i + 1).padStart(2, '0')}</span> {pr.role}
                    </p>
                    <h3 className="ml-estory__title">{pr.name}</h3>
                    <p className="ml-estory__body">{st.body}</p>
                    <p className="ml-estory__seeing">
                      <span>What you’re seeing</span> {st.seeing}
                    </p>
                    <div className="ml-btn-row">
                      <ButtonLink href={`/products/${pr.slug}/`} variant="accent" arrow>
                        Explore {pr.short}
                      </ButtonLink>
                      <ButtonLink href={pr.docs[0].href} variant="ghost" arrow>
                        Docs
                      </ButtonLink>
                      <ButtonLink href={pr.repo} aria-label={`${pr.name} on GitHub`} variant="ghost" className="ml-btn--icon">
                        <Github size={16} />
                      </ButtonLink>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="ml-estory__stagewrap">
            <div className="ml-estory__stage" data-frame={step.frame} data-step={active}>
              <div className="ml-estory__chrome" aria-hidden>
                <i />
                <i />
                <i />
                <span>your-site.com/map</span>
              </div>
              <MapFrame
                ref={container}
                status={status}
                load={load}
                className="ml-estory__map"
                label={`Live map showing the ${step.verb.toLowerCase()} step: ${step.seeing}`}
              />
              <span className="ml-estory__island" aria-hidden />
              <div className="ml-estory__statusbar" aria-hidden>
                <span>9:41</span>
                <span className="ml-estory__status-icons">
                  <i />
                  <i />
                  <i />
                  <b />
                </span>
              </div>
              <span className="ml-estory__homebar" aria-hidden />
              <span key={active} className="ml-estory__sweep" aria-hidden />

              {active === 0 && tiles.length > 0 && (
                <ul className="ml-estory__hud ml-estory__tiles" aria-hidden>
                  {tiles.map((t, i) => (
                    <li key={`${t}-${i}`}>
                      <span>GET</span> /{t}.pbf
                    </li>
                  ))}
                </ul>
              )}
              {active === 1 && (
                <ul className="ml-estory__hud ml-estory__legend" aria-hidden>
                  {RAW.map((r) => (
                    <li key={r.id}>
                      <i style={{ background: r.color }} /> {r.layer}
                    </li>
                  ))}
                </ul>
              )}
              {active === 2 && snippet && (
                <pre className="ml-estory__hud ml-estory__code" aria-hidden>
                  <code>{snippet}</code>
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
