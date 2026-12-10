// The top menu and the section bar, checked the way a visitor sees them while scrolling: at the top
// of the page and with each section of the page in turn under the bars, at 1440 and 390 px.
//   node scripts/check-bars.mjs [base-url|folder] [route …]
// Fails (exit 1) when, at any of those positions:
//   - there is a gap (or an overlap) between the top menu and the section bar;
//   - a bar's tone is not the tone of what is under it (a dark frosted bar over a white section reads
//     as a grey band, a light one over black as a grey smear);
//   - a dark bar is navy instead of black.
import { launch, openTarget } from './lib/browser.mjs';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('/')) ?? 'dist';
const { base, stop } = await openTarget(target, /^https?:/);
const ROUTES = args.filter((a) => a.startsWith('/'));
const routes = ROUTES.length
  ? ROUTES
  : [
      '/products/',
      '/products/gl-js/',
      '/products/native/',
      '/products/style-spec/',
      '/products/tile-spec/',
      '/products/martin/',
      '/developers/',
      '/developers/quickstart/',
      '/community/',
      '/about/',
      '/about/governance/',
      '/design-guidelines/',
    ];

const problems = [];
const b = await launch();
try {
  for (const width of [1440, 390]) {
    for (const route of routes) {
      const p = await b.newPage();
      await p.setViewport({ width, height: 900 });
      await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await p.goto(base + route, { waitUntil: 'load', timeout: 120000 });
      await new Promise((r) => setTimeout(r, 1200));
      // the scroll positions: the top, then each top-level section's top and middle under the bars
      const stops = await p.evaluate(() => {
        const nav = document.querySelector('.ml-nav')?.getBoundingClientRect().height ?? 52;
        const ys = [0];
        for (const s of document.querySelectorAll('main section')) {
          if (s.parentElement?.closest('main section')) continue;
          const r = s.getBoundingClientRect();
          const top = r.top + scrollY - nav - 24;
          ys.push(Math.max(0, Math.round(top)), Math.max(0, Math.round(top + r.height / 2)));
        }
        return [...new Set(ys)].slice(0, 24);
      });
      for (const y of stops) {
        await p.evaluate((y) => window.scrollTo(0, y), y);
        await new Promise((r) => setTimeout(r, 900));
        const found = await p.evaluate(() => {
          const out = [];
          // rgb(), rgba() and color(srgb r g b / a) (what Chrome reports for color-mix): [r, g, b, alpha] in 0–255
          const parse = (c) => {
            const srgb = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(c);
            if (srgb) return [srgb[1] * 255, srgb[2] * 255, srgb[3] * 255, srgb[4] == null ? 1 : Number(srgb[4])];
            const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(c);
            if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] == null ? 1 : Number(m[4])];
            return [255, 255, 255, 0];
          };
          const rgb = (c) => parse(c).slice(0, 3);
          // what is drawn under a point, ignoring the bars themselves: the first opaque background
          const toneUnder = (x, y) => {
            const els = document.elementsFromPoint(x, y).filter((e) => !e.closest('.ml-nav, .ml-pbar'));
            for (const start of els) {
              for (let e = start; e; e = e.parentElement) {
                const cs = getComputedStyle(e);
                const alpha = parse(cs.backgroundColor)[3];
                if (alpha < 0.9 && cs.backgroundImage === 'none') continue;
                if (e.matches('canvas, img, video, .maplibregl-map, .ml-map-frame')) return null; // a picture: any tone reads
                if (cs.backgroundImage !== 'none' && alpha < 0.9) return null;
                // a card narrower than most of the bar does not set its tone (the site's rule)
                if (e.getBoundingClientRect().width < innerWidth * 0.8) continue;
                const [r, g, b2] = rgb(cs.backgroundColor);
                return (r + g + b2) / 3 < 128 ? 'dark' : 'light';
              }
            }
            return 'light';
          };
          const nav = document.querySelector('.ml-nav');
          const bar = document.querySelector('.ml-pbar');
          const nr = nav?.getBoundingClientRect();
          const br = bar?.getBoundingClientRect();
          if (nr && br && br.height && br.top < innerHeight && Math.abs(br.top - nr.bottom) > 0.5 && br.top <= nr.bottom + 60)
            out.push(`gap of ${Math.round(br.top - nr.bottom)} px between the top menu and the section bar`);
          for (const [name, el, r] of [
            ['top menu', nav, nr],
            ['section bar', bar, br],
          ]) {
            if (!el || !r || !r.height || r.bottom <= 0) continue;
            const cs = getComputedStyle(el);
            const [cr, cg, cb, alpha] = parse(cs.backgroundColor);
            if (alpha === 0) continue; // the clear menu over the home hero
            const own = (cr + cg + cb) / 3 < 128 ? 'dark' : 'light';
            if (own === 'dark' && cb - cr > 6) out.push(`${name} is navy (${cs.backgroundColor}), not black`);
            // over a picture in the middle (a live map, a photo) either tone reads: nothing to match
            if (toneUnder(innerWidth / 2, r.top + r.height / 2) === null) continue;
            const tones = [0.2, 0.5, 0.8].map((f) => toneUnder(innerWidth * f, r.top + r.height / 2)).filter(Boolean);
            const under = tones.filter((t) => t === 'dark').length > tones.length / 2 ? 'dark' : 'light';
            if (tones.length && tones.every((t) => t === under) && own !== under)
              out.push(`${name} is ${own} over a ${under} section (reads as a grey band)`);
          }
          return out;
        });
        for (const f of found) problems.push(`${route} @${width} y=${y}: ${f}`);
      }
      await p.close();
    }
  }
} finally {
  // Chrome can hang on close after many pages: give it a moment, then go on
  await Promise.race([b.close().catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
  stop();
}
const unique = [...new Set(problems)];
if (unique.length) {
  console.log(`${unique.length} bar problem(s):`);
  for (const pr of unique) console.log('  ' + pr);
  process.exit(1);
}
console.log(
  `Bars pass on ${routes.length} pages at 1440 and 390 px: no gap, the tone of the section under them, black not navy.`,
);
process.exit(0);
