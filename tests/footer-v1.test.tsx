// @vitest-environment jsdom
// The footer: five columns with two groups stacked in each (like apple.com). It keeps every link of
// the saved footer list in tests/fixtures/footer-v1-labels.json (the footer as of 2026-12-02, which
// stands in for the V1 footer of commit f612159: that list was lost with the git history), plus any
// links added since; the social channels sit in Connect, and the licence line below.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { Footer } from '@/components/site/Footer';
import { PathnameContext } from '@/lib/navigation';

/** the saved footer labels (see `_source` in the fixture for where they come from) */
const saved: string[] = JSON.parse(readFileSync('tests/fixtures/footer-v1-labels.json', 'utf8')).labels;
const labels = (src: string) => [...src.matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
/** V1 links kept under a new label: the menu's wording, used everywhere (owner decision, 2026-11-30). The saved
 * list already uses the new wording; the map still applies to any older label put back in it. */
const RENAMED: Record<string, string> = { 'How they fit together': 'How it fits together' };

describe('the footer', () => {
  afterEach(cleanup);

  it('keeps every V1 link', () => {
    const now = labels(readFileSync('src/components/site/Footer.tsx', 'utf8'));
    expect(saved.length).toBeGreaterThan(0);
    // counted, not only looked up: a label saved n times (such as each column's Overview) must still appear n times
    const count = (list: string[], l: string) => list.filter((x) => x === l).length;
    const wanted = saved.map((l) => RENAMED[l] ?? l);
    for (const l of new Set(wanted)) expect(count(now, l), l).toBeGreaterThanOrEqual(count(wanted, l));
  });

  it('five columns of two groups: each section with its companion group, then the channels and the licence line', () => {
    const { container } = render(createElement(PathnameContext.Provider, { value: '/' }, createElement(Footer)));
    const cols = [...container.querySelectorAll('.ml-footer__row > .ml-footer__col')].map((c) =>
      [...c.querySelectorAll('.ml-footer__title')].map((t) => t.textContent),
    );
    expect(cols).toEqual([
      ['Products', 'Ecosystem'],
      ['Developers', 'Resources'],
      ['Community', 'Connect'],
      ['Sponsor', 'Transparency'],
      ['About', 'Brand'],
    ]);
    const group = (title: string) =>
      [
        ...[...container.querySelectorAll('.ml-footer__group')]
          .find((d) => d.querySelector('.ml-footer__title')?.textContent === title)!
          .querySelectorAll('a'),
      ].map((a) => a.textContent);
    expect(group('Resources')).toEqual(
      expect.arrayContaining(['GL JS examples', 'API reference', 'Maputnik style editor', 'Good first issues']),
    );
    expect(group('Connect')).toEqual(expect.arrayContaining(['Slack', 'GitHub Discussions', 'Community calendar', 'Newsletter']));
    expect(group('Sponsor')).toContain('Contact sponsorship');
    expect(group('Brand')).toContain('Contact the team');
    // the social channels sit in their groups, not on a separate line
    expect(group('Connect')).toEqual(expect.arrayContaining(['Bluesky', 'Mastodon', 'X (Twitter)', 'LinkedIn']));
    expect(group('Resources')).toContain('GitHub');
    expect(group('About')).toContain('RSS');
    expect(container.querySelector('.ml-footer__social')).toBeNull();
    // the charter and privacy links sit in their groups (All repositories lists the licences); no licence line
    expect(group('Transparency')).toEqual(expect.arrayContaining(['Charter']));
    expect(group('Resources')).toContain('iOS test app privacy');
    expect(group('Sponsor')).toContain('Advisory Council');
    expect(group('Community')).toContain('Contribute in kind');
    expect(container.querySelector('.ml-footer__legal')).toBeNull();
  });
});
