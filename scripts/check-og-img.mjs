// The link-preview images shown on pages (brand assets) load in a real browser.
//   node scripts/check-og-img.mjs <base-url>
const { default: puppeteer } = await import('puppeteer-core');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const base = (process.argv[2] ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const p = await b.newPage();
await p.goto(base + '/brand-assets/', { waitUntil: 'networkidle0', timeout: 120000 });
const imgs = await p.evaluate(async () => {
  const list = [...document.querySelectorAll('img[src*="opengraph-image"]')];
  for (const i of list) {
    i.loading = 'eager';
    i.scrollIntoView();
  }
  await new Promise((r) => setTimeout(r, 2500));
  return list.map((i) => ({ src: i.getAttribute('src'), complete: i.complete, w: i.naturalWidth }));
});
await b.close();
console.log(JSON.stringify(imgs));
const bad = imgs.filter((i) => !i.w);
if (!imgs.length || bad.length) {
  console.log('FAIL', bad.length ? bad : 'no preview images on the page');
  process.exit(1);
}
console.log('ok');
