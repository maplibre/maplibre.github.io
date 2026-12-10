/**
 * Route maths for StoryMap's route step (src/components/product/LiveMaps.tsx): the route's shape
 * (length, manoeuvres, street names), points and bearings along it, the drive timings and the
 * navigation puck image. Plain module (no 'use client'): it is bundled with the LiveMaps island.
 */
import { MUNICH_ROUTE } from '@/content/munich-route';

/**
 * A route that draws itself in on one story step: the line grows from the start, then a location dot
 * keeps travelling along it. `directions` adds the start and end waypoints (A and B), as the
 * maplibre-gl-directions plugin shows them; `navigation` is the on-the-road view of a navigation SDK.
 */
export interface StoryRoute {
  step: number;
  kind: 'directions' | 'navigation';
  coords?: [number, number][];
  /** The street each part runs along: [first point index, name]; shown in the guidance banner. */
  streets?: [number, string][];
  /** A closed lap: the drive goes round and round instead of stopping at the end. */
  loop?: boolean;
}

type Manoeuvre = { at: number; turn: number };
type Shape = { total: number; moves: Manoeuvre[]; streetAt: (t: number) => string };
const shapes = new WeakMap<object, Shape>();

/**
 * The route's length, its manoeuvres (the bends sharper than 35°, as fractions along it, with the
 * signed turn in degrees, right positive) and the street at any point. Worked out once per route.
 */
export function routeShape(route: StoryRoute): Shape {
  const coords = route.coords ?? MUNICH_ROUTE;
  const hit = shapes.get(coords);
  if (hit) return hit;
  const m = (a: [number, number], b: [number, number]) =>
    Math.hypot((b[0] - a[0]) * Math.cos((b[1] * Math.PI) / 180), b[1] - a[1]) * 111320;
  const cum = [0];
  for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + m(coords[i - 1], coords[i]));
  const total = cum[cum.length - 1];
  const at = (d: number) => along(coords, route.loop ? (((d / total) % 1) + 1) % 1 : Math.min(1, Math.max(0, d / total)));
  const head = (d: number) => bearingOf(at(d - 12), at(d + 12));
  const diff = (x: number, y: number) => ((((y - x) % 360) + 540) % 360) - 180;
  const raw: Manoeuvre[] = [];
  for (let d = 0; d < total; d += 5) {
    const turn = diff(head(d - 22), head(d + 22));
    if (Math.abs(turn) > 35) raw.push({ at: d / total, turn });
  }
  // one manoeuvre per bend: the sharpest sample of each run
  const moves: Manoeuvre[] = [];
  for (const r of raw) {
    const last = moves[moves.length - 1];
    if (last && (r.at - last.at) * total < 45 && Math.sign(r.turn) === Math.sign(last.turn)) {
      if (Math.abs(r.turn) > Math.abs(last.turn)) moves[moves.length - 1] = r;
    } else moves.push(r);
  }
  const starts = (route.streets ?? []).map(([i, n]) => [cum[Math.min(i, cum.length - 1)] / total, n] as const);
  const streetAt = (t: number) => {
    let name = starts[0]?.[1] ?? '';
    for (const [f, n] of starts) if (f <= t) name = n;
    return name;
  };
  const shape = { total, moves, streetAt };
  shapes.set(coords, shape);
  return shape;
}

export const ROUTE_GROW_MS = 2600;
// one lap of the route at town speed, matching the 50 sign (Monaco: about 4 minutes)
export const ROUTE_DRIVE_MS = 240000;
export const ROUTE_EASE_MS = 1400;

/** Compass bearing (degrees) from a to b. */
export function bearingOf(a: [number, number], b: [number, number]) {
  return (Math.atan2((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 180) / Math.PI;
}

/** The navigation puck: a white disc with a blue arrow pointing up (rotated to the heading on the map). */
export function puckImage() {
  const n = 96;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d')!;
  x.shadowColor = 'rgba(0,0,0,0.35)';
  x.shadowBlur = 8;
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(n / 2, n / 2, 34, 0, Math.PI * 2);
  x.fill();
  x.shadowBlur = 0;
  x.fillStyle = '#2f6fe4';
  x.beginPath();
  x.moveTo(n / 2, 20);
  x.lineTo(n / 2 + 20, 72);
  x.lineTo(n / 2, 60);
  x.lineTo(n / 2 - 20, 72);
  x.closePath();
  x.fill();
  return x.getImageData(0, 0, n, n);
}

/** The point `t` (0–1) of the way along a line, by distance. */
export function along(coords: [number, number][], t: number): [number, number] {
  const seg = coords
    .slice(1)
    .map((c, i) => Math.hypot((c[0] - coords[i][0]) * Math.cos((c[1] * Math.PI) / 180), c[1] - coords[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let d = t * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) {
      const k = seg[i] ? d / seg[i] : 0;
      return [coords[i][0] + (coords[i + 1][0] - coords[i][0]) * k, coords[i][1] + (coords[i + 1][1] - coords[i][1]) * k];
    }
    d -= seg[i];
  }
  return coords[coords.length - 1];
}
