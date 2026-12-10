// Text contrast on real pages: every visible piece of text against the background behind it.
//   node scripts/check-contrast.mjs [url-or-folder] [--pages /,/about/] [--shots]
// WCAG 2.2 AA: 4.5:1 for body text, 3:1 for large text (24 px, or 18.66 px bold). The background is
// the first opaque colour found walking up from the text (images, maps and gradients are skipped:
// text over those is checked by eye). Exits with 1 on any failure.
import { mkdirSync } from 'node:fs';
import { launch, openTarget } from './lib/browser.mjs';

const { contrastProblems } = await import('./lib/contrast.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots');
const pagesArg = args[args.indexOf('--pages') + 1];
const PAGES = args.includes('--pages') ? pagesArg.split(',') : ['/'];
const target = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--pages') ?? 'dist';
const { base, stop } = await openTarget(target);
if (SHOTS) mkdirSync('/tmp/contrast', { recursive: true });

const problems = [];
for (const width of [1440, 390]) {
  for (const route of PAGES) {
    // one browser per page: map pages use a lot of memory
    const b = await launch();
    const p = await b.newPage();
    try {
      await p.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
      await p.goto(base + route, { waitUntil: 'load', timeout: 120000 });
      await sleep(1500);
      // Scroll through so every section has revealed and hydrated
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 700) {
        await p.evaluate((y) => window.scrollTo(0, y), y);
        await sleep(250);
      }
      await sleep(1200);
      const found = await p.evaluate(contrastProblems);
      for (const f of found)
        problems.push(`${route} @${width} [${f.section}] .${f.cls} "${f.text}" ${f.ratio}:1 (needs ${f.need}:1)`);
      if (SHOTS)
        await p
          .screenshot({
            path: `/tmp/contrast/${route.replace(/\W+/g, '_') || 'home'}-${width}.png`,
            fullPage: true,
            captureBeyondViewport: false,
          })
          .catch(() => {});
    } catch (e) {
      problems.push(`${route} @${width}: could not check (${e.message.slice(0, 100)})`);
    }
    await b.close();
  }
}
stop();
if (problems.length) {
  console.log(`${problems.length} text contrast problem(s):\n  ` + [...new Set(problems)].join('\n  '));
  process.exit(1);
}
console.log(`Text contrast passes on ${PAGES.join(', ')} at 1440 and 390 px.`);
