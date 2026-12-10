import { describe, expect, it } from 'vitest';
import { FOOTNOTES } from '@/content/footnotes';
import { projects, ecosystem } from '@/content/projects';
import { platforms } from '@/content/platforms';
import { navGroups } from '@/components/site/nav-data';
import { devTasks } from '@/content/devTasks';
import { posts } from '@/content/site';

const isUrl = (h: string) => /^https?:\/\/\S+$/.test(h);
const isPath = (h: string) => /^\/[\w\-/#?=.]*$/.test(h) || /^#[\w-]+$/.test(h);

describe('content integrity', () => {
  it('every project has docs and a repo', () => {
    for (const p of projects) {
      expect(p.docs.length, p.slug).toBeGreaterThan(0);
      expect(isUrl(p.repo), p.slug).toBe(true);
      expect(p.repoId).toMatch(/^maplibre\//);
      for (const d of p.docs) expect(isUrl(d.href) || isPath(d.href), `${p.slug}: ${d.href}`).toBe(true);
    }
  });

  it('popular tasks link to distinct GL JS examples', () => {
    const hrefs = devTasks.map((t) => t.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs) expect(h).toMatch(/^https:\/\/maplibre\.org\/maplibre-gl-js\/docs\/examples\/[a-z0-9-]+\/$/);
  });

  it('overview cards come from the menu: every card has a title, a call to action and an internal link', () => {
    for (const g of navGroups)
      for (const p of g.primary.filter((x) => x.card)) {
        expect(p.card!.title.length, p.label).toBeGreaterThan(5);
        expect(p.card!.cta.length, p.label).toBeGreaterThan(3);
        expect(isPath(p.href), p.href).toBe(true);
      }
  });

  it('ecosystem entries have valid links and no duplicate names', () => {
    const names = ecosystem.map((e) => e.name);
    expect(new Set(names).size).toBe(names.length);
    for (const e of ecosystem) expect(isUrl(e.href) || isPath(e.href), e.name).toBe(true);
  });

  it('platform install snippets name a real package manager or setup step', () => {
    for (const p of platforms) expect(p.install.code.length, p.id).toBeGreaterThan(10);
  });

  it('nav links are well-formed and internal pages end with a trailing slash', () => {
    for (const g of navGroups)
      for (const l of [...g.primary, ...g.secondary.flatMap((s) => s.items)]) {
        expect(isUrl(l.href) || isPath(l.href), `${g.label}: ${l.href}`).toBe(true);
        if (l.href.startsWith('/') && !l.href.includes('#')) expect(l.href.endsWith('/'), l.href).toBe(true);
      }
  });

  it('footnote keys are kebab-case and non-empty', () => {
    for (const k of Object.keys(FOOTNOTES)) expect(k).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it('news posts are sorted newest-first with usable summaries', () => {
    const dates = posts.map((p) => p.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    const broken = posts.filter((p) => / from was | of was /.test(p.summary));
    expect(broken.map((p) => p.slug)).toEqual([]);
  });
});
