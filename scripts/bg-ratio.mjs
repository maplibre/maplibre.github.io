// The share of each section background on a page (by height, at 1440 px), against the brand's
// proportion (Brand assets › Colours › In proportion: about 60 % white, 28 % brand dark; Primary and
// Accent are for actions and highlights, not backgrounds).
//   node scripts/bg-ratio.mjs [base-url|folder] [route …]
// Fails (exit 1) when the pages together are more than 40 % dark or less than 50 % white and paper,
// or when dark surfaces are navy instead of black: dark sections, heroes and the footer are black
// (--ml-ink); the brand navy is for the odd accent panel, never a section (no section may be navy);
// or when a page repeats a plain background more than twice in a row (showcase sections aside);
// or when a grid of tiles mixes tile colours (one grid, one tile colour).
import { launch, openTarget } from './lib/browser.mjs';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('/')) ?? 'dist';
const { base, stop } = await openTarget(target, /^https?:/);
const ROUTES = args.filter((a) => a.startsWith('/'));
const routes = ROUTES.length
  ? ROUTES
  : [
      '/',
      '/products/',
      '/products/gl-js/',
      '/products/martin/',
      '/developers/',
      '/developers/documentation/',
      '/community/',
      '/community/contribute/',
      '/sponsors/',
      '/about/',
      '/about/mission/',
      '/about/governance/',
      '/about/news/',
      '/about/roadmap/',
      '/brand-assets/',
      '/design-guidelines/',
    ];
const b = await launch();
const total = { white: 0, paper: 0, dark: 0 };
const navy = [];
const rhythm = [];
const mixed = [];
try {
  for (const route of routes) {
    const p = await b.newPage();
    await p.setViewport({ width: 1440, height: 900 });
    await p.goto(base + route, { waitUntil: 'load', timeout: 120000 });
    await new Promise((r) => setTimeout(r, 1200));
    const share = await p.evaluate(() => {
      const out = { white: 0, paper: 0, dark: 0, navy: [], seq: [] };
      const main = document.querySelector('main');
      // Walk the top-level blocks of <main> (through island wrappers); each counts by its height
      const blocks = [];
      // island wrappers and plain wrappers that hold sections are looked through
      const visit = (el) => {
        for (const c of el.children) {
          if (
            c.tagName === 'ML-ISLAND' ||
            (c.tagName !== 'SECTION' && c.querySelector(':scope > section, :scope > ml-island > section'))
          )
            visit(c);
          else blocks.push(c);
        }
      };
      visit(main);
      for (const el of blocks) {
        const h = el.getBoundingClientRect().height;
        if (!h) continue;
        const bg = getComputedStyle(el).backgroundColor;
        const t = el.getAttribute('data-theme') ?? el.closest('[data-theme]')?.getAttribute('data-theme');
        const m = /(\d+), (\d+), (\d+)/.exec(bg);
        const lum = m ? (Number(m[1]) + Number(m[2]) + Number(m[3])) / 3 : 255;
        const kind = t === 'dark' || lum < 80 ? 'dark' : t === 'paper' || (lum < 252 && lum > 200) ? 'paper' : 'white';
        out[kind] += h;
        // the page's rhythm: sections a screen tall or more (spacers, marquees and footnotes aside)
        if (h >= 300 && !el.classList.contains('ml-footnotes'))
          out.seq.push(
            kind === 'dark'
              ? el.hasAttribute('data-showcase') || el.querySelector(':scope > [data-showcase]')
                ? 'S'
                : 'D'
              : kind === 'paper'
                ? 'P'
                : 'W',
          );
        // a dark block must be black: blue well above red means navy
        if (kind === 'dark' && m && Number(m[3]) - Number(m[1]) > 6)
          out.navy.push(`${el.tagName.toLowerCase()}.${el.className.toString().split(' ')[0]} ${bg}`);
      }
      // the footer and the top menu bar too
      for (const sel of ['.ml-footer', '.ml-ohero', '.ml-phero', '.ml-product']) {
        const el = document.querySelector(sel);
        const m = el && /(\d+), (\d+), (\d+)/.exec(getComputedStyle(el).backgroundColor);
        if (m && (Number(m[1]) + Number(m[2]) + Number(m[3])) / 3 < 80 && Number(m[3]) - Number(m[1]) > 6)
          out.navy.push(`${sel} ${getComputedStyle(el).backgroundColor}`);
      }
      // Tile grids: every tile on one grid is the same colour (a grid is a list of 3+ cards)
      out.grids = [];
      const rgbaOf = (el) => getComputedStyle(el).backgroundColor;
      const fillOf = (li) => {
        for (const e of [li, li.firstElementChild, li.firstElementChild?.firstElementChild]) {
          if (!e) continue;
          const c = rgbaOf(e);
          if (!/^rgba\(0, 0, 0, 0\)$/.test(c) && c !== 'transparent') return c;
          if (getComputedStyle(e).backgroundImage !== 'none') return 'image:' + getComputedStyle(e).backgroundImage.slice(0, 40);
        }
        return null;
      };
      for (const list of document.querySelectorAll('main ul, main ol, main [class*="__grid"]')) {
        // the one highlighted tile of a grid (data-highlight) may differ; the rest share one colour
        const items = [...list.children].filter(
          (c) =>
            c.getBoundingClientRect().height > 60 &&
            !c.matches('[data-highlight]') &&
            !c.querySelector(':scope > [data-highlight]'),
        );
        // specimens that show one thing on each allowed background (the logo on white, Paper and dark) are exempt,
        // and so are the overview tiles, whose tones take turns as before the migration (V1)
        if (
          items.length < 3 ||
          list.closest('.ml-nav, .maplibregl-map, .ml-dtiles, .ml-studio, .ml-bx-bgs, .ml-dheroes, pre, code') ||
          list.matches('.ml-scards--bento')
        )
          continue;
        const fills = items.map(fillOf).filter(Boolean);
        if (fills.length < 3) continue;
        const distinct = [...new Set(fills)];
        if (distinct.length > 1)
          out.grids.push(
            `${list.className.toString().split(' ')[0] || list.tagName.toLowerCase()}: ${distinct.length} tile colours (${distinct.slice(0, 3).join(' | ')})`,
          );
      }
      return out;
    });
    const sum = share.white + share.paper + share.dark;
    for (const k of Object.keys(total)) total[k] += share[k];
    for (const n of share.navy) navy.push(`${route} ${n}`);
    for (const g of share.grids) mixed.push(`${route} ${g}`);
    // S: a dark showcase section (a live demo: the exploded map, the stories, the demos)
    const seq = share.seq.join('');
    // as before the migration (V1): the backgrounds follow V1 section by section; the check keeps the
    // rhythm of plain sections (showcases aside): never the same background more than twice in a row
    for (const r of seq.replace(/S/g, '').match(/W+|P+|D+/g) ?? [])
      if (r.length > 2)
        rhythm.push(`${route}: ${r.length} ${{ W: 'White', P: 'Paper', D: 'dark' }[r[0]]} sections in a row (${seq})`);
    const pct = (k) => `${Math.round((share[k] / sum) * 100)}`.padStart(3) + '%';
    console.log(`${route.padEnd(30)} white ${pct('white')}  paper ${pct('paper')}  dark ${pct('dark')}`);
    await p.close();
  }
} finally {
  await b.close();
  stop();
}
const sum = total.white + total.paper + total.dark;
console.log(
  `${'ALL'.padEnd(30)} white ${Math.round((total.white / sum) * 100)}%  paper ${Math.round((total.paper / sum) * 100)}%  dark ${Math.round((total.dark / sum) * 100)}%   (brand: about 60 % white, 28 % brand dark)`,
);
const dark = total.dark / sum,
  light = (total.white + total.paper) / sum;
let fail = false;
if (dark > 0.4 || light < 0.5) {
  console.log('Off the brand proportion: more than 40 % dark, or less than 50 % white and paper.');
  fail = true;
}
if (navy.length) {
  console.log(`${navy.length} dark surface(s) are navy, not black:`);
  for (const n of navy) console.log('  ' + n);
  fail = true;
}
if (rhythm.length) {
  console.log(`${rhythm.length} page(s) lose the rhythm (the same background more than twice in a row, showcases aside):`);
  for (const r of rhythm) console.log('  ' + r);
  fail = true;
}
if (mixed.length) {
  console.log(`${mixed.length} grid(s) mix tile colours (every tile on a grid is one colour):`);
  for (const m of mixed) console.log('  ' + m);
  fail = true;
}
if (fail) process.exit(1);
