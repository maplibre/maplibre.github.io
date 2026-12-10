// Recorded GitHub data for browser checks (scripts/lib/github-fixtures.mjs: live GitHub data rate-limits
// after many runs and shortens pages): fixture names are stable, and the screen tests answer api.github.com from them.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('GitHub fixtures for checks', () => {
  it('maps an API URL to one stable file name, and the screen tests use it', async () => {
    const { fixtureFile } = await import('../scripts/lib/github-fixtures.mjs');
    expect(path.basename(fixtureFile('https://api.github.com/repos/maplibre/martin/releases?per_page=1'))).toBe(
      'repos_maplibre_martin_releases_per_page_1.json',
    );
    expect(path.basename(fixtureFile('https://api.github.com/repos/maplibre/maplibre-gl-js'))).toBe(
      'repos_maplibre_maplibre-gl-js.json',
    );
    expect(readFileSync('scripts/test-screens.mjs', 'utf8')).toMatch(
      /if \(!process\.env\.ML_LIVE_GITHUB && \(await answerGitHub\(req\)\)\) return;/,
    );
  });

  it('the site shows recorded GitHub figures at once, never a dash while loading or offline', async () => {
    const { pathOf } = await import('../scripts/github-snapshot.mjs');
    expect(pathOf('repos_maplibre_martin_releases_per_page_1.json')).toBe('repos/maplibre/martin/releases?per_page=1');
    expect(pathOf('repos_maplibre_maplibre-gl-js.json')).toBe('repos/maplibre/maplibre-gl-js');
    const snap = JSON.parse(readFileSync('src/content/generated/github-snapshot.json', 'utf8'));
    expect(snap['repos/maplibre/maplibre-gl-js'].stargazers_count).toBeGreaterThan(1000);
    expect(readFileSync('src/lib/hooks.ts', 'utf8')).toMatch(/useState<T \| null>\(snap\)/);
  });
});
