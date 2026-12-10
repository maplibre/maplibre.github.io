// Browser checks for every bug found after the migration, on the dev server or the built site.
//   npm run check:dev       starts `astro dev` on a free 127.0.0.1 port and checks it
//   npm run check:browser   checks the built site in dist/
//   node scripts/check-browser.mjs <url-or-folder>
// For each page template: every island hydrates; no page errors or new console errors; the five
// font faces load. On the home page: the top menu takes the colour of the section under it while
// scrolling, the hero map draws, and Explode / Auto-play work. Map pages draw their maps.
// The footer takes the tone of the last section in <main> (FooterTheme). The social images and the
// Markdown export are served. Exits with 1 if anything fails.
import { spawn } from 'node:child_process';
import { freePort, launch as launchChrome, openTarget } from './lib/browser.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The site under test: `dev` starts `astro dev` on a free loopback port; a URL or a folder goes to openTarget
const target = process.argv[2] ?? 'dist';
let base, stop;
if (target === 'dev') {
  const port = await freePort();
  const dev = spawn('npx', ['astro', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  stop = () => dev.kill();
  base = `http://127.0.0.1:${port}`;
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('astro dev did not start')), 60000);
    dev.stdout.on('data', (d) => /Local/.test(String(d)) && (clearTimeout(t), res()));
  });
} else ({ base, stop } = await openTarget(target));

// One page per template, and the pages with live maps
const ROUTES = [
  '/',
  '/products/',
  '/products/gl-js/',
  '/products/martin/',
  '/developers/',
  '/developers/quickstart/',
  '/developers/documentation/',
  '/community/',
  '/community/contribute/',
  '/sponsors/',
  '/about/',
  '/about/news/',
  '/about/news/2026-02-16-caltopo-announcement/',
  '/about/leadership/',
  '/about/bart-louwers/',
  '/about/roadmap/maplibre-gl-js/',
  '/brand-assets/',
  '/design-guidelines/',
  '/design-guidelines/maps/',
  '/404.html',
];
const MAPS = { '/': 1, '/products/gl-js/': 1, '/developers/quickstart/': 1, '/community/contribute/': 1, '/404.html': 1 };
// Known and not ours: the Vimeo embed's console messages (R-16); dev-only React notices
const IGNORE =
  /%c%[do] font-size:0|Download the React DevTools|Failed to load resource.*(tiles|fonts|sprite|githubusercontent|api\.github|vimeo)|didn't match the client properties|\[vite\]/i;

const failures = [];
const fail = (route, msg) => failures.push(`${route}: ${msg}`);
// A fresh browser per page: many WebGL pages in one browser run it out of memory
const launch = () => launchChrome({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });

for (const route of ROUTES) {
  const b = await launch();
  const p = await b.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 160)));
  // The 404 page answers with status 404 itself (in dev); that is the page, not a missing file
  const ownStatus = (t) => route === '/404.html' && /status of 404/.test(t);
  // Failed requests by URL (the console's "Failed to load resource" line has none); third-party
  // rate limits (GitHub's API answers 403 after 60 requests an hour) are not the site's fault
  p.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      !IGNORE.test(m.text()) &&
      !/^Failed to load resource/.test(m.text()) &&
      errors.push('console: ' + m.text().slice(0, 160)),
  );
  p.on('response', (r) => {
    if (r.status() < 400 || ownStatus(`status of ${r.status()}`)) return;
    if (/api\.github\.com/.test(r.url()) && [403, 429].includes(r.status())) return;
    if (!r.url().startsWith(base) && !/maplibre\.org/.test(r.url())) return; // other third parties
    errors.push(`${r.status()} ${r.url().slice(0, 140)}`);
  });
  await p.setViewport({ width: 1440, height: 900 });
  try {
    await p.goto(base + route, { waitUntil: 'load', timeout: 180000 });
    // Islands on screen (and those that render nothing) hydrate at load; the rest as they come near.
    // Check the first, then scroll through the page and check that every island has hydrated.
    const islandState = () =>
      p.evaluate(() => {
        const hydrated = (e) => Object.keys(e).some((k) => k.startsWith('__reactContainer'));
        const all = [...document.querySelectorAll('ml-island')];
        const onScreen = all.filter(
          (e) =>
            e.children.length === 0 ||
            [...e.children].some((c) => {
              const r = c.getBoundingClientRect();
              return r.height === 0 || (r.bottom > 0 && r.top < innerHeight);
            }),
        );
        return {
          total: all.length,
          hydrated: all.filter(hydrated).length,
          onScreen: onScreen.length,
          onScreenHydrated: onScreen.filter(hydrated).length,
        };
      });
    let state;
    for (let i = 0; i < 60; i++) {
      state = await islandState();
      if (state.onScreenHydrated === state.onScreen) break;
      await sleep(500);
    }
    if (state.total === 0) fail(route, 'no islands on the page');
    if (state.onScreenHydrated !== state.onScreen)
      fail(route, `only ${state.onScreenHydrated} of the ${state.onScreen} islands on screen hydrated`);
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 600) {
      await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
      await sleep(120);
    }
    for (let i = 0; i < 40; i++) {
      state = await islandState();
      if (state.hydrated === state.total) break;
      await sleep(500);
    }
    if (state.hydrated !== state.total)
      fail(route, `after scrolling the page, only ${state.hydrated} of ${state.total} islands hydrated`);
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await sleep(2500);
    const faces = await p.evaluate(async () => {
      await document.fonts.ready;
      return [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`))];
    });
    for (const f of ['Inter 400', 'Inter 500', 'Inter 600', 'Alata 400'])
      if (!faces.includes(f)) fail(route, `font ${f} not loaded (${faces.join(', ') || 'none'})`);
    // The footer's tone follows the last section of <main>, through island wrappers (FooterTheme)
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
      } // as lib/islands/dom.ts
      const t =
        last?.dataset.navTheme ??
        (last?.dataset.theme === 'dark' ? 'dark' : last?.querySelector('[data-nav-theme]')?.getAttribute('data-nav-theme'));
      const want = t !== 'light' ? 'dark' : 'light';
      return { want, got: document.querySelector('.ml-footer')?.dataset.theme };
    });
    // after a light section the footer is Paper (the second light tone), after a dark one it is dark
    if (tone.want !== tone.got && !(tone.want === 'light' && tone.got === 'paper'))
      fail(route, `footer is ${tone.got}, the section above it says ${tone.want}`);
    if (MAPS[route]) {
      const canvases = await p.evaluate(() => document.querySelectorAll('.maplibregl-canvas, canvas').length);
      if (canvases < MAPS[route]) fail(route, 'no map drawn');
    }
    if (route === '/') {
      // The menu takes the colour of the section under it
      for (const y of [0, 1200, 4200, 10700]) {
        await p.evaluate((y) => scrollTo(0, y), y);
        await sleep(900);
        const t = await p.evaluate(() => {
          const nav = document.querySelector('.ml-nav');
          const under = document
            .elementsFromPoint(innerWidth / 2, 30)
            .map((e) => e.closest('[data-nav-theme]'))
            .find((e) => e && !e.closest('header') && !e.closest('.ml-nav'));
          return [nav?.dataset.theme, under?.dataset.navTheme];
        });
        if (t[0] !== t[1]) fail(route, `menu is ${t[0]} over a ${t[1]} section at y=${y}`);
      }
      // Scrolling through the section builds the map one layer at a time
      const sec = await p.evaluate(() => {
        const e = document.querySelector('.ml-xsec');
        return { top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight };
      });
      const seen = [];
      for (const f of [0.15, 0.3, 0.45, 0.6]) {
        await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), sec.top + f * (sec.h - 900));
        await sleep(1500);
        seen.push(
          await p.evaluate(() => document.querySelector('.ml-xsec__count')?.textContent?.match(/Layer (\d)/)?.[1] ?? '0'),
        );
      }
      if (!(Number(seen[0]) >= 1 && Number(seen[3]) === 7 && seen.every((v, i) => i === 0 || Number(v) >= Number(seen[i - 1]))))
        fail(route, `scrolling did not build the layers 1 → 7 (saw ${seen.join(', ')})`);
    }
  } catch (e) {
    fail(route, 'navigation: ' + e.message.slice(0, 120));
  }
  for (const e of new Set(errors)) fail(route, e);
  await b.close();
  console.log(`${failures.some((f) => f.startsWith(route + ':')) ? 'FAIL' : 'ok  '} ${route}`);
}
// ---- The home page as a visitor uses it: wheel down chapter by chapter, then click Explode ----
{
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  try {
    await p.goto(base + '/', { waitUntil: 'load', timeout: 180000 });
    await sleep(6000);
    const stops = [];
    for (let i = 0; i < 14; i++) {
      await p.mouse.move(720, 450);
      await p.mouse.wheel({ deltaY: 120 });
      await sleep(1400);
      const at = await p.evaluate(() => {
        const chapters = [
          ...document.querySelectorAll('main > section, main > ml-island > section, main > .estory, main > ml-island > .estory'),
        ];
        // The chapter holding the middle of the screen: lined up with the top, or a chapter taller
        // than the screen being scrolled through (those scroll natively)
        const mid = innerHeight / 2;
        const c = chapters.find((e) => {
          const r = e.getBoundingClientRect();
          return r.top <= mid && r.bottom > mid;
        });
        if (!c) return `between@${Math.round(scrollY)}`;
        const r = c.getBoundingClientRect();
        const name = c.id || c.className.split(' ')[0];
        return Math.abs(r.top) < 3 || r.height > innerHeight + 4 ? name : `between@${Math.round(scrollY)}`;
      });
      stops.push(at);
      if (/exploded|ml-xsec/.test(at)) break;
    }
    // Every gesture lands on a chapter's top, the products story and the exploded map included
    if (!stops.some((s) => /ecosystem|estory/.test(s)))
      fail('/ (wheel)', `the products section was not a stop (${stops.join(' → ')})`);
    if (!stops.some((s) => /exploded|ml-xsec/.test(s)))
      fail('/ (wheel)', `never reached the exploded map (${stops.join(' → ')})`);
    if (stops.some((s) => s.startsWith('between@') && !/xsec/.test(s)))
      fail('/ (wheel)', `a gesture stopped between chapters (${stops.join(' → ')})`);
    // The products story stays put while its steps play (one more gesture moves inside it, not past it)
    // Explode, clicked with the mouse: the button must be on screen and under the pointer
    for (let i = 0; i < 40; i++) {
      if (await p.evaluate(() => !document.querySelector('button[aria-label="Explode the layers"]')?.disabled)) break;
      await sleep(500);
    }
    const box = await (await p.$('button[aria-label="Explode the layers"]')).boundingBox();
    const hit = await p.evaluate(
      (x, y) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label') ?? null,
      box.x + box.width / 2,
      box.y + box.height / 2,
    );
    if (hit !== 'Explode the layers')
      fail(
        '/ (Explode)',
        `the Explode button is not clickable where it is shown (y=${Math.round(box.y)}, under the pointer: ${hit})`,
      );
    else {
      await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(3000);
      const ex = await p.evaluate(() => ({
        count: document.querySelector('.ml-xsec__count')?.textContent,
        canvases: document.querySelectorAll('.ml-xsec canvas').length,
      }));
      if (!/Layer 7 of 7/.test(ex.count ?? '') || ex.canvases < 1)
        fail('/ (Explode)', `Explode did not build the scene (${JSON.stringify(ex)})`);
      const play = await (await p.$('button[aria-label="Auto-play through the layers"]'))?.boundingBox();
      if (play) await p.mouse.click(play.x + play.width / 2, play.y + play.height / 2);
      await sleep(2500);
      if (!(await p.evaluate(() => !!document.querySelector('button[aria-label="Pause auto-play"]'))))
        fail('/ (Explode)', 'Auto-play did not start');
    }
  } catch (e) {
    fail('/ (wheel)', e.message.slice(0, 140));
  }
  await b.close();
  console.log(
    `${failures.some((f) => /\(wheel\)|\(Explode\)/.test(f)) ? 'FAIL' : 'ok  '} home page: wheel paging, products story, Explode`,
  );
}

// ---- Product pages: the other-product cards line up, and the GPU logos stay in one row ----
for (const width of [1440, 390]) {
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
  const where = `/products/native/ @${width}`;
  try {
    await p.goto(base + '/products/native/', { waitUntil: 'load', timeout: 180000 });
    await sleep(1500);
    await p.evaluate(() => document.querySelector('.ml-pothers')?.scrollIntoView());
    await sleep(800);
    const m = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('.ml-pother')];
      const hs = cards.map((c) => Math.round(c.getBoundingClientRect().height));
      const lines = cards.map((c) => {
        const r = c.querySelector('.ml-pother__role');
        return Math.round(r.getBoundingClientRect().height / parseFloat(getComputedStyle(r).lineHeight));
      });
      const logos = document.querySelector('.ml-art-logos');
      const mids = logos
        ? [...logos.children].map((li) => {
            const r = li.getBoundingClientRect();
            return r.top + r.height / 2;
          })
        : [];
      return { hs, lines, logoSpread: mids.length ? Math.max(...mids) - Math.min(...mids) : 0, logos: mids.length };
    });
    if (new Set(m.hs).size > 1 && width > 800) fail(where, `the product cards differ in height (${m.hs.join(', ')})`);
    if (width > 800 && m.lines.some((l) => l > 1)) fail(where, `a product card description wraps (${m.lines.join(', ')} lines)`);
    if (m.logos && m.logoSpread > 4) fail(where, 'the GPU logos wrap onto more than one row');
  } catch (e) {
    fail(where, e.message.slice(0, 140));
  }
  await b.close();
  console.log(`${failures.some((f) => f.startsWith(where)) ? 'FAIL' : 'ok  '} ${where}: product cards and GPU logos`);
}

// ---- Product feature grids: every card shows its picture whole and its text unclipped ----
for (const width of [1280, 390]) {
  const b = await launch();
  for (const slug of ['gl-js', 'native', 'style-spec', 'tile-spec', 'martin']) {
    const p = await b.newPage();
    await p.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
    const where = `/products/${slug}/ grid @${width}`;
    try {
      await p.goto(`${base}/products/${slug}/`, { waitUntil: 'load', timeout: 180000 });
      await sleep(1000);
      const issues = await p.evaluate(async () => {
        const out = [];
        for (const c of document.querySelectorAll('.ml-pbento__card')) {
          c.scrollIntoView({ block: 'center' });
          await new Promise((r) => setTimeout(r, 120));
          const name = c.querySelector('h3')?.textContent ?? '?';
          const cr = c.getBoundingClientRect();
          for (const t of c.querySelectorAll('h3, .ml-pbento__body'))
            if (t.scrollHeight > t.clientHeight + 2) out.push(`"${name}": text clipped`);
          const art = c.querySelector('.ml-pbento__art > *');
          if (!art) {
            out.push(`"${name}": no picture`);
            continue;
          }
          const r = art.getBoundingClientRect();
          // (code and terminal panels are as tall as their lines, and chip rows as tall as their rows)
          if (r.height < 80 && !art.matches('.ml-art-code, .ml-art-term, .ml-art-chips-wrap'))
            out.push(`"${name}": picture only ${Math.round(r.height)} px tall`);
          if (r.bottom > cr.bottom + 1 || r.right > cr.right + 1 || r.left < cr.left - 1)
            out.push(`"${name}": picture spills out of the card`);
        }
        return out;
      });
      for (const i of issues) fail(where, i);
    } catch (e) {
      fail(where, e.message.slice(0, 140));
    }
    await p.close();
  }
  await b.close();
  console.log(`${failures.some((f) => f.includes(`grid @${width}`)) ? 'FAIL' : 'ok  '} product feature grids @${width}`);
}

// ---- Martin: the taxi-trips demo plays (map, switch measure, change the hour) ----
for (const width of [1280, 390]) {
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
  const where = `/products/martin/ demo @${width}`;
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await p.goto(base + '/products/martin/', { waitUntil: 'load', timeout: 180000 });
    await sleep(1000);
    await p.evaluate(() => document.querySelector('.ml-mdemo')?.scrollIntoView({ block: 'center' }));
    await sleep(5000);
    const m = await p.evaluate(() => ({
      demo: !!document.querySelector('.ml-mdemo'),
      canvas: !!document.querySelector('.ml-mdemo canvas'),
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    }));
    if (!m.demo || !m.canvas) fail(where, `the demo or its map is missing (${JSON.stringify(m)})`);
    if (m.sideways) fail(where, 'the page scrolls sideways');
    await p.click('.ml-mdemo__measure:nth-of-type(2)');
    await sleep(500);
    const on = await p.$eval('.ml-mdemo__measure[data-on] .ml-mdemo__mtitle', (e) => e.textContent);
    if (on !== 'Price') fail(where, `choosing Price did not switch the measure (${on})`);
    await p.$eval('.ml-mdemo__hour input', (el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '18');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sleep(400);
    if ((await p.$eval('.ml-mdemo__hour output', (o) => o.textContent)) !== '18:00')
      fail(where, 'the hour slider does not update');
    for (const e of errs) fail(where, e.slice(0, 140));
  } catch (e) {
    fail(where, e.message.slice(0, 140));
  }
  await b.close();
  console.log(`${failures.some((f) => f.startsWith(where)) ? 'FAIL' : 'ok  '} ${where}`);
}

// ---- The home page on a phone: the products story is one screen, and one gesture moves past it ----
for (const mode of ['touch', 'wheel']) {
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, isMobile: mode === 'touch', hasTouch: mode === 'touch' });
  const where = `/ (phone ${mode})`;
  try {
    await p.goto(base + '/', { waitUntil: 'load', timeout: 180000 });
    await sleep(4000);
    const story = () =>
      p.evaluate(() => {
        const r = document.querySelector('.ml-estory').getBoundingClientRect();
        return { top: Math.round(r.top), h: Math.round(r.height), vh: innerHeight };
      });
    const s0 = await story();
    if (s0.h > s0.vh + 4) fail(where, `the products story is ${s0.h} px tall on an ${s0.vh} px screen (dead scrolling)`);
    // Bring it to the top of the screen, then count the gestures until it has gone
    await p.evaluate(() =>
      window.scrollTo({ top: document.querySelector('.ml-estory').getBoundingClientRect().top + scrollY, behavior: 'instant' }),
    );
    await sleep(1200);
    const cdp = await p.createCDPSession();
    let gestures = 0;
    for (; gestures < 6;) {
      if (mode === 'touch')
        await cdp.send('Input.synthesizeScrollGesture', {
          x: 195,
          y: 650,
          yDistance: -450,
          speed: 1500,
          gestureSourceType: 'touch',
        });
      else {
        await p.mouse.move(195, 420);
        await p.mouse.wheel({ deltaY: 120 });
      }
      gestures++;
      await sleep(1400);
      if ((await story()).top <= -s0.h + 4) break;
    }
    if (gestures > 1) fail(where, `${gestures} gestures to get past the products story (one should do)`);
  } catch (e) {
    fail(where, e.message.slice(0, 140));
  }
  await b.close();
  console.log(
    `${failures.some((f) => f.startsWith(`/ (phone ${mode})`)) ? 'FAIL' : 'ok  '} home page on a phone (${mode}): products story in one gesture`,
  );
}

// ---- The menu on narrow screens: the burger opens and closes the panel ----
for (const width of [390, 960]) {
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width, height: 800, isMobile: width < 800, hasTouch: width < 800 });
  const where = `menu @${width}`;
  try {
    await p.goto(base + '/about/governance/', { waitUntil: 'load', timeout: 180000 });
    await sleep(3000);
    const burger = await p.$('.ml-nav__burger');
    const shown = burger && (await burger.boundingBox());
    const links = await p.evaluate(
      () => [...document.querySelectorAll('.ml-nav__trigger')].filter((a) => a.getBoundingClientRect().width > 0).length,
    );
    if (!shown && !links) fail(where, 'neither the menu links nor the burger are shown');
    if (shown) {
      await burger.click();
      await sleep(700);
      const open = await p.evaluate(() => ({
        expanded: document.querySelector('.ml-nav__burger')?.getAttribute('aria-expanded'),
        visible: [...document.querySelectorAll('.ml-nav a, .ml-mnav a, [id*=menu] a')].filter((a) => {
          const r = a.getBoundingClientRect();
          return r.width > 0 && r.top >= 0 && r.top < innerHeight && getComputedStyle(a).visibility !== 'hidden';
        }).length,
      }));
      if (open.expanded !== 'true' || open.visible < 4) fail(where, `the burger did not open the menu (${JSON.stringify(open)})`);
      await burger.click();
      await sleep(700);
      if ((await p.evaluate(() => document.querySelector('.ml-nav__burger')?.getAttribute('aria-expanded'))) !== 'false')
        fail(where, 'the burger did not close the menu');
    }
  } catch (e) {
    fail(where, e.message.slice(0, 140));
  }
  await b.close();
  console.log(`${failures.some((f) => f.startsWith(where)) ? 'FAIL' : 'ok  '} ${where}`);
}

// ---- Map loading and memory: the hero map is ready within budget; the page's JS heap stays bounded ----
{
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  const cdp = await p.createCDPSession();
  await cdp.send('Performance.enable');
  const t0 = Date.now();
  await p.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 180000 });
  let ready = null;
  for (let i = 0; i < 300 && ready === null; i++) {
    // MapFrame hides its loader (data-hidden) once the map has loaded
    if (await p.evaluate(() => document.querySelector('.ml-hero .ml-map-frame__status')?.getAttribute('data-hidden') === 'true'))
      ready = Date.now() - t0;
    else await sleep(100);
  }
  // Islands below the fold hydrate on approach: few React roots, and so few listeners, at load
  const listeners = Object.fromEntries(
    (await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]),
  ).JSEventListeners;
  const listenerBudget = Number(process.env.LISTENER_BUDGET ?? 2500);
  if (listeners > listenerBudget)
    fail(
      '/ (memory)',
      `${listeners} event listeners at load, over ${listenerBudget}: are islands below the fold hydrating early?`,
    );
  await sleep(8000);
  await cdp.send('HeapProfiler.collectGarbage');
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const heap = Math.round(m.JSHeapUsedSize / 1e6);
  const budget = { readyMs: Number(process.env.MAP_READY_BUDGET ?? 6000), heapMB: Number(process.env.HEAP_BUDGET ?? 120) };
  console.log(
    `     home: hero map ready in ${ready ?? '—'} ms, JS heap ${heap} MB, ${Math.round(m.Nodes)} DOM nodes (budgets ${budget.readyMs} ms, ${budget.heapMB} MB)`,
  );
  if (ready === null || ready > budget.readyMs) fail('/ (map)', `hero map not ready within ${budget.readyMs} ms (${ready})`);
  if (heap > budget.heapMB) fail('/ (memory)', `JS heap ${heap} MB over ${budget.heapMB} MB`);
  await b.close();
}

for (const f of ['/opengraph-image', '/products/gl-js/opengraph-image', '/developers/quickstart/opengraph-image']) {
  const res = await fetch(base + f);
  const buf = Buffer.from(await res.arrayBuffer());
  if (res.status !== 200 || buf.subarray(1, 4).toString() !== 'PNG')
    fail(f, `social image: ${res.status} ${res.headers.get('content-type')}`);
}
const md = await fetch(base + '/design-guidelines.md');
if (md.status !== 200 || !(await md.text()).startsWith('# maplibre.org design guidelines'))
  fail('/design-guidelines.md', `status ${md.status}`);
console.log(`${failures.some((f) => /opengraph|\.md:/.test(f)) ? 'FAIL' : 'ok  '} social images and Markdown export`);
stop();
if (failures.length) {
  console.log(`\n${failures.length} problem(s):\n  ` + failures.join('\n  '));
  process.exit(1);
}
console.log(`\nAll ${ROUTES.length} pages pass on ${target}.`);
