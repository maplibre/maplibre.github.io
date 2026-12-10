// Builds src/content/generated/github-snapshot.json from the recorded GitHub responses in
// tests/fixtures/github: the figures the site shows (stars, forks, open issues, latest releases,
// top contributors), so pages show real numbers at once and when GitHub is slow or rate-limited,
// then switch to live data when it arrives. Refresh: delete the fixtures, run the screen tests, run this.
//   node scripts/github-snapshot.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIR = 'tests/fixtures/github';
const OUT = 'src/content/generated/github-snapshot.json';

/** repos_maplibre_martin_releases_per_page_1.json → repos/maplibre/martin/releases?per_page=1 */
export function pathOf(file) {
  const base = file.replace(/\.json$/, '');
  const [p, q] = base.split(/_(?=per_page_)/);
  const query = q ? `?${q.replace(/^per_page_/, 'per_page=')}` : '';
  return p.split('_').join('/') + query;
}

const repo = (d) => ({
  stargazers_count: d.stargazers_count,
  forks_count: d.forks_count,
  open_issues_count: d.open_issues_count,
  html_url: d.html_url,
});
const release = (d) => ({
  tag_name: d.tag_name,
  name: d.name,
  html_url: d.html_url,
  published_at: d.published_at,
  prerelease: !!d.prerelease,
});
const contributor = (d) => ({ login: d.login, avatar_url: d.avatar_url, html_url: d.html_url, contributions: d.contributions });

// run only when executed (the tests import pathOf)
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const snap = {};
  for (const f of readdirSync(DIR)
    .filter((x) => x.endsWith('.json'))
    .sort()) {
    const key = pathOf(f);
    const d = JSON.parse(readFileSync(path.join(DIR, f), 'utf8'));
    if (/\/contributors/.test(key)) snap[key] = d.map(contributor);
    else if (/\/releases\/latest$/.test(key)) snap[key] = release(d);
    else if (/\/releases/.test(key)) snap[key] = d.map(release);
    else snap[key] = repo(d);
  }
  writeFileSync(OUT, JSON.stringify(snap, null, 1) + '\n');
  console.log(`${Object.keys(snap).length} GitHub responses → ${OUT}`);
}
