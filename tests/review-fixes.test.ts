// Site-wide rules settled in review, read from content and source: product names (the roadmap
// included), the Quickstart's name in visible copy, footer links, no breadcrumbs, the About bar, one
// design-guidelines page per part, and the next steering committee meeting date.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { roadmap } from '@/content/site';
import { GROUPS, partHref, sectionHref } from '@/content/designGuidelines';
import { nextMeeting } from '@/components/community/NextMeeting';

const read = (p: string) => readFileSync(p, 'utf8');

describe('site review fixes', () => {
  it('names the products the same way everywhere, roadmap included', () => {
    const names = roadmap.projects.map((p) => p.name);
    expect(names).toContain('MapLibre Tile Specification');
    expect(names).toContain('Martin');
    expect(names).not.toContain('Martin Tile Server');
    expect(names).not.toContain('MapLibre Tile Format');
  });

  it('calls the starter tool the Quickstart, not the Studio, in visible copy', () => {
    for (const f of ['src/views/developers/Page.tsx', 'src/views/products/Page.tsx', 'src/components/site/nav-data.ts']) {
      expect(read(f)).not.toMatch(/the Studio/);
    }
  });

  it('lists every footer link once', () => {
    const footer = read('src/components/site/Footer.tsx');
    const hrefs = [...footer.matchAll(/href: ([^ }]+)/g)].map((m) => m[1]);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('no page shows breadcrumbs (the section bar says where you are)', () => {
    for (const f of [
      'src/views/developers/documentation/Page.tsx',
      'src/views/community/contribute/Page.tsx',
      'src/views/about/governance/Page.tsx',
      'src/views/about/roadmap/[project]/Page.tsx',
      'src/views/about/reports/Page.tsx',
      'src/views/about/jobs/Page.tsx',
    ]) {
      expect(read(f), f).not.toContain('crumbs=');
    }
  });

  it('shows Reports and Jobs in the About bar', () => {
    const nav = read('src/content/sections.ts');
    expect(nav).toContain('/about/reports/');
    expect(nav).toContain('/about/jobs/');
  });

  it('splits the design guidelines into one page per part, Foundations first', () => {
    expect(GROUPS[0].slug).toBe('');
    expect(partHref('')).toBe('/design-guidelines/');
    expect(partHref('maps')).toBe('/design-guidelines/maps/');
    expect(sectionHref('colour')).toBe('/design-guidelines/#colour');
    expect(sectionHref('map-controls')).toBe('/design-guidelines/maps/#map-controls');
    expect(new Set(GROUPS.map((g) => g.slug)).size).toBe(GROUPS.length);
  });

  it('works out the next steering committee meeting (second Wednesday)', () => {
    expect(
      nextMeeting(new Date(Date.UTC(2026, 10, 1)))
        .toISOString()
        .slice(0, 10),
    ).toBe('2026-11-11');
    // The day after this month's meeting, the next one is next month
    expect(
      nextMeeting(new Date(Date.UTC(2026, 10, 12)))
        .toISOString()
        .slice(0, 10),
    ).toBe('2026-12-09');
  });
});
