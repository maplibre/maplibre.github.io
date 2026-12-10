import { describe, expect, it } from 'vitest';
import { platforms } from '@/content/platforms';
import { picked } from '@/components/sections/EcosystemMore';
import { QUOTES } from '@/components/sections/Switch';
import { kindKey } from '@/components/sections/Community';
import { demos, DEMO_GROUPS, groupOf } from '@/components/demos/gallery/demos';
import { projects } from '@/content/projects';

describe('Every platform', () => {
  it('each platform installs with a command and says what you get', () => {
    for (const p of platforms) {
      expect(p.install.code, p.name).toBeTruthy();
      expect(p.install.result.length, p.name).toBeGreaterThan(20);
    }
  });
  it('shows each platform on a fitting device (Flutter on an Android tablet, Embedded in a car)', () => {
    const device = Object.fromEntries(platforms.map((p) => [p.name, p.device]));
    expect(device['Flutter']).toBe('atablet');
    expect(device['Desktop']).toBe('laptop');
    expect(device['Embedded']).toBe('dashboard');
    expect(device['iOS']).toBe('iphone');
  });
});

describe('Also in the ecosystem', () => {
  it('shows 16 cards, each found in the data, with a known type tag', () => {
    expect(picked).toHaveLength(16);
    const tags = new Set(['Native SDK', 'Web SDK', 'Plugin', 'Navigation', 'Specification', 'Tool', 'Directory']);
    for (const e of picked) {
      expect(tags.has(e.tag), e.name).toBe(true);
      expect(e.href, e.name).toMatch(/^https:\/\//);
      expect(e.description, e.name).toBeTruthy();
    }
  });
  it('includes both specifications, linked to their repositories', () => {
    const specs = picked.filter((e) => e.tag === 'Specification').map((e) => e.href);
    expect(specs).toEqual(expect.arrayContaining(projects.filter((p) => p.slug.endsWith('-spec')).map((p) => p.repo)));
  });
});

describe('Quotes', () => {
  it('every quote is real-looking, attributed and linked to where it was said', () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(5);
    for (const q of QUOTES) {
      expect(q.text.length, q.who).toBeGreaterThan(30);
      expect(q.who, q.text).toMatch(/,/); // "Name, role"
      expect(q.href, q.who).toMatch(/^(https:\/\/|\/about\/news\/)/);
      expect(q.source, q.who).toBeTruthy();
    }
  });
});

describe('What can you build?', () => {
  it('every demo is in exactly one group, and the list follows the groups', () => {
    const grouped = DEMO_GROUPS.flatMap((g) => g.ids);
    expect(new Set(grouped).size).toBe(grouped.length);
    for (const d of demos) expect(grouped, d.id).toContain(d.id);
    // contiguous: once a group ends it never comes back
    const order = demos.map((d) => groupOf(d.id));
    const seen = new Set<string>();
    order.forEach((g, i) => {
      if (i && g !== order[i - 1]) expect(seen.has(g), g).toBe(false);
      seen.add(g);
    });
  });
  it('titles are short, one-line labels', () => {
    for (const d of demos) expect(d.title.length, d.title).toBeLessThanOrEqual(20);
  });
});

describe('News cards', () => {
  it('give each category its colour key', () => {
    expect(kindKey('Newsletter')).toBe('newsletter');
    expect(kindKey('Announcements')).toBe('announcement');
    expect(kindKey('Steering-committee')).toBe('governance');
    expect(kindKey('Maplibre-native')).toBe('project');
    expect(kindKey('Community-post')).toBe('community');
  });
});

describe('Product feature bentos', () => {
  it('every product has 5–9 tiles on the 3 × 3 tile grid, the community in the centre, none repeating a highlight', async () => {
    const { productContent } = await import('@/components/product/content');
    const { tileLayout } = await import('@/content/tileGrid');
    for (const [slug, p] of Object.entries(productContent)) {
      expect(p.bento.length, slug).toBeGreaterThanOrEqual(5);
      expect(p.bento.length, slug).toBeLessThanOrEqual(9);
      // the layout (the page's own, or the one for that count) fills the three rows exactly
      const grid = tileLayout(p.bento.length, p.bentoLayout);
      expect(grid?.boxes, slug).toHaveLength(p.bento.length);
      // the tile in the centre cell (row 2, column 2) is the community one
      const centre = grid!.boxes.findIndex((b) => b.col <= 1 && b.col + b.cols > 1 && b.row <= 1 && b.row + b.rows > 1);
      expect(p.bento[centre].kicker, slug).toBe('Open source');
      const highlightTitles = new Set(p.highlights.map((h) => h.title.toLowerCase()));
      for (const b of p.bento) expect(highlightTitles.has(b.title.toLowerCase()), `${slug}: ${b.title}`).toBe(false);
      expect(new Set(p.bento.map((b) => b.title)).size, slug).toBe(p.bento.length);
    }
  });
});
