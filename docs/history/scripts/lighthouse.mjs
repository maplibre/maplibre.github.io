// Archived from scripts/: not wired into package.json, kept for the record only (paths inside are as they were).
// Lighthouse scores and JavaScript bytes for a few key pages of a built site, served on 127.0.0.1.
// Usage: node scripts/lighthouse.mjs <built-site-dir> <port> <out.json>
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [dir, port = '5320', outFile] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PAGES = ['/', '/products/gl-js/', '/developers/quickstart/', '/design-guidelines/', '/about/news/', '/about/governance/'];
const server = spawn('python3', ['-m', 'http.server', port, '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const out = {};
for (const p of PAGES) {
  const tmp = `/tmp/lh-${p.replace(/\W/g, '_')}.json`;
  try {
    execFileSync(
      'npx',
      [
        '--yes',
        'lighthouse@12',
        `http://127.0.0.1:${port}${p}`,
        '--quiet',
        '--output=json',
        `--output-path=${tmp}`,
        '--only-categories=performance,accessibility,best-practices,seo',
        '--chrome-flags=--headless=new',
        '--preset=desktop',
      ],
      { env: { ...process.env, CHROME_PATH: CHROME }, stdio: 'ignore', timeout: 240000 },
    );
    const r = JSON.parse(readFileSync(tmp, 'utf8'));
    const js = r.audits['resource-summary']?.details?.items?.find((i) => i.resourceType === 'script');
    out[p] = {
      ...Object.fromEntries(Object.entries(r.categories).map(([k, v]) => [k, Math.round(v.score * 100)])),
      lcp: Math.round(r.audits['largest-contentful-paint'].numericValue),
      tbt: Math.round(r.audits['total-blocking-time'].numericValue),
      cls: +r.audits['cumulative-layout-shift'].numericValue.toFixed(3),
      jsKB: js ? Math.round(js.transferSize / 1024) : null,
    };
  } catch (e) {
    out[p] = { error: String(e.message).slice(0, 120) };
  }
  console.log(p, JSON.stringify(out[p]));
}
server.kill();
writeFileSync(outFile, JSON.stringify(out, null, 1));
