// Full-page screenshots of one page per template at desktop and mobile width, with the parts that
// change on every run hidden (canvases, shuffled lists, live GitHub numbers) and motion reduced.
// Usage: node scripts/screens.mjs <built-site-dir> <port> <out-dir>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, serveDir } from './lib/browser.mjs';

const [dir, port = '4180', outDir = '../backups/shots-before'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

// One route per template, from the baseline page list
const all = Object.keys(JSON.parse(readFileSync('docs/history/migration/baseline/pages-before.json', 'utf8')).pages);
const seen = new Set();
const routes = all.filter((r) => {
  const key = r
    .replace(/^\/(about\/news|news)\/\d{4}-[^/]+\//, 'POST')
    .replace(/^\/about\/(?!(mission|leadership|governance|news|roadmap|reports|jobs)\/)[a-z-]+\/$/, 'PERSON')
    .replace(/categories\/[^/]+\//, 'CAT/')
    .replace(/roadmap\/[^/]+\/[^/]+\/$/, 'RMITEM')
    .replace(/^\/(news|roadmap|categories|projects)\/.*/, 'ALIAS');
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
routes.push('/404.html');

const MASK = `
  *, *::before, *::after { animation-play-state: paused !important; transition: none !important; caret-color: transparent !important; }
  canvas, video, iframe, .maplibregl-map, .ml-stat__k, .ml-repo-line, [data-live], .ml-leaders, .ml-swall__grid,
  .ml-trusted__track, .ml-faces, .ml-mosaic, .ml-community__faces, .ml-contribs { visibility: hidden !important; }
`;
const { base: BASE, stop } = await serveDir(dir, port);
const b = await launch();
const index = [];
for (const [w, h, tag] of [
  [1440, 900, 'd'],
  [390, 844, 'm'],
]) {
  let next = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const p = await b.newPage();
      await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: tag === 'm', hasTouch: tag === 'm' });
      while (next < routes.length) {
        const r = routes[next++];
        try {
          await p.goto(BASE + r, { waitUntil: 'domcontentloaded', timeout: 60000 });
          await new Promise((x) => setTimeout(x, 1500));
          // Reveal everything that animates in on scroll, then measure
          await p.evaluate(async () => {
            for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
              scrollTo(0, y);
              await new Promise((x) => setTimeout(x, 40));
            }
            scrollTo(0, 0);
            document.querySelectorAll('[data-reveal]').forEach((e) => e.setAttribute('data-revealed', ''));
          });
          await p.addStyleTag({ content: MASK });
          await new Promise((x) => setTimeout(x, 600));
          const name = `${r.replace(/[/.]/g, '_').replace(/^_|_$/g, '') || 'home'}-${tag}.png`;
          const height = await p.evaluate(() => document.documentElement.scrollHeight);
          await p.screenshot({ path: `${outDir}/${name}`, fullPage: true });
          index.push({ route: r, tag, name, height });
        } catch (e) {
          index.push({ route: r, tag, error: e.message.slice(0, 100) });
        }
      }
      await p.close();
    }),
  );
}
await b.close();
stop();
writeFileSync(`${outDir}/index.json`, JSON.stringify(index, null, 1));
console.log(`${routes.length} templates × 2 widths -> ${outDir} (${index.filter((i) => i.error).length} errors)`);
