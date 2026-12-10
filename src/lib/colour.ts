/**
 * Colour maths on `#rrggbb` hex strings: channel values and the WCAG 2 contrast ratio. Only numbers
 * come out of here; each caller formats them itself ("RGB 1 2 3", "6.5:1"), so the visible text stays
 * with the component that shows it.
 */

/** The red, green and blue channels (0-255) of a `#rrggbb` colour. */
export function hexToRgb(hex: string): [r: number, g: number, b: number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return [r, g, b];
}

/** WCAG 2 relative luminance of a `#rrggbb` colour, with the 0.03928 sRGB threshold of the WCAG 2.0 text. */
function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG 2 contrast ratio of two `#rrggbb` colours, from 1 to 21; the order of `a` and `b` does not matter. */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
