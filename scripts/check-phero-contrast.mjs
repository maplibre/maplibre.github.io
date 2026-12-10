// Pinned product hero (components/product/ProductHero) and the home hero: the copy stays on screen
// over a visual that moves under it, so the copy must stay readable at every scroll position.
//   node scripts/check-phero-contrast.mjs <base-url> [--shots <dir>] [--json <file>] [--routes /products/,/] [--viewports desktop,phone,short]
// For /products/, every /products/<slug>/ and the home page, at 1440x900, 390x844 and 1366x640, with and without
// reduced motion, it scrolls to many points of the hero's scroll range (dense where the visual first
// reaches the copy). At each point it hides the copy (visibility only, so nothing moves), screenshots
// what is behind it and measures, against the brightest pixel behind each part:
//   text (eyebrow, title, tagline, button labels)  >= 4.5:1  (WCAG 1.4.3 AA)
//   the solid button's edge vs what surrounds it    >= 3:1    (WCAG 1.4.11)
// The glass button's faint fill vs what surrounds it is reported (edge-info), not gated: its label
// identifies it, and by design its fill is about 1.3:1 even over the flat dark at the page top.
// A step the page's snapping carries away from fails as not measured.
// Product heroes are measured twice: with the real visual, and with the visual's content painted pure
// white (the brightest a map can be), so the result does not depend on which map tiles loaded.
// The title's silver fill is measured at its darkest stop. Exits 1 if a product hero falls short;
// the home hero (no scroll-driven shade; copy over a live, changing map tour) is reported only.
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
const FLAGS = ['--shots', '--json', '--routes', '--viewports'];
const opt = (k) => {
  const i = args.indexOf(k);
  if (i < 0) return undefined;
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`${k} needs a value`);
  return args[i + 1];
};
const positional = args.filter((a, i) => !a.startsWith('--') && !FLAGS.includes(args[i - 1]));
const base = (positional[0] ?? 'http://127.0.0.1:4183').replace(/\/$/, '');
const shots = opt('--shots');
const jsonOut = opt('--json');
if (shots) mkdirSync(shots, { recursive: true });

const ROUTES = (
  opt('--routes') ??
  '/products/,/products/gl-js/,/products/native/,/products/style-spec/,/products/tile-spec/,/products/martin/,/'
).split(',');
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  // a short laptop window: the copy fills most of the pinned screen, so the visual starts low
  { name: 'short', width: 1366, height: 640 },
].filter((v) => !opt('--viewports') || opt('--viewports').split(',').includes(v.name));
// fractions of the hero's scroll range; dense at the start, where the visual first reaches the copy
const FRACTIONS = [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.75, 1];
const SHOT_AT = new Set([0, 0.1, 0.25, 0.5, 1]);
const TEXT_MIN = 4.5;
const EDGE_MIN = 3;

const HEROES = {
  product: {
    root: '.ml-phero',
    copy: '.ml-phero__copy',
    visual: '.ml-phero__visual',
    texts: ['.ml-phero__eyebrow', '.ml-phero__title', '.ml-phero__tagline'],
    buttons: '.ml-phero__actions .ml-btn',
  },
  home: {
    root: '.ml-hero',
    copy: '.ml-hero__content',
    // hide the copy's elements, not .ml-hero__copy itself: its ::before is the dark backing, which
    // inherits visibility (scripts/check-home-hero-contrast.mjs hides the same way)
    hide: '.ml-hero__content > :not(.ml-hero__copy), .ml-hero__copy > *',
    visual: '.ml-hero__map',
    texts: ['.ml-hero__eyebrow', '.ml-hero__title', '.ml-hero__sub'],
    buttons: '.ml-hero__content .ml-btn',
  },
};

const failures = [];
const homeNotes = [];
const results = [];
let browser;
try {
  for (const reduced of [false, true]) {
    for (const vp of VIEWPORTS) {
      for (const route of ROUTES) {
        const kind = route === '/' ? 'home' : 'product';
        const H = HEROES[kind];
        for (const bgMode of kind === 'product' ? ['real', 'white'] : ['real']) {
          // a fresh browser for each run: in chrome-headless-shell a second tab, or navigating away,
          // can hang after a tab drew WebGL maps
          await browser?.close();
          browser = await puppeteer.launch({
            executablePath: CHROME,
            headless: 'shell',
            args: ['--no-sandbox'],
            protocolTimeout: 60000,
          });
          // the home hero is reported, not gated: it has no scroll-driven shade, and its copy sits over
          // a live map tour whose brightness behind the title changes from frame to frame
          const fail = kind === 'home' ? (m) => homeNotes.push(m) : (m) => failures.push(m);
          try {
            const page = await browser.newPage();
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }]);
            await page.setViewport(vp);
            await page.goto(base + route, { waitUntil: 'load', timeout: 120000 });
            if (kind === 'product')
              await page.waitForFunction(() => document.querySelector('.ml-phero')?.style.getPropertyValue('--p') !== '', {
                timeout: 30000,
              });
            await sleep(1500); // let live maps draw their first frame
            if (bgMode === 'white')
              await page.addStyleTag({
                content: `${H.visual} * { visibility: hidden !important; } ${H.visual} { background: #fff !important; } ${H.visual}::after { display: none !important; }`,
              });
            const run = await page.evaluate(
              (root, kind) => {
                const h = document.querySelector(root);
                const top = h.getBoundingClientRect().top + scrollY;
                // product: the pinned run (height minus the window); home: --hp runs over 60% of its height
                return { top, run: kind === 'product' ? h.offsetHeight - innerHeight : h.offsetHeight * 0.6 };
              },
              H.root,
              kind,
            );
            // reduced motion: nothing is pinned or grows, so a few points down the page suffice
            for (const f of reduced ? [0, 0.5, 1] : FRACTIONS) {
              const y = Math.round((kind === 'product' ? run.top : 0) + Math.max(0, run.run) * f);
              // SectionSnap may glide after a scroll: scroll again until the page is still at the step
              let at = -1;
              for (let tries = 0; tries < 4 && at !== y; tries++) {
                await page.keyboard.press('Shift'); // SectionSnap stops a running glide on keydown
                await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
                let last = -2;
                for (let i = 0, still = 0; i < 40 && still < 3; i++) {
                  await sleep(120);
                  const now = await page.evaluate(() => Math.round(scrollY));
                  still = now === last ? still + 1 : 0;
                  last = now;
                }
                at = last;
              }
              const maxY = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
              const landed = Math.abs(at - Math.min(y, maxY)) <= 2;
              await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
              const key = `${reduced ? 'reduced' : 'motion'} ${vp.name} ${route} ${bgMode} f=${f}`;
              const state = await page.evaluate(
                (H) => {
                  const root = document.querySelector(H.root);
                  const rgba = (c) => {
                    const m = c.match(/[\d.]+/g).map(Number);
                    // color-mix() computes to color(srgb r g b / a), channels 0 to 1
                    const k = c.startsWith('color(') ? 255 : 1;
                    return [m[0] * k, m[1] * k, m[2] * k, m[3] ?? 1];
                  };
                  const box = (el) => {
                    const r = el.getBoundingClientRect();
                    return [r.left, r.top, r.width, r.height];
                  };
                  const parts = [];
                  for (const sel of H.texts) {
                    const el = document.querySelector(sel);
                    if (!el) continue;
                    const cs = getComputedStyle(el);
                    let fg = rgba(cs.color);
                    // text filled by a gradient (the silver title): its darkest stop
                    if (fg[3] === 0 && cs.backgroundImage.includes('gradient')) {
                      const stops = [...cs.backgroundImage.matchAll(/(?:rgba?|color)\([^)]+\)/g)].map((m) => rgba(m[0]));
                      const l = ([r, g, b]) => r * 0.2126 + g * 0.7152 + b * 0.0722;
                      fg = stops.sort((a, b) => l(a) - l(b))[0];
                      if (!fg) throw new Error(`${sel}: no colour stop found in ${cs.backgroundImage}`);
                    }
                    parts.push({ kind: 'text', name: sel, fg, box: box(el) });
                  }
                  for (const [i, el] of [...document.querySelectorAll(H.buttons)].entries()) {
                    const cs = getComputedStyle(el);
                    parts.push({
                      kind: 'button',
                      name: `button${i + 1}`,
                      fg: rgba(cs.color),
                      bg: rgba(cs.backgroundColor),
                      box: box(el),
                    });
                  }
                  // the fixed nav and the sticky section bar paint over anything scrolled under them
                  const top = Math.max(
                    0,
                    ...[...document.querySelectorAll('.ml-nav, .ml-pbar')].map((el) =>
                      Math.round(el.getBoundingClientRect().bottom),
                    ),
                  );
                  return {
                    top,
                    p: root.style.getPropertyValue('--p') || root.style.getPropertyValue('--hp') || '',
                    shade:
                      H.kind === 'product'
                        ? getComputedStyle(document.querySelector('.ml-phero__sticky'), '::before').opacity
                        : '',
                    parts,
                  };
                },
                { ...H, kind },
              );
              if (shots && !reduced && SHOT_AT.has(f) && bgMode === 'real') {
                const name = `${vp.name}-${route.replace(/\//g, '_').replace(/^_|_$/g, '') || 'home'}-${Math.round(f * 100)}.png`;
                await page.screenshot({ path: `${shots}/${name}` });
              }
              await page
                .addStyleTag({ content: `${H.hide ?? H.copy} { visibility: hidden !important; }` })
                .then((h) => page.evaluate((h) => h.setAttribute('data-shade-check', ''), h));
              await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
              const png = await page.screenshot({ encoding: 'base64' });
              await page.evaluate(() => document.querySelectorAll('style[data-shade-check]').forEach((s) => s.remove()));
              const m = await page.evaluate(measure, { png, parts: state.parts, top: state.top, TEXT_MIN, EDGE_MIN });
              const worst = {};
              const mins = {};
              // a step the page's snapping carried away from is not that scroll position: say so
              if (!landed) fail(`${key}: scroll stopped at ${at}, not ${y}; not measured there`);
              for (const r of m) {
                const k = `${r.part.replace(/^\.ml-p?hero__/, '')}:${r.check}`;
                worst[k] = r.ratio;
                mins[k] = r.min;
                if (r.ratio < r.min)
                  fail(`${key} p=${state.p} shade=${state.shade} ${k} ${r.ratio} < ${r.min} (bg rgb ${r.bg.map(Math.round)})`);
              }
              results.push({ key, scrollY: at, landed, p: state.p, shade: state.shade, ratios: worst });
              console.log(
                `${key.padEnd(52)} y=${String(at).padStart(5)} p=${String(state.p).padEnd(6)} shade=${String(state.shade).padEnd(6)} ` +
                  Object.entries(worst)
                    .map(([k, v]) => `${k}=${v}${v < mins[k] ? '!' : ''}`)
                    .join(' '),
              );
            }
          } catch (e) {
            fail(`${reduced ? 'reduced' : 'motion'} ${vp.name} ${route} ${bgMode}: not measured (${String(e).split('\n')[0]})`);
          }
        }
      }
    }
  }
} finally {
  await browser?.close();
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(results, null, 1));
if (homeNotes.length)
  console.log(`\nHOME HERO (reported, not gated) ${homeNotes.length} below the minimum:\n` + homeNotes.join('\n'));
if (failures.length) {
  console.log(`\nFAIL (${failures.length})\n` + failures.join('\n'));
  process.exit(1);
}
console.log(
  `\nPASS: product hero copy meets ${TEXT_MIN}:1 text and ${EDGE_MIN}:1 solid-button-edge contrast at every measured scroll position` +
    (homeNotes.length ? ` (home hero not gated: ${homeNotes.length} below the minimum, listed above)` : ''),
);
