'use client';

/**
 * The site's shared React hooks: visibility, media queries and save-data, the MapLibre map
 * lifecycle, GitHub data with a recorded fallback, and a hydration-safe shuffle.
 *
 * Kept as one file on purpose: the islands plugin names it by path in its LOADERS set
 * (src/lib/islands/plugin.ts), so importing a hook from here for anything other than a map does
 * not make an island "heavy". Splitting or moving it would need that list changed too.
 */

import { useEffect, useRef, useState, type RefObject } from 'react';
import { loadMapLibre, supportsWebGL2, type MapLibre, type MLMap } from './maplibre';
import githubSnapshot from '@/content/generated/github-snapshot.json';
import { latestEntry } from './observe';

/** Recorded GitHub figures (scripts/github-snapshot.mjs), shown at once and if GitHub is unavailable. */
const SNAPSHOT = githubSnapshot as Record<string, unknown>;

/* ---------- Visibility ---------- */

/**
 * Whether `ref` intersects the viewport (grown by `rootMargin`). With `once`, it stays true after the
 * first time. True at once where IntersectionObserver is missing; false before the first observation.
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { rootMargin = '0px', once = false, threshold = 0 }: { rootMargin?: string; once?: boolean; threshold?: number } = {},
) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        // once: any entry in view counts (a fast fling through still fires); else the newest state
        if (once ? entries.some((e) => e.isIntersecting) : latestEntry(entries).isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, once, threshold]);
  return inView;
}

/* ---------- Media queries and save-data ---------- */

/**
 * The visitor asked to save data: Chrome's "Lite mode"/Data Saver (navigator.connection.saveData) or
 * the prefers-reduced-data media query. Live maps then wait for a tap instead of downloading tiles.
 */
function useSaveData() {
  const [save, setSave] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-data: reduce)');
    const conn = (
      navigator as Navigator & {
        connection?: {
          saveData?: boolean;
          addEventListener?: typeof addEventListener;
          removeEventListener?: typeof removeEventListener;
        };
      }
    ).connection;
    const update = () => setSave(mq.matches || conn?.saveData === true);
    update();
    mq.addEventListener('change', update);
    conn?.addEventListener?.('change', update);
    return () => {
      mq.removeEventListener('change', update);
      conn?.removeEventListener?.('change', update);
    };
  }, []);
  return save;
}

/** Whether the visitor asked for reduced motion, kept live. False in the server HTML and the first render. */
export function useReducedMotion() {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

/** Whether the media `query` matches, kept live as it changes. False in the server HTML and the first render. */
export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatch(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return match;
}

/* ---------- MapLibre map lifecycle ---------- */

export type MapStatus = 'idle' | 'loading' | 'ready' | 'unsupported' | 'error' | 'held';

/**
 * Whether `ref` is within ~1.5 screens of the viewport. Turning false waits a few seconds, so a quick
 * scroll past and back never tears a map down. Always true when `active` is false.
 */
function useNearView(ref: RefObject<HTMLElement | null>, active: boolean) {
  const [near, setNear] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    let t = 0;
    const io = new IntersectionObserver(
      (entries) => {
        window.clearTimeout(t);
        if (latestEntry(entries).isIntersecting) setNear(true);
        else t = window.setTimeout(() => setNear(false), 4000);
      },
      { rootMargin: '150% 0px' },
    );
    io.observe(el);
    return () => {
      window.clearTimeout(t);
      io.disconnect();
    };
  }, [ref, active]);
  return near;
}

/** An error before the first load that is not about one tile or source: the style itself failed. */
export function isStyleFailure(e: object, map: { loaded(): boolean } | null) {
  return !!map && !map.loaded() && !('sourceId' in e && e.sourceId) && !('tile' in e && e.tile);
}

/**
 * Creates a MapLibre map inside `ref` once `enabled` becomes true, and removes it on unmount.
 * The factory runs once; use the returned `map` in effects to react to state changes.
 */
export function useMapLibre(
  ref: RefObject<HTMLDivElement | null>,
  factory: (ml: MapLibre, container: HTMLDivElement) => MLMap,
  enabled = true,
  /**
   * Park the map while it is far off-screen: after `park` is true and the container has been more
   * than ~1.5 screens away for a few seconds, the map is removed (freeing its WebGL context, memory
   * and GPU time) and created again when it comes back near. Tiles come back from the cache.
   */
  { park = false }: { park?: boolean } = {},
) {
  const nearView = useNearView(ref, park);
  // Saving data: hold the map (and its tiles) until the visitor asks for it
  const saveData = useSaveData();
  const [asked, setAsked] = useState(false);
  const held = saveData && !asked;
  const [state, setState] = useState<{ map: MLMap | null; ml: MapLibre | null; status: MapStatus }>({
    map: null,
    ml: null,
    status: 'idle',
  });
  const factoryRef = useRef(factory);
  factoryRef.current = factory;

  const live = enabled && !held && (!park || nearView);
  useEffect(() => {
    if (!live || !ref.current) return;
    if (!supportsWebGL2()) {
      setState((s) => ({ ...s, status: 'unsupported' }));
      return;
    }
    let map: MLMap | null = null;
    let cancelled = false;
    setState((s) => ({ ...s, status: 'loading' }));
    loadMapLibre()
      .then((ml) => {
        if (cancelled || !ref.current) return;
        map = factoryRef.current(ml, ref.current);
        map.on('error', (e) => {
          // Tile/network hiccups are expected on public endpoints; keep the map alive.
          if (import.meta.env.DEV) console.warn('[map]', e.error?.message ?? e);
          // But a style that never loads would leave the spinner up forever: show the error state.
          if (!cancelled && isStyleFailure(e, map)) setState((s) => ({ ...s, status: 'error' }));
        });
        map.once('load', () => {
          if (!cancelled) setState({ map, ml, status: 'ready' });
        });
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setState((s) => ({ ...s, status: 'error' }));
      });
    return () => {
      cancelled = true;
      map?.remove();
      setState({ map: null, ml: null, status: 'idle' });
    };
  }, [live, ref]);

  // `held` reports as a status so every MapFrame can offer the button with no extra wiring
  return held ? { ...state, status: 'held' as MapStatus, load: () => setAsked(true) } : { ...state, load: undefined };
}

/* ---------- GitHub (public, unauthenticated, cached per session) ---------- */

async function cachedJson<T>(url: string): Promise<T> {
  const key = `gh:${url}`;
  try {
    const hit = sessionStorage.getItem(key);
    if (hit) return JSON.parse(hit) as T;
  } catch {
    /* storage unavailable */
  }
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const data = (await res.json()) as T;
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* quota */
  }
  return data;
}

/** GitHub data for `path`: recorded figures at once (also in the server HTML), live data once `enabled`. */
export function useGitHub<T>(path: string | null, enabled = true) {
  // Real figures from the recorded snapshot at once (no dashes while loading or when GitHub is slow or
  // rate-limited); live data replaces them when it arrives.
  const snap = (path ? (SNAPSHOT[path] as T | undefined) : undefined) ?? null;
  const [data, setData] = useState<T | null>(snap);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!path || !enabled) return;
    let alive = true;
    // A new path (e.g. another repository picked) never shows the previous one's data.
    const recorded = (SNAPSHOT[path] as T | undefined) ?? null;
    setData(recorded);
    setError(false);
    cachedJson<T>(`https://api.github.com/${path}`)
      .then((d) => alive && setData(d))
      .catch(() => alive && (recorded ? setData(recorded) : setError(true)));
    return () => {
      alive = false;
    };
  }, [path, enabled]);
  return { data, error };
}

/* ---------- Shuffle ---------- */

/** A shuffled copy (Fisher–Yates: every order equally likely). `random` is injectable for tests. */
export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Returns the list in a fresh random order on every page load. Static HTML renders the
 * original order; `ready` turns true once shuffled so callers can avoid a visible reorder.
 */
export function useShuffled<T>(list: readonly T[]) {
  const [state, setState] = useState<{ items: readonly T[]; ready: boolean }>({ items: list, ready: false });
  useEffect(() => {
    setState({ items: shuffle(list), ready: true });
  }, [list]);
  return state;
}
