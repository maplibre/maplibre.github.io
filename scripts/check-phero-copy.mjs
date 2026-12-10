// Pinned product hero (components/product/ProductHero): the copy stays put and fully visible for the
// whole pinned scroll while the visual grows, and is still there when scrolling back to the top.
//   node scripts/check-phero-copy.mjs <base-url> [--shots <dir>] [--save <growth.json>] [--compare <growth.json>]
// For /products/ and every /products/<slug>/ at 1440x900 and 390x844 it scrolls from the page top to
// the start, 25%, 50% and 100% of the hero's pinned run, past the hero, back up with the mouse wheel
// (the page's own section snapping decides where that lands), back to 50% and back to the page top.
// Wherever the hero is on screen it asserts the eyebrow, title, tagline and actions are opaque,
// visible, unmoved from their page-top box and not covered by the visual, and that each step reached
// its scroll progress. --save writes the visual's transform at each step; --compare asserts that at
// every scroll progress the saved run also reached, the visual looks exactly the same (save that run
// from the commit before the change). Also runs with reduced motion. Exits 1 on failure.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const PUPPETEER = process.env.PUPPETEER ?? 'puppeteer-core';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(CHROME)) {
  console.error(`Chrome not found at ${CHROME}; set CHROME to a Chrome or chrome-headless-shell binary`);
  process.exit(2);
}
const { default: puppeteer } = await import(PUPPETEER);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2);
const FLAGS = ['--shots', '--save', '--compare'];
const opt = (k) => {
  const i = args.indexOf(k);
  if (i < 0) return undefined;
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`${k} needs a value`);
  return args[i + 1];
};
const positional = args.filter((a, i) => !a.startsWith('--') && !FLAGS.includes(args[i - 1]));
const base = (positional[0] ?? 'http://127.0.0.1:4179').replace(/\/$/, '');
const shots = opt('--shots');
const save = opt('--save');
const compare = opt('--compare') ? JSON.parse(readFileSync(opt('--compare'), 'utf8')) : null;
if (shots) mkdirSync(shots, { recursive: true });

const ROUTES = [
  '/products/',
  '/products/gl-js/',
  '/products/native/',
  '/products/style-spec/',
  '/products/tile-spec/',
  '/products/martin/',
];
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
];
// [label, fraction of the pinned run] — null: past the hero; -1: the page top; 'wheel': wheel back up
const STEPS = [
  ['page-top', -1],
  ['top', 0],
  ['25', 0.25],
  ['50', 0.5],
  ['100', 1],
  ['past', null],
  ['wheel-back', 'wheel'],
  ['back-50', 0.5],
  ['back-top', -1],
];
const PARTS = ['.ml-phero__eyebrow', '.ml-phero__title', '.ml-phero__tagline', '.ml-phero__actions'];

const failures = [];
let compared = 0;
const growth = {};
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'shell', args: ['--no-sandbox'] });
try {
  for (const reduced of [false, true]) {
    for (const vp of VIEWPORTS) {
      for (const route of ROUTES) {
        const page = await browser.newPage();
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }]);
        await page.setViewport(vp);
        await page.goto(base + route, { waitUntil: 'load', timeout: 120000 });
        // ProductHero is an island: wait until it has hydrated and written --p
        await page.waitForFunction(() => document.querySelector('.ml-phero')?.style.getPropertyValue('--p') !== '', {
          timeout: 30000,
        });
        const run = await page.evaluate(() => {
          const h = document.querySelector('.ml-phero');
          return { top: h.getBoundingClientRect().top + scrollY, run: h.offsetHeight - innerHeight, height: h.offsetHeight };
        });
        const maxY = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        let ref = null;
        for (const [label, f] of STEPS) {
          // still for 600ms: past SectionSnap's 280ms settle timer and the start of any glide
          const settle = async () => {
            let last = -1;
            let still = 0;
            for (let i = 0; i < 60 && still < 4; i++) {
              await sleep(150);
              const now = await page.evaluate(() => scrollY);
              still = now === last ? still + 1 : 0;
              last = now;
            }
            return last;
          };
          const heroOnScreen = () =>
            page.evaluate(() => {
              const r = document.querySelector('.ml-phero').getBoundingClientRect();
              return r.bottom > 1 && r.top < innerHeight - 1;
            });
          const key = `${reduced ? 'reduced' : 'motion'} ${vp.name} ${route} ${label}`;
          if (f === 'wheel') {
            // the reporter's path: wheel back up from below the hero and let the page snap
            // (a gesture right after a glide is absorbed as its momentum, so try a few)
            await page.mouse.move(vp.width / 2, vp.height / 2);
            for (let g = 0; g < 4 && !(await heroOnScreen()); g++) {
              await sleep(900);
              for (let i = 0; i < 3; i++) {
                await page.mouse.wheel({ deltaY: -120 });
                await sleep(60);
              }
              await settle();
            }
          } else {
            const y = f === null ? run.top + run.height + 40 : f < 0 ? 0 : Math.round(run.top + Math.max(0, run.run) * f);
            // The page's section snapping (SectionSnap) may glide after a scroll: wait until the scroll
            // is still, and scroll again if a glide carried it away from the step
            // (scrolling up to the page top, the page snaps to the hero's start, where its run begins)
            const landed = (at) => f === null || Math.abs(at - Math.min(y, maxY)) <= 2 || (f < 0 && at <= run.top + 2);
            let last = -1;
            for (let tries = 0; tries < 4; tries++) {
              await page.keyboard.press('Shift'); // SectionSnap stops a running glide on keydown
              await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
              last = await settle();
              if (landed(last)) break;
            }
            if (!landed(last)) failures.push(`${key}: scroll stopped at ${last}, not ${y}`);
          }
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          const s = await page.evaluate((PARTS) => {
            const hero = document.querySelector('.ml-phero');
            const vis = document.querySelector('.ml-phero__visual');
            const parts = PARTS.map((sel) => {
              const el = document.querySelector(sel);
              const r = el.getBoundingClientRect();
              let op = 1;
              for (let n = el; n && n !== document.documentElement; n = n.parentElement)
                op *= Number(getComputedStyle(n).opacity);
              const cs = getComputedStyle(el);
              const cx = r.left + r.width / 2;
              const cy = r.top + Math.min(r.height / 2, 12);
              // hit-test the copy even if it were made to let clicks through (pointer-events: none)
              const pe = el.style.pointerEvents;
              el.style.pointerEvents = 'auto';
              const hit = document.elementFromPoint(
                Math.max(0, Math.min(innerWidth - 1, cx)),
                Math.max(0, Math.min(innerHeight - 1, cy)),
              );
              el.style.pointerEvents = pe;
              return {
                sel,
                op: +op.toFixed(3),
                vis: cs.visibility,
                box: [r.left, r.top, r.width, r.height].map((v) => Math.round(v)),
                onScreen: r.bottom > 0 && r.top < innerHeight,
                covered: !!hit && !el.contains(hit) && !hit.contains(el) && vis.contains(hit),
              };
            });
            const hr = hero.getBoundingClientRect();
            return {
              scrollY: Math.round(scrollY),
              p: hero.style.getPropertyValue('--p'),
              heroOnScreen: hr.bottom > 1 && hr.top < innerHeight - 1,
              visual: getComputedStyle(vis).transform + ' r=' + getComputedStyle(vis).borderRadius,
              parts,
            };
          }, PARTS);
          growth[key] = { p: s.p, visual: s.visual };
          // growth: at the same scroll progress the visual must look exactly as in the saved run
          if (compare) {
            const mode = key.split(' ').slice(0, 3).join(' ');
            const same = Object.entries(compare).filter(([k, v]) => k.startsWith(mode + ' ') && v.p === s.p);
            if (same.length) {
              compared++;
              for (const [k, v] of same)
                if (v.visual !== s.visual)
                  failures.push(`${key}: growth changed at p=${s.p}: ${k} had ${v.visual}, now ${s.visual}`);
            }
          }
          // each pinned step reached its progress (reduced motion holds the static --p = 1)
          const want = reduced ? 1 : typeof f === 'number' ? Math.max(0, f) : null;
          if (want !== null && run.run > 0 && Math.abs(Number(s.p) - want) > 0.02)
            failures.push(`${key}: scroll progress ${s.p}, expected ${want}`);
          if (label === 'wheel-back' && !s.heroOnScreen) failures.push(`${key}: the wheel did not bring the hero back`);
          if (label === 'page-top') ref = s;
          // Wherever the hero is on screen every copy part must be visible, unmoved and on top
          if (label !== 'past' && s.heroOnScreen) {
            for (const [i, part] of s.parts.entries()) {
              const was = ref.parts[i];
              if (part.op < 0.99) failures.push(`${key}: ${part.sel} opacity ${part.op}`);
              if (part.vis !== 'visible') failures.push(`${key}: ${part.sel} visibility ${part.vis}`);
              if (!reduced && (part.box[0] !== was.box[0] || part.box[1] !== was.box[1]))
                failures.push(`${key}: ${part.sel} moved ${was.box} -> ${part.box}`);
              if (!reduced && part.onScreen && part.covered) failures.push(`${key}: ${part.sel} covered by the visual`);
            }
          }
          console.log(
            `${key.padEnd(48)} y=${String(s.scrollY).padStart(5)} p=${s.p.padEnd(6)} ` +
              s.parts.map((x) => `${x.sel.slice(9)}:${x.op}@${x.box[1]}${x.covered ? '!cov' : ''}`).join(' '),
          );
          if (shots && !reduced) {
            const name = `${vp.name}-${route.replace(/\//g, '_').replace(/^_|_$/g, '') || 'home'}-${label}.png`;
            await page.screenshot({ path: `${shots}/${name}` });
          }
        }
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
if (save) writeFileSync(save, JSON.stringify(growth, null, 1));
// most steps land on the same progress as the saved run; a handful of matches would prove little
if (compare && compared < 100) failures.push(`only ${compared} steps matched a saved progress value`);
if (failures.length) {
  console.log(`\nFAIL (${failures.length})\n` + failures.join('\n'));
  process.exit(1);
}
console.log(
  '\nPASS: product hero copy visible and unmoved at every scroll step' +
    (compare ? `; visual growth identical at the ${compared} steps with a saved progress value` : ''),
);
