// Archived from scripts/: not wired into package.json, kept for the record only (paths inside are as they were).
/**
 * Browser check for the top menu colours: on every kind of page (the 404 included) the menu text
 * must stand out from what is behind the bar —
 *   1. as the page loads, before any script file runs (only the inline script from
 *      src/views/RootBody.tsx, which sets the menu's colours before hydration);
 *   2. scrolling the page from top to bottom;
 *   3. arriving by following a link from a page of the opposite tone (a full page load: the site
 *      has no client-side router), then going back through the same pages with the browser's Back.
 * A step that ends up checking no page (every probe skipped, nothing blocked), a link that does not
 * navigate, and in steps 1 and 3 any page whose menu is missing or never shown are failures too, so
 * a step can't pass by doing nothing.
 *
 * Needs a running site and a local Chrome, and puppeteer-core (a devDependency; PUPPETEER overrides its path):
 *   BASE=http://127.0.0.1:3000 PUPPETEER=/path/to/puppeteer-core.js node scripts/check-nav.mjs
 * Exits 1 on any failure.
 */
const BASE = process.env.BASE ?? 'http://127.0.0.1:3000';
const { default: puppeteer } = await import(process.env.PUPPETEER ?? 'puppeteer-core');

const PAGES = [
  '/', // dark hero with the live map
  '/products/',
  '/products/gl-js/',
  '/products/native/',
  '/products/style-spec/',
  '/products/tile-spec/',
  '/products/martin/',
  '/developers/',
  '/developers/quickstart/',
  '/developers/documentation/',
  '/developers/plugins-and-tools/',
  '/community/',
  '/community/contribute/',
  '/community/participate/',
  '/about/',
  '/about/mission/',
  '/about/leadership/',
  '/about/governance/',
  '/about/news/',
  '/about/news/2021-10-13-steering-committee-notes/',
  '/about/roadmap/',
  '/about/reports/',
  '/about/devesh-kumar/',
  '/brand-assets/',
  '/sponsors/',
  '/explore/',
  '/about/jobs/',
  '/this-page-does-not-exist/', // the 404
];

/** In the page: does the menu's text contrast with what is behind the bar? */
function probe() {
  const parse = (c) => {
    let m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
    if (c.startsWith('color(')) m = [m[0] * 255, m[1] * 255, m[2] * 255, m.length > 3 ? m[3] : 1];
    return { l: (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255, a: m.length > 3 ? m[3] : 1 };
  };
  const nav = document.querySelector('.ml-nav');
  const item = document.querySelector('.ml-nav__trigger:not([data-active="true"])');
  if (!nav || !item) return { skip: 'no menu' };
  if (nav.hasAttribute('data-pending')) return { skip: 'menu not shown yet' };
  const text = parse(getComputedStyle(item).color).l;
  const own = parse(getComputedStyle(nav).backgroundColor);
  let behind;
  if (own.a > 0.5) behind = own.l;
  else {
    nav.style.visibility = 'hidden';
    const hit = document.elementFromPoint(innerWidth / 2, 26);
    nav.style.visibility = '';
    if (hit?.closest('.maplibregl-map, canvas')) return { skip: 'live map behind the bar' };
    let el = hit;
    while (el && parse(getComputedStyle(el).backgroundColor).a < 0.5) el = el.parentElement;
    behind = el ? parse(getComputedStyle(el).backgroundColor).l : 1; // the canvas default is white
  }
  return { ok: Math.abs(text - behind) >= 0.4, theme: nav.dataset.theme, text: +text.toFixed(2), behind: +behind.toFixed(2) };
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
});
const failures = [];
const fail = (path, how, r) => failures.push(`${path} — ${how}: ${JSON.stringify(r)}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** page.evaluate, retried once when the page navigates under us (a redirect or a dev reload). */
const run = async (page, fn, ...args) => {
  try {
    return await page.evaluate(fn, ...args);
  } catch {
    await wait(2000);
    return page.evaluate(fn, ...args);
  }
};
/** Probes the menu; counts the probe for `step` when it measured something rather than skipping. */
const checked = { 1: 0, 2: 0, 3: 0 };
const check = async (page, step, label) => {
  const mustShow = (r) => step !== 2 && r.ok === undefined && r.skip !== 'live map behind the bar';
  let r = await run(page, probe);
  // after a full load the menu must exist and be shown (step 2 may sample mid-scroll): only the live
  // map behind the bar is a reason to skip. One retry covers a page still redirecting (/explore/).
  if (mustShow(r)) {
    await wait(1500);
    r = await run(page, probe);
  }
  if (r.ok !== undefined) checked[step]++;
  else if (mustShow(r)) fail(label, `step ${step}, menu not measured`, r);
  else if (process.env.VERBOSE) console.log('skip', step, label, r.skip);
  return r;
};
/** Park the mouse low in the page, away from the menu, so a hover left by a click can't open it. */
const parkMouse = (page) => page.mouse.move(720, 880);
/**
 * Wait until the page stops moving (the home page glides to the nearest section after a scroll),
 * then for the menu's colour fade (240 ms) to finish: sample the resting state, not a transition.
 */
const settle = async (page) => {
  let last = -1;
  for (let i = 0; i < 20; i++) {
    await wait(150);
    const y = await run(page, () => Math.round(window.scrollY));
    if (y === last) break;
    last = y;
  }
  await wait(400);
};

// 1. Before JavaScript: block every script file (Astro's /_astro/ bundles in the build, Vite's
// modules on the dev server), so only the HTML and the inline scripts run.
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.setRequestInterception(true);
  let blocked = 0;
  page.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    if (r.resourceType() === 'script') {
      blocked++;
      return r.abort();
    }
    return r.continue();
  });
  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: 'load', timeout: 120000 });
    const r = await check(page, 1, path);
    if (r.ok === false) fail(path, 'before JavaScript', r);
  }
  if (!blocked) fail('step 1', 'no script file was requested, so nothing was blocked', { blocked });
  await page.close();
}

// 2. Loaded normally, scrolled top to bottom.
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
for (const path of PAGES) {
  if (process.env.VERBOSE) console.log('scroll', path);
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await wait(2000);
  const height = await run(page, () => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await run(page, (y) => window.scrollTo(0, y), y);
    await settle(page);
    const r = await check(page, 2, path);
    if (r.ok === false) fail(path, `scrolled to ${y}px`, r);
  }
}

// 3. Following links, alternating light and dark pages, then back through them.
const HOPS = ['/products/', '/brand-assets/', '/products/martin/', '/about/news/', '/', '/developers/quickstart/', '/community/'];
const START = '/about/leadership/';
const here = () => run(page, () => location.pathname);
await page.goto(BASE + START, { waitUntil: 'domcontentloaded', timeout: 120000 });
await wait(2000);
for (const path of HOPS) {
  // A real click on a link a visitor can see: the page's own visible link to `path` (not one in the
  // closed, inert mobile menu), otherwise a visible link added for the hop
  const link = await page.evaluateHandle((to) => {
    const own = [...document.querySelectorAll(`a[href="${to}"]`)].find(
      (a) =>
        !a.closest('[inert], [aria-hidden="true"]') &&
        a.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
        a.getBoundingClientRect().width > 0,
    );
    if (own) return own;
    const a = Object.assign(document.createElement('a'), { href: to, textContent: `check-nav hop to ${to}` });
    a.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;padding:8px;background:#fff;color:#000';
    document.body.append(a);
    return a;
  }, path);
  try {
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }), link.click()]);
  } catch (e) {
    fail(path, 'following a link', { error: String(e.message ?? e).slice(0, 200) });
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 120000 });
    continue;
  }
  await parkMouse(page);
  const at = await here();
  if (at !== path) fail(path, 'following a link', { landedOn: at });
  await wait(1600);
  await settle(page);
  const r = await check(page, 3, path);
  if (r.ok === false) fail(path, 'after following a link', r);
}
for (const path of [...HOPS.slice(0, -1)].reverse().concat(START)) {
  await parkMouse(page);
  try {
    await page.goBack({ waitUntil: 'domcontentloaded', timeout: 30000 });
  } catch (e) {
    fail(path, 'going back', { error: String(e.message ?? e).slice(0, 200) });
    break;
  }
  const at = await here();
  if (at !== path) fail(path, 'going back', { landedOn: at });
  await wait(1600);
  await settle(page);
  const r = await check(page, 3, path);
  if (r.ok === false) fail(path, 'after going back', r);
}
for (const step of [1, 2, 3]) if (!checked[step]) fail(`step ${step}`, 'every probe skipped', { checked: 0 });

await browser.close();
if (failures.length) {
  console.error(`Menu colour problems (${failures.length}):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(
  `Menu colours OK on ${PAGES.length} pages: before JavaScript (${checked[1]} probes), while scrolling (${checked[2]}) and after following links and going back (${checked[3]}).`,
);
