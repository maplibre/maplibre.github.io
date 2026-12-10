/** Web Mercator tile maths (z/x/y), shared by the views that draw the tile grid. */

/** Latitude where Web Mercator ends: tiles cover ±85.0511°. */
export const MAX_LAT = 85.0511287798;

const clampLat = (lat: number) => Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));

export const lng2x = (lng: number, n: number) => ((lng + 180) / 360) * n;
export const lat2y = (lat: number, n: number) => {
  const r = (clampLat(lat) * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n;
};
export const x2lng = (x: number, n: number) => (x / n) * 360 - 180;
export const y2lat = (y: number, n: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;

interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

/**
 * The tiles covering a view at zoom z, as outlines plus a "z/x/y" label each. Rows are kept inside
 * the world; columns past the antimeridian wrap (their outline stays where it is drawn, the label
 * names the real tile). At most `max` tiles, so a wide or pitched view can never flood the map.
 */
export function tileGrid(b: Bounds, zoom: number, max = 64): GeoJSON.FeatureCollection {
  const z = Math.max(0, Math.floor(zoom));
  const n = 2 ** z;
  const x0 = Math.floor(lng2x(b.west, n));
  const x1 = Math.min(Math.floor(lng2x(b.east, n)), x0 + n - 1); // never more than once round the world
  const y0 = Math.max(0, Math.floor(lat2y(b.north, n)));
  const y1 = Math.min(n - 1, Math.floor(lat2y(b.south, n)));
  const features: GeoJSON.Feature[] = [];
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      if (features.length >= max * 2) return { type: 'FeatureCollection', features };
      const w = x2lng(x, n);
      const e = x2lng(x + 1, n);
      const nn = y2lat(y, n);
      const s = y2lat(y + 1, n);
      const wx = ((x % n) + n) % n;
      features.push({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [
            [w, nn],
            [e, nn],
            [e, s],
            [w, s],
            [w, nn],
          ],
        },
      });
      features.push({
        type: 'Feature',
        properties: { id: `${z}/${wx}/${y}` },
        geometry: { type: 'Point', coordinates: [w + (e - w) * 0.04, nn + (s - nn) * 0.06] },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}
