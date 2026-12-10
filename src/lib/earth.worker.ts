/// <reference lib="webworker" />
/**
 * Composes the globe's "real Earth" tiles off the main thread: NASA Blue Marble by day, dimmed as
 * the Sun gets low, and NASA Black Marble city lights where it has set — per pixel, for the Sun's
 * position at one moment. Returns a ready ImageBitmap (transferred, no copy), so MapLibre draws a
 * single raster layer and the page's main thread never touches pixels.
 *
 * Adapted from "A realistic globe" by Birk Skyum, Make with MapLibre
 * (https://makewithmaplibre.com/globe/), CC BY 4.0.
 */
import { groundLight, nightfall, sunHeights, type LngLat } from './sun';
import { BLACK_MARBLE, BLUE_MARBLE, gibsUrl as url } from './gibs';

const SIZE = 256;

const ctx = new OffscreenCanvas(SIZE, SIZE).getContext('2d', { willReadFrequently: true })!;

async function pixels(src: string): Promise<Uint8ClampedArray | null> {
  try {
    const res = await fetch(src, { mode: 'cors' });
    if (!res.ok) return null;
    const bmp = await createImageBitmap(await res.blob());
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(bmp, 0, 0, SIZE, SIZE);
    bmp.close();
    return ctx.getImageData(0, 0, SIZE, SIZE).data;
  } catch {
    return null;
  }
}

/** City lights at night: warm gold (red, green, blue gains), as in the 11 Nov hero. */
const LIGHT_TINT = [1.15, 0.86, 0.48] as const;

interface Job {
  id: number;
  z: number;
  x: number;
  y: number;
  sun: LngLat;
}

self.onmessage = async (e: MessageEvent<Job>) => {
  const { id, z, x, y, sun } = e.data;
  const [day, night] = await Promise.all([pixels(url(BLUE_MARBLE, z, x, y)), pixels(url(BLACK_MARBLE, z, x, y))]);
  if (!day) {
    (self as unknown as Worker).postMessage({ id, error: 'tile unavailable' });
    return;
  }
  const h = sunHeights(z, x, y, sun, SIZE);
  const out = new ImageData(SIZE, SIZE);
  const o = out.data;
  for (let i = 0; i < h.length; i++) {
    const k = i * 4;
    const light = groundLight(h[i]);
    let r = day[k] * light;
    let g = day[k + 1] * light;
    let b = day[k + 2] * light;
    if (night) {
      const nf = nightfall(h[i]);
      if (nf > 0) {
        // Black Marble's moonlit ground is darkened far more than its lights, so night stays dark.
        const lr = night[k];
        const lg = night[k + 1];
        const lb = night[k + 2];
        // Keep the lights bright and warm; the faint moonlit ground drops away.
        const keep = Math.min(1.8, 1.8 * (Math.max(lr, lg, lb) / 255) ** 0.9) * nf;
        r += lr * keep * LIGHT_TINT[0];
        g += lg * keep * LIGHT_TINT[1];
        b += lb * keep * LIGHT_TINT[2];
      }
    }
    o[k] = r;
    o[k + 1] = g;
    o[k + 2] = b;
    o[k + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  const bitmap = await createImageBitmap(ctx.canvas);
  (self as unknown as Worker).postMessage({ id, bitmap }, [bitmap]);
};
