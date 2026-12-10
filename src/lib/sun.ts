/**
 * Where the Sun is, and what it does to the globe. Plain math, so it also runs in node tests.
 *
 * Adapted from "A realistic globe" by Birk Skyum, Make with MapLibre
 * (https://makewithmaplibre.com/globe/), CC BY 4.0.
 */
import type { LightSpecification } from 'maplibre-gl';

export type LngLat = [lng: number, lat: number];

const RAD = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12); // the epoch of the formulas below
const DAY = 86_400_000;

const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/**
 * The point where the Sun is straight overhead at `date`, [lng, lat] in degrees — the
 * Astronomical Almanac's low-precision solar position, good to ~0.01° around 2000.
 */
export function subsolarPoint(date: Date): LngLat {
  const d = (date.getTime() - J2000) / DAY;
  const meanAnomaly = (357.529 + 0.98560028 * d) * RAD;
  const meanLongitude = 280.459 + 0.98564736 * d;
  const eclipticLongitude = (meanLongitude + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * RAD;
  const obliquity = (23.439 - 0.00000036 * d) * RAD;
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLongitude), Math.cos(eclipticLongitude));
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude));
  const siderealTime = 280.46061837 + 360.98564736629 * d; // how far the Earth has turned
  return [wrap(rightAscension / RAD - siderealTime), declination / RAD];
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
/** How bright the ground looks from space (0–1) for `h`, the sine of the Sun's altitude. */
export const groundLight = (h: number) => (h > 0 ? 0.1 + 0.9 * Math.sqrt(h) : 0.1 * smoothstep(Math.sin(-6 * RAD), 0, h));
/** How far night has fallen (0–1): city lights come on from 2° below the horizon, fully at 9°. */
export const nightfall = (h: number) => smoothstep(Math.sin(-2 * RAD), Math.sin(-9 * RAD), h);

/**
 * The style's `light`, anchored to the map and placed over the subsolar point, so MapLibre's globe
 * atmosphere is lit from where the Sun really is: a blue rim on the day side, none at night.
 */
export function sunLight([lng, lat]: LngLat): LightSpecification {
  // The atmosphere shader looks for the Sun opposite the light's position.
  const x = -Math.cos(lat * RAD) * Math.sin(lng * RAD);
  const y = -Math.sin(lat * RAD);
  const z = -Math.cos(lat * RAD) * Math.cos(lng * RAD);
  const polar = Math.acos(z) / RAD;
  const azimuthal = Math.atan2(y, x) / RAD - 90; // azimuth counts from north
  return { anchor: 'map', position: [1.5, azimuthal, polar] };
}

/** The sine of the Sun's altitude at every pixel of a Web Mercator tile, row by row. */
export function sunHeights(z: number, x: number, y: number, [sunLng, sunLat]: LngLat, size = 256): Float32Array {
  const sinSun = Math.sin(sunLat * RAD);
  const cosSun = Math.cos(sunLat * RAD);
  const tiles = 2 ** z;
  const cosHour = new Float32Array(size);
  for (let col = 0; col < size; col++) {
    const lng = ((x + (col + 0.5) / size) / tiles) * 360 - 180;
    cosHour[col] = Math.cos((lng - sunLng) * RAD);
  }
  const out = new Float32Array(size * size);
  for (let row = 0; row < size; row++) {
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (row + 0.5) / size)) / tiles)));
    const a = Math.sin(lat) * sinSun;
    const b = Math.cos(lat) * cosSun;
    for (let col = 0; col < size; col++) out[row * size + col] = a + b * cosHour[col];
  }
  return out;
}
