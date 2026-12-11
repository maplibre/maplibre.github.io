/**
 * The home hero's camera tour, without React: the stops and their timing, the Sun's place, the
 * per-hero tour state, the cameras each stop uses (and the tiles to prefetch for them), and the
 * map-driving animations (trail follow, still-camera orbit, summit search). Plain module (no
 * 'use client'): it is bundled with the Hero island (src/components/sections/Hero.tsx), and the
 * tests reach its pure parts through `heroInternals` there. The map style it flies through is built
 * in heroStyle.ts.
 */
import { GLYPHS, STYLE, TERRAIN_SOURCE } from '@/lib/mapStyles';
import type { MLMap } from '@/lib/maplibre';
import { easeInOutQuad, easeOutCubic, lerp } from '@/lib/ease';
import { subsolarPoint } from '@/lib/sun';
import { lengths, profileAt, railHeading, routeTo, smoothPath, smoothProfile } from '@/lib/trail';
import { TRAILS, type Trail } from './heroTrails';
import type { FootnoteKey } from '@/content/footnotes';

export type Mode = 'night' | 'day';

/*
 * The hero is one continuous shot: a westward circumnavigation that follows the clock: night → dawn → day →
 * golden hour → night. Every flight travels west and every move eases in and out.
 *
 *  1 Cold open   close on the curved Earth's limb, slow drift (3 s, first time only)
 *  2 Reveal      pull back to the whole globe, at night
 *  3 Sunrise     glide west across the terminator into daylight
 *  4 The climb   dive into the Alps (crisp morning), follow the Lion ridge (the border line) to the top, plant the flag,
 *                circle the summit, crane up
 *  5 Crossing    long, slow Atlantic glide; the relief flattens away
 *  6 The city    New York at golden hour: oblique establishing shot → bird's-eye run up West
 *                Street → rise to a side profile around One World Trade Center
 *  7 Nightfall   Pacific crossing; day turns to night at the top of the arc
 *  8 Neon        slow push-in and arc over Shinjuku while the traffic flows
 *  9 Return      rise back to the night globe; the loop closes
 *
 * Each stop's tiles (along its whole camera path), styles, sprites and label fonts are prefetched
 * ahead of the camera — see prefetchUrls() and stopCameras().
 */
export interface Stop {
  id: string;
  feature: string;
  place: string;
  /** The page footnote naming the sources this stop shows; the caption's footnote number links to it. */
  note: FootnoteKey;
  mode: Mode;
  hold: number;
  camera: { center: [number, number]; zoom: number; pitch: number; bearing: number };
  /** A slow camera move over the hold (for stops without a trail): arc, push-in, tilt. */
  drift?: { degrees: number; zoom: number; pitch: number };
}

export const STOPS: Stop[] = [
  {
    id: 'globe',
    note: 'hero-globe',
    feature: 'Globe projection',
    place: 'Earth, lit as it is right now',
    // Dark style: the night side's city lights glow on it, the day side reads as lit by the Sun.
    mode: 'night',
    // Night → sunrise → day: a 100° glide across the terminator.
    hold: 9500,
    camera: { center: [-28, 24], zoom: 4.65, pitch: 0, bearing: 0 },
  },
  {
    id: 'alps',
    note: 'hero-terrain',
    feature: '3D terrain',
    place: 'Matterhorn, Swiss Alps',
    mode: 'day',
    // The trail: 7 s drawing up the ridge (camera still), 16 s circling the summit flag, 2 s rest.
    hold: 25000,
    camera: { center: [7.6586, 45.9763], zoom: 12.6, pitch: 74, bearing: -58 },
  },
  {
    id: 'nyc',
    note: 'hero-buildings',
    feature: '3D buildings',
    place: 'Lower Manhattan, New York',
    mode: 'day',
    // The run up West Street (14 s: oblique → bird's-eye), the side-profile orbit (10 s), 2 s rest.
    hold: 26000,
    camera: { center: [-74.0122, 40.7063], zoom: 15.7, pitch: 62, bearing: 29 },
  },
  {
    id: 'tokyo',
    note: 'hero-data',
    feature: 'Data-driven styling',
    place: 'Shinjuku, Tokyo',
    mode: 'night',
    hold: 11000,
    camera: { center: [139.6993, 35.6905], zoom: 15, pitch: 64, bearing: -40 },
    // Neon: push in and arc over the towers while the traffic flows.
    drift: { degrees: 34, zoom: 0.75, pitch: 58 },
  },
];

export const ROUTE_SRC = 'ml-route';

function routeData(trail: Trail, len: number[], t: number) {
  const { line, head } = routeTo(trail.path, len, t);
  const properties = { c: trail.color };
  return {
    type: 'FeatureCollection' as const,
    features: [
      { type: 'Feature' as const, properties, geometry: { type: 'LineString' as const, coordinates: line } },
      { type: 'Feature' as const, properties, geometry: { type: 'Point' as const, coordinates: head } },
    ],
  };
}
export const EMPTY_FC = { type: 'FeatureCollection' as const, features: [] };

/** Every flight between stops takes the same time, so the tour keeps one rhythm. */
const FLIGHT_MS = 8500;
/** …except the long, slow glide from the Alps across the Atlantic to New York. */
export const flightMs = (stop: Stop) => (stop.id === 'nyc' ? 12000 : FLIGHT_MS);
/** The globe chapter: a small Earth spins once, then the camera comes in to the big corner view. */
export const GLOBE_SPIN_MS = 5500;
export const GLOBE_IN_MS = 3500;
/** How long a stop lasts, start to finish (drives its progress bar). */
export const stopMs = (stop: Stop) => flightMs(stop) + stop.hold + (stop.id === 'globe' ? GLOBE_SPIN_MS + GLOBE_IN_MS : 0);
/** Where in a flight the day/night style switches: near the top of the arc, when the map is far away. */
const SWITCH_AT = 0.42;
/**
 * …except leaving the globe for the Alps: the globe ends over daylight, so the day style takes over
 * right as the camera departs and the whole descent reads as one move into the day-lit Alps.
 */
export const switchAt = (stop: Stop) => (stop.id === 'alps' ? 0.08 : stop.id === 'globe' ? 0.12 : SWITCH_AT);

/** The moment the page opened: the Sun is placed where it is now. */
const EARTH_TIME = typeof window === 'undefined' ? new Date(0) : new Date();
export const SUN = subsolarPoint(EARTH_TIME);

/**
 * What the tour is showing right now. Styles are rebuilt from it on every restyle, so each hero
 * keeps its own (see `newTour`), never shared between maps or remounts.
 */
export interface TourState {
  /** The stop whose look (sky, light) is on. */
  lookId: string;
  /** Whether the style carries the Sun's light: only while the tour is on the globe. */
  sunLit: boolean;
  terrainOn: boolean;
  reliefOn: boolean;
  /** The terrain exaggeration right now (it ramps in and out), so a restyle mid-ramp keeps it. */
  terrainExag: number;
  terrainRamp: number;
}
// The tour opens on the globe: Sun-lit, no hillshade, no 3D terrain.
export const newTour = (): TourState => ({
  lookId: 'globe',
  sunLit: true,
  terrainOn: false,
  reliefOn: false,
  terrainExag: 0,
  terrainRamp: 0,
});

/**
 * Hillshade only in the Alps. From space it drew as blocky patches (elevation tiles arriving at
 * different zooms) and washed out the day side, for detail you cannot see at that distance.
 */
export const hasRelief = (id: string) => id === 'alps';
/**
 * 3D terrain only in the Alps. On the globe it would be invisible at that distance yet still cost
 * the most of anything: every layer redrawn onto the terrain surface, plus ~150 elevation tiles.
 */
export const hasTerrain = (id: string) => id === 'alps';

/** The Network Information API, where the browser has it. */
export interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}
/** Prefetch the next stop unless the visitor saves data or is on a slow (2G/3G) connection. */
export const prefetchAllowed = (c?: Connection) =>
  !c || (!c.saveData && !['slow-2g', '2g', '3g'].includes(c.effectiveType ?? ''));

/** Degrees east of the subsolar point: the globe opens deep in the night and ends in full day. */
export const GLOBE_NIGHT = 125;
export const GLOBE_DAY = 25;
export const wrapLng = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180;
export function globeCamera(camera: Stop['camera']): Stop['camera'] {
  return { ...camera, center: [wrapLng(SUN[0] + GLOBE_NIGHT), 22] };
}
/** Keep the map's subject clear of the headline: above it on phones, to the right of it on wider screens. */
export function basePadding(el: HTMLElement) {
  const narrow = el.clientWidth < 720;
  return narrow
    ? { top: 0, left: 0, right: 0, bottom: Math.round(el.clientHeight * 0.42) }
    : { top: 0, bottom: 0, right: 0, left: Math.round(el.clientWidth * 0.34) };
}
/**
 * The corner view: a quarter of the Earth fills the screen from one corner to the other. The
 * globe's centre sits at the bottom-right corner, so its curved edge sweeps from the top edge down
 * to the bottom-left corner.
 */
export function cornerPadding(el: HTMLElement) {
  const narrow = el.clientWidth < 720;
  const w = el.clientWidth;
  const h = el.clientHeight;
  return narrow
    ? { top: Math.round(h * 0.55), left: Math.round(w * 0.7), right: 0, bottom: 0 }
    : { top: Math.round(h * 0.92), left: Math.round(w * 0.9), right: 0, bottom: 0 };
}
/** The opening: the whole Earth, small, facing the night side. */
export function smallGlobe(narrow: boolean): Stop['camera'] {
  return { center: [wrapLng(SUN[0] + GLOBE_NIGHT), 18], zoom: narrow ? 1.28 : 1.98, pitch: 0, bearing: 0 }; // +0.38 zoom = 1.3× the size
}

/** Tile URLs covering a camera: the visible tiles at the source's zoom plus wider, coarser rings. */
export function tilesFor(
  tpl: string,
  camera: Stop['camera'],
  tileSize: number,
  maxzoom: number,
  vw: number,
  vh: number,
  /** Only the sharpest zoom level (for in-between cameras along a path). */
  sharpOnly = false,
) {
  const out: string[] = [];
  const [lng, lat] = camera.center;
  // A 256px source is drawn one zoom level deeper than a 512px one.
  const base = Math.min(maxzoom, Math.floor(camera.zoom + (tileSize === 256 ? 1 : 0)));
  // Steep pitch shows the horizon, drawn from lower zooms over a wider area.
  const levels = sharpOnly ? [0] : camera.pitch > 40 ? [0, 1, 2] : [0, 1];
  for (const d of levels) {
    const z = base - d;
    if (z < 0) continue;
    const n = 2 ** z;
    const scale = 2 ** (camera.zoom + (tileSize === 256 ? 1 : 0) - z); // on-screen size of one tile ÷ tileSize
    const r = Math.min(4, Math.ceil(Math.hypot(vw, vh) / 2 / (tileSize * scale)) + (d ? 1 : 0));
    const cx = Math.floor(((lng + 180) / 360) * n);
    const rad = (lat * Math.PI) / 180;
    const cy = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
    for (let dx = -r; dx <= r; dx++)
      for (let dy = -r; dy <= r; dy++) {
        const x = (((cx + dx) % n) + n) % n;
        const y = cy + dy;
        if (y < 0 || y >= n) continue;
        out.push(tpl.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)));
      }
  }
  return out;
}

/**
 * Every camera a stop will use, so its tiles can be fetched before the camera gets there: the
 * landing camera, points along its trail and its finale, or the start and end of the globe's glide.
 */
export function stopCameras(stop: Stop): Stop['camera'][] {
  const trail = TRAILS[stop.id];
  if (stop.id === 'globe') {
    const start = globeCamera(stop.camera);
    return [start, { ...start, center: [wrapLng(SUN[0] + GLOBE_DAY), 22] }];
  }
  if (!trail) {
    // A drifting stop (Tokyo) ends somewhere else: warm where it arrives, half way, and where it ends.
    const d = stop.drift;
    if (!d) return [stop.camera];
    const at = (k: number) => ({
      ...stop.camera,
      bearing: stop.camera.bearing + d.degrees * k,
      zoom: stop.camera.zoom + d.zoom * k,
      pitch: stop.camera.pitch + (d.pitch - stop.camera.pitch) * k,
    });
    return [stop.camera, at(0.5), at(1)];
  }
  const f = trail.finale;
  const target = f.center ?? trail.path[trail.path.length - 1];
  // A full circle around the end point sees all of it: warm the four directions it turns through.
  const orbit = (base: Stop['camera']) =>
    Math.abs(f.degrees) >= 180
      ? [0, 90, 180, 270].map((d) => ({ ...base, center: target, zoom: f.zoom, pitch: f.pitch, bearing: base.bearing + d }))
      : [];
  // Still camera: the view it holds, then the circle.
  if (trail.view) return [trail.view, ...orbit(trail.view)];
  const len = lengths(trail.path);
  const start = trailStart(trail);
  const along = [0.33, 0.66, 1].map((t) => ({
    ...start,
    center: routeTo(trail.path, len, t).head,
    zoom: trail.zoom,
    pitch: trail.pitch,
  }));
  const finale = { ...start, center: target, zoom: f.zoom, pitch: f.pitch };
  return [start, ...along, finale, ...orbit(start)];
}

/** Label fonts every style here uses, Latin ranges. */
const FONT_STACKS = ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic'];
const glyphUrls = () =>
  FONT_STACKS.flatMap((f) =>
    ['0-255', '256-511', '8192-8447'].map((r) => GLYPHS.replace('{fontstack}', encodeURIComponent(f)).replace('{range}', r)),
  );

/** Everything the given stop needs before the camera arrives (vector tiles, terrain, its style). */
export function prefetchUrls(map: MLMap, stop: Stop) {
  const el = map.getContainer();
  const vw = el.clientWidth || 1200;
  const vh = el.clientHeight || 800;
  const vector = (map.getSource('openmaptiles') as unknown as { tiles?: string[] } | undefined)?.tiles?.[0];
  const dem = (TERRAIN_SOURCE as { tiles: string[] }).tiles[0];
  const urls: string[] = [stop.mode === 'night' ? STYLE.dark : STYLE.liberty];
  const cams = stopCameras(stop);
  const tiles: string[] = [];
  cams.forEach((cam, k) => {
    // Full coverage where the camera lands and finishes; just the sharp level along the way.
    const inBetween = k > 0 && k < cams.length - 1;
    if (vector) tiles.push(...tilesFor(vector, cam, 512, 14, vw, vh, inBetween));
    // Terrain only where it is shown (the globe and the Alps); the cities fly flat.
    if (hasRelief(stop.id)) tiles.push(...tilesFor(dem, { ...cam, pitch: 0 }, 256, 15, vw, vh, inBetween).slice(0, 49));
  });
  // A budget per stop (~10 MB at most), nearest-in-time first.
  urls.push(...[...new Set(tiles)].slice(0, 260), ...glyphUrls());
  return urls;
}

export const cancellableSleep = (ms: number, token: { cancelled: boolean }) =>
  new Promise<void>((resolve) => {
    const start = performance.now();
    const tick = () => {
      if (token.cancelled || performance.now() - start >= ms) return resolve();
      window.setTimeout(tick, 120);
    };
    tick();
  });

type GeoSrc = { setData: (d: unknown) => void } | undefined;
export const routeSource = (m: MLMap) => m.getSource(ROUTE_SRC) as GeoSrc;

/** Degrees the Alps camera turns while the route draws. */
const DRIFT_DEG = 14;
/** Share of a move spent speeding up before it runs at a steady speed. */
const RAMP = 0.25;
/** 0→1 with a gentle start, then constant speed to the end (so a following move can match it). */
export const rampIn = (p: number) => (p < RAMP ? (p * p) / (2 * RAMP) : p - RAMP / 2) / (1 - RAMP / 2);
/** rampIn's speed at the end, in units of (total / duration). */
export const rampInEndSpeed = 1 / (1 - RAMP / 2);
/**
 * 0→1 starting at speed `m0` (in units of total / duration) and easing to a stop: a cubic Hermite
 * curve, monotonic for m0 ≤ 3. Joins a moving camera without a jolt.
 */
export const glideOut = (p: number, m0: number) => (p ** 3 - 2 * p ** 2 + p) * m0 + (3 * p ** 2 - 2 * p ** 3);

/** rAF loop for `ms`, calling `step(0→1)`; resolves at the end or when the tour is cancelled. */
export const animate = (ms: number, token: { cancelled: boolean }, step: (p: number) => void) =>
  new Promise<void>((resolve) => {
    const t0 = performance.now();
    const frame = (now: number) => {
      if (token.cancelled) return resolve();
      const p = Math.min(1, Math.max(0, (now - t0) / ms));
      step(p);
      if (p < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
export const ease3 = (m: MLMap, opts: Parameters<MLMap['easeTo']>[0], token: { cancelled: boolean }) =>
  new Promise<void>((resolve) => {
    if (token.cancelled) return resolve();
    // Start the move first: starting it stops any running animation, which fires a 'moveend'
    // of its own — listening before that would resolve immediately.
    m.easeTo({ ...opts, essential: false });
    if (!m.isMoving()) return resolve();
    m.once('moveend', () => resolve());
  });

/** The camera at the start of a trail, so the flight in lands exactly where the follow begins. */
export function trailStart(trail: Trail): Stop['camera'] {
  if (trail.view) return trail.view;
  const rail = smoothPath(trail.path, trail.smooth ?? 0);
  const heading = railHeading(rail, lengths(rail), 0);
  const z = trail.enter ?? trail;
  return { center: trail.path[0], zoom: z.zoom, pitch: z.pitch, bearing: heading + trail.offset };
}

/**
 * Once a stop has loaded, it doesn't sit still: draw its trail while the camera follows the head,
 * turning gently with it, then orbit the destination or pull back to show the whole line.
 * Cancels with the tour. Under reduced motion the full trail is simply shown.
 */
export async function followTrail(
  m: MLMap,
  trail: Trail,
  token: { cancelled: boolean },
  reduced: boolean,
  /** Called when the trail reaches its end (e.g. to plant the summit flag). */
  onArrive?: () => void,
) {
  const len = lengths(trail.path);
  const src = routeSource(m);
  if (reduced) {
    src?.setData(routeData(trail, len, 1));
    return onArrive?.();
  }
  src?.setData(routeData(trail, len, 0));
  if (trail.view) return stillTrail(m, trail, len, token, onArrive);
  // The flight landed on trailStart(), so the follow starts in place and eases into motion.
  const rail = smoothPath(trail.path, trail.smooth ?? 0);
  const railLen = lengths(rail);
  let heading = railHeading(rail, railLen, 0);
  let lastP = 0;
  // On terrain the camera would ride every bump of the elevation data under the map centre. Give
  // it a smoothed height profile of the rail instead, so it glides up the mountain.
  const profile = m.getTerrain()
    ? smoothProfile(
        Array.from({ length: 121 }, (_, i) => m.queryTerrainElevation(routeTo(rail, railLen, i / 120).head)),
        8,
      )
    : null;
  // Start exactly where the flight left the camera, and blend onto the profile over the first quarter.
  const arrived = m.getCenterElevation();
  const offset = profile ? arrived - profileAt(profile, 0) : 0;
  const heightAt = (t: number) => (profile ? profileAt(profile, t) + offset * (1 - easeInOutQuad(Math.min(1, t / 0.25))) : 0);
  if (profile) m.setCenterClampedToGround(false);
  else m.setCenterClampedToGround(true);
  try {
    await animate(trail.ms, token, (p) => {
      const t = easeInOutQuad(p);
      src?.setData(routeData(trail, len, t));
      const head = routeTo(rail, railLen, t).head;
      const diff = ((railHeading(rail, railLen, t) - heading + 540) % 360) - 180;
      // Turn towards the direction of travel with a ~0.7 s time constant, whatever the frame rate.
      const dt = Math.max(0, (p - lastP) * trail.ms);
      lastP = p;
      heading += diff * (1 - Math.exp(-dt / 700));
      // Ease from the landing camera into the follow camera over the first 35% of the trail.
      const k = trail.enter ? easeInOutQuad(Math.min(1, p / 0.35)) : 1;
      const z0 = trail.enter ?? trail;
      m.jumpTo({
        center: head,
        zoom: lerp(z0.zoom, trail.zoom, k),
        pitch: lerp(z0.pitch, trail.pitch, k),
        bearing: heading + trail.offset,
        ...(profile ? { elevation: heightAt(t) } : {}),
      });
    });
    if (token.cancelled) return;
    onArrive?.();

    // One continuous finale: settle on the end point while circling it, easing zoom and pitch.
    const f = trail.finale;
    const target = f.center ?? trail.path[trail.path.length - 1];
    const from = m.getCenter();
    const z0 = m.getZoom();
    const p0 = m.getPitch();
    const b0 = heading + trail.offset;
    // Heights move with the centre, so they ease exactly as it does and land on the true ground.
    const ground = (at: [number, number], fallback: number) => (profile ? (m.queryTerrainElevation(at) ?? fallback) : fallback);
    const e0 = m.getCenterElevation();
    const eTarget = ground(target, e0);
    await animate(f.ms, token, (p) => {
      const k = easeInOutQuad(p);
      const c = easeOutCubic(Math.min(1, p * 2.5));
      m.jumpTo({
        center: [lerp(from.lng, target[0], c), lerp(from.lat, target[1], c)],
        zoom: lerp(z0, f.zoom, k),
        pitch: lerp(p0, f.pitch, k),
        bearing: b0 + f.degrees * k,
        ...(profile ? { elevation: lerp(e0, eTarget, c) } : {}),
      });
    });
    if (token.cancelled || !trail.end) return;
    const e = trail.end;
    await ease3(
      m,
      {
        center: e.center,
        zoom: e.zoom,
        pitch: e.pitch,
        bearing: b0 + f.degrees + e.turn,
        duration: 4200,
        ...(profile ? { elevation: ground(e.center, eTarget) } : {}),
      },
      token,
    );
  } finally {
    // Back to the default (centre on the ground) — the camera already sits at ground height here.
    // Not when cancelled: a new tour may already own the camera (pause/clearTrail reset it).
    if (profile && !token.cancelled) m.setCenterClampedToGround(true);
  }
}

/**
 * A still-camera trail: the camera holds the view it landed on while the line draws itself, then
 * (flag planted) circles the end point once, easing in and out. On terrain the camera's height is
 * driven, not clamped, so the circle glides rather than riding the bumps of the elevation data.
 */
async function stillTrail(m: MLMap, trail: Trail, len: number[], token: { cancelled: boolean }, onArrive?: () => void) {
  const src = routeSource(m);
  const driven = !!m.getTerrain();
  if (driven) m.setCenterClampedToGround(false);
  try {
    // While the line climbs, the camera turns slowly around the view (a gentle drift, not a follow).
    // It eases in, then keeps a steady speed, and the orbit below picks up at exactly that speed:
    // one continuous turn instead of stopping at the flag and starting again.
    const b = m.getBearing();
    await animate(trail.ms, token, (p) => {
      src?.setData(routeData(trail, len, easeInOutQuad(p)));
      m.jumpTo({ bearing: b + DRIFT_DEG * rampIn(p) });
    });
    if (token.cancelled) return;
    onArrive?.();
    const f = trail.finale;
    const target = f.center ?? trail.path[trail.path.length - 1];
    const from = m.getCenter();
    const [z0, p0, b0, e0] = [m.getZoom(), m.getPitch(), m.getBearing(), m.getCenterElevation()];
    const e1 = driven ? (m.queryTerrainElevation(target) ?? e0) : e0;
    // Start the circle at the drift's speed (in "fraction of the circle per unit time") and ease out.
    const v0 = (DRIFT_DEG * rampInEndSpeed) / trail.ms; // degrees per ms at the end of the drift
    const m0 = Math.min(2.5, (v0 * f.ms) / f.degrees);
    await animate(f.ms, token, (p) => {
      const k = glideOut(p, m0);
      const c = easeInOutQuad(Math.min(1, p / 0.3)); // settle onto the summit during the first part of the turn
      m.jumpTo({
        center: [lerp(from.lng, target[0], c), lerp(from.lat, target[1], c)],
        zoom: lerp(z0, f.zoom, c),
        pitch: lerp(p0, f.pitch, c),
        bearing: b0 + f.degrees * k,
        ...(driven ? { elevation: lerp(e0, e1, c) } : {}),
      });
    });
  } finally {
    // The camera ends on the summit at ground height, so going back to clamped doesn't move it.
    // Not when cancelled: a new tour may already own the camera (pause/clearTrail reset it).
    if (driven && !token.cancelled) m.setCenterClampedToGround(true);
  }
}

/**
 * The highest terrain point within ~60 m of `at` — the DEM's own summit, so the flag stands on the
 * very top of the rendered peak rather than a few pixels down its face.
 */
export function highestNear(m: MLMap, at: [number, number]): [number, number] {
  let best = at;
  let top = m.queryTerrainElevation(at) ?? -Infinity;
  const dLat = 60 / 110574;
  const dLng = 60 / (111320 * Math.cos((at[1] * Math.PI) / 180));
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const p: [number, number] = [at[0] + (i / 4) * dLng, at[1] + (j / 4) * dLat];
      const h = m.queryTerrainElevation(p);
      if (h != null && h > top) {
        top = h;
        best = p;
      }
    }
  return best;
}
