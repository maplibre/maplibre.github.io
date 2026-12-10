'use client';

/*
 * "Inside a map" (every map is a stack of layers): a scroll-driven 3D exploded view of a vector map. As the visitor scrolls
 * through the section the map's layers (src/content/layers.ts) arrive one by one in a three.js
 * scene, assemble into one map, and hand over to a live MapLibre map of the same view. Visitors can
 * also drive it by hand (play, explode, assemble, rotate, pick a layer). The scene is captured from a
 * real map once the section is near (capture.ts) and rendered by ExplodedScene, loaded on demand
 * like GSAP (useGsap.ts). Scroll progress maps to scene state in sceneProgress.ts.
 */

import { clientOnly } from '@/lib/clientOnly';
import { useCallback, useEffect, useRef, useState } from 'react';
import type GsapDefault from 'gsap';
import { useInView, useMapLibre, useMediaQuery, useReducedMotion } from '@/lib/hooks';
import { loadMapLibre, supportsWebGL2 } from '@/lib/maplibre';
import { STYLE } from '@/lib/mapStyles';
import { mapLayers, SCENE_VIEW } from '@/content/layers';
import { MapFrame } from '@/components/maps/MapFrame';
import { MapLoader } from '@/components/maps/MapLoader';
import { CodeBlock } from '@/components/site/CodeBlock';
import { ArrowRight, Assemble, Close, Explode, Pause, Play, Plus, Reset, Rotate } from '@/components/site/Icons';
import { captureScene, type SceneCapture } from './capture';
import { useGsap } from './useGsap';
import { N, fromProgress } from './sceneProgress';
import type { CameraApi, SceneState } from './ExplodedScene';
import { ScrollCue, ArrowLink } from '@/components/ui';
import { FootnoteRef } from '@/components/footnotes';

const ExplodedScene = clientOnly(() => import('./ExplodedScene').then((m) => m.ExplodedScene));
const LayerDemo = clientOnly(() => import('./LayerDemo').then((m) => m.LayerDemo));

export function ExplodedSection() {
  const section = useRef<HTMLElement>(null);
  const near = useInView(section, { rootMargin: '800px', once: true });
  const reduced = useReducedMotion();
  const narrow = useMediaQuery('(max-width: 960px)');

  const [capture, setCapture] = useState<SceneCapture | null>(null);
  const [progress, setProgress] = useState<{ p: number; label: string }>({ p: 0, label: 'Preparing' });
  const [failed, setFailed] = useState(false);

  const state = useRef<SceneState>({ explode: 1, assembly: 0 });
  const camera = useRef<CameraApi>(null);
  const [selected, setSelected] = useState<number | null>(null);
  /** The story panel's details are open; without a picked layer they follow the scroll. */
  const [details, setDetails] = useState(false);
  const scrollLinkedRef = useRef(true);
  const controlScroll = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const revealedRef = useRef(false);
  /** The tilt that follows the reveal; cleared if the reveal is undone or the section unmounts. */
  const tiltTimer = useRef(0);
  const [stage, setStage] = useState(0);
  const timeline = useRef<ReturnType<typeof GsapDefault.timeline> | null>(null);
  const anim = useGsap(near);

  /* ---------- capture the scene once, when the section approaches ---------- */
  useEffect(() => {
    if (!near || capture || failed) return;
    if (!supportsWebGL2()) {
      setFailed(true);
      return;
    }
    let alive = true;
    loadMapLibre()
      .then((ml) => captureScene(ml, (p, label) => alive && setProgress({ p, label })))
      .then((c) => alive && setCapture(c))
      .catch((err) => {
        console.error('[exploded] capture failed', err);
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [near, capture, failed]);

  /* ---------- live map revealed at the end ---------- */
  const liveRef = useRef<HTMLDivElement>(null);
  const {
    map: live,
    status: liveStatus,
    load: liveLoad,
  } = useMapLibre(
    liveRef,
    (ml, el) => {
      const zoom = SCENE_VIEW.zoom + Math.log2(el.clientHeight / SCENE_VIEW.size);
      return new ml.Map({
        container: el,
        style: STYLE.liberty,
        center: SCENE_VIEW.center,
        zoom,
        maxPitch: 80,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
    },
    !!capture,
  );

  const setReveal = useCallback(
    async (on: boolean) => {
      if (revealedRef.current === on) return;
      revealedRef.current = on;
      const d = reduced ? 0 : 1.1;
      if (on) {
        setSelected(null);
        camera.current?.setAutoRotate(false);
        setRotating(false);
        if (live) {
          const el = live.getContainer();
          live.jumpTo({
            center: SCENE_VIEW.center,
            zoom: SCENE_VIEW.zoom + Math.log2(el.clientHeight / SCENE_VIEW.size),
            pitch: 0,
            bearing: 0,
          });
        }
        await camera.current?.toTopDown(d);
        if (!revealedRef.current) return;
        setRevealed(true);
        if (live && !reduced) {
          const m = live;
          window.clearTimeout(tiltTimer.current);
          tiltTimer.current = window.setTimeout(
            () => revealedRef.current && m.easeTo({ pitch: 58, bearing: -28, zoom: m.getZoom() + 0.5, duration: 3200 }),
            500,
          );
        }
      } else {
        setRevealed(false);
        window.clearTimeout(tiltTimer.current);
        live?.stop();
        camera.current?.fromTopDown(d);
      }
    },
    [live, reduced],
  );

  /* ---------- scroll-linked progression ---------- */
  useEffect(() => {
    if (!capture || reduced || !section.current || !anim) return;
    const { gsap, ScrollTrigger } = anim;
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (!scrollLinkedRef.current) {
          // Manual control holds until the visitor scrolls on a little; then scroll drives again.
          if (Math.abs(self.scroll() - controlScroll.current) < 160) return;
          relink();
          // scrolling on: open details follow the build again instead of the layer that was picked
          setSelected(null);
        }
        const s = fromProgress(self.progress);
        gsap.to(state.current, { explode: s.explode, assembly: s.assembly, duration: 0.5, ease: 'power2.out', overwrite: true });
        setStage(Math.min(N, Math.ceil(s.assembly)));
        setReveal(s.reveal);
      },
      onLeave: () => relink(),
      onLeaveBack: () => relink(),
    });
    // Start from wherever the page is already scrolled to, e.g. after a reload.
    const s = fromProgress(st.progress);
    state.current.explode = s.explode;
    state.current.assembly = s.assembly;
    return () => st.kill();
  }, [capture, reduced, setReveal, anim]);

  // Reduced motion: present the complete exploded stack, controlled manually.
  useEffect(() => {
    if (reduced) {
      state.current = { explode: 1, assembly: N };
      scrollLinkedRef.current = false;
      setStage(N);
    }
  }, [reduced]);

  // Jump straight to the end of the build: the assembled scene opening into the live map.
  const skipToLive = () => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * 0.93, behavior: reduced ? 'auto' : 'smooth' });
  };

  const relink = () => {
    if (scrollLinkedRef.current) return;
    timeline.current?.kill();
    setPlaying(false);
    scrollLinkedRef.current = true;
  };

  const takeControl = () => {
    controlScroll.current = window.scrollY;
    scrollLinkedRef.current = false;
  };

  /* ---------- manual controls ---------- */
  const tweenTo = (s: Partial<SceneState>, duration = 1) => {
    if (!anim) return void Object.assign(state.current, s);
    anim.gsap.to(state.current, { ...s, duration: reduced ? 0 : duration, ease: 'power3.inOut', overwrite: true });
  };

  const explode = () => {
    takeControl();
    timeline.current?.kill();
    setPlaying(false);
    setReveal(false);
    setStage(N);
    tweenTo({ explode: 1, assembly: N });
  };

  const assemble = () => {
    takeControl();
    timeline.current?.kill();
    setPlaying(false);
    setSelected(null);
    setStage(N);
    tweenTo({ explode: 0, assembly: N });
  };

  const autoplay = () => {
    takeControl();
    if (timeline.current && playing) {
      timeline.current.pause();
      setPlaying(false);
      return;
    }
    if (timeline.current && !timeline.current.isActive() && timeline.current.progress() < 1) {
      timeline.current.play();
      setPlaying(true);
      return;
    }
    timeline.current?.kill();
    if (!anim) return;
    setSelected(null);
    setReveal(false);
    const tl = anim.gsap.timeline({ onComplete: () => setPlaying(false) });
    tl.set(state.current, { assembly: 0, explode: 1 });
    tl.call(() => setStage(0));
    tl.to({}, { duration: reduced ? 0 : 0.6 });
    for (let i = 1; i <= N; i++) {
      tl.to(state.current, { assembly: i, duration: reduced ? 0 : 0.9, ease: 'power2.out' });
      tl.call(() => setStage(i));
    }
    tl.to(state.current, { explode: 0, duration: reduced ? 0 : 1.4, ease: 'power3.inOut' }, '+=0.4');
    tl.call(() => void setReveal(true), [], '+=0.3');
    timeline.current = tl;
    setPlaying(true);
  };

  const select = (i: number | null) => {
    if (i === null) {
      setSelected(null);
      setDetails(false);
      return;
    }
    takeControl();
    timeline.current?.kill();
    setPlaying(false);
    setReveal(false);
    setStage(N);
    if (state.current.explode < 0.85 || state.current.assembly < N) tweenTo({ explode: 1, assembly: N }, 0.8);
    setSelected(i);
    setDetails(true);
  };

  const resetView = () => {
    takeControl();
    setReveal(false);
    camera.current?.setAutoRotate(false);
    setRotating(false);
    camera.current?.reset();
  };

  const toggleRotate = () => {
    takeControl();
    const next = !rotating;
    setRotating(next);
    camera.current?.setAutoRotate(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSelected(null);
      setDetails(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(
    () => () => {
      timeline.current?.kill();
      window.clearTimeout(tiltTimer.current);
    },
    [],
  );

  const picked = selected !== null ? mapLayers[selected] : null;
  // The layer the story panel talks about: the picked one, else the latest to arrive.
  const storyLayer = picked ?? (stage > 0 && !revealed ? mapLayers[stage - 1] : null);
  // Open details show the picked layer, or else keep in step with the scroll-driven build.
  const current = details ? storyLayer : null;
  const caption = current
    ? { k: String(current.index).padStart(2, '0'), t: current.title, d: current.summary }
    : stage === 0
      ? { k: '00', t: 'A blank canvas', d: 'Every MapLibre map starts empty. Scroll to build one, layer by layer.' }
      : stage <= N && !revealed
        ? { k: String(stage).padStart(2, '0'), t: mapLayers[stage - 1].title, d: mapLayers[stage - 1].summary }
        : { k: '✓', t: 'A live MapLibre map', d: 'The same view, now rendered in real time. Drag, rotate and zoom.' };

  return (
    <section
      ref={section}
      id="exploded"
      className="ml-xsec"
      data-scene
      data-reverse-ok
      data-theme="dark"
      data-nav-theme="dark"
      data-showcase
      data-scroll-linked={!reduced}
      aria-labelledby="exploded-title"
    >
      <div className="ml-xsec__sticky">
        <div className="ml-xsec__head ml-container ml-container--wide">
          <div>
            <p className="ml-eyebrow">Inside a map</p>
            <h2 id="exploded-title" className="ml-h2">
              Every map is a stack of layers.
            </h2>
            <p className="ml-xsec__lead">
              Scroll to build a real map of San Francisco one layer at a time, then explore the finished map live.
              <FootnoteRef k="exploded" />
            </p>
          </div>
        </div>

        <div className="ml-xsec__stage">
          {/* Scroll hint until the stack starts building; gone once the live map is revealed */}
          {capture && !reduced && (
            <ScrollCue label="Scroll to build the map" hidden={stage >= 2 || revealed} className="ml-xsec__cue" />
          )}
          {capture ? (
            <ExplodedScene
              ref={camera}
              capture={capture}
              state={state}
              selected={selected}
              onSelect={select}
              showLabels={!narrow}
              reduced={reduced}
            />
          ) : (
            <div className="ml-xsec__loading">
              {failed ? (
                <div className="ml-map-frame__fallback-inner">
                  <strong>3D view unavailable</strong>
                  <span className="ml-muted ml-small">This view needs WebGL 2. You can still explore each layer below.</span>
                </div>
              ) : (
                <MapLoader announce label={`Rendering map layers · ${progress.label}`} progress={progress.p} />
              )}
            </div>
          )}

          <div className="ml-xsec__live" data-visible={revealed} aria-hidden={!revealed}>
            <MapFrame
              ref={liveRef}
              status={liveStatus}
              load={liveLoad}
              className="ml-xsec__live-map"
              label="Live MapLibre map of San Francisco"
            />
            <div className="ml-xsec__live-chip">
              <span className="ml-hero__live-dot" aria-hidden /> Live map · drag, rotate, zoom
              <button type="button" className="ml-btn ml-btn--sm ml-btn--glass" onClick={explode}>
                <Explode size={14} /> Explode again
              </button>
            </div>
          </div>

          {/*
            One panel for the whole story: the rail of all seven layers, the layer being built (or the
            one picked), and behind the + button its live demo, capabilities, code and docs.
          */}
          <aside
            className="ml-xsec__story"
            data-open={!!current}
            aria-label="Map layers"
            style={{ ['--layer-color' as string]: storyLayer?.color ?? 'var(--ml-blue-300)' }}
          >
            <ol className="ml-xsec__rail" aria-label="Map layers">
              {mapLayers.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    aria-label={`Layer ${l.index}: ${l.title}`}
                    aria-pressed={selected === l.index - 1}
                    data-arrived={stage >= l.index || !!current}
                    onClick={() => select(selected === l.index - 1 ? null : l.index - 1)}
                    style={{ ['--c' as string]: l.color }}
                  />
                </li>
              ))}
            </ol>
            <div className="ml-xsec__story-head">
              <p className="ml-xsec__story-k">{caption.k}</p>
              {/* Where the visitor is in the build */}
              <p className="ml-xsec__count">
                {revealed ? 'The live map' : stage === 0 ? `${N} layers` : `Layer ${Math.min(stage, N)} of ${N}`}
              </p>
              {storyLayer && (
                <button
                  type="button"
                  className="ml-xsec__story-toggle"
                  aria-expanded={!!current}
                  aria-controls="xsec-details"
                  aria-label={current ? 'Hide layer details' : `Show details for ${storyLayer.title}`}
                  onClick={() => {
                    if (current) {
                      setSelected(null);
                      setDetails(false);
                    } else setDetails(true); // open without leaving the scroll: details follow the build
                  }}
                >
                  {current ? <Close size={16} /> : <Plus size={16} />}
                </button>
              )}
            </div>
            <div className="ml-xsec__story-text" aria-live="polite">
              <h3 className="ml-xsec__story-t">{caption.t}</h3>
              <p className="ml-xsec__story-b">{storyLayer ? storyLayer.contribution : caption.d}</p>
            </div>
            {current && (
              <div id="xsec-details" className="ml-xsec__details">
                <LayerDemo key={current.id} id={current.id} />
                <ul className="ml-xpanel__caps">
                  {current.capabilities.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <CodeBlock code={current.code.code} lang={current.code.lang} title={current.code.title} maxHeight={220} />
                <div className="ml-xpanel__links">
                  {current.docs.map((d) => (
                    <ArrowLink key={d.href} href={d.href}>
                      {d.label}
                    </ArrowLink>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        <div className="ml-xsec__controls ml-container ml-container--wide">
          <div className="ml-xsec__toolbar" role="toolbar" aria-label="Exploded view controls">
            <button type="button" onClick={explode} disabled={!capture} aria-label="Explode the layers">
              <Explode size={16} /> <span>Explode</span>
            </button>
            <button type="button" onClick={assemble} disabled={!capture} aria-label="Assemble the layers">
              <Assemble size={16} /> <span>Assemble</span>
            </button>
            <button
              type="button"
              onClick={autoplay}
              disabled={!capture}
              aria-pressed={playing}
              aria-label={playing ? 'Pause auto-play' : 'Auto-play through the layers'}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />} <span>{playing ? 'Pause' : 'Auto-play'}</span>
            </button>
            <span className="ml-xsec__sep" aria-hidden />
            <button type="button" onClick={toggleRotate} disabled={!capture} aria-pressed={rotating} aria-label="Rotate">
              <Rotate size={16} />
            </button>
            <button type="button" onClick={resetView} disabled={!capture} aria-label="Reset camera">
              <Reset size={16} />
            </button>
          </div>
          {!reduced && !revealed && (
            <button type="button" className="ml-xsec__skip ml-link-arrow" onClick={skipToLive}>
              Skip to the live map <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
