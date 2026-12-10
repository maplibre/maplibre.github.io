// Compares two baseline.mjs captures page by page and lists every difference.
// Usage: node scripts/compare-baseline.mjs docs/history/migration/baseline/pages-before.json docs/history/migration/baseline/pages-after.json [--only-built]
import { readFileSync } from 'node:fs';

const [beforeFile, afterFile, flag] = process.argv.slice(2);
const before = JSON.parse(readFileSync(beforeFile, 'utf8'));
const after = JSON.parse(readFileSync(afterFile, 'utf8'));
const onlyBuilt = flag === '--only-built';
const FIELDS = ['status', 'lang', 'title', 'refresh', 'headings', 'text', 'hrefs', 'srcs', 'ids', 'themes'];
const issues = [];
const routes = onlyBuilt ? Object.keys(after.pages) : Object.keys(before.pages);
for (const r of routes) {
  const a = before.pages[r],
    b = after.pages[r];
  if (!a) {
    issues.push([r, 'new page (not in the baseline)']);
    continue;
  }
  if (!b) {
    issues.push([r, 'missing in the new build']);
    continue;
  }
  for (const f of FIELDS) {
    const x = JSON.stringify(a[f]),
      y = JSON.stringify(b[f]);
    if (x === y) continue;
    if (Array.isArray(a[f])) {
      const sa = new Set(a[f].map(String)),
        sb = new Set(b[f].map(String));
      const gone = [...sa].filter((v) => !sb.has(v)),
        added = [...sb].filter((v) => !sa.has(v));
      issues.push([
        r,
        `${f}: ${gone.length ? '−' + gone.slice(0, 4).join(' | ') : ''} ${added.length ? '+' + added.slice(0, 4).join(' | ') : ''}${!gone.length && !added.length ? 'same items, different order' : ''}`,
      ]);
    } else if (f === 'text') {
      let i = 0;
      while (i < x.length && x[i] === y[i]) i++;
      issues.push([
        r,
        `text differs at ${i}: «…${x.slice(Math.max(0, i - 40), i + 60)}» vs «…${y.slice(Math.max(0, i - 40), i + 60)}»`,
      ]);
    } else issues.push([r, `${f}: ${x} → ${y}`]);
  }
  for (const k of new Set([...Object.keys(a.metas ?? {}), ...Object.keys(b.metas ?? {})])) {
    const x = a.metas?.[k],
      y = b.metas?.[k];
    if (x !== y) issues.push([r, `meta ${k}: ${JSON.stringify(x)} → ${JSON.stringify(y)}`]);
  }
  const la = new Set(a.links ?? []),
    lb = new Set(b.links ?? []);
  for (const l of la) if (!lb.has(l)) issues.push([r, `link missing: ${l}`]);
  for (const l of lb) if (!la.has(l)) issues.push([r, `link added: ${l}`]);
  const ea = new Set(a.errors ?? []);
  for (const e of b.errors ?? []) if (!ea.has(e)) issues.push([r, `new console error: ${e}`]);
}
for (const f of Object.keys(before.files)) {
  const a = before.files[f],
    b = after.files[f];
  if (!b) {
    if (!onlyBuilt) issues.push([f, 'file missing in the new build']);
    continue;
  }
  if (a.status !== b.status || a.png !== b.png) issues.push([f, `file: ${JSON.stringify(a)} → ${JSON.stringify(b)}`]);
}
const byKind = {};
for (const [, m] of issues) {
  const k = m.split(':')[0].replace(/ (missing|added)$/, '');
  byKind[k] = (byKind[k] ?? 0) + 1;
}
console.log(`${routes.length} pages compared, ${issues.length} differences`, JSON.stringify(byKind));
for (const [r, m] of issues.slice(0, Number(process.env.SHOW ?? 60))) console.log(' ', r, '—', m);
process.exitCode = issues.length ? 1 : 0;
