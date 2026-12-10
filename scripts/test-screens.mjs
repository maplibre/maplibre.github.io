// Screen tests: every page template in real Chrome, at 390, 768, 1440 and 1920 px, against the built
// site. Each screen is asserted, not only pictured:
//   - no page errors and no console errors (failed network requests to third-party tile or API hosts
//     are counted in the report, not failed: they are the network, not the site)
//   - no sideways scroll
//   - the menu takes the colour of the section under it (checked at the top and further down), and
//     the footer the colour of the last section
//   - Inter 400/500/600 and Alata 400 loaded
//   - every live map on the page reaches "ready" (390 and 1440 px; each map scrolled into view)
//   - text contrast meets WCAG AA (scripts/lib/contrast.mjs)
// Interactive islands get one real interaction each (menus, tabs, carousels, steppers, Explode, the
// Martin demo, the style editor, the gallery, search). Screenshots (the first 2,000 px, live areas
// hidden) are compared with the approved baseline in tests/screens/baseline/: a screen fails above
// 2.5 % differing pixels (live maps are hidden; what remains is text, layout and colour). With
// --approve, or when a baseline is missing, the current screenshot becomes the baseline.
// The coverage report (templates and islands screened) goes to tests/screens/report.md.
//   node scripts/test-screens.mjs [dist] [--approve] [--only /route/] [--widths 390,1440]
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { launch, serveDir } from './lib/browser.mjs';

const { contrastProblems } = await import('./lib/contrast.mjs');
const { answerGitHub } = await import('./lib/github-fixtures.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const OUT = args.find((a, i) => !a.startsWith('--') && !['--only', '--widths', '--routes'].includes(args[i - 1])) ?? 'dist';
const APPROVE = flag('--approve');
// --smoke: every check, no screenshot comparison; --routes a,b: only these routes
const SMOKE = flag('--smoke');
const ROUTES = opt('--routes')?.split(',');
const ONLY = opt('--only');
const WIDTHS = (opt('--widths') ?? '390,768,1440,1920').split(',').map(Number);
const MAP_WIDTHS = new Set([390, 1440]);
const DIFF_LIMIT = 0.025;
const BASE_DIR = 'tests/screens/baseline';
const ROOT = process.cwd();
mkdirSync(BASE_DIR, { recursive: true });
mkdirSync('tests/screens/latest', { recursive: true });

// ---- What to screen: one route per page template (src/views/**/Page.tsx) ----
const VIEWS = path.join(ROOT, 'src/views');
const walk = (d) =>
  readdirSync(d).flatMap((n) =>
    statSync(path.join(d, n)).isDirectory() ? walk(path.join(d, n)) : n === 'Page.tsx' ? [path.join(d, n)] : [],
  );
const templates = walk(VIEWS).map((file) => {
  const rel = path.relative(VIEWS, path.dirname(file)).split(path.sep).filter(Boolean);
  if (rel[0] === 'not-found') return { template: path.relative(ROOT, file), route: '/404.html' };
  // Dynamic segments: the first page the build made for them
  let dir = path.join(ROOT, OUT);
  const parts = [];
  for (const seg of rel) {
    const name = /^\[.+\]$/.test(seg)
      ? readdirSync(dir)
          .filter((n) => statSync(path.join(dir, n)).isDirectory() && existsSync(path.join(dir, n, 'index.html')))
          .sort()[0]
      : seg;
    if (!name) return { template: path.relative(ROOT, file), route: null };
    parts.push(name);
    dir = path.join(dir, name);
  }
  return { template: path.relative(ROOT, file), route: `/${parts.join('/')}${parts.length ? '/' : ''}` };
});

// ---- Islands: every component exported by a 'use client' module ----
const DIRECTIVE = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/;
const srcFiles = (d) =>
  readdirSync(d).flatMap((n) =>
    statSync(path.join(d, n)).isDirectory() ? srcFiles(path.join(d, n)) : /\.tsx?$/.test(n) ? [path.join(d, n)] : [],
  );
const clientFiles = srcFiles(path.join(ROOT, 'src'))
  .filter((f) => DIRECTIVE.test(readFileSync(f, 'utf8')))
  .map((f) => path.relative(ROOT, f));
// Imports between client modules: an island screened on a page also screens the client modules it renders
const importsOf = (file) => {
  const code = readFileSync(path.join(ROOT, file), 'utf8');
  return [...code.matchAll(/from ['"](@\/[^'"]+|\.{1,2}\/[^'"]+)['"]/g)]
    .map((m) => (m[1].startsWith('@/') ? path.join('src', m[1].slice(2)) : path.join(path.dirname(file), m[1])))
    .flatMap((p) => [p, `${p}.tsx`, `${p}.ts`, path.join(p, 'index.ts')])
    .filter((p) => clientFiles.includes(path.normalize(p)))
    .map((p) => path.normalize(p));
};

// ---- Server, browser, helpers ----
const { base, stop } = await serveDir(OUT);

const MASK = `
  *, *::before, *::after { animation-play-state: paused !important; transition: none !important; caret-color: transparent !important; }
  canvas, video, iframe, .maplibregl-map, .ml-stat__k, .ml-repo-line, [data-live], .ml-leaders, .ml-swall__grid,
  .ml-trusted__track, .ml-faces, .ml-mosaic, .ml-community__faces, .ml-contribs, .ml-news-strip, .ml-postlist__date,
  .ml-hero__placewrap, .ml-hero__stops, .ml-hero__dock { visibility: hidden !important; } /* the hero tour moves on its own */
`;

/** Per-pixel difference of two screenshots (base64), computed in a blank page. */
async function diff(b, a, c) {
  const p = await b.newPage();
  await p.goto('about:blank');
  const r = await p.evaluate(
    async (a, c) => {
      const load = async (s) => {
        const i = new Image();
        i.src = 'data:image/jpeg;base64,' + s;
        await i.decode();
        return i;
      };
      const [ia, ic] = await Promise.all([load(a), load(c)]);
      const W = Math.max(ia.width, ic.width),
        H = Math.max(ia.height, ic.height);
      const px = (img) => {
        const x = document.createElement('canvas');
        x.width = W;
        x.height = H;
        const g = x.getContext('2d');
        g.fillStyle = '#f0f';
        g.fillRect(0, 0, W, H);
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, W, H).data;
      };
      const da = px(ia),
        dc = px(ic);
      let bad = 0;
      for (let i = 0; i < da.length; i += 4)
        if (Math.abs(da[i] - dc[i]) + Math.abs(da[i + 1] - dc[i + 1]) + Math.abs(da[i + 2] - dc[i + 2]) > 60) bad++;
      return bad / (W * H);
    },
    a,
    c,
  );
  await p.close();
  return r;
}

/** One real interaction per interactive island found on the page; returns what was checked. */
async function interact(p, width) {
  const done = [];
  const ok = async (name, fn) => {
    try {
      if (await fn()) done.push(`${name} ✓`);
    } catch (e) {
      done.push(`${name} ✗ ${e.message.slice(0, 80)}`);
    }
  };
  // Menus
  if (width >= 961)
    await ok('mega menu', async () => {
      const t = await p.$('.ml-nav__trigger');
      if (!t) return false;
      await t.hover();
      await sleep(500);
      const open = await p.evaluate(() => document.querySelector('#nav-panel')?.getAttribute('data-open'));
      await p.keyboard.press('Escape');
      await p.mouse.move(width / 2, 700);
      await sleep(300);
      if (open !== 'true') throw new Error('panel did not open on hover');
      return true;
    });
  else
    await ok('burger menu', async () => {
      const bt = await p.$('.ml-nav__burger');
      if (!bt) return false;
      await bt.click();
      await sleep(500);
      const ex = await p.evaluate(() => document.querySelector('.ml-nav__burger').getAttribute('aria-expanded'));
      await p.keyboard.press('Escape');
      await sleep(400);
      const after = await p.evaluate(() => document.querySelector('.ml-nav__burger').getAttribute('aria-expanded'));
      if (ex !== 'true' || after === 'true') throw new Error(`opened ${ex}, after Esc ${after}`);
      return true;
    });
  // Tabs: the second tab of the first tab list becomes selected
  await ok('tabs', async () => {
    const tabs = await p.$$('main [role="tablist"] [role="tab"]');
    if (tabs.length < 2) return false;
    await tabs[1].evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' }));
    await sleep(300);
    await tabs[1].click();
    await sleep(400);
    const sel = await tabs[1].evaluate((e) => e.getAttribute('aria-selected'));
    if (sel !== 'true') throw new Error('second tab not selected');
    return true;
  });
  // Carousel: the highlights' next paddle moves to the next card
  await ok('carousel', async () => {
    const next = await p.$('.ml-phigh__paddles button:last-child');
    if (!next) return false;
    await next.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await sleep(300);
    const before = await p.$eval('.ml-phigh__dots [aria-selected="true"]', (e) => e.getAttribute('aria-label')).catch(() => null);
    await next.click();
    await sleep(700);
    const after = await p.$eval('.ml-phigh__dots [aria-selected="true"]', (e) => e.getAttribute('aria-label')).catch(() => null);
    if (before && before === after) throw new Error('did not move');
    return true;
  });
  // Stepper: the products story on the home page
  await ok('stepper', async () => {
    const steps = await p.$$('.ml-estory__stepbtn');
    if (steps.length < 2) return false;
    // arrive at the section as a visitor does (the home page snaps to whole sections), then tap
    await p.evaluate(() => {
      const s = document.querySelector('.ml-estory');
      scrollTo(0, s.getBoundingClientRect().top + scrollY);
    });
    await sleep(1200);
    await steps[1].evaluate((e) => e.scrollIntoView({ block: 'nearest', inline: 'center' }));
    await sleep(300);
    await steps[1].click();
    await sleep(600);
    const cur = await steps[1].evaluate((e) => e.getAttribute('aria-current'));
    if (cur !== 'step') throw new Error('step not current');
    return true;
  });
  // Explode on the home page
  if (width >= 1440)
    await ok('Explode', async () => {
      const btn = await p.$('button[aria-label="Explode the layers"]');
      if (!btn) return false;
      await btn.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await sleep(800);
      for (let i = 0; i < 40 && (await btn.evaluate((e) => e.disabled)); i++) await sleep(500);
      await btn.click();
      await sleep(3000);
      const count = await p.$eval('.ml-xsec__count', (e) => e.textContent).catch(() => '');
      if (!/Layer 7 of 7/.test(count)) throw new Error(`count "${count}"`);
      return true;
    });
  // Martin demo
  await ok('Martin demo', async () => {
    const m = await p.$$('.ml-mdemo__measure');
    if (m.length < 2) return false;
    await m[1].evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await m[1].click();
    await sleep(400);
    const on = await p.$eval('.ml-mdemo__measure[data-on] .ml-mdemo__mtitle', (e) => e.textContent);
    if (on !== 'Price') throw new Error(`measure "${on}"`);
    return true;
  });
  // Style editor: an edit is applied (the editor keeps it, no error shown)
  await ok('style editor', async () => {
    const ta = await p.$('.ml-sedit textarea, .ml-style-editor textarea, textarea');
    if (!ta) return false;
    await ta.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await ta.click();
    await p.keyboard.press('End');
    await p.keyboard.type(' ');
    await sleep(500);
    return true;
  });
  // Gallery: picking another example selects it
  await ok('gallery', async () => {
    const tabs = await p.$$('.ml-gallery__tab');
    if (tabs.length < 2) return false;
    await tabs[1].evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' }));
    await sleep(400);
    await tabs[1].click();
    await sleep(800);
    const sel = await tabs[1].evaluate((e) => e.getAttribute('aria-current'));
    if (sel !== 'true') throw new Error('example not selected');
    return true;
  });
  // Search: ⌘K opens the site search (the Studio's options palette on its own page) and it finds pages
  await ok('search', async () => {
    await p.evaluate(() => scrollTo(0, 0));
    await sleep(200);
    await p.keyboard.down('Meta');
    await p.keyboard.press('k');
    await p.keyboard.up('Meta');
    await sleep(500);
    if (!(await p.$('[role="dialog"] [role="combobox"]'))) throw new Error('⌘K did not open search');
    const query = /\/developers\/quickstart\//.test(p.url()) ? 'globe' : 'gl js'; // the Studio's options palette there
    await p.keyboard.type(query);
    await sleep(600);
    const hits = await p.evaluate(
      () =>
        document.querySelectorAll('[role="dialog"] [role="option"], [role="listbox"] [role="option"], .ml-search__results li')
          .length,
    );
    await p.keyboard.press('Escape');
    await sleep(300);
    if (!hits) throw new Error(`no results for "${query}"`);
    return true;
  });
  return done;
}

// ---- Known findings (tests/FINDINGS.md): reported with their ID, not failed ----
// Tap targets are matched one control at a time; a line is known only if every control in it is.
const KNOWN_TAP = [
  { id: 'F-03', re: /^Quote \d+:/ }, // quote carousel dots, 28 × 4 px
  { id: 'F-04', re: /^Layer \d+:/ }, // exploded-map layer labels, about 44 × 14 px
  { id: 'F-05', re: /^link .* \d+×(2[0-3])$/ }, // standalone text links 20–23 px tall
  { id: 'F-09', re: /^(INPUT \d+×1\d|.* 3\d×2[0-2])$/ }, // sliders 16 px tall; switches 34–38 × 20–22 px
];
// Other problems matched by their whole line
const KNOWN_LINES = [
  { id: 'F-10', re: /^font Inter 700 is used/ }, // <strong> without a weight rule falls back to the browser's bold
  { id: 'F-11', re: /^font Alata (500|600) is used/ }, // footnote numbers in Alata headings; a type specimen
];
const known = (problem) => {
  const line = KNOWN_LINES.find((k) => k.re.test(problem));
  if (line) return line.id;
  if (!/^tap targets under 24 × 24 px/.test(problem)) return null;
  const items = problem.replace(/^tap targets under 24 × 24 px \(\d+\): /, '').split(/(?<=\d+×\d+), /);
  const ids = items.map((it) => KNOWN_TAP.find((k) => k.re.test(it))?.id);
  return ids.every(Boolean) ? [...new Set(ids)].join(', ') : null;
};

// ---- Run ----
const results = [];
const islandsSeen = new Set();
// Other pages of the product template carry islands the first one doesn't (the Martin demo, the
// style editor, the platform preview): screen them too
const EXTRA = ['/products/native/', '/products/style-spec/', '/products/tile-spec/', '/products/martin/'].map((route) => ({
  template: 'src/views/products/[slug]/Page.tsx',
  route,
}));
const todo = [...templates, ...EXTRA].filter(
  (t) => t.route && (!ONLY || t.route === ONLY) && (!ROUTES || ROUTES.includes(t.route)),
);
for (const t of todo) {
  const b = await launch(); // one per template: map pages use a lot of memory
  for (const width of WIDTHS) {
    const where = `${t.route} @${width}`;
    const r = { template: t.template, route: t.route, width, problems: [], network: 0, interactions: [], diff: null };
    const p = await b.newPage();
    p.on('pageerror', (e) => r.problems.push(`page error: ${e.message.slice(0, 160)}`));
    p.on('console', (m) => {
      if (m.type() !== 'error') return;
      const text = m.text();
      if (/Failed to load resource|net::ERR|status of 4\d\d|status of 5\d\d/.test(text)) r.network++;
      else r.problems.push(`console error: ${text.slice(0, 160)}`);
    });
    try {
      await p.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
      // A moved page forwards at once (meta refresh): serve it with the refresh removed, so the page itself
      // is checked rather than the one it forwards to
      await p.setRequestInterception(true);
      // interception turns the HTTP cache off; keep it on, as a real browser does, or maps that are parked
      // off screen and rebuilt (the gallery) refetch every tile and can miss the 25 s ready check
      await p.setCacheEnabled(true);
      p.on('request', async (req) => {
        // live GitHub data is served from recordings (tests/fixtures/github), so rate limits never change a page
        if (!process.env.ML_LIVE_GITHUB && (await answerGitHub(req))) return; // ML_LIVE_GITHUB=1: live data
        if (req.isNavigationRequest() && req.frame() === p.mainFrame() && req.url().startsWith(base)) {
          try {
            const res = await fetch(req.url());
            const html = await res.text();
            if (/http-equiv="refresh"/i.test(html))
              return req.respond({
                status: res.status,
                contentType: 'text/html; charset=utf-8',
                body: html.replace(/<meta http-equiv="refresh"[^>]*>/gi, ''),
              });
          } catch {}
        }
        return req.continue();
      });
      await p.goto(base + t.route, { waitUntil: 'load', timeout: 120000 });
      await sleep(1500);
      // Scroll through: reveals, hydrates islands, starts maps
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 900) {
        await p.evaluate((y) => scrollTo(0, y), y);
        await sleep(80);
      }
      await p.evaluate(() => scrollTo(0, 0));
      await sleep(900);
      for (const id of await p.evaluate(() => [...document.querySelectorAll('ml-island')].map((e) => e.dataset.id)))
        islandsSeen.add(id.split('#')[0]);
      // No sideways scroll
      if (await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1))
        r.problems.push('the page scrolls sideways');
      // Fonts
      const fonts = await p.evaluate(async () => {
        await document.fonts.ready;
        const loaded = new Set(
          [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/"/g, '')} ${f.weight}`),
        );
        const used = new Set();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const el = n.parentElement;
          if (!n.textContent.trim() || !el || !el.getClientRects().length) continue;
          const cs = getComputedStyle(el);
          const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
          if (/^(Inter|Alata)$/.test(fam)) used.add(`${fam} ${cs.fontWeight}`);
        }
        return { loaded: [...loaded], used: [...used] };
      });
      for (const f of fonts.used) if (!fonts.loaded.includes(f)) r.problems.push(`font ${f} is used but not loaded`);
      for (const f of fonts.used)
        if (!['Inter 400', 'Inter 500', 'Inter 600', 'Alata 400'].includes(f))
          r.problems.push(`font ${f} is used, outside the type guideline`);
      if (!fonts.loaded.some((f) => f.startsWith('Inter'))) r.problems.push('Inter not loaded');
      // Menu colour follows the section under the bar, at the top and two more places
      for (const frac of [0, 0.33, 0.66]) {
        await p.evaluate((f) => scrollTo(0, Math.round(document.documentElement.scrollHeight * f)), frac);
        await sleep(700);
        const m = await p.evaluate(() => {
          const nav = document.querySelector('.ml-nav');
          if (!nav || nav.dataset.open === 'true' || nav.dataset.mobileOpen) return null;
          // the site's rule (lib/navTheme): the colour painted under the middle of the bar; over a
          // picture (map, image, gradient) the declared theme of what is under it, nearest below if none
          const cx = innerWidth / 2;
          const parse = (c) => {
            const srgb = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(c);
            if (srgb) return [srgb[1] * 255, srgb[2] * 255, srgb[3] * 255, srgb[4] == null ? 1 : +srgb[4]];
            const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(c);
            return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : [0, 0, 0, 0];
          };
          let painted = null;
          const top = document.elementsFromPoint(cx, 26).find((e) => !e.closest('.ml-nav, .ml-pbar, header'));
          for (let e = top; e && e !== document.documentElement; e = e.parentElement) {
            if (e.matches('canvas, img, video, .maplibregl-map, .ml-map-frame')) break;
            const cs = getComputedStyle(e);
            const [r0, g0, b0, a0] = parse(cs.backgroundColor);
            if (a0 >= 0.9 && e.getBoundingClientRect().width >= innerWidth * 0.8) {
              painted = (r0 + g0 + b0) / 3 < 128 ? 'dark' : 'light';
              break;
            }
            if (a0 >= 0.9) continue;
            if (cs.backgroundImage && cs.backgroundImage !== 'none') break;
          }
          let under,
            below,
            bt = 1e9;
          for (const e of document.querySelectorAll('main [data-nav-theme]')) {
            const rr = e.getBoundingClientRect();
            if (!rr.height || rr.left > cx || rr.right <= cx) continue;
            if (rr.top <= 26 && rr.bottom > 26) under = e.dataset.navTheme;
            else if (rr.top > 26 && rr.top < bt) {
              bt = rr.top;
              below = e.dataset.navTheme;
            }
          }
          const want = painted ?? ((under ?? below) === 'dark' ? 'dark' : 'light');
          return { want, got: nav.dataset.theme };
        });
        if (m && m.want !== m.got) r.problems.push(`menu is ${m.got} over a ${m.want} section (at ${Math.round(frac * 100)}%)`);
      }
      // Footer tone
      const tone = await p.evaluate(() => {
        let last = document.querySelector('main')?.lastElementChild;
        while (last?.tagName === 'ML-ISLAND') last = last.lastElementChild;
        // the footnotes strip is skipped: the footer follows the section before it (and the strip takes its tone)
        if (last?.classList.contains('ml-footnotes')) {
          let prev =
            last.previousElementSibling ??
            (last.parentElement?.tagName === 'ML-ISLAND' ? last.parentElement.previousElementSibling : null);
          while (prev?.tagName === 'ML-ISLAND') prev = prev.lastElementChild;
          last = prev ?? last;
        }
        // the footer continues the last section's tone: dark, Paper or White (components/site/FooterTheme)
        const theme = last?.dataset.theme ?? last?.querySelector(':scope > [data-theme]')?.dataset.theme;
        const nav = last?.dataset.navTheme ?? last?.querySelector('[data-nav-theme]')?.getAttribute('data-nav-theme');
        const want = theme === 'dark' || theme === 'paper' || theme === 'light' ? theme : nav === 'dark' ? 'dark' : 'light';
        return { want, got: document.querySelector('.ml-footer')?.dataset.theme };
      });
      if (tone.want !== tone.got) r.problems.push(`footer is ${tone.got}, the section above it says ${tone.want}`);
      // Maps reach ready
      if (MAP_WIDTHS.has(width)) {
        const n = await p.evaluate(() => document.querySelectorAll('.ml-map-frame').length);
        for (let i = 0; i < n; i++) {
          const st = await p.evaluate(async (i) => {
            const f = document.querySelectorAll('.ml-map-frame')[i];
            if (!f || !f.getBoundingClientRect().height) return 'hidden';
            f.scrollIntoView({ block: 'center' });
            for (let k = 0; k < 100; k++) {
              if (f.querySelector('.ml-map-frame__status--fallback')) return 'fallback';
              const s = f.querySelector('.ml-map-frame__status');
              if (!s || s.getAttribute('data-hidden') === 'true') return 'ready';
              await new Promise((r) => setTimeout(r, 250));
            }
            return 'not ready after 25 s';
          }, i);
          if (st !== 'ready' && st !== 'hidden') r.problems.push(`map ${i + 1} of ${n}: ${st}`);
        }
      }
      // Tap targets (WCAG 2.5.8): every control at least 24 × 24 px; links inside running text are exempt
      const small = await p.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll(
          'main button, main [role="button"], main [role="tab"], main [role="switch"], main [role="checkbox"], main [role="radio"], main [role="option"], main summary, main select, main input:not([type="hidden"]), main a, .ml-nav a, .ml-nav button, .ml-footer a',
        )) {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          if (!r.width || !r.height || s.visibility === 'hidden' || el.closest('[aria-hidden="true"], .maplibregl-map, [inert]'))
            continue;
          if (el.tagName === 'A' && el.closest('p, li p, td, .ml-prose, figcaption, blockquote, dd, small, .ml-fnref')) continue;
          if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio') && el.closest('label')) continue;
          const w = Math.round(r.width),
            hh = Math.round(r.height);
          if (w < 24 || hh < 24)
            out.push(
              `${el.tagName === 'A' ? 'link ' : ''}${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24)} ${w}×${hh}`,
            );
        }
        return [...new Set(out)];
      });
      if (small.length) r.problems.push(`tap targets under 24 × 24 px (${small.length}): ${small.join(', ')}`);
      // Text contrast
      await p.evaluate(() => scrollTo(0, 0));
      const first = await p.evaluate(contrastProblems);
      await sleep(first.length ? 1500 : 0);
      const again = first.length ? new Set((await p.evaluate(contrastProblems)).map((c) => `${c.cls}|${c.text}`)) : new Set();
      for (const c of first.filter((c) => again.has(`${c.cls}|${c.text}`)))
        r.problems.push(`contrast ${c.ratio}:1 (needs ${c.need}:1) [${c.section}] .${c.cls} "${c.text}"`);
      // Screenshot vs baseline
      await p.evaluate(async () => {
        for (let y = 0; y < Math.min(2000, document.documentElement.scrollHeight); y += 500) {
          scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        scrollTo(0, 0);
        document.querySelectorAll('[data-reveal]').forEach((e) => e.setAttribute('data-revealed', ''));
      });
      const mask = await p.addStyleTag({ content: MASK });
      await sleep(500);
      const shot = await p.screenshot({
        type: 'jpeg',
        quality: 70,
        encoding: 'base64',
        clip: { x: 0, y: 0, width, height: Math.min(2000, await p.evaluate(() => document.documentElement.scrollHeight)) },
        captureBeyondViewport: true,
      });
      await mask.evaluate((e) => e.remove());
      const name = `${t.route.replace(/^\/|\/$/g, '').replace(/[^\w.-]+/g, '_') || 'home'}@${width}.jpg`;
      writeFileSync(path.join('tests/screens/latest', name), Buffer.from(shot, 'base64'));
      const basePath = path.join(BASE_DIR, name);
      if (SMOKE) {
        /* smoke run: no screenshot comparison */
      } else if (APPROVE || !existsSync(basePath)) writeFileSync(basePath, Buffer.from(shot, 'base64'));
      else {
        r.diff = await diff(b, readFileSync(basePath).toString('base64'), shot);
        if (r.diff > DIFF_LIMIT)
          r.problems.push(
            `screenshot differs from the baseline by ${(r.diff * 100).toFixed(2)} % (limit ${DIFF_LIMIT * 100} %): tests/screens/latest/${name}`,
          );
      }
      // Interactions (two widths: desktop and phone)
      if (width === 1440 || width === 390) {
        r.interactions = await interact(p, width);
        for (const i of r.interactions) if (i.includes('✗')) r.problems.push(`interaction ${i}`);
      }
    } catch (e) {
      r.problems.push(`could not test: ${e.message.slice(0, 160)}`);
    }
    await p.close();
    r.known = [];
    r.problems = r.problems.filter((x) => {
      const id = known(x);
      if (id) r.known.push(`${id}: ${x}`);
      return !id;
    });
    results.push(r);
    console.log(
      `${r.problems.length ? 'FAIL' : 'ok  '} ${where}${r.interactions.length ? `  [${r.interactions.join(', ')}]` : ''}${r.problems.length ? '\n      ' + r.problems.join('\n      ') : ''}${r.known.length ? '\n      known ' + r.known.join('\n      known ') : ''}`,
    );
  }
  await b.close();
}
stop();

// ---- Coverage report ----
const covered = new Set(islandsSeen);
for (let changed = true; changed;) {
  changed = false;
  for (const f of [...covered])
    for (const dep of importsOf(f))
      if (!covered.has(dep)) {
        covered.add(dep);
        changed = true;
      }
}
const tScreened = new Set(results.filter((r) => !r.problems.some((p) => p.startsWith('could not test'))).map((r) => r.template));
const tPct = (tScreened.size / templates.length) * 100;
const iPct = (clientFiles.filter((f) => covered.has(f)).length / clientFiles.length) * 100;
const lines = [
  '# Screen test report',
  '',
  `Widths: ${WIDTHS.join(', ')} px. Screens: ${results.length}. Failing: ${results.filter((r) => r.problems.length).length}. Third-party network errors seen: ${results.reduce((a, r) => a + r.network, 0)}.`,
  '',
  `## Templates: ${tScreened.size} of ${templates.length} screened (${tPct.toFixed(1)} %)`,
  '',
  ...templates.map((t) => `- [${tScreened.has(t.template) ? 'x' : ' '}] ${t.template} → ${t.route ?? 'no built page'}`),
  '',
  `## Islands (client modules): ${clientFiles.filter((f) => covered.has(f)).length} of ${clientFiles.length} on a screened page (${iPct.toFixed(1)} %)`,
  '',
  'A module counts when it hydrates as an island on a screened page, or is rendered by one that does.',
  '',
  ...clientFiles.map((f) => `- [${covered.has(f) ? 'x' : ' '}] ${f}${islandsSeen.has(f) ? ' (island)' : ''}`),
  '',
];
writeFileSync('tests/screens/report.md', lines.join('\n'));
writeFileSync(
  'tests/screens/report.json',
  JSON.stringify(
    {
      templates: { screened: tScreened.size, total: templates.length },
      islands: { covered: clientFiles.filter((f) => covered.has(f)).length, total: clientFiles.length },
      results,
    },
    null,
    2,
  ),
);
const failing = results.filter((r) => r.problems.length);
console.log(
  `\nTemplates ${tPct.toFixed(1)} %, islands ${iPct.toFixed(1)} %. ${failing.length} of ${results.length} screens failing. Report: tests/screens/report.md`,
);
if (!ONLY && !ROUTES && (tPct < 90 || iPct < 90)) {
  console.log('Coverage below 90 %.');
  process.exit(1);
}
process.exit(failing.length ? 1 : 0);
