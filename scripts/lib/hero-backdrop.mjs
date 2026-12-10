// Shared by scripts/check-phero-contrast.mjs (product and home heroes, by scroll position) and
// scripts/check-home-hero-contrast.mjs (the home hero, by camera-tour frame). Passed to
// page.evaluate, so it must stay self-contained: no imports, no closures over module scope.

/** Runs in the page: decode a PNG screenshot and measure every part against the pixels behind it. */
export async function measure({ png, parts, top, TEXT_MIN, EDGE_MIN }) {
  const img = new Image();
  img.src = 'data:image/png;base64,' + png;
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = img.width;
  cv.height = img.height;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0);
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const over = ([r, g, b, a], bg) => [r * a + bg[0] * (1 - a), g * a + bg[1] * (1 - a), b * a + bg[2] * (1 - a)];
  /** Brightest pixel in a box (clipped to the screen); the ring form skips the inner box. */
  const brightest = (x0, y0, x1, y1, hole) => {
    x0 = Math.max(0, Math.floor(x0));
    y0 = Math.max(top, Math.floor(y0)); // what the fixed nav and section bar cover is not behind the copy
    x1 = Math.min(cv.width, Math.ceil(x1));
    y1 = Math.min(cv.height, Math.ceil(y1));
    if (x1 <= x0 || y1 <= y0) return null;
    const d = cx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    let best = null;
    let bestL = -1;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        if (hole && x >= hole[0] && x < hole[2] && y >= hole[1] && y < hole[3]) continue;
        const i = ((y - y0) * (x1 - x0) + (x - x0)) * 4;
        const px = [d[i], d[i + 1], d[i + 2]];
        const l = L(px);
        if (l > bestL) {
          bestL = l;
          best = px;
        }
      }
    return best;
  };
  const out = [];
  for (const p of parts) {
    const [x, y, w, h] = p.box;
    if (y + h <= top || y >= cv.height) continue; // off screen, or under the nav
    const bg = brightest(x, y, x + w, y + h);
    if (!bg) continue;
    if (p.kind === 'text') {
      // a translucent text colour (the home hero's eyebrow and lead) composites over what is behind it
      const r = ratio(L(over(p.fg, bg)), L(bg));
      // a part may carry its own minimum (large text: 3:1 under WCAG 1.4.3)
      out.push({ part: p.name, check: 'text', ratio: +r.toFixed(2), min: p.min ?? TEXT_MIN, bg });
    } else {
      // label over the button's own fill (a translucent fill composited over what is behind it)
      const fill = over(p.bg, bg);
      const r = ratio(L(over(p.fg, fill)), L(fill));
      out.push({ part: p.name, check: 'label', ratio: +r.toFixed(2), min: TEXT_MIN, bg });
      if (p.bg[3] === 1) {
        // the solid button's edge against a 4px ring of what surrounds it
        const ring = brightest(x - 4, y - 4, x + w + 4, y + h + 4, [
          Math.floor(x),
          Math.floor(y),
          Math.ceil(x + w),
          Math.ceil(y + h),
        ]);
        if (ring) {
          const e = ratio(L(p.bg), L(ring));
          out.push({ part: p.name, check: 'edge', ratio: +e.toFixed(2), min: EDGE_MIN, bg: ring });
        }
      } else {
        // a translucent (glass) button: reported, not gated. Its label identifies it, and its fill is
        // meant to be faint on the dark hero (about 1.3:1 even over the flat dark at the page top)
        const ring = brightest(x - 4, y - 4, x + w + 4, y + h + 4, [
          Math.floor(x),
          Math.floor(y),
          Math.ceil(x + w),
          Math.ceil(y + h),
        ]);
        if (ring) {
          const e = ratio(L(over(p.bg, ring)), L(ring));
          out.push({ part: p.name, check: 'edge-info', ratio: +e.toFixed(2), min: 0, bg: ring });
        }
      }
    }
  }
  return out;
}
