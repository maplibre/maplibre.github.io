/**
 * Which colours the top menu takes: those of the section under the bar. Shared by the menu
 * (components/site/Nav) and the inline script that sets them before hydration (src/views/RootBody.tsx).
 */

type NavTheme = 'dark' | 'light';

/** A section's box (viewport coordinates) and the theme it declares with data-nav-theme. */
export interface ThemedBox {
  top: number;
  bottom: number;
  height: number;
  theme?: string;
  /** Horizontal extent; a box that does not reach the middle of the bar (a card off to the side of a carousel) is ignored. */
  left?: number;
  right?: number;
}

/** The bar's probe line, in px from the top of the viewport. */
export const NAV_PROBE_Y = 26;

/**
 * The innermost section the probe line crosses (later boxes in document order are nested deeper).
 * On pages whose first section starts below the bar, under a section sub-bar, it is the nearest
 * one below instead. Light when nothing declares a theme.
 */
export function pickNavTheme(boxes: ThemedBox[], y = NAV_PROBE_Y, x?: number): NavTheme {
  let under: string | undefined;
  let below: ThemedBox | undefined;
  for (const b of boxes) {
    if (!b.height) continue;
    if (x != null && b.left != null && b.right != null && (b.left > x || b.right <= x)) continue;
    if (b.top <= y && b.bottom > y) under = b.theme;
    else if (b.top > y && (!below || b.top < below.top)) below = b;
  }
  return (under ?? below?.theme) === 'dark' ? 'dark' : 'light';
}

/** A CSS colour's red, green, blue (0–255) and alpha, from rgb(), rgba() or color(srgb …). */
export function parseColour(c: string): [number, number, number, number] {
  const srgb = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(c);
  if (srgb) return [+srgb[1] * 255, +srgb[2] * 255, +srgb[3] * 255, srgb[4] == null ? 1 : +srgb[4]];
  const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(c);
  return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : [0, 0, 0, 0];
}

/**
 * The tone actually painted at a point, under the bars: the first opaque background going up from
 * the topmost element there that spans most of the bar (80 % of the width): a card under the bar's
 * middle does not change it, a full-width band does. Null over pictures (maps,
 * canvases, images, gradients), where the sections' declared themes decide instead.
 */
export function paintedTone(x: number, y: number, skip = '.ml-nav, .ml-pbar, header'): NavTheme | null {
  const top = document.elementsFromPoint(x, y).find((e) => !e.closest(skip));
  for (let e: Element | null = top ?? null; e && e !== document.documentElement; e = e.parentElement) {
    if (e.matches('canvas, img, video, .maplibregl-map, .ml-map-frame')) return null;
    const cs = getComputedStyle(e);
    const [r, g, b, a] = parseColour(cs.backgroundColor);
    // only a surface across most of the bar sets its tone: a card under its middle does not
    // (a black tile in a white section leaves the bars white), a full-width band does
    if (a >= 0.9 && e.getBoundingClientRect().width >= window.innerWidth * 0.8) return (r + g + b) / 3 < 128 ? 'dark' : 'light';
    if (a >= 0.9) continue;
    if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
  }
  return null;
}

/** The theme for the current page, measured from the DOM. */
export function themeUnderBar(y = NAV_PROBE_Y): NavTheme {
  // the footer counts too: on a short page the bar ends up over it (FooterTheme sets its theme)
  const boxes = [...document.querySelectorAll<HTMLElement>('main [data-nav-theme], .ml-footer[data-nav-theme]')].map((e) => {
    const r = e.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, height: r.height, theme: e.dataset.navTheme, left: r.left, right: r.right };
  });
  return pickNavTheme(boxes, y);
}

/**
 * Inline, runs as soon as the page is parsed, before any JavaScript bundle: the same rule as
 * pickNavTheme. Streamed content arrives after it, so it re-checks on every DOM change until
 * DOMContentLoaded; until a section exists the menu waits unseen (data-pending) instead of showing
 * in the wrong colours. It also swaps the logo to the matching variant. Nav takes over on hydration.
 */
export const NAV_THEME_SCRIPT = `(function(){var n=document.querySelector('.ml-nav');if(!n)return;function f(done){try{var t=null,bt=1e9,b=null;document.querySelectorAll('main [data-nav-theme]').forEach(function(e){var r=e.getBoundingClientRect();if(!r.height)return;if(r.top<=${NAV_PROBE_Y}&&r.bottom>${NAV_PROBE_Y})t=e.getAttribute('data-nav-theme');else if(r.top>${NAV_PROBE_Y}&&r.top<bt){bt=r.top;b=e.getAttribute('data-nav-theme');}});t=t||b;if(!t&&!done){n.setAttribute('data-pending','');return;}t=t==='dark'?'dark':'light';n.removeAttribute('data-pending');n.setAttribute('data-theme',t);var l=n.querySelector('.ml-nav__logo img');if(l)l.src=l.src.replace(t==='dark'?'for-light-bg':'for-dark-bg',t==='dark'?'for-dark-bg':'for-light-bg');}catch(e){n.removeAttribute('data-pending');}}f();var m=new MutationObserver(function(){f();});m.observe(document.documentElement,{childList:true,subtree:true});document.addEventListener('DOMContentLoaded',function(){f(true);m.disconnect();});})();`;
