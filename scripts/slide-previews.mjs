/**
 * Renders the preview images for the slide-deck tiles on /brand-assets/ (public/brand/slides/*.jpg):
 * the cover for dark decks, a content slide for light ones, at 16:9 and 4:3, in the brand typeface.
 * Needs a local Chrome and puppeteer-core (not a project dependency): set PUPPETEER to its entry file.
 * Run: PUPPETEER=/path/to/puppeteer-core.js node scripts/slide-previews.mjs  (after make-slides.py)
 */
import { readFileSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const img = (name) => `data:image/png;base64,${readFileSync(`${ROOT}scripts/slides/${name}.png`).toString('base64')}`;
const logo = (file) => `data:image/png;base64,${readFileSync(`${ROOT}public/m/img/maplibre-logos/${file}`).toString('base64')}`;

const page = ({ w, h, theme }) => {
  const dark = theme === 'dark';
  const font = `<link href="https://fonts.googleapis.com/css2?family=Alata&display=block" rel="stylesheet">`;
  const base = `*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;font-family:Arial,sans-serif}
    h1{font-family:Alata,sans-serif;font-weight:400;line-height:1.05}`;
  if (dark)
    return `${font}<style>${base}
      body{background:#0b0f18 url(${img('globe')}) right center/cover}
      body::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,15,24,.92),rgba(11,15,24,.7) 45%,rgba(11,15,24,0))}
      .c{position:absolute;left:${w * 0.07}px;right:${w * 0.3}px;bottom:${h * 0.3}px;color:#fff}
      h1{font-size:${w * 0.062}px}p{margin-top:${h * 0.03}px;font-size:${w * 0.024}px;color:#d8dce4}
      img{position:absolute;left:${w * 0.07}px;top:${h * 0.09}px;height:${h * 0.07}px}</style>
      <img src="${logo('maplibre-logo-light-transparent-bg.png')}"><div class="c"><h1>Presentation title</h1><p>Subtitle, speaker and date</p></div>`;
  return `${font}<style>${base}
    body{background:#fff;color:#111725;padding:${h * 0.1}px ${w * 0.07}px}
    small{display:block;font:700 ${w * 0.017}px Arial;color:#285daa;letter-spacing:.04em}
    h1{font-size:${w * 0.045}px;margin:${h * 0.02}px 0 ${h * 0.07}px}
    li{font-size:${w * 0.024}px;margin-bottom:${h * 0.035}px;list-style:none;padding-left:1.2em;position:relative}
    li::before{content:'•';color:#285daa;position:absolute;left:0}
    .side{position:absolute;right:0;top:0;bottom:0;width:38%;background:url(${img('alps')}) center/cover}
    footer{position:absolute;left:${w * 0.07}px;bottom:${h * 0.06}px;display:flex;gap:10px;align-items:center;font-size:${w * 0.013}px;color:#5b6270}
    footer img{height:${h * 0.045}px}</style>
    <div class="side"></div><small>KICKER</small><h1>Slide title</h1>
    <ul><li>First point</li><li>Second point</li><li>Third point</li></ul>
    <footer><img src="${logo('maplibre-logo-square-dark-transparent-bg.png')}">maplibre.org</footer>`;
};

const { default: puppeteer } = await import(process.env.PUPPETEER ?? 'puppeteer-core');
const b = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
});
const p = await b.newPage();
for (const [size, w, h] of [
  ['wide', 960, 540],
  ['standard', 720, 540],
]) {
  for (const theme of ['dark', 'light']) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 2 });
    await p.setContent(page({ w, h, theme }), { waitUntil: 'load', timeout: 60000 });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${ROOT}public/brand/slides/preview-${size}-${theme}.jpg`, type: 'jpeg', quality: 82 });
    console.log('preview', size, theme);
  }
}
await b.close();
