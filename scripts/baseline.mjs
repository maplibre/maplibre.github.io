// Captures a comparable picture of a built site: every URL's status, each page's head tags,
// headings, text, links, assets and ids, and console errors. Run it on the old and the new
// build, then compare the two JSON files with scripts/compare-baseline.mjs.
//
// Usage: node scripts/baseline.mjs <built-site-dir> <port> <out.json>
// Serves the folder on 127.0.0.1 only. Needs puppeteer-core (PUPPETEER) and Chrome (CHROME).
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { launch, serveDir } from './lib/browser.mjs';

const [dir, port = '4180', outFile = 'docs/history/migration/baseline/pages.json'] = process.argv.slice(2);

const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) {
      if (f === '_next' || f === '_astro' || f === 'm') continue;
      walk(p);
    } else files.push('/' + relative(dir, p));
  }
})(dir);
const pages = files
  .filter((f) => f.endsWith('/index.html'))
  .map((f) => f.slice(0, -'index.html'.length))
  .sort();
const others = files.filter((f) => /opengraph-image$|\.md$|^\/404\.html$/.test(f)).sort();

const { base: BASE, stop } = await serveDir(dir, port);

const result = { pages: {}, files: {} };
for (const f of others) {
  const res = await fetch(BASE + f);
  const buf = Buffer.from(await res.arrayBuffer());
  result.files[f] = {
    status: res.status,
    type: res.headers.get('content-type'),
    bytes: buf.length,
    png: buf.subarray(1, 4).toString() === 'PNG',
  };
}

const IGNORE =
  /Failed to load resource.*(tiles|fonts|sprite|githubusercontent|api\.github)|Expected value to be of type number|Image .* could not be loaded/i;
const b = await launch();
let next = 0;
async function worker() {
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 800 });
  while (next < pages.length) {
    const route = pages[next++];
    const errors = [];
    const onCon = (m) => m.type() === 'error' && !IGNORE.test(m.text()) && errors.push('console: ' + m.text().slice(0, 140));
    const onErr = (e) => errors.push('pageerror: ' + e.message.slice(0, 140));
    const onFail = (r) =>
      r.url().startsWith(BASE) && !/\.(woff2?|map)$/.test(r.url()) && errors.push('failed: ' + r.url().replace(BASE, ''));
    const onResp = (r) =>
      r.url().startsWith(BASE) && r.status() >= 400 && errors.push(`${r.status()} ${r.url().replace(BASE, '')}`);
    p.on('console', onCon);
    p.on('pageerror', onErr);
    p.on('requestfailed', onFail);
    p.on('response', onResp);
    let status = 0;
    try {
      const res = await p.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
      status = res?.status() ?? 0;
      await new Promise((r) => setTimeout(r, 2000));
      // Read the server HTML (before scripts changed it) for the head and the static content
      const served = await fetch(BASE + route);
      status = served.status;
      const html = await served.text();
      const sig = await p.evaluate((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        // Next.js streamed some pages: a "Loading" fallback in place, the content in a hidden
        // <div id="S:n"> that a script swaps in ($RC). Do the same swap so both builds compare.
        for (const t of doc.querySelectorAll('template[id^="B:"]')) {
          const content = doc.getElementById('S:' + t.id.slice(2));
          if (!content) continue;
          let n = t.nextSibling;
          while (n && !(n.nodeType === 8 && n.data === '/$')) {
            const next = n.nextSibling;
            n.remove();
            n = next;
          }
          t.replaceWith(...content.childNodes);
          content.remove();
        }
        const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
        const metas = {};
        for (const m of doc.head.querySelectorAll('meta[name],meta[property]')) {
          const k = m.getAttribute('name') ?? m.getAttribute('property');
          if (k === 'next-size-adjust' || k === 'generator') continue;
          metas[k] = (m.getAttribute('content') ?? '').replace(/\?[0-9a-f]{16}$/, '');
        }
        const links = [...doc.head.querySelectorAll('link[rel]')]
          .filter((l) => !/stylesheet|preload|modulepreload|expect/.test(l.rel))
          .map((l) =>
            `${l.rel} ${l.getAttribute('href')} ${l.getAttribute('type') ?? ''} ${l.getAttribute('sizes') ?? ''}`.trim(),
          );
        const main = doc.querySelector('main') ?? doc.body;
        const strip = (el) => {
          const c = el.cloneNode(true);
          c.querySelectorAll('script,style,noscript,template').forEach((x) => x.remove());
          return c;
        };
        const body = strip(doc.body);
        return {
          lang: doc.documentElement.lang,
          title: norm(doc.title),
          metas,
          links: links.sort(),
          refresh: doc.querySelector('meta[http-equiv="refresh"]')?.getAttribute('content') ?? null,
          headings: [...main.querySelectorAll('h1,h2,h3,h4')].map((h) => h.tagName + ' ' + norm(h.textContent)),
          text: norm(strip(main).textContent),
          hrefs: [...new Set([...body.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')))].sort(),
          srcs: [
            ...new Set(
              [...body.querySelectorAll('img[src],source[src],video[src],iframe[src]')].map((a) => a.getAttribute('src')),
            ),
          ].sort(),
          ids: [
            ...new Set(
              [...body.querySelectorAll('[id]')]
                .map((a) => a.id)
                .filter((i) => !/^(_R_|_i\d+-R_|:r|«r|react-aria|headlessui|[BS]:\d+$)/.test(i)),
            ),
          ].sort(),
          themes: [...main.querySelectorAll('[data-theme]')].map((s) => s.getAttribute('data-theme')),
        };
      }, html);
      // And what the user ends up with once the scripts have run
      const live = await p.evaluate(() => ({
        h1: document.querySelectorAll('h1').length,
        canvases: document.querySelectorAll('canvas').length,
        width: document.documentElement.scrollWidth,
      }));
      result.pages[route] = { status, ...sig, live, errors: [...new Set(errors)] };
    } catch (e) {
      result.pages[route] = { status, errors: ['navigation: ' + e.message.slice(0, 120)] };
    }
    p.off('console', onCon);
    p.off('pageerror', onErr);
    p.off('requestfailed', onFail);
    p.off('response', onResp);
  }
  await p.close();
}
await Promise.all(Array.from({ length: 6 }, worker));
await b.close();
stop();
writeFileSync(outFile, JSON.stringify(result, null, 1));
const bad = Object.entries(result.pages).filter(([, v]) => v.status !== 200 || v.errors.length);
console.log(`${pages.length} pages, ${others.length} other files; ${bad.length} pages with errors -> ${outFile}`);
for (const [r, v] of bad.slice(0, 20)) console.log(' ', v.status, r, v.errors.slice(0, 2).join(' | '));
