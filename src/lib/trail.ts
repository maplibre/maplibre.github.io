/**
 * Geometry for the home hero's camera trails: even-speed positions along a polyline, headings, and
 * a smoothed rail for the camera. Plain math (lng/lat in degrees, local equirectangular scale),
 * so it runs in node tests.
 */
import type { LngLat } from './sun';

// One LngLat type for the whole site; re-exported so existing imports from this module keep working.
export type { LngLat };

/** Cumulative lengths (local equirectangular scale is fine at this size) for even-speed motion. */
export function lengths(path: LngLat[]) {
  const k = Math.cos((path[0][1] * Math.PI) / 180);
  const acc = [0];
  for (let i = 1; i < path.length; i++)
    acc.push(acc[i - 1] + Math.hypot((path[i][0] - path[i - 1][0]) * k, path[i][1] - path[i - 1][1]));
  return acc;
}
/** The path up to fraction t (0–1), and the point at its head. */
export function routeTo(path: LngLat[], len: number[], t: number) {
  const d = Math.max(0, Math.min(1, t)) * len[len.length - 1];
  let i = 1;
  while (i < path.length - 1 && len[i] < d) i++;
  const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
  const a = path[i - 1],
    b = path[i];
  const head: LngLat = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  return { line: [...path.slice(0, i), head], head };
}
export const bearingBetween = (a: LngLat, b: LngLat) => {
  const k = Math.cos((a[1] * Math.PI) / 180);
  return (Math.atan2((b[0] - a[0]) * k, b[1] - a[1]) * 180) / Math.PI;
};
/** Resamples `path` evenly, then averages each point over ±`metres`/2 — a calm rail for the camera. */
export function smoothPath(path: LngLat[], metres: number): LngLat[] {
  if (!metres || path.length < 3) return path;
  const len = lengths(path);
  const total = len[len.length - 1];
  const step = metres / 111320 / 10;
  const n = Math.max(2, Math.ceil(total / step));
  const even = Array.from({ length: n + 1 }, (_, i) => routeTo(path, len, i / n).head);
  const r = 5; // samples are metres/10 apart, so ±5 of them span ±metres/2
  return even.map((_, i) => {
    // Keep the ends pinned so the camera still starts and finishes exactly on the line.
    const k = Math.min(r, i, n - i);
    let x = 0;
    let y = 0;
    for (let j = i - k; j <= i + k; j++) {
      x += even[j][0];
      y += even[j][1];
    }
    return [x / (2 * k + 1), y / (2 * k + 1)];
  });
}
/**
 * Direction of travel at `t` along the camera rail, over a window 12% of the rail long. Near the end
 * the window stops at the end instead of collapsing onto the head (a zero-length look-ahead would
 * read as due north and swing the camera round on arrival).
 */
export function railHeading(rail: LngLat[], len: number[], t: number) {
  const span = 0.12;
  const from = Math.max(0, Math.min(t, 1 - span));
  return bearingBetween(routeTo(rail, len, from).head, routeTo(rail, len, from + span).head);
}

/**
 * A height profile sampled evenly along a trail (metres; `null` where the terrain wasn't loaded),
 * gap-filled and smoothed with a moving average of ±`radius` samples. The ends are pinned so the
 * camera starts and finishes at the true ground height. Returns null if too little was sampled.
 */
export function smoothProfile(samples: (number | null)[], radius: number): number[] | null {
  const n = samples.length;
  const known = samples.flatMap((v, i) => (v == null || !Number.isFinite(v) ? [] : [i]));
  if (n < 2 || known.length < n / 2) return null;
  // Fill gaps by linear interpolation between known neighbours (and hold the ends).
  const filled = samples.map((v, i) => {
    if (v != null && Number.isFinite(v)) return v;
    const after = known.find((k) => k > i);
    const before = [...known].reverse().find((k) => k < i);
    if (before == null) return samples[after!] as number;
    if (after == null) return samples[before] as number;
    const f = (i - before) / (after - before);
    return (samples[before] as number) * (1 - f) + (samples[after] as number) * f;
  });
  return filled.map((_, i) => {
    const k = Math.min(radius, i, n - 1 - i);
    let sum = 0;
    for (let j = i - k; j <= i + k; j++) sum += filled[j];
    return sum / (2 * k + 1);
  });
}

/** The profile's value at fraction `t` (0–1), linearly interpolated. */
export function profileAt(profile: number[], t: number) {
  const x = Math.max(0, Math.min(1, t)) * (profile.length - 1);
  const i = Math.min(profile.length - 2, Math.floor(x));
  return profile[i] + (profile[i + 1] - profile[i]) * (x - i);
}
