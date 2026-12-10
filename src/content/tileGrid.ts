/**
 * The tile grid: how tiles (product feature grids and the overview "In this section" tiles) are
 * laid out. Three columns and three rows on desktop, nine cells; every tile is a rectangle of one to
 * three columns by one to three rows, and the tiles fill the nine cells exactly. One layout per tile
 * count, so the same number of tiles always has the same shape across the site. Used by the site and
 * by /design-guidelines/, so the rules and the pages cannot drift apart.
 *
 * A layout is three rows of three letters: each letter is one tile, in reading order (a is the first
 * tile, b the second…), and the cells a letter covers are that tile's area.
 */
export const TILE_COLUMNS = 3;
export const TILE_ROWS = 3;
export const TILE_MIN = 3;
export const TILE_MAX = 9;

export const TILE_LAYOUTS: Record<number, readonly [string, string, string]> = {
  3: ['aab', 'aab', 'ccc'],
  4: ['aab', 'aac', 'ddd'],
  // a pinwheel: four arms around one centre tile
  5: ['aab', 'cdb', 'cee'],
  6: ['aab', 'aac', 'def'],
  7: ['aab', 'cdb', 'efg'],
  8: ['aab', 'cde', 'fgh'],
  9: ['abc', 'def', 'ghi'],
};

interface TileBox {
  /** The tile's letter, its grid-area name. */
  area: string;
  col: number;
  row: number;
  cols: number;
  rows: number;
  /** Columns out of two on tablets (see tabletSpans). */
  tablet: 1 | 2;
}

/** Each tile's box (start, size), in reading order. Throws if the layout breaks a rule. */
export function tileBoxes(layout: readonly string[], own = false): TileBox[] {
  if (layout.length !== TILE_ROWS || layout.some((r) => r.length !== TILE_COLUMNS))
    throw new Error(`a layout is ${TILE_ROWS} rows of ${TILE_COLUMNS}: ${layout.join('/')}`);
  const letters: string[] = [];
  for (const r of layout) for (const ch of r) if (!letters.includes(ch)) letters.push(ch);
  const boxes = letters.map((area, i) => {
    if (area !== String.fromCharCode(97 + i))
      throw new Error(`tiles are lettered a, b, c… in reading order: ${layout.join('/')}`);
    const cells = layout.flatMap((r, y) => [...r].flatMap((ch, x) => (ch === area ? [[x, y]] : [])));
    const xs = cells.map((c) => c[0]);
    const ys = cells.map((c) => c[1]);
    const col = Math.min(...xs);
    const row = Math.min(...ys);
    const cols = Math.max(...xs) - col + 1;
    const rows = Math.max(...ys) - row + 1;
    if (cols * rows !== cells.length) throw new Error(`tile ${area} is not a rectangle: ${layout.join('/')}`);
    return { area, col, row, cols, rows, tablet: 1 as 1 | 2 };
  });
  if (boxes.length > 1 && boxes.some((b) => b.cols === TILE_COLUMNS && b.rows === TILE_ROWS))
    throw new Error('one tile cannot fill the grid');
  const size = (b: TileBox) => b.cols * b.rows;
  // the standard layouts open with their largest tile; a page's own arrangement may start small
  if (!own && boxes.some((b) => size(b) > size(boxes[0]))) throw new Error(`the first tile is the largest: ${layout.join('/')}`);
  const tablet = tabletSpans(boxes);
  boxes.forEach((b, i) => (b.tablet = tablet[i]));
  return boxes;
}

/**
 * On tablets the grid has two columns and tiles are one row high: tiles two or three columns wide
 * take both columns, the rest one; a one-column tile left alone on its row (before a wide tile, or
 * last) widens to two, so no row has a hole.
 */
export function tabletSpans(boxes: readonly Pick<TileBox, 'cols'>[]): (1 | 2)[] {
  const spans = boxes.map((b) => (b.cols >= 2 ? 2 : 1) as 1 | 2);
  let open = -1; // index of a one-column tile waiting for a neighbour
  spans.forEach((s, i) => {
    if (s === 1) open = open < 0 ? i : -1;
    else if (open >= 0) {
      spans[open] = 2;
      open = -1;
    }
  });
  if (open >= 0) spans[open] = 2;
  return spans;
}

/** The layout for `n` tiles, or undefined when n is outside 3–9 (use a plain card row instead). */
/** The layout for n tiles: the standard one, or a page's own (three rows of three letters, checked by tileBoxes). */
export function tileLayout(n: number, own?: readonly [string, string, string]) {
  const layout = own ?? TILE_LAYOUTS[n];
  return layout
    ? { layout, boxes: tileBoxes(layout, !!own), areas: layout.map((r) => `"${[...r].join(' ')}"`).join(' ') }
    : undefined;
}
