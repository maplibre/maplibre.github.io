// Section backgrounds follow the site before the migration (backups/baseline-out, measured section by
// section at 1440 px), as changed since in review: White, Paper or dark (--ml-dark) per section.
// The one deliberate change: About's "Who we are" section is white (asked for in review).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');

describe('section backgrounds as before the migration', () => {
  // Changed for rhythm in the colour review (at most three light or two dark sections in a row):
  // "Also in the ecosystem" is white (it made four dark in a row), "Built in the open" dark (four light).
  // Colour refresh: at most two dark sections per page, the hero and the closing call to action (they set
  // the tone of the header and the footer); mid-page sections are White or Paper, never the same more than
  // twice in a row (`npm run check:ratio` enforces the rhythm).
  it('home: "Also in the ecosystem" and "Built in the open" Paper; the product story a dark showcase', () => {
    expect(read('src/components/sections/EcosystemMore.tsx')).toMatch(
      /className="ml-section ml-ecomore" data-theme="paper" data-nav-theme="light"/,
    );
    expect(read('src/components/sections/Community.tsx')).toMatch(/id="community"\s+className="ml-section"\s+data-theme="paper"/);
    expect(read('src/components/sections/EcosystemStory.tsx')).toMatch(
      /className="ml-estory"\s*data-scene\s*data-theme="dark"\s*data-nav-theme="dark"\s*data-showcase/,
    );
  });
  it('product pages: Highlights on Paper (the page default), the feature tiles on Paper', () => {
    expect(read('src/components/product/Highlights.tsx')).toMatch(/className="ml-phigh" data-nav-theme="light"/);
    expect(read('src/components/product/ProductTileGrid.tsx')).toMatch(
      /className="ml-section ml-pbento ml-fill-stack"\s*data-theme="paper"/,
    );
  });
  it('About: News Paper, "Who we are" and Transparency White; the stories and demos dark, funding White', () => {
    const about = read('src/views/about/Page.tsx');
    expect(about).toMatch(/<LatestNews latest=\{latestPosts\(8\)\} theme="paper" \/>/);
    expect(about).toMatch(/<Section id="who" width="wide"[^>]*>/);
    expect(about).toMatch(/<Section id="transparency" width="wide">/);
    expect(read('src/components/product/StickyStory.tsx')).toMatch(
      /className="ml-pstory" data-scene data-theme=\{tone\} data-nav-theme=\{tone\} data-showcase/,
    );
    // the Style Spec and Martin demos are dark, the Native platforms Paper
    expect(
      [...read('src/components/demos/ProjectDemo.tsx').matchAll(/ml-pdemo-sec ml-fill-stack" data-theme="(\w+)"/g)].map(
        (m) => m[1],
      ),
    ).toEqual(['dark', 'paper', 'dark']);
    expect(read('src/components/sections/Sponsorship.tsx')).toMatch(
      /id="funding"\s+className="ml-section ml-sponsor"\s+data-theme="light"/,
    );
    expect(read('src/views/developers/Page.tsx')).toMatch(/<Section id="platforms" theme="paper">/);
  });
  it('News, Roadmap, Reports, Jobs and Brand assets open with a white hero and a white section bar', () => {
    for (const f of ['about/news', 'about/roadmap', 'about/reports', 'brand-assets'])
      expect(read(`src/views/${f}/Page.tsx`), f).toMatch(/<PageHero\s+theme="light"/);
    for (const f of ['about/news', 'about/roadmap', 'about/reports', 'about/jobs'])
      expect(read(`src/views/${f}/Page.tsx`), f).toMatch(/<SectionBar section="about" tone="light" \/>/);
    expect(read('src/components/content/ContentPage.tsx')).toMatch(/theme="light"/);
  });

  it('showcases: no halo on the hero globe; the gallery is a Paper section', () => {
    expect(read('src/components/sections/Hero.tsx')).not.toMatch(/ml-hero__halo/);
    expect(read('src/components/demos/gallery/GallerySection.tsx')).toMatch(
      /className="ml-section ml-gallery-sec ml-fill-stack"\s*data-theme="paper"/,
    );
  });
});
