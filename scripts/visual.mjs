// Visual test: full-page screenshots of one page per template, at 1440 and 390 px, of the built
// site (dist/) against the reference build (default: the pre-migration site in ../backups/baseline-out;
// set VISUAL_BASELINE to another folder or URL). Fails if any page differs. See compare-pages.mjs.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const reference = process.env.VISUAL_BASELINE ?? '../backups/baseline-out';
const target = process.argv[2] ?? 'dist';
const routes = Object.keys(JSON.parse(readFileSync('docs/history/migration/baseline/pages-before.json', 'utf8')).pages);
// one page per template, as in screens.mjs
const seen = new Set();
const templates = routes.filter((r) => {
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
templates.push('/404.html');
const r = spawnSync('node', ['scripts/compare-pages.mjs', reference, target, ...templates, '--assert'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
