/**
 * Easing curves and linear interpolation for hand-driven animations (camera moves, scroll glides).
 * Each easing curve takes progress `x` from 0 to 1 and returns 0 at the start and 1 at the end. The expressions are
 * written exactly as the components that used them first had them, so moving a caller here changes
 * no frame.
 */

/** Speeds up through the first half and slows down through the second. */
export const easeInOutQuad = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/** Starts fast and slows down to a stop. */
export const easeOutCubic = (x: number) => 1 - (1 - x) ** 3;

/** Starts faster than `easeOutCubic` and settles more gently. */
export const easeOutQuart = (x: number) => 1 - (1 - x) ** 4;

/** The value a fraction `t` of the way from `a` to `b` (`t` is not clamped). */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
