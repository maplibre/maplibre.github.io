// The home hero's copy (eyebrow, title, lead, buttons) sits over a live camera tour (globe, Alps,
// Manhattan, Tokyo) whose brightness behind the copy changes from frame to frame, so the copy must
// stay readable over every frame of the tour, at the page top.
//   node scripts/check-home-hero-contrast.mjs <base-url> [--viewports desktop,laptop,tablet,phone]
//     [--mode real,white] [--seconds 110] [--every 2500] [--json <file>] [--shots <dir>]
// For each window size it opens the home page, waits for the map, hides the copy's elements (visibility
// only, so nothing moves; the dark backing behind them stays) and, while the tour plays, screenshots what is behind the copy every --every ms for
// --seconds (one full tour is about 100 s). Against the brightest pixel behind each part:
//   text (eyebrow, lead, button labels)           >= 4.5:1  (WCAG 1.4.3 AA)
//   the title (large text: 44 px and up)          >= 3:1    (WCAG 1.4.3 AA, large text)
//   the solid button's edge vs what surrounds it  >= 3:1    (WCAG 1.4.11)
// The glass button's faint fill vs what surrounds it is reported (edge-info), not gated (see
// scripts/lib/hero-backdrop.mjs). --mode white paints the map pure white, the brightest a frame can
// be, under both of the vignette's looks (night and daylight), so that result does not depend on
// which tiles loaded or where the tour was. Exits 1 if any
// sampled frame falls short. Each Chrome runs in its own process group (puppeteer starts it
// detached) and its id is printed; it is closed after each window size, and on SIGINT/SIGTERM.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { measure } from './lib/hero-backdrop.mjs';

const PUPPETEER = process.env.PUPPETEER ?? 'puppeteer-core';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(CHROME)) {
  console.error(`Chrome not found at ${CHROME}; set CHROME to a Chrome or chrome-headless-shell binary`);
  process.exit(2);
}
const { default: puppeteer } = await import(PUPPETEER);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2);
const FLAGS = ['--shots', '--json', '--viewports', '--mode', '--seconds', '--every'];
const opt = (k) => {
  const i = args.indexOf(k);
  if (i < 0) return undefined;
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`${k} needs a value`);
  return args[i + 1];
};
const positional = args.filter((a, i) => !a.startsWith('--') && !FLAGS.includes(args[i - 1]));
const base = (positional[0] ?? 'http://127.0.0.1:4440').replace(/\/$/, '');
const shots = opt('--shots');
const jsonOut = opt('--json');
const SECONDS = Number(opt('--seconds') ?? 110);
const EVERY = Number(opt('--every') ?? 2500);
const MODES = (opt('--mode') ?? 'real,white').split(',');
// a bad value would sample nothing and print PASS: refuse it
if (!(Number.isFinite(SECONDS) && SECONDS > 0) || !(Number.isFinite(EVERY) && EVERY > 0))
  throw new Error('--seconds and --every must be positive numbers');
for (const m of MODES) if (!['real', 'white'].includes(m)) throw new Error(`--mode: unknown mode ${m} (real, white)`);
if (shots) mkdirSync(shots, { recursive: true });

const ALL_VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1024, height: 768 },
  { name: 'tablet', width: 768, height: 1024, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
];
const WANT = opt('--viewports')?.split(',');
// an unknown name would filter every window out and print PASS having measured nothing: refuse it
for (const w of WANT ?? []) if (!ALL_VIEWPORTS.some((v) => v.name === w)) throw new Error(`--viewports: unknown ${w}`);
const VIEWPORTS = ALL_VIEWPORTS.filter((v) => !WANT || WANT.includes(v.name));

const TEXT_MIN = 4.5;
const EDGE_MIN = 3;
const H = {
  root: '.ml-hero',
  // what to hide to see behind the copy: its elements, not the backing (.ml-hero__copy::before), which
  // would go too if .ml-hero__copy itself were hidden (a pseudo-element inherits visibility)
  hide: '.ml-hero__content > :not(.ml-hero__copy), .ml-hero__copy > * { visibility: hidden !important; }',
  map: '.ml-hero__map',
  texts: ['.ml-hero__eyebrow', '.ml-hero__title', '.ml-hero__sub'],
  buttons: '.ml-hero__content .ml-btn',
};

let browser;
let chromePid; // the last Chrome started, kept apart from browser so a signal mid-relaunch still finds it
const closeBrowser = async () => {
  const b = browser;
  browser = undefined;
  chromePid = undefined;
  await b?.close().catch(() => b.process()?.kill('SIGKILL'));
};
for (const sig of ['SIGINT', 'SIGTERM'])
  process.on(sig, () => {
    if (chromePid)
      try {
        process.kill(-chromePid, 'SIGTERM'); // the group puppeteer started Chrome in
      } catch {
        /* already gone */
      }
    process.exit(sig === 'SIGINT' ? 130 : 143);
  });

/** Runs in the page: the copy's parts, their colours and boxes, and the top edge the nav covers. */
function collect(H) {
  const rgba = (c) => {
    const m = c.match(/[\d.]+/g).map(Number);
    const k = c.startsWith('color(') ? 255 : 1; // color-mix() computes to color(srgb r g b / a)
    return [m[0] * k, m[1] * k, m[2] * k, m[3] ?? 1];
  };
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.width, r.height];
  };
  const parts = [];
  for (const sel of H.texts) {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`${sel} not found`);
    const cs = getComputedStyle(el);
    // WCAG large text: 24 px and up, or 18.66 px and up in bold
    const px = parseFloat(cs.fontSize);
    const large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
    parts.push({ kind: 'text', name: sel, fg: rgba(cs.color), box: box(el), min: large ? 3 : undefined });
  }
  for (const [i, el] of [...document.querySelectorAll(H.buttons)].entries()) {
    const cs = getComputedStyle(el);
    parts.push({ kind: 'button', name: `button${i + 1}`, fg: rgba(cs.color), bg: rgba(cs.backgroundColor), box: box(el) });
  }
  const top = Math.max(
    0,
    ...[...document.querySelectorAll('.ml-nav')].map((el) => Math.round(el.getBoundingClientRect().bottom)),
  );
  const stop = document.querySelector('.ml-hero__stop[aria-current="step"]')?.getAttribute('aria-label') ?? '';
  return { parts, top, stop };
}

const failures = [];
const results = [];
try {
  for (const vp of VIEWPORTS) {
    for (const mode of MODES) {
      const key0 = `${vp.name} ${vp.width}x${vp.height} ${mode}`;
      try {
        // a fresh browser for each run: in chrome-headless-shell a second tab can hang after WebGL maps
        await closeBrowser();
        browser = await puppeteer.launch({
          executablePath: CHROME,
          headless: 'shell',
          args: ['--no-sandbox'],
          protocolTimeout: 90000,
        });
        chromePid = browser.process()?.pid;
        console.log(`${key0}: chrome pid/pgid ${chromePid}`);
        const page = await browser.newPage();
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
        await page.setViewport(vp);
        await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
        // the tour starts once the map is ready: its buttons are enabled then
        await page.waitForFunction(() => document.querySelector('.ml-hero__tour-btn')?.disabled === false, { timeout: 90000 });
        await sleep(2500); // the copy's entrance settles
        if (mode === 'white') {
          // pause the tour, so a stop change cannot rewrite data-daylight between the toggle and the shot
          if (await page.$('.ml-hero__tour-btn[aria-label="Pause camera tour"]')) await page.click('.ml-hero__tour-btn');
          await page.waitForSelector('.ml-hero__tour-btn[aria-label="Play camera tour"]', { timeout: 10000 });
        }
        if (mode === 'white')
          await page.addStyleTag({
            content: `${H.map} * { visibility: hidden !important; } ${H.map} { background: #fff !important; }`,
          });
        let worstAll = {};
        let samples = 0;
        const t0 = Date.now();
        // white mode always takes its two samples; real mode samples for --seconds
        for (let n = 0; mode === 'white' ? n < 2 : Date.now() - t0 < SECONDS * 1000; n++) {
          const tick = t0 + n * EVERY;
          if (Date.now() < tick) await sleep(tick - Date.now());
          // with the map white, only the vignette changes the result: measure it as it is over the night
          // stops and as it is over the daylight close-ups (lighter), then stop
          if (mode === 'white')
            await page.evaluate((n) => document.querySelector('.ml-hero').toggleAttribute('data-daylight', n === 1), n);
          const state = await page.evaluate(collect, H);
          samples++;
          if (mode === 'white') state.stop = n === 1 ? 'daylight vignette' : 'night vignette';
          if (shots && mode === 'real' && n % 4 === 0)
            await page.screenshot({ path: `${shots}/${vp.name}-${String(n).padStart(3, '0')}.png` });
          const style = await page.addStyleTag({ content: H.hide });
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          const png = await page.screenshot({ encoding: 'base64' });
          await style.evaluate((s) => s.remove());
          const m = await page.evaluate(measure, { png, parts: state.parts, top: state.top, TEXT_MIN, EDGE_MIN });
          const t = ((Date.now() - t0) / 1000).toFixed(1);
          const key = `${key0} t=${t}s [${state.stop}]`;
          const worst = {};
          const mins = {};
          for (const r of m) {
            const k = `${r.part.replace(/^\.ml-hero__/, '')}:${r.check}`;
            worst[k] = r.ratio;
            mins[k] = r.min;
            if (!(k in worstAll) || r.ratio < worstAll[k]) worstAll[k] = r.ratio;
            if (r.ratio < r.min) failures.push(`${key} ${k} ${r.ratio} < ${r.min} (bg rgb ${r.bg.map(Math.round)})`);
          }
          if (m.length === 0) failures.push(`${key}: nothing measured`);
          results.push({ viewport: vp.name, mode, t: +t, stop: state.stop, ratios: worst });
          console.log(
            `${key.padEnd(56)} ` +
              Object.entries(worst)
                .map(([k, v]) => `${k}=${v}${v < mins[k] ? '!' : ''}`)
                .join(' '),
          );
        }
        if (samples === 0) failures.push(`${key0}: no frame sampled`);
        console.log(
          `${key0} WORST ` +
            Object.entries(worstAll)
              .map(([k, v]) => `${k}=${v}`)
              .join(' '),
        );
      } catch (e) {
        failures.push(`${key0}: not measured (${String(e).split('\n')[0]})`);
      }
    }
  }
} finally {
  await closeBrowser();
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(results, null, 1));
if (failures.length) {
  console.log(`\nFAIL (${failures.length})\n` + failures.join('\n'));
  process.exit(1);
}
console.log(
  `\nPASS: home hero copy meets ${TEXT_MIN}:1 text and ${EDGE_MIN}:1 solid-button-edge contrast in every sampled frame`,
);
