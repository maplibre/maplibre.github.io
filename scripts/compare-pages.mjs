// Side-by-side check of a few routes in the old and the new build: console errors and hydration
// warnings in the new one, and a pixel diff of full-page screenshots (hidden: canvases, shuffled
// and live areas, as in screens.mjs, and the footer, whose tone is set after hydration and is
// checked on its own by check-browser.mjs).
// Usage: node scripts/compare-pages.mjs <old-dir-or-url> <new-dir-or-url> <route> [route…]
//   --assert   visual test mode: a page fails above its allowed share of differing pixels (0.1 %,
//              more for the few areas that also change between two loads of the old site); a
//              failing page is shot again once (content that settles after hydration), then the
//              script exits with 1 if any still fails.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, serveDir } from './lib/browser.mjs';

const args = process.argv.slice(2);
const ASSERT = args.includes('--assert');
const [oldDir, newDir, ...routes] = args.filter((a) => a !== '--assert');
/** Pixels that differ between two loads of the old site itself: live and shuffled areas. */
const ALLOW = { '/': 0.2, '/developers/': 0.1, '/about/leadership/': 6, '/about/bart-louwers/': 3 };
const WIDTHS = (process.env.WIDTHS ?? '1440,390').split(',').map(Number);
mkdirSync('/tmp/cmp', { recursive: true });
// Each side is a built folder (served here on a free loopback port, not a fixed one: other apps on this
// machine use some of the 41xx range) or the URL of a running server. Both start together.
const servers = [];
async function origin(dir) {
  if (/^https?:\/\//.test(dir)) return dir.replace(/\/$/, '');
  const server = await serveDir(dir);
  servers.push(server);
  return server.base;
}
const [OLD, NEW] = await Promise.all([origin(oldDir), origin(newDir)]);
const MASK = `*,*::before,*::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important}
canvas,video,iframe,.maplibregl-map,.ml-footer,.ml-stat__k,.ml-repo-line,[data-live],.ml-leaders,.ml-swall__grid,.ml-trusted__track,.ml-faces,.ml-mosaic,.ml-community__faces,.ml-contribs{visibility:hidden!important}`;
const b = await launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });

// Redirect pages navigate while being measured ("detached frame"): try again on the page they land on
async function shoot(base, route, w, errors) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await shootOnce(base, route, w, errors);
    } catch (e) {
      if (attempt >= 3 || !/detached|context was destroyed|Target closed/i.test(e.message)) throw e;
    }
  }
}
async function shootOnce(base, route, w, errors) {
  const p = await b.newPage();
  if (errors) {
    p.on('console', (m) => (m.type() === 'error' || /hydrat/i.test(m.text())) && errors.push(m.text().slice(0, 200)));
    p.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)));
  }
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.setViewport({ width: w, height: 900, isMobile: w < 800, hasTouch: w < 800 });
  await p.goto(`${base}${route}`, { waitUntil: 'load', timeout: 180000 });
  await new Promise((r) => setTimeout(r, Number(process.env.SETTLE ?? 3500)));
  // The footer's tone is set after hydration (FooterTheme), later under load: wait until it holds
  // still for 1.5 s (up to 12 s more), so a slow hydration isn't counted as a difference.
  let last = '',
    stable = 0;
  for (let i = 0; i < 24 && stable < 3; i++) {
    const now = await p.evaluate(() => document.querySelector('.ml-footer')?.dataset.theme ?? '');
    stable = now === last ? stable + 1 : 0;
    last = now;
    await new Promise((r) => setTimeout(r, 500));
  }
  await p.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
      scrollTo(0, y);
      await new Promise((x) => setTimeout(x, 40));
    }
    scrollTo(0, 0);
    document.querySelectorAll('[data-reveal]').forEach((e) => e.setAttribute('data-revealed', ''));
  });
  await p.addStyleTag({ content: MASK });
  await new Promise((r) => setTimeout(r, 600));
  const shot = await p.screenshot({ fullPage: true, encoding: 'base64' });
  const height = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.close();
  return { shot, height };
}

const results = [];
async function compare(route, w) {
  {
    const errors = [];
    const a = await shoot(OLD, route, w);
    const c = await shoot(NEW, route, w, errors);
    const page = await b.newPage();
    await page.goto('about:blank');
    const diff = await page.evaluate(
      async (a, c) => {
        const load = async (s) => {
          const i = new Image();
          i.src = 'data:image/png;base64,' + s;
          await i.decode();
          return i;
        };
        const [ia, ic] = await Promise.all([load(a), load(c)]);
        const W = Math.max(ia.width, ic.width),
          H = Math.max(ia.height, ic.height);
        const cv = (img) => {
          const x = document.createElement('canvas');
          x.width = W;
          x.height = H;
          const g = x.getContext('2d');
          g.fillStyle = '#f0f';
          g.fillRect(0, 0, W, H);
          g.drawImage(img, 0, 0);
          return g.getImageData(0, 0, W, H).data;
        };
        const da = cv(ia),
          dc = cv(ic);
        const out = document.createElement('canvas');
        out.width = W;
        out.height = H;
        const og = out.getContext('2d');
        const od = og.createImageData(W, H);
        let bad = 0,
          firstY = -1;
        for (let i = 0; i < da.length; i += 4) {
          const d = Math.abs(da[i] - dc[i]) + Math.abs(da[i + 1] - dc[i + 1]) + Math.abs(da[i + 2] - dc[i + 2]);
          if (d > 60) {
            bad++;
            if (firstY < 0) firstY = Math.floor(i / 4 / W);
            od.data[i] = 255;
            od.data[i + 3] = 255;
          } else {
            od.data[i] = od.data[i + 1] = od.data[i + 2] = (da[i] + da[i + 1] + da[i + 2]) / 3 / 2.5;
            od.data[i + 3] = 255;
          }
        }
        og.putImageData(od, 0, 0);
        return { ratio: bad / (W * H), firstY, png: out.toDataURL('image/png').split(',')[1], W, H };
      },
      a.shot,
      c.shot,
    );
    await page.close();
    const name = `${route.replace(/\W/g, '_')}-${w}`;
    writeFileSync(`/tmp/cmp/${name}-diff.png`, Buffer.from(diff.png, 'base64'));
    writeFileSync(`/tmp/cmp/${name}-old.png`, Buffer.from(a.shot, 'base64'));
    writeFileSync(`/tmp/cmp/${name}-new.png`, Buffer.from(c.shot, 'base64'));
    const r = {
      route,
      w,
      diffPct: +(diff.ratio * 100).toFixed(3),
      firstDiffY: diff.firstY,
      heights: [a.height, c.height],
      errors,
    };
    console.log(
      `${route} @${w}: ${(diff.ratio * 100).toFixed(3)}% differ (first at y=${diff.firstY}), heights ${a.height}/${c.height}, ${errors.length} errors ${errors.slice(0, 3).join(' | ')}`,
    );
    return r;
  }
}
const bad = (r) => r.diffPct > (ALLOW[r.route] ?? 0.1) || r.heights[0] !== r.heights[1];
for (const route of routes) for (const w of WIDTHS) results.push(await compare(route, w));
if (ASSERT) {
  for (const [i, r] of results.entries()) if (bad(r)) results[i] = await compare(r.route, r.w);
}
await b.close();
servers.forEach((s) => s.stop());
writeFileSync('/tmp/cmp/results.json', JSON.stringify(results, null, 1));
if (ASSERT) {
  const failed = results.filter(bad);
  if (failed.length) {
    console.log(`\nVisual test: ${failed.length} of ${results.length} screenshots differ (diffs in /tmp/cmp/):`);
    for (const r of failed)
      console.log(`  ${r.route} @${r.w}: ${r.diffPct}% (first at y=${r.firstDiffY}), heights ${r.heights.join('/')}`);
    process.exit(1);
  }
  console.log(`\nVisual test: all ${results.length} screenshots match.`);
}
