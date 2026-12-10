// Archived from scripts/: not wired into package.json, kept for the record only (paths inside are as they were).
// Map loading and memory on the home page, for any build or server: when the hero map is ready,
// then the JS heap, DOM nodes and live WebGL canvases after scrolling the whole page (every map
// and the 3D scene created). Usage: node scripts/perf.mjs <url-or-folder> [more…]
import { spawn } from 'node:child_process';
import net from 'node:net';

const { default: puppeteer } = await import(process.env.PUPPETEER ?? 'puppeteer-core');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () =>
  new Promise((res) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => res(port));
    });
  });
const servers = [];
async function origin(t) {
  if (/^https?:\/\//.test(t)) return t.replace(/\/$/, '');
  const port = await freePort();
  servers.push(
    spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', t], { stdio: 'ignore' }),
  );
  await sleep(700);
  return `http://127.0.0.1:${port}`;
}

const results = {};
for (const t of process.argv.slice(2)) {
  const base = await origin(t);
  const b = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'],
  });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  const cdp = await p.createCDPSession();
  await cdp.send('Performance.enable');
  const metrics = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const gl = await p.evaluate(
      () => [...document.querySelectorAll('canvas')].filter((c) => c.width > 0 && c.getBoundingClientRect().width > 0).length,
    );
    return { heapMB: Math.round(m.JSHeapUsedSize / 1e6), nodes: m.Nodes, listeners: m.JSEventListeners, canvases: gl };
  };
  const t0 = Date.now();
  await p.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 180000 });
  let ready = null;
  for (let i = 0; i < 400 && ready === null; i++) {
    if (await p.evaluate(() => document.querySelector('.ml-hero .ml-map-frame__status')?.getAttribute('data-hidden') === 'true'))
      ready = Date.now() - t0;
    else await sleep(100);
  }
  await sleep(4000);
  const atLoad = await metrics();
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 450) {
    await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
    await sleep(350);
  }
  await sleep(4000);
  const afterScroll = await metrics();
  results[t] = { heroReadyMs: ready, atLoad, afterScroll };
  console.log(t, JSON.stringify(results[t]));
  await b.close();
}
servers.forEach((s) => s.kill());
