// Text contrast measured in the page: every visible piece of text against the background behind
// it (WCAG 2.2 AA: 4.5:1, or 3:1 for large text). Shared by check-contrast.mjs and test-screens.mjs.
// Pass it to page.evaluate; it returns the failures.
export const contrastProblems = () => {
  const rgba = (c) => {
    const srgb = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)/.exec(c);
    if (srgb) return [+srgb[1] * 255, +srgb[2] * 255, +srgb[3] * 255, srgb[4] === undefined ? 1 : +srgb[4]];
    const m = /rgba?\(([^)]+)\)/.exec(c);
    if (!m) return null;
    const v = m[1]
      .split(/[ ,/]+/)
      .filter(Boolean)
      .map(Number);
    return [v[0], v[1], v[2], v[3] ?? 1];
  };
  const lum = ([r, g, b]) => {
    const f = (x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const mix = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
  const out = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.querySelector('main') ?? document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.trim();
    const el = n.parentElement;
    if (!text || !el || seen.has(el)) continue;
    seen.add(el);
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || s.visibility === 'hidden' || Number(s.opacity) < 0.2) continue;
    // Gradient-filled text (background-clip: text) is drawn by its own background, not its colour
    // (on the element or on the figure it sits in, as with a counting number inside gradient text)
    const clipped = (e) => !!e && /text/.test(getComputedStyle(e).backgroundClip + getComputedStyle(e).webkitBackgroundClip);
    let gradientText = false;
    for (let e = el, i = 0; e && i < 5 && !gradientText; e = e.parentElement, i++) gradientText = clipped(e); // through island wrappers
    if (gradientText) continue;
    // Disabled controls are exempt from the contrast minimum (WCAG 1.4.3)
    if (el.closest(':disabled, [aria-disabled="true"], [data-state="disabled"]')) continue;
    // (glass surfaces float over imagery the walk-up can't see: checked by eye)
    if (
      el.closest(
        '[aria-hidden="true"], .maplibregl-map, svg, canvas, code, pre, .ml-art-code, .ml-art-term, [data-surface^="glass"], [data-contrast-skip]',
      )
    )
      continue;
    // Background: the first opaque layer up the tree; stop (skip) at images and gradients
    let bg = null,
      skip = false;
    const layers = [];
    for (let a = el; a; a = a.parentElement) {
      const as = getComputedStyle(a);
      if (as.backgroundImage !== 'none') {
        // Images (url) can't be measured: skip. Gradients: take their most opaque colour stop
        // laid over the background colour, so a light gradient behind light text is caught.
        if (/url\(/.test(as.backgroundImage)) {
          skip = true;
          break;
        }
        const stops = [...as.backgroundImage.matchAll(/(rgba?\([^)]+\)|color\(srgb [^)]+\))/g)]
          .map((m) => rgba(m[1]))
          .filter((c) => c && c[3] > 0.5);
        if (stops.length) {
          const base = rgba(as.backgroundColor);
          const under0 = base && base[3] >= 0.99 ? base : [17, 23, 37, 1];
          // the stop that contrasts least with the text decides
          const fgc = rgba(s.color) ?? [255, 255, 255, 1];
          const worst = stops
            .map((st) => [...mix(st, under0), 1])
            .sort((x, y) => Math.abs(lum(x) - lum(fgc)) - Math.abs(lum(y) - lum(fgc)))[0];
          layers.push(worst);
          bg = worst;
          break;
        }
      }
      const c = rgba(as.backgroundColor);
      if (c && c[3] > 0) {
        layers.push(c);
        if (c[3] >= 0.99) {
          bg = c;
          break;
        }
      }
    }
    if (skip || !bg) continue;
    let under = bg;
    for (let i = layers.length - 2; i >= 0; i--) under = [...mix(layers[i], under), 1];
    const fg = rgba(s.color);
    if (!fg) continue;
    const col = mix([fg[0], fg[1], fg[2], fg[3] * Number(s.opacity)], under);
    const a = lum(col),
      c2 = lum(under);
    const ratio = (Math.max(a, c2) + 0.05) / (Math.min(a, c2) + 0.05);
    const px = parseFloat(s.fontSize),
      bold = Number(s.fontWeight) >= 700;
    const need = px >= 24 || (bold && px >= 18.66) ? 3 : 4.5;
    if (ratio < need) {
      const sec = el.closest('section');
      out.push({
        text: text.slice(0, 40),
        ratio: Math.round(ratio * 100) / 100,
        need,
        section: sec?.id || sec?.className.split(' ').slice(0, 2).join(' ') || '?',
        cls: (el.className?.toString() || el.tagName.toLowerCase()).split(' ')[0],
      });
    }
  }
  return out;
};
