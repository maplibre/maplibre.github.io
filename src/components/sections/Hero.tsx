'use client';

/*
 * The home page hero: the headline and calls to action over a live MapLibre camera tour around the
 * world (globe, Alps, New York, Tokyo), with play/pause, restart and a progress bar per stop.
 * Hero() owns the map, the React state and the tour loop. The stops, their timing and the camera
 * animations are in heroTour.ts; the map style the tour flies through is built in heroStyle.ts.
 */

import { ButtonLink } from '@/components/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { shuffle, useInView, useMapLibre, useReducedMotion } from '@/lib/hooks';
import { NIGHT_SKY, STYLE } from '@/lib/mapStyles';
import type { MLMap } from '@/lib/maplibre';
import { easeInOutQuad, lerp } from '@/lib/ease';
import { registerEarth, warmEarth } from '@/lib/earth';
import { TRAILS } from './heroTrails';
import {
  STOPS,
  EMPTY_FC,
  flightMs,
  GLOBE_SPIN_MS,
  GLOBE_IN_MS,
  stopMs,
  switchAt,
  SUN,
  newTour,
  hasRelief,
  hasTerrain,
  prefetchAllowed,
  GLOBE_NIGHT,
  GLOBE_DAY,
  wrapLng,
  globeCamera,
  basePadding,
  cornerPadding,
  smallGlobe,
  tilesFor,
  stopCameras,
  prefetchUrls,
  cancellableSleep,
  routeSource,
  rampIn,
  rampInEndSpeed,
  glideOut,
  animate,
  ease3,
  trailStart,
  followTrail,
  highestNear,
  type Mode,
  type Stop,
  type TourState,
  type Connection,
} from './heroTour';
import {
  ROADS_BY_CLASS,
  VEHICLE_SRC,
  DATA_LAYERS,
  showSun,
  lookSky,
  showRelief,
  TERRAIN,
  showTerrain,
  augment,
  summitFlag,
} from './heroStyle';
import { MapFrame } from '@/components/maps/MapFrame';
import { FootnoteRef } from '@/components/footnotes';
import { Pause, Play, Reset } from '@/components/site/Icons';

export function Hero() {
  const container = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const visible = useInView(section, { rootMargin: '0px' });
  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  const [stopIdx, setStopIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [runId, setRunId] = useState(0);
  // The tour opens on the globe, which uses the dark style: start there so the map doesn't restyle at once.
  const [mode, setModeState] = useState<Mode>('night');
  const modeRef = useRef<Mode>('night');
  const tokenRef = useRef({ cancelled: true });
  const userPausedRef = useRef(false);
  const dipRef = useRef(0);
  const visibleRef = useRef(true);
  /** This hero's tour state (what styles are rebuilt from). */
  const tour = useRef<TourState>(newTour()).current;
  // On unmount: stop the terrain ramp and the restyle dip, which outlive the map otherwise.
  useEffect(
    () => () => {
      cancelAnimationFrame(tour.terrainRamp);
      window.clearTimeout(dipRef.current);
    },
    [tour],
  );
  const spinRef = useRef(0);
  const stopIdxRef = useRef(0);
  const introDoneRef = useRef(false);

  const flagRef = useRef<{ remove: () => void; getElement: () => HTMLElement } | null>(null);
  const flagOff = useRef<(() => void) | null>(null);
  const { map, ml, status, load } = useMapLibre(container, (ml, el) => {
    registerEarth(ml, SUN);
    // Every new map (first load, or back from parking) starts the tour state clean.
    cancelAnimationFrame(tour.terrainRamp);
    Object.assign(tour, newTour());
    const narrow = el.clientWidth < 720;
    const m = new ml.Map({
      container: el,
      style: STYLE.dark,
      ...smallGlobe(narrow),
      maxPitch: 80,
      cooperativeGestures: true,
      // Arrow keys and space scroll the page here (the hero is a showcase, not a map tool).
      keyboard: false,
      // No credits control on the hero map at any width: its credits are the page footnote (content/footnotes.tsx).
      attributionControl: false,
      transformStyle: (_prev, next) => augment(next, modeRef.current, tour),
    });
    // Keep the globe clear of the headline: above it on phones, to the right of it on wider screens.
    m.setPadding(basePadding(el));
    return m;
  });

  /**
   * Day ↔ night restyles the whole map, so it never pops: the map dips softly, the style swaps
   * while it is dim, and it comes back once the new style has drawn (or after a short cap).
   */
  const setMode = useCallback(
    (next: Mode) => {
      if (!map || modeRef.current === next) return;
      modeRef.current = next;
      setModeState(next);
      const el = container.current;
      const swap = () => map.setStyle(next === 'night' ? STYLE.dark : STYLE.liberty, { diff: true });
      if (!el || reduced) return swap();
      el.dataset.dip = '';
      window.clearTimeout(dipRef.current);
      dipRef.current = window.setTimeout(() => {
        // The map may have been removed meanwhile (the page left): never restyle a dead map.
        if (!map.getContainer().isConnected) return;
        swap();
        let done = false;
        const reveal = () => {
          if (done) return;
          done = true;
          delete el.dataset.dip;
        };
        map.once('idle', reveal);
        window.setTimeout(reveal, 1100);
      }, 380);
    },
    [map, reduced],
  );

  const stopSpin = () => {
    cancelAnimationFrame(spinRef.current);
    spinRef.current = 0;
  };

  const flyTo = useCallback(
    (m: MLMap, stop: Stop, token: { cancelled: boolean }) =>
      new Promise<void>((resolve) => {
        if (token.cancelled) return resolve();
        const narrow = m.getContainer().clientWidth < 720;
        const trail = TRAILS[stop.id];
        // Trail stops: fly straight to where the follow begins, so there is no stop-and-start.
        const camera = stop.id === 'globe' ? smallGlobe(narrow) : trail ? trailStart(trail) : stop.camera;
        // Start each move before listening for its end (see ease3).
        const done = (then: () => void) => (m.isMoving() ? m.once('moveend', then) : then());
        // Already there (the tour opening on the small globe): no flight.
        const c = m.getCenter();
        const here =
          Math.abs(c.lng - camera.center[0]) < 0.5 &&
          Math.abs(c.lat - camera.center[1]) < 0.5 &&
          Math.abs(m.getZoom() - camera.zoom) < 0.05;
        if (reduced || here) {
          m.jumpTo({ ...camera, padding: basePadding(m.getContainer()) });
          return resolve();
        }
        const duration = flightMs(stop);
        // Terrain switches on mid-flight, so MapLibre can't track the ground for this flight: glide
        // the camera's focus from where it is up to the trail's ground height ourselves.
        let offMove = () => {};
        if (trail?.ground != null && hasTerrain(stop.id)) {
          m.setCenterClampedToGround(false);
          const e0 = m.getCenterElevation();
          const e1 = trail.ground * TERRAIN.exaggeration;
          const t0 = performance.now();
          // MapLibre's camera-update hook: every frame of the flight gets the planned height.
          m.setTransformCameraUpdate(() => ({
            elevation: lerp(e0, e1, easeInOutQuad(Math.min(1, (performance.now() - t0) / duration))),
          }));
          offMove = () => m.setTransformCameraUpdate(null);
        }
        m.flyTo({
          ...camera,
          padding: basePadding(m.getContainer()),
          duration,
          curve: stop.id === 'globe' ? 1.8 : 1.5,
          essential: false,
        });
        done(() => {
          offMove();
          // Cut short (paused, or another stop chosen): hand the camera back to the ground.
          if (token.cancelled) m.setCenterClampedToGround(true);
          resolve();
        });
      }),
    [reduced],
  );

  /** Removes a stop's route and summit flag. */
  const clearTrail = (m: MLMap) => {
    m.setTransformCameraUpdate(null);
    m.setCenterClampedToGround(true);
    routeSource(m)?.setData(EMPTY_FC);
    flagOff.current?.();
    flagOff.current = null;
    flagRef.current?.remove();
    flagRef.current = null;
  };

  const runTour = useCallback(
    async (m: MLMap, from: number) => {
      tokenRef.current.cancelled = true;
      const token = { cancelled: false };
      tokenRef.current = token;
      setPlaying(true);
      setRunId((r) => r + 1);
      let i = from;
      while (!token.cancelled) {
        const stop = STOPS[i];
        // Start each stop from its beginning: clear any route or flag an interrupted stop left behind.
        clearTrail(m);
        stopIdxRef.current = i;
        setStopIdx(i);
        // Next up is the globe: warm its corner view's imagery during this stop.
        if (STOPS[(i + 1) % STOPS.length].id === 'globe') warmEarth(5, SUN[0] + GLOBE_NIGHT - 30, 70, 0, 72);
        stopSpin();
        // Restyle (day/night) and switch the Sun's light near the top of the flight arc, when the map
        // is far away and the change reads as part of the move. The Sun lights the globe only.
        const atApex = () => {
          if (token.cancelled) return;
          tour.lookId = stop.id;
          setMode(stop.mode);
          if (modeRef.current === stop.mode) m.setSky(lookSky(tour, stop.mode) ?? NIGHT_SKY); // same style: just relight
          tour.sunLit = stop.id === 'globe';
          showSun(tour, m, tour.sunLit);
          showTerrain(tour, m, hasTerrain(stop.id));
          showRelief(tour, m, hasRelief(stop.id));
        };
        let apex = 0;
        if (reduced) atApex();
        else apex = window.setTimeout(atApex, flightMs(stop) * switchAt(stop));
        await flyTo(m, stop, token);
        window.clearTimeout(apex);
        if (!token.cancelled) atApex(); // in case the flight ended early
        if (token.cancelled) break;
        // Globe: the small Earth takes one spin (its imagery for the close view loads meanwhile),
        // the camera comes in to the big corner view on the night side, then glides across sunrise
        // into full day while the Alps load ahead.
        if (stop.id === 'globe' && !reduced) {
          // The quarter view needs sharper imagery than the small globe: fetch it while it spins.
          warmEarth(5, SUN[0] + GLOBE_NIGHT - 30, 70, 0, 72);
          const l0 = m.getCenter().lng;
          const lat0 = m.getCenter().lat;
          await animate(GLOBE_SPIN_MS, token, (p) => m.jumpTo({ center: [wrapLng(l0 + 360 * easeInOutQuad(p)), lat0] }));
          if (token.cancelled) break;
          const narrow = m.getContainer().clientWidth < 720;
          const corner = globeCamera(stop.camera);
          await ease3(
            m,
            { ...corner, zoom: narrow ? 3.8 : corner.zoom, padding: cornerPadding(m.getContainer()), duration: GLOBE_IN_MS },
            token,
          );
          if (token.cancelled) break;
          warmEarth(5, SUN[0] + GLOBE_DAY - 30, 110, 0, 72);
          const lat = m.getCenter().lat;
          const from = SUN[0] + GLOBE_NIGHT;
          await animate(stop.hold, token, (p) =>
            m.jumpTo({ center: [wrapLng(lerp(from, SUN[0] + GLOBE_DAY, easeInOutQuad(p))), lat] }),
          );
          if (token.cancelled) break;
          i = (i + 1) % STOPS.length;
          continue;
        }
        const trail = TRAILS[stop.id];
        if (trail) {
          // On the Matterhorn, a MapLibre flag goes up on the summit when the trail gets there.
          const plant =
            stop.id === 'alps' && ml
              ? () => {
                  flagRef.current?.remove();
                  flagRef.current = new ml.Marker({
                    element: summitFlag(reduced),
                    anchor: 'bottom-left',
                    offset: [-7, 2],
                    // Always fully visible: MapLibre would fade a marker it thinks the terrain covers.
                    opacityWhenCovered: '1',
                  })
                    .setLngLat(highestNear(m, trail.path[trail.path.length - 1]))
                    .addTo(m);
                  // The cloth is a 3D plane around its pole: as the camera circles, it turns with the
                  // view — foreshortened side-on, seen from behind half way round.
                  const flagEl = flagRef.current.getElement();
                  const b0 = m.getBearing();
                  const turn = () => flagEl.style.setProperty('--turn', `${m.getBearing() - b0}deg`);
                  m.on('move', turn);
                  flagOff.current = () => m.off('move', turn);
                }
              : undefined;
          await followTrail(m, trail, token, reduced, plant);
          if (token.cancelled) break;
          await cancellableSleep(reduced ? 6500 : 2000, token);
          clearTrail(m);
        } else if (stop.drift && !reduced) {
          const d = stop.drift;
          const b0 = m.getBearing();
          const z0 = m.getZoom();
          const p0 = m.getPitch();
          await animate(stop.hold, token, (p) => {
            const k = easeInOutQuad(p);
            m.jumpTo({ bearing: b0 + d.degrees * k, zoom: z0 + d.zoom * k, pitch: lerp(p0, d.pitch, k) });
          });
        } else await cancellableSleep(stop.hold, token);
        i = (i + 1) % STOPS.length;
      }
    },
    [flyTo, setMode, reduced, ml, tour],
  );

  const pause = useCallback(
    (byUser: boolean) => {
      tokenRef.current.cancelled = true;
      if (byUser) userPausedRef.current = true;
      setPlaying(false);
      stopSpin();
      map?.stop();
      // Paused mid-trail or mid-flight: drop the tour's camera overrides so dragging behaves normally.
      map?.setTransformCameraUpdate(null);
      map?.setCenterClampedToGround(true);
    },
    [map],
  );

  // Scroll: expose progress (0 → 1 over the hero's height) as --hp; CSS pushes the map back,
  // masks and dims it, while the copy stays fully visible and scrolls with the page. The map's exit runs over
  // the first 60% so the very first wheel tick produces visible motion (it never feels stuck).
  useEffect(() => {
    const el = section.current;
    if (!el || reduced) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const runway = Math.max(1, el.offsetHeight * 0.6);
      const p = Math.min(1, Math.max(0, window.scrollY / runway));
      el.style.setProperty('--hp', p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll); // the runway depends on the hero's height
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
      el.style.removeProperty('--hp');
    };
  }, [reduced]);

  // Start the tour once the map is ready (unless the user prefers reduced motion).
  useEffect(() => {
    if (!map) return;
    // A click on the map never pauses the tour. Real exploration (drag, zoom, rotate, pitch)
    // holds the tour while the visitor is moving the map, then it resumes from the next stop
    // a few seconds after they let go — unless they paused it with the button.
    let resume = 0;
    const MOVING = new Set(['mousemove', 'pointermove', 'touchmove', 'wheel']);
    const onMove = (e: { originalEvent?: Event }) => {
      const t = e.originalEvent?.type;
      if (!t || !MOVING.has(t)) return; // clicks, taps and programmatic camera moves are ignored
      if (!tokenRef.current.cancelled) pause(false);
      window.clearTimeout(resume);
      resume = window.setTimeout(() => {
        // Not while the hero is off-screen: the visibility effect resumes it when it comes back.
        if (!userPausedRef.current && tokenRef.current.cancelled && visibleRef.current)
          runTour(map, (stopIdxRef.current + 1) % STOPS.length);
      }, 6000);
    };
    map.on('move', onMove);
    if (!reduced) {
      introDoneRef.current = true;
      if (!userPausedRef.current) runTour(map, 0);
    } else {
      map.jumpTo(globeCamera(STOPS[0].camera));
    }
    return () => {
      map.off('move', onMove);
      window.clearTimeout(resume);
      tokenRef.current.cancelled = true;
      stopSpin();
    };
  }, [map, reduced, pause, runTour]);

  // While each stop plays, warm the HTTP cache with what the NEXT stop needs: its viewport at the
  // destination zoom, wider rings at lower zooms for a pitched horizon, the terrain tiles, and the
  // style it switches to — so the camera lands on a drawn map instead of waiting for the network.
  const warmed = useRef(new Set<string>());
  useEffect(() => {
    if (!map || reduced) return;
    // Respect data-saver and slow links: the tour still plays, it just loads as it goes.
    if (!prefetchAllowed((navigator as Navigator & { connection?: Connection }).connection)) return;
    // Warm only the next stop: enough for the camera to land on a drawn map, without spending tens
    // of MB up front on stops the visitor may never watch. Finished URLs are remembered, and the
    // tile service worker (public/tile-sw.js) keeps them on disk for the next visit.
    const next = STOPS[(stopIdx + 1) % STOPS.length];
    const queue = [...new Set(prefetchUrls(map, next))].filter((u) => !warmed.current.has(u));
    const ctrl = new AbortController();
    const worker = async () => {
      while (queue.length && !ctrl.signal.aborted) {
        const u = queue.shift()!;
        warmed.current.add(u);
        try {
          const res = await fetch(u, {
            mode: 'cors',
            credentials: 'same-origin',
            priority: 'low',
            signal: ctrl.signal,
          } as RequestInit);
          // A style document points at its sprite: warm that too.
          if (u.endsWith('/styles/dark') || u.endsWith('/styles/liberty')) {
            const sprite = ((await res.json()) as { sprite?: string }).sprite;
            if (typeof sprite === 'string')
              queue.push(
                `${sprite}${devicePixelRatio > 1 ? '@2x' : ''}.json`,
                `${sprite}${devicePixelRatio > 1 ? '@2x' : ''}.png`,
              );
          }
        } catch {
          warmed.current.delete(u); // aborted or offline: try again next time
        }
      }
    };
    // Let the current stop's own tiles go first, then fetch four at a time at low priority.
    const t = window.setTimeout(() => void Promise.all([worker(), worker(), worker(), worker()]), 1500);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [map, stopIdx, reduced]);

  // Data-driven stop: roads by class + simulated vehicles moving along them.
  const dataStop = STOPS[stopIdx].id === 'tokyo' && mode === 'night';
  useEffect(() => {
    if (!map) return;
    const setVis = (v: 'visible' | 'none') => {
      for (const id of DATA_LAYERS) {
        if (map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== v) map.setLayoutProperty(id, 'visibility', v);
      }
    };
    const source = () => map.getSource(VEHICLE_SRC) as unknown as { setData(d: unknown): void } | undefined;
    if (!dataStop) {
      setVis('none');
      source()?.setData(EMPTY_FC);
      return;
    }
    setVis('visible');
    if (reduced || !visible) return;

    type Car = { path: [number, number][]; cum: number[]; len: number; d: number; v: number; c: string };
    let cars: Car[] = [];
    let raf = 0;
    let last = 0;
    let cancelled = false;
    const colour: Record<string, string> = { motorway: '#ffb86b', trunk: '#ffb86b', primary: '#f06cbc', secondary: '#82b4fe' };

    const seed = () => {
      if (cancelled) return;
      setVis('visible');
      if (!map.getLayer(ROADS_BY_CLASS.id)) return void map.once('idle', seed);
      const paths: { path: [number, number][]; c: string }[] = [];
      for (const f of map.queryRenderedFeatures({ layers: [ROADS_BY_CLASS.id] })) {
        const g = f.geometry;
        const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
        for (const l of lines)
          if (l.length > 1) paths.push({ path: l as [number, number][], c: colour[f.properties.class] ?? '#82b4fe' });
      }
      if (!paths.length) return void map.once('idle', seed);
      const pick = shuffle(paths).slice(0, 70);
      cars = pick.map(({ path, c }) => {
        const cum = [0];
        for (let i = 1; i < path.length; i++)
          cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
        const len = cum[cum.length - 1];
        return {
          path,
          cum,
          len,
          d: Math.random() * len,
          v: (0.00004 + Math.random() * 0.00005) * (c === '#ffb86b' ? 1.6 : 1),
          c,
        };
      });
      raf = requestAnimationFrame(frame);
    };
    const at = (car: Car): [number, number] => {
      let i = 1;
      while (i < car.cum.length - 1 && car.cum[i] < car.d) i++;
      const a = car.path[i - 1];
      const b = car.path[i];
      const seg = car.cum[i] - car.cum[i - 1] || 1;
      const t = (car.d - car.cum[i - 1]) / seg;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 40) return; // ~25 updates a second is plenty for dots
      const dt = last ? Math.min(100, now - last) / 16 : 1;
      last = now;
      for (const car of cars) car.d = (car.d + car.v * dt) % car.len;
      source()?.setData({
        type: 'FeatureCollection',
        features: cars.map((car) => ({
          type: 'Feature',
          properties: { c: car.c },
          geometry: { type: 'Point', coordinates: at(car) },
        })),
      });
    };
    // Seed once the camera has arrived and the roads are on screen.
    if (map.isMoving()) map.once('moveend', seed);
    else seed();
    map.triggerRepaint();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      source()?.setData(EMPTY_FC);
    };
  }, [map, dataStop, reduced, visible]);

  // Pause when the hero scrolls out of view; resume if the visitor had not paused it.
  useEffect(() => {
    if (!map || reduced || !introDoneRef.current) return;
    if (!visible) {
      if (!tokenRef.current.cancelled) pause(false);
    } else if (!userPausedRef.current && tokenRef.current.cancelled) {
      runTour(map, stopIdxRef.current);
    }
  }, [visible, map, reduced, pause, runTour]);

  // Choosing a stop restarts the tour from that stop (it keeps playing).
  const goTo = (i: number) => {
    if (!map) return;
    map.stop();
    userPausedRef.current = false;
    runTour(map, i);
  };

  const togglePlay = () => {
    if (!map) return;
    if (playing) pause(true);
    else {
      userPausedRef.current = false;
      runTour(map, (stopIdxRef.current + 1) % STOPS.length);
    }
  };

  const stop = STOPS[stopIdx];

  return (
    <section
      ref={section}
      className="ml-hero"
      data-scene
      data-theme="dark"
      // The menu over the hero is always white, on a soft gradient (site.css).
      data-nav-theme="dark"
      // Daylight close-ups get a lighter vignette over the map side, so terrain and city read bright.
      data-daylight={STOPS[stopIdx].mode === 'day' && STOPS[stopIdx].id !== 'globe' ? '' : undefined}
      aria-labelledby="hero-title"
    >
      <MapFrame
        ref={container}
        status={status}
        load={load}
        decorative
        className="ml-hero__map"
        label="Globe rendered live with MapLibre GL JS. Drag to explore; scroll to continue down the page."
      />
      <div className="ml-hero__vignette" aria-hidden />

      <div className="ml-hero__content ml-container ml-container--wide">
        <div className="ml-hero__copy">
          <p className="ml-eyebrow ml-hero__eyebrow ml-hero__layer" style={{ ['--depth' as string]: 1.6 }}>
            <span className="ml-hero__live-dot" aria-hidden /> Rendered live with MapLibre GL JS
          </p>
          <h1 id="hero-title" className="ml-hero__title ml-hero__layer" style={{ ['--depth' as string]: 1.2 }}>
            The world is yours to map.
          </h1>
          <p className="ml-hero__sub ml-hero__layer" style={{ ['--depth' as string]: 0.85 }}>
            Open-source map libraries for the web, mobile and beyond, governed by a community rather than one company. MapLibre
            itself needs no API key.
          </p>
          <div className="ml-btn-row ml-hero__ctas ml-hero__layer" style={{ ['--depth' as string]: 0.6 }}>
            <ButtonLink href="/developers/quickstart/" arrow>
              Start building
            </ButtonLink>
            <ButtonLink href="#ecosystem" variant="glass">
              See what’s included
            </ButtonLink>
          </div>
        </div>
      </div>

      <div className="ml-hero__dock ml-container ml-container--wide">
        <div className="ml-hero__tour" role="group" aria-label="Camera tour">
          <button
            type="button"
            className="ml-hero__tour-btn"
            onClick={togglePlay}
            aria-label={playing ? 'Pause camera tour' : 'Play camera tour'}
            disabled={!map}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <ol className="ml-hero__stops">
            {STOPS.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="ml-hero__stop"
                  aria-label={s.feature}
                  aria-current={i === stopIdx ? 'step' : undefined}
                  onClick={() => goTo(i)}
                  disabled={!map}
                >
                  <span className="ml-hero__stop-bar" aria-hidden>
                    <span
                      key={`${i}-${stopIdx}-${playing}-${runId}`}
                      data-run={playing && i === stopIdx}
                      style={{ animationDuration: `${stopMs(s)}ms` }}
                    />
                  </span>
                  <span className="ml-hero__stop-label">{s.feature}</span>
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="ml-hero__tour-btn"
            onClick={() => goTo(0)}
            aria-label="Restart the tour from the beginning"
            title="Restart"
            disabled={!map}
          >
            <Reset size={15} />
          </button>
        </div>
        <div className="ml-hero__placewrap">
          {/* The hero map has no attribution control: each stop's credits are its own footnote, numbered right after
              the stop's bold name; the number's link names the stop */}
          <p className="ml-hero__place" aria-live={playing ? 'off' : 'polite'}>
            <span>{stop.feature}</span>
            <FootnoteRef k={stop.note} label={`sources for ${stop.feature}`} /> · {stop.place}
          </p>
        </div>
      </div>
    </section>
  );
}

/** The tour's pure pieces (no map needed), exported for tests. */
export const heroInternals = {
  rampIn,
  rampInEndSpeed,
  glideOut,
  prefetchAllowed,
  newTour,
  STOPS,
  SUN,
  GLOBE_NIGHT,
  GLOBE_DAY,
  flightMs,
  stopMs,
  switchAt,
  augment,
  tilesFor,
  stopCameras,
  globeCamera,
  smallGlobe,
  basePadding,
  cornerPadding,
};
