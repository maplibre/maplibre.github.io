// Recorded GitHub API responses for browser checks (chosen over live data so repeated runs don't flap).
//
// Pages load release notes, stars, contributors and avatars live from api.github.com. After many test
// runs GitHub rate-limits an unauthenticated browser (403), those rows come back empty and pages get
// shorter, which looks like a layout change. Checks serve recorded responses instead: the first time a
// request is seen it is fetched live and saved under tests/fixtures/github/; after that the saved copy is
// served. Delete a file (or the folder) to refresh it. The live site is not affected.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('tests/fixtures/github');

/** The fixture file for an api.github.com URL, e.g. repos/maplibre/maplibre-gl-js/releases?per_page=1. */
export function fixtureFile(url) {
  const u = new URL(url);
  const key = (u.pathname.replace(/^\//, '') + (u.search ? u.search.replace(/[?&=]/g, '_') : '')).replace(
    /[^a-zA-Z0-9._-]+/g,
    '_',
  );
  return path.join(DIR, `${key}.json`);
}

/**
 * Answers an intercepted puppeteer request to api.github.com from a recording (recording it first if
 * needed). Returns true when it answered; false for any other request (the caller continues it).
 */
export async function answerGitHub(req) {
  const url = req.url();
  if (!url.startsWith('https://api.github.com/')) return false;
  const file = fixtureFile(url);
  const cors = { 'access-control-allow-origin': '*' };
  if (existsSync(file)) {
    await req.respond({ status: 200, contentType: 'application/json', headers: cors, body: readFileSync(file, 'utf8') });
    return true;
  }
  try {
    const res = await fetch(url, { headers: { accept: 'application/vnd.github+json' } });
    const body = await res.text();
    if (res.ok) {
      mkdirSync(DIR, { recursive: true });
      writeFileSync(file, body);
    }
    await req.respond({ status: res.status, contentType: 'application/json', headers: cors, body });
  } catch {
    await req.respond({ status: 503, contentType: 'application/json', headers: cors, body: '{}' });
  }
  return true;
}
