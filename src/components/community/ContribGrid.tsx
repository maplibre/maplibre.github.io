/**
 * Contribute hero: a contribution graph, its squares filling in one after another, as a picture of
 * many small contributions adding up. Decorative; the levels are fixed (not real data).
 */
const COLS = 18;
const ROWS = 7;
// a fixed pseudo-random level (0–4) per square, so the picture is the same on every build
const level = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  const f = x - Math.floor(x);
  return f < 0.28 ? 0 : f < 0.52 ? 1 : f < 0.74 ? 2 : f < 0.9 ? 3 : 4;
};

export function ContribGrid() {
  return (
    <div className="ml-cgrid" aria-hidden>
      <div className="ml-cgrid__cells" style={{ ['--cols' as string]: COLS }}>
        {Array.from({ length: COLS * ROWS }, (_, n) => {
          const col = Math.floor(n / ROWS);
          return <span key={n} data-l={level(n)} style={{ ['--i' as string]: col + (n % ROWS) * 0.35 }} />;
        })}
      </div>
      <div className="ml-cgrid__legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="ml-cgrid__key" data-l={l} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
