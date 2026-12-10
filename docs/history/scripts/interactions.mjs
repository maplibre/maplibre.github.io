// Archived from scripts/: not wired into package.json, kept for the record only (paths inside are as they were).
// Runs the same user actions on two builds and compares what happens: menus, search, palette,
// tabs, filters, the scroll story, the exploded 3D scene, the Quickstart, the gallery and the data
// map. Usage: node scripts/interactions.mjs <old-dir> <new-dir>
import { spawn } from 'node:child_process';
import net from 'node:net';

const [oldDir, newDir] = process.argv.slice(2);
const PUPPETEER = process.env.PUPPETEER ?? 'puppeteer-core';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { default: puppeteer } = await import(PUPPETEER);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () =>
  new Promise((res) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => res(port));
    });
  });

const CASES = [
  {
    name: 'menu opens a mega panel',
    url: '/about/governance/',
    run: async (p) => {
      await p.hover('.ml-nav__trigger');
      await sleep(700);
      return p.evaluate(
        () =>
          document.querySelector('#nav-panel')?.getAttribute('data-open') +
          ' · ' +
          document.querySelector('.ml-nav__trigger[aria-expanded="true"]')?.textContent.trim(),
      );
    },
  },
  {
    name: '⌘K site search filters and lists results',
    url: '/about/governance/',
    run: async (p) => {
      await p.keyboard.down('Meta');
      await p.keyboard.press('KeyK');
      await p.keyboard.up('Meta');
      await sleep(500);
      await p.keyboard.type('martin');
      await sleep(400);
      return p.evaluate(() =>
        [...document.querySelectorAll('[role=dialog] [role=option]')]
          .map((o) => o.textContent.trim())
          .slice(0, 5)
          .join(' | '),
      );
    },
  },
  {
    name: 'news search and year filter',
    url: '/about/news/',
    run: async (p) => {
      const years = await p.$$('.ml-postlist__years button');
      await years[2].click();
      await sleep(300);
      const a = await p.evaluate(() => document.querySelector('.ml-postlist__status')?.textContent);
      await p.type('.ml-postlist__search input', 'vulkan');
      await sleep(300);
      const b = await p.evaluate(() => document.querySelector('.ml-postlist__status')?.textContent);
      return `${a} / ${b}`;
    },
  },
  {
    name: 'documentation filter',
    url: '/developers/documentation/',
    run: async (p) => {
      await p.evaluate(() =>
        [...document.querySelectorAll('.ml-docfind button')].find((b) => b.textContent.trim() === 'Martin')?.click(),
      );
      await sleep(300);
      return p.evaluate(
        () =>
          document.querySelector('.ml-postlist__status')?.textContent +
          ' ' +
          [...document.querySelectorAll('.ml-docproj')]
            .filter((s) => !s.hidden)
            .map((s) => s.id)
            .join(','),
      );
    },
  },
  {
    name: 'platform tabs switch the install snippet',
    url: '/developers/',
    run: async (p) => {
      const tabs = await p.$$('[role=tablist] [role=tab]');
      if (tabs.length < 2) return `tabs: ${tabs.length}`;
      await tabs[1].click();
      await sleep(400);
      return p.evaluate(
        () =>
          document.querySelector('[role=tab][aria-selected=true]')?.textContent.trim() +
          ' · ' +
          document
            .querySelector('[role=tabpanel]:not([hidden]) pre, [role=tabpanel]:not([hidden]) code')
            ?.textContent.slice(0, 40),
      );
    },
  },
  {
    name: 'scroll story: the visual reads the step (context across the island)',
    url: '/products/martin/',
    run: async (p) => {
      const steps = await p.$$('.ml-pstory__step');
      const out = [];
      for (const st of steps.slice(0, 3)) {
        await st.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await sleep(900);
        out.push(
          await p.evaluate(
            () =>
              [...document.querySelectorAll('.ml-pstory__step')].findIndex((e) => e.getAttribute('data-active') === 'true') +
              '=' +
              document.querySelector('.ml-martin-story')?.textContent.slice(0, 40),
          ),
        );
      }
      return out.join(' | ');
    },
  },
  {
    name: 'footnote numbers inside islands',
    url: '/',
    gpu: true,
    run: (p) => p.evaluate(() => [...document.querySelectorAll('.ml-fnref a')].map((a) => a.textContent).join(',')),
  },
  {
    name: 'exploded view: Explode, then Auto-play',
    url: '/',
    gpu: true,
    run: async (p) => {
      await p.evaluate(() => document.querySelector('.ml-xsec').scrollIntoView());
      await sleep(5000);
      await p.evaluate(() => document.querySelector('.ml-xsec').scrollIntoView());
      await p.evaluate(() =>
        [...document.querySelectorAll('.ml-xsec button')].find((b) => b.textContent.includes('Explode'))?.click(),
      );
      await sleep(3000);
      const a = await p.evaluate(
        () =>
          document.querySelector('.ml-xsec__count')?.textContent +
          ' canvases:' +
          document.querySelectorAll('.ml-xsec canvas').length,
      );
      await p.evaluate(() =>
        [...document.querySelectorAll('.ml-xsec button')].find((b) => b.textContent.includes('Auto-play'))?.click(),
      );
      await sleep(4000);
      const b = await p.evaluate(() =>
        [...document.querySelectorAll('.ml-xsec button')].some((b) => b.textContent.includes('Pause')),
      );
      return `${a} · playing:${b}`;
    },
  },
  {
    name: 'Quickstart: change the start point, open Get code',
    url: '/developers/quickstart/',
    gpu: true,
    run: async (p) => {
      await sleep(3000);
      await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Japan')?.click());
      await sleep(800);
      await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Get code')?.click());
      await sleep(800);
      return p.evaluate(() => {
        const code = [...document.querySelectorAll('pre, code')].map((c) => c.textContent).find((t) => /center/.test(t)) ?? '';
        return (code.match(/center[^\]]*\]/)?.[0] ?? 'no code') + ' · dialog:' + !!document.querySelector('[role=dialog]');
      });
    },
  },
  {
    name: 'gallery: choose a demo, the map and code follow',
    url: '/',
    gpu: true,
    run: async (p) => {
      await p.evaluate(() => document.querySelector('#build').scrollIntoView());
      await sleep(4000);
      await p.evaluate(() =>
        [...document.querySelectorAll('#build button')].find((b) => /Heatmaps/.test(b.textContent))?.click(),
      );
      await sleep(2500);
      return p.evaluate(
        () =>
          (document
            .querySelector('#build [aria-selected="true"], #build [aria-pressed="true"], #build [aria-current="true"]')
            ?.textContent.trim()
            .slice(0, 30) ?? 'none') +
          ' · canvases:' +
          document.querySelectorAll('#build canvas').length,
      );
    },
  },
  {
    name: 'data map: technique and colour menus',
    url: '/design-guidelines/maps/',
    gpu: true,
    run: async (p) => {
      await p.evaluate(() => document.querySelector('.ml-ldm').scrollIntoView({ block: 'center' }));
      await sleep(5000);
      const btn = await p.$('.ml-ldm .ml-ms-menu__button');
      await btn.click();
      await sleep(400);
      await p.evaluate(() =>
        [...document.querySelectorAll('.ml-ldm [role=menuitemradio]')].find((b) => b.textContent.startsWith('Hexbin'))?.click(),
      );
      await sleep(2000);
      return p.evaluate(
        () =>
          document.querySelector('.ml-ldm .ml-ms-menu__button')?.textContent.trim() +
          ' · legend:' +
          document.querySelector('.ml-ldm__legend, .ml-ldm [class*=legend]')?.textContent.trim().slice(0, 40),
      );
    },
  },
  {
    name: '404: Fly somewhere else',
    url: '/404.html',
    gpu: true,
    run: async (p) => {
      await sleep(7000);
      const a = await p.evaluate(() => !!document.querySelector('.maplibregl-popup'));
      await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Fly somewhere/.test(b.textContent))?.click());
      await sleep(1500);
      return `popup:${a} · button:${await p.evaluate(() => [...document.querySelectorAll('button')].some((b) => /Fly somewhere/.test(b.textContent)))}`;
    },
  },
];

// Each side is a built folder (served here on a free loopback port) or the URL of a running server
const servers = [];
async function origin(dir) {
  if (/^https?:\/\//.test(dir)) return dir.replace(/\/$/, '');
  const port = await freePort();
  servers.push(
    spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' }),
  );
  return `http://127.0.0.1:${port}`;
}
const ports = [await origin(oldDir), await origin(newDir)];
await sleep(800);
const b = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'],
});
let same = 0;
for (const c of CASES) {
  const res = [];
  for (const port of ports) {
    const p = await b.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    await p.setViewport({ width: 1440, height: 900 });
    try {
      // Pages with live maps never go network-idle; give them time instead
      await p.goto(`${port}${c.url}`, { waitUntil: c.gpu ? 'domcontentloaded' : 'networkidle2', timeout: 90000 });
      await sleep(c.gpu ? 6000 : 2500);
      res.push(String(await c.run(p)) + (errors.length ? ` [errors: ${errors.join(' | ')}]` : ''));
    } catch (e) {
      res.push('FAILED: ' + e.message.slice(0, 100));
    }
    await p.close();
  }
  const ok = res[0] === res[1];
  same += ok;
  console.log(`${ok ? 'same' : 'DIFF'}  ${c.name}\n      old: ${res[0]}\n      new: ${res[1]}`);
}
await b.close();
servers.forEach((s) => s.kill());
console.log(`${same}/${CASES.length} behave the same`);
