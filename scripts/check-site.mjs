#!/usr/bin/env node
/**
 * Validates the static export in ./dist without a server:
 *  - every internal link resolves to a page (and #anchor to an id on that page)
 *  - every local image/script/document referenced exists
 *  - every page has exactly one <h1> (redirect stubs instead must point at a real page)
 * Usage: npm run build && node scripts/check-site.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const OUT = process.argv[2] || 'dist';
if (!existsSync(OUT)) {
  console.error('No ./dist folder. Run `npm run build` first.');
  process.exit(1);
}

const pages = new Map(); // route -> html
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f === 'index.html')
      pages.set('/' + relative(OUT, dir).split('\\').join('/') + (dir === OUT ? '' : '/'), readFileSync(p, 'utf8'));
  }
})(OUT);
pages.set('/', readFileSync(join(OUT, 'index.html'), 'utf8'));

const ids = new Map([...pages].map(([r, h]) => [r, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const problems = [];
const decode = (u) => decodeURIComponent(u.replace(/&amp;/g, '&'));

for (const [route, html] of pages) {
  const refresh = html.match(/<meta http-equiv="refresh" content="0;url=([^"]+)"/);
  if (refresh) {
    if (!pages.has(refresh[1])) problems.push(`${route}: redirects to missing page ${refresh[1]}`);
    continue;
  }
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (route !== '/404/' && h1 !== 1) problems.push(`${route}: expected 1 <h1>, found ${h1}`);
  for (const [, , raw] of html.matchAll(/\s(href|src)="([^"]+)"/g)) {
    if (!raw.startsWith('/') || raw.startsWith('//')) continue;
    const url = decode(raw);
    const [path, hash] = url.split('#');
    const clean = path.split('?')[0];
    if (/\.[a-z0-9]{2,5}$/i.test(clean)) {
      if (!existsSync(join(OUT, clean))) problems.push(`${route}: missing asset ${clean}`);
      continue;
    }
    // Generated files without an extension (/opengraph-image is written as a plain file) are assets too
    const file = join(OUT, clean);
    if (!clean.endsWith('/') && existsSync(file) && statSync(file).isFile()) continue;
    const target = clean.endsWith('/') ? clean : clean + '/';
    if (!pages.has(target)) problems.push(`${route}: broken link ${raw}`);
    // Hashes like #8.49/46.7/23.6 are MapLibre map positions, not element ids.
    else if (hash && !/^[\d./-]+$/.test(hash) && !ids.get(target)?.has(hash)) problems.push(`${route}: missing anchor ${raw}`);
  }
}

const unique = [...new Set(problems)];
console.log(`Checked ${pages.size} pages.`);
if (unique.length) {
  console.error(unique.slice(0, 50).join('\n'));
  console.error(`\n${unique.length} problem(s) found.`);
  process.exit(1);
}
console.log('No broken links, anchors or assets.');
