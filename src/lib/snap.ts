/**
 * Where to glide after scrolling stops, or null to stay put.
 *
 * `y` is the scroll position, `vh` the viewport height, `tops` the page offsets of the chapters in
 * order, and `dir` the last scroll direction (1 down, −1 up, 0 unknown). If a chapter boundary is
 * on screen, the page settles so that one chapter fills the screen: the one being scrolled into,
 * unless the visitor barely moved past the boundary (under 15% of the screen), which undoes it.
 * With no boundary on screen (inside a long or pinned chapter) it stays put.
 */
export function snapTarget(y: number, vh: number, tops: number[], dir: number): number | null {
  const sorted = [...tops].sort((a, b) => a - b);
  // A boundary strictly inside the viewport.
  const b = sorted.find((t) => t > y + 1 && t < y + vh - 1);
  if (b == null) return null;
  const i = sorted.indexOf(b);
  const prevTop = i > 0 ? sorted[i - 1] : 0;
  // "Previous chapter fills the screen": its end at the bottom edge, but never above its start.
  const showPrev = Math.max(prevTop, b - vh);
  const showNext = b;
  const intoNext = (y + vh - b) / vh; // how much of the screen the next chapter already takes
  if (dir > 0) return intoNext < 0.15 ? showPrev : showNext;
  if (dir < 0) return intoNext > 0.85 ? showNext : showPrev;
  return intoNext >= 0.5 ? showNext : showPrev;
}

/** A chapter of the page: its top offset and height, in px. */
export interface Chapter {
  top: number;
  h: number;
  /** A forward-only scroll scene: scrolling up anywhere in it leaves it in one gesture. */
  leaveUp?: boolean;
}

/**
 * Wheel paging, fullPage-style: where one wheel gesture in direction `dir` should glide to, or null
 * to let the browser scroll natively (inside a chapter taller than the screen, away from its edges,
 * or past the last chapter).
 *
 * Screen-height chapters page one whole chapter per gesture. A taller chapter scrolls freely; at its
 * bottom (going down) or top (going up) the next gesture pages to the neighbouring chapter. Arriving
 * upwards into a tall chapter shows its end, so the visitor continues back through it.
 */
export function pageTarget(y: number, vh: number, chapters: Chapter[], dir: number): number | null {
  if (!dir || !chapters.length) return null;
  const list = [...chapters].sort((a, b) => a.top - b.top);
  const tol = 4;
  const fits = (c: Chapter) => c.h <= vh + tol;
  const endOf = (c: Chapter) => (fits(c) ? c.top : c.top + c.h - vh);
  // The chapter holding the middle of the screen.
  const mid = y + vh / 2;
  const i = list.findIndex((c) => mid >= c.top && mid < c.top + c.h);
  if (i === -1) {
    if (mid < list[0].top) return dir > 0 ? list[0].top : null;
    return null; // below the last chapter (footer): native
  }
  const c = list[i];
  const end = endOf(c);
  if (dir > 0) {
    // Not lined up yet with the chapter on screen: line it up first (never skip one).
    if (y < c.top - tol) return c.top;
    // Inside a tall chapter and not at its end yet: scroll natively.
    if (!fits(c) && y < end - tol) return null;
    const next = list[i + 1];
    return next ? next.top : null;
  }
  if (y > end + tol && !c.leaveUp) return end;
  if (!fits(c) && !c.leaveUp && y > c.top + tol) return null;
  const prev = list[i - 1];
  return prev ? endOf(prev) : null;
}

/**
 * One-way settle (SettleOn): true when a scroll from `start` that stopped at `end` should glide on
 * to `to`, a section's resting position. Only a downward scroll that started above the last third
 * of the window (`vh`) before `to` and stopped inside it qualifies. Upward scrolls, scrolls that
 * start inside that last third (so small steps there stay small) or at or past `to`, and scrolls
 * that stop further away stay where they stopped, so the page never pulls a reader back.
 */
export function settleOnto(start: number, end: number, to: number, vh: number): boolean {
  const zone = to - vh / 3;
  return start < zone && start < end && end >= zone && end < to;
}
