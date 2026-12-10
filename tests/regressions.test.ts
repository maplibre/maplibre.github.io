import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * One test for every bug found after the Astro migration, so none can come back. Each says what
 * broke and where. The checks that need a browser (hydration, menu colours, fonts, Explode, maps,
 * screenshots) are in scripts/check-browser.mjs and scripts/visual.mjs: `npm run check:dev` (which
 * runs `scripts/check-browser.mjs dev`) and `npm run test:visual`.
 */
const read = (p: string) => readFileSync(p, 'utf8');
const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : /\.(tsx?|astro)$/.test(f) ? [p] : [];
  });

describe('regressions after the migration', () => {
  it('no browser code reads process.env (it is undefined in the browser in dev: "process is not defined")', () => {
    const offenders = sources('src').filter((f) => /\bprocess\.env\b/.test(read(f)));
    expect(offenders).toEqual([]);
  });

  it('the layout installs the React Fast Refresh preamble in dev (without it no island hydrates: no maps, no menu colours, no Explode)', () => {
    const layout = read('src/layouts/BaseLayout.astro');
    expect(layout).toMatch(/import\.meta\.env\.DEV/);
    expect(layout).toContain("import RefreshRuntime from '/@react-refresh'");
    expect(layout).toContain('__vite_plugin_react_preamble_installed__ = true');
    // and before the hydrator, which runs at the end of <body>
    expect(layout.indexOf('@react-refresh')).toBeLessThan(layout.indexOf("import '@/lib/islands/client.tsx'"));
  });

  it('the fonts are the self-hosted next/font files, loaded before every other stylesheet', () => {
    const css = read('src/styles/fonts.css');
    for (const [family, weights] of [
      ['Inter', ['400', '500', '600']],
      ['JetBrains Mono', ['400']],
      ['Alata', ['400']],
    ] as const) {
      for (const w of weights)
        expect(css, `${family} ${w}`).toMatch(new RegExp(`font-family:${family};font-style:normal;font-weight:${w};`));
    }
    expect(css).toMatch(/--ml-face-inter:"Inter","Inter Fallback"/);
    expect(css).toMatch(/--ml-face-alata:"Alata","Alata Fallback"/);
    const layout = read('src/layouts/BaseLayout.astro');
    const imports = [...layout.matchAll(/^import '(@\/styles\/[^']+)';$/gm)].map((m) => m[1]);
    expect(imports[0]).toBe('@/styles/fonts.css');
    for (const f of readdirSync('public/fonts')) expect(css, f).toContain(`/fonts/${f}`);
  });

  it('every island module the hydrator can load is a client module (the registry covers Nav, the maps and the exploded view)', () => {
    const plugin = read('src/lib/islands/plugin.ts');
    expect(plugin).toMatch(/use client/);
    for (const f of [
      'src/components/site/Nav.tsx',
      'src/components/site/FooterTheme.tsx',
      'src/components/exploded/ExplodedSection.tsx',
      'src/components/maps/LiveMap.tsx',
      'src/components/sections/Hero.tsx',
    ]) {
      expect(read(f).trimStart().startsWith("'use client'"), f).toBe(true);
    }
  });

  it('dev pre-bundles every library the islands load (else Vite answers "504 Outdated Optimize Dep" and open pages break)', () => {
    const config = read('astro.config.ts');
    const include = config.slice(config.indexOf('optimizeDeps'), config.indexOf('],', config.indexOf('optimizeDeps')));
    const imported = new Set<string>();
    for (const f of sources('src'))
      for (const m of read(f).matchAll(/^import [^;]*? from '((?:@[a-z0-9-]+\/)?[a-z][^'.][^']*)';$/gm))
        if (
          !/^(react-dom\/server|node:|astro|virtual:|@vercel\/og|postcss)/.test(m[1]) &&
          read(f).trimStart().startsWith("'use client'")
        )
          imported.add(m[1]);
    for (const dep of imported) expect(include, dep).toContain(`'${dep}'`);
  });

  it("the dev server serves extensionless endpoints such as /opengraph-image (trailingSlash 'always' made them 404 in dev)", () => {
    expect(read('astro.config.ts')).toMatch(/trailingSlash: 'ignore'/);
    expect(read('astro.config.ts')).toMatch(/build: \{ format: 'directory'/);
  });

  it('DOM lookups in scripts see through island wrappers (home page snapping missed island sections: Explode scrolled off screen, products did not stay)', () => {
    const offenders: string[] = [];
    for (const f of sources('src')) {
      if (f.endsWith('islands/dom.ts')) continue;
      const code = read(f);
      // a selector with a child combinator, handed to the DOM or to a component, must go through islandSelector()
      for (const m of code.matchAll(
        /(?:querySelector(?:All)?|closest|matches)\(\s*(['"`])([^'"`]*>[^'"`]*)\1|selector="([^"]*>[^"]*)"/g,
      )) {
        const sel = m[2] ?? m[3];
        if (sel && !/=>/.test(sel)) {
          const usesHelper = m[3]
            ? /islandSelector\(selector\)/.test(read('src/components/site/SectionSnap.tsx'))
            : /islandSelector\(/.test(code);
          if (!usesHelper) offenders.push(`${f}: ${sel}`);
        }
      }
      // walking to <main>'s last child by hand stops at an island wrapper
      if (/document\.querySelector\('main'\)\??\.lastElementChild/.test(code)) offenders.push(`${f}: main.lastElementChild`);
    }
    expect(offenders).toEqual([]);
  });

  it('islands below the fold hydrate on approach, not all at load (memory and map start-up)', () => {
    const client = read('src/lib/islands/client.tsx');
    expect(client).toMatch(/new IntersectionObserver/);
    expect(client).toMatch(/focusin/);
    expect(client).not.toMatch(/for \(const el of document\.querySelectorAll<HTMLElement>\('ml-island'\)\) \{\n  void hydrate/);
  });

  it('the dev server warms up the island modules (the first map took 3 s on a fresh server)', () => {
    expect(read('astro.config.ts')).toMatch(/warmup: \{ clientFiles:/);
  });

  it('the build fails on any warning (the dev warm-up once pulled node:fs and node:crypto into the browser graph)', () => {
    expect(JSON.parse(read('package.json')).scripts.build).toBe('node scripts/build.mjs');
    expect(read('scripts/build.mjs')).toMatch(/\\\[WARN\\\]/);
    const warmup = read('astro.config.ts').match(/clientFiles: \[([^\]]*)\]/)?.[1] ?? '';
    expect(warmup).not.toMatch(/src\/lib\/\*\*/);
  });

  it('a rebuild never empties dist/ under a running `npm start` (the brand-assets preview image broke mid-build)', () => {
    const build = read('scripts/build.mjs');
    expect(build).toMatch(/'--outDir', NEXT/);
    expect(build).toMatch(/renameSync\(NEXT, OUT\)/);
    expect(read('.gitignore')).toMatch(/^\.dist-next$/m);
  });

  it('the build writes dist/, the folder the official maplibre.org deploy publishes (publish_dir: ./dist)', () => {
    expect(read('astro.config.ts')).toMatch(/^  outDir: '\.\/dist',$/m);
    const build = read('scripts/build.mjs');
    expect(build).toMatch(/^const OUT = 'dist';$/m);
    expect(build).toMatch(/^const NEXT = '\.dist-next';$/m);
    expect(build).toMatch(/^const OLD = '\.dist-old';$/m);
    const scripts: Record<string, string> = JSON.parse(read('package.json')).scripts;
    expect(scripts.start).toBe('npx serve@14 dist -c ../serve.json -l tcp://127.0.0.1:3000');
    // no script hands a check the old folder
    for (const [name, cmd] of Object.entries(scripts)) expect(cmd, name).not.toMatch(/(^|\s)(\.\/)?out(\/|\s|$)/);
    for (const name of [
      'check:browser',
      'check:menus',
      'check:contrast',
      'test:screens',
      'check:ratio',
      'check:bars',
      'test:smoke',
    ])
      expect(scripts[name], name).toMatch(/\.mjs dist( |$)/);
    // each check's default folder, when run with no argument
    for (const f of [
      'check-site',
      'check-browser',
      'check-menus',
      'check-contrast',
      'check-bars',
      'bg-ratio',
      'test-screens',
      'visual',
    ])
      expect(read(`scripts/${f}.mjs`), f).not.toMatch(/'out'/);
    expect(read('tests/routes/routes.test.ts')).not.toMatch(/`out\$\{|'out[/']/);
    expect(read('.gitignore')).toMatch(/^dist$/m);
    expect(read('.gitignore')).toMatch(/^\.dist-old\*$/m);
    expect(read('.prettierignore')).toMatch(/^dist$/m);
  });

  it('the official pull-request check `npm run format-check` exists and is the same as `format:check`', () => {
    const scripts: Record<string, string> = JSON.parse(read('package.json')).scripts;
    expect(scripts['format-check']).toBe('prettier --check .');
    expect(scripts['format:check']).toBe(scripts['format-check']);
  });

  it('the section bars have no "Get started" button', () => {
    const offenders = sources('src').filter((f) => /ml-pbar__cta|cta=\{\{/.test(read(f)));
    expect(offenders).toEqual([]);
  });

  it("the burger menu is one solid dark sheet; the home hero's see-through bar never applies while it is open", () => {
    expect(read('src/components/site/Nav.tsx')).not.toMatch(/mobile \? 'dark'/);
    const css = read('src/styles/site.css');
    const mnav = css.match(/\n\.ml-mnav \{[^}]*\}/)?.[0] ?? '';
    expect(mnav).toMatch(/background: var\(--ml-dark\);/);
    expect(mnav).toMatch(/color: var\(--ml-gray-50\);/);
    expect(css).toMatch(/\.ml-nav:not\(\[data-scrolled='true'\]\):not\(\[data-open='true'\]\):not\(\[data-mobile-open\]\)/);
    // the bar's frost is drawn by a pseudo-element: a filter on the bar itself would squash the
    // fixed menu inside it to the bar's height
    expect(css).toMatch(/\.ml-nav\[data-mobile-open\]::before \{/);
    expect(css.match(/\.ml-nav\[data-mobile-open\] \{[^}]*\}/)?.[0] ?? '').not.toMatch(/backdrop-filter: (?!none)/);
  });

  it('the burger menu has no Sponsor button at the bottom; the bar keeps its Sponsor button at every width', () => {
    expect(read('src/components/site/Nav.tsx')).not.toMatch(/ml-mnav__actions|Sponsor MapLibre/);
    expect(read('src/styles/site.css')).not.toMatch(/\.ml-nav__sponsor \{\s*display: none/);
  });

  it('the home products story is one screen on phones too (it was five screens of dead scrolling)', () => {
    expect(read('src/styles/home.css')).not.toMatch(/\.ml-estory \{\s*height: calc\(var\(--steps/);
    expect(read('scripts/check-browser.mjs')).toMatch(/products story in one gesture/);
  });

  it('product cards: a 5–6 word blurb, the same height, and "Learn more" on hover', () => {
    const projects = read('src/content/projects.ts');
    const blurbs = [...projects.matchAll(/blurb: '([^']+)'/g)].map((m) => m[1]);
    expect(blurbs).toHaveLength(5);
    for (const b of blurbs) expect(b.split(/\s+/).length, b).toBeGreaterThanOrEqual(5);
    for (const b of blurbs) expect(b.split(/\s+/).length, b).toBeLessThanOrEqual(6);
    const page = read('src/views/products/[slug]/Page.tsx');
    expect(page).toMatch(/ml-pother__more-label">Learn more/);
    const css = read('src/styles/product.css');
    expect(css).toMatch(/\.ml-pother:hover \.ml-pother__more-label/);
    expect(css).toMatch(/@media \(hover: none\) \{\s*\.ml-pother__more-label/);
  });

  it('GPU logos stay in one row and scale with the card', () => {
    const css = read('src/styles/product.css');
    expect(css.match(/\.ml-art-logos \{[^}]*\}/)?.[0]).toMatch(/flex-wrap: nowrap/);
    expect(read('src/components/product/Art.tsx')).toMatch(/\['--h' as string\]/);
  });

  it('the GL JS and Native stories end with a route step (directions plugin, navigation SDK), a lap of the Monaco circuit', () => {
    const gl = read('src/components/product/content/gl-js.tsx');
    expect(gl).toMatch(/kicker: 'Directions plugin'/);
    expect(gl).toMatch(
      /route=\{\{ step: 4, kind: 'directions', coords: MONACO_CIRCUIT, streets: MONACO_STREETS, loop: true \}\}/,
    );
    const native = read('src/components/product/content/native.tsx');
    expect(native).toMatch(/kicker: 'Navigation SDK'/);
    expect(native).toMatch(
      /route=\{\{ step: 4, kind: 'navigation', coords: MONACO_CIRCUIT, streets: MONACO_STREETS, loop: true \}\}/,
    );
    // one camera stop per step
    for (const src of [gl, native]) {
      const steps = (src.match(/^ {4}\{\n {6}kicker:/gm) ?? []).length;
      const stopsBlock = src.slice(src.indexOf('stops={['), src.indexOf(']}', src.indexOf('stops={[')));
      expect((stopsBlock.match(/center:/g) ?? []).length).toBeGreaterThanOrEqual(5);
      expect(steps).toBeGreaterThanOrEqual(5);
    }
  });

  it('story maps never catch touches or the wheel (scrolling through the story on a phone)', () => {
    expect(read('src/styles/product.css')).toMatch(
      /\.ml-pstory__visual \.maplibregl-canvas[^{]*\{\s*pointer-events: none;\s*touch-action: pan-y;/,
    );
  });

  it('the platform preview draws the route and the location puck', () => {
    const plat = read('src/components/sections/Platforms.tsx');
    expect(plat).toMatch(/addSource\('plat-route'/);
    expect(plat).toMatch(/className = 'ml-plat__puck'/);
    expect(read('src/content/munich-route.ts')).toMatch(/MUNICH_PUCK_INDEX = \d+/);
  });

  it("the Martin page shows Martin's own live demo (martin.maplibre.org)", () => {
    const martin = read('src/components/product/content/martin.tsx');
    expect(martin).toMatch(/<MartinDemoMap \/>/);
    expect(read('src/components/demos/martinTrips.ts')).toMatch(/https:\/\/martin\.maplibre\.org\/tiles\/get_trips/);
  });

  it('product feature grids: one shared tile, a picture on every tile, one short line each', () => {
    for (const slug of ['gl-js', 'native', 'style-spec', 'tile-spec', 'martin']) {
      const src = read(`src/components/product/content/${slug}.tsx`);
      const bento = src.slice(src.indexOf('  bento: ['));
      const cards = bento.split(/\n {4}\{\n/).slice(1);
      expect(cards.length, slug).toBeGreaterThanOrEqual(5);
      for (const card of cards) {
        expect(card, `${slug}: a tile without a picture`).toMatch(/\n {6}art: /);
        expect(card, `${slug}: tiles share one surface (ProductTileGrid)`).not.toMatch(/\n {6}tone: /);
        const body = /body: '([^']+)'/.exec(card)?.[1] ?? '';
        expect(body.split(/\s+/).length, `${slug}: "${body}"`).toBeLessThanOrEqual(8);
      }
    }
    expect(read('src/components/product/ProductTileGrid.tsx')).not.toMatch(/ml-pbento__card--\$\{/);
  });

  it("the Martin page has a playable demo section (Martin's taxi-trips demo)", async () => {
    expect(read('src/components/demos/ProjectDemo.tsx')).toMatch(/slug === 'martin'[\s\S]*<MartinDemo \/>/);
    // the demo has its own section; the feature grid doesn't repeat it
    const martin = read('src/components/product/content/martin.tsx');
    expect(martin.slice(martin.indexOf('  bento: ['))).not.toMatch(/MartinDemoMap|kicker: 'Live demo'/);
    const { tripsTileJSON, TRIPS_MEASURES } = await import('../src/components/demos/martinTrips');
    // the query the live demo sends: month.day.2017 dates and the hour
    expect(tripsTileJSON({ from: '2017-01-01', to: '2017-05-04', hour: 9 })).toBe(
      'https://martin.maplibre.org/tiles/get_trips?date_from=1.1.2017&date_to=5.4.2017&hour=9',
    );
    expect(TRIPS_MEASURES.map((m) => m.id)).toEqual(['trips', 'trips_price', 'trips_duration']);
  });

  it("an open mega panel and the bar above it share one colour, the section's at 94 %", () => {
    const css = read('src/styles/site.css');
    const first = css.match(/\.ml-nav\[data-open='true'\] \{([^}]*)\}/)?.[1] ?? '';
    expect(first).toMatch(/background: color-mix\(in srgb, var\(--ml-bg\) 94%, transparent\);/);
    expect(read('scripts/check-menus.mjs')).toMatch(/the open panel .* differ in colour/);
  });

  // The share by height is measured in a browser by scripts/bg-ratio.mjs (brand: about 60 % white, 28 % dark)
  it('pages alternate brand dark and light sections (all-dark lost the rhythm and broke the logo wall)', async () => {
    const { renderToString } = await import('react-dom/server');
    const { createElement } = await import('react');
    const { PageRoot } = await import('@/views/RootBody');
    const themes = async (route: string, view: string) => {
      const mod = await import(`@/views/${view}`);
      const html = renderToString(createElement(PageRoot, { pathname: route, view: mod.default, props: {} }));
      const main = html.slice(html.indexOf('<main'));
      return [...main.matchAll(/<section\b[^>]*>/g)].map((m) => /data-theme="([a-z]+)"/.exec(m[0])?.[1] ?? 'light');
    };
    for (const [route, view] of [
      ['/', 'Page'],
      ['/products/', 'products/Page'],
      ['/developers/', 'developers/Page'],
      ['/about/', 'about/Page'],
      ['/community/', 'community/Page'],
      ['/sponsors/', 'sponsors/Page'],
    ]) {
      const t = await themes(route, view);
      expect(t.filter((x) => x === 'dark').length, `${route}: dark sections`).toBeGreaterThanOrEqual(1);
      expect(t.filter((x) => x !== 'dark').length, `${route}: white or paper sections`).toBeGreaterThanOrEqual(1);
    }
    // the logo wall and the sponsors stay light; the dark band is opt-in per section
    expect(read('src/components/sections/TrustedBy.tsx')).toMatch(/className="ml-trusted" data-theme="paper"/);
    expect(read('src/components/sections/SponsorBand.tsx')).toMatch(/data-theme="paper"/);
    const tokens = read('src/styles/tokens.css');
    expect(tokens).toMatch(/\[data-theme='paper'\] \{\s*--ml-bg: var\(--ml-gray-50\);/);
    // content pages open with a compact hero, white as before the migration
    expect(read('src/components/content/ContentPage.tsx')).toMatch(/<PageHero[^>]*compact[^>]*theme="light"/);
    const pkg = JSON.parse(read('package.json')).scripts;
    expect(pkg['check:contrast']).toMatch(/check-contrast\.mjs/);
    expect(pkg['check:all']).toMatch(/check:contrast/);
  }, 30000); // renders whole pages

  it('no map shows a fullscreen control (it does not work inside the page), and the Studio does not offer one', () => {
    const offenders = sources('src').filter(
      (f) => !/studio\/codegen\//.test(f) && /new (ml|lib|maplibregl)\.FullscreenControl/.test(read(f)),
    );
    expect(offenders).toEqual([]);
    expect(read('src/components/studio/config.ts')).not.toMatch(/id: 'fullscreen'/);
  });

  it('stat figures count up when first seen; About shows its at-a-glance figures under the Transparency cards, in that section’s colour', () => {
    expect(read('src/components/ui/StatStrip.tsx')).toMatch(/<CountUp value=\{it\.k\} \/>/);
    const cu = read('src/components/ui/CountUp.tsx');
    expect(cu).toMatch(/prefersReducedMotion\(\)/);
    expect(cu).toMatch(/new IntersectionObserver/);
    const about = read('src/views/about/Page.tsx');
    expect(about).not.toMatch(/<Section theme="paper" width="wide" className="ml-glance">/);
    expect(about).toMatch(
      /<Section id="transparency" width="wide">[\s\S]*?<IconCards items=\{transparency\}[^>]*\/>\s*\{\/\*[^*]*\*\/\}\s*<div className="ml-glance ml-glance--after">\s*<StatStrip\s*theme="light"/,
    );
    // and no longer opens the dark "Who we are" section
    expect(about).not.toMatch(/<Section theme="dark" width="wide">\s*\{\/\*[^*]*\*\/\}\s*<div className="ml-glance/);
  });

  it('About: "Who we are" is white, and the page scrolls normally (reading pages do not take over the wheel)', () => {
    const about = read('src/views/about/Page.tsx');
    expect(about).toMatch(/<Section id="who" width="wide"[^>]*>/);
    expect(about).not.toMatch(/<Section id="who"[^>]*theme="dark"/);
    expect(about).not.toMatch(/SnapPage/);
    expect(about).toMatch(/<Section id="brand" theme="paper" width="wide">/);
  });

  it('only the showcase pages and Sponsor, Contribute and Participate move a section per scroll step; the reading pages scroll normally', () => {
    const snaps = sources('src/views').filter((f) => /<SnapPage/.test(read(f)));
    expect(snaps.sort()).toEqual(
      [
        'src/views/Page.tsx',
        'src/views/products/Page.tsx',
        'src/views/products/[slug]/Page.tsx',
        'src/views/sponsors/Page.tsx',
        'src/views/community/contribute/Page.tsx',
        'src/views/community/participate/Page.tsx',
      ].sort(),
    );
    // the shared full-screen rule (base.css) only applies inside a page that opted in
    const css = read('src/styles/base.css');
    expect(css).toMatch(
      /main:has\(\[data-snap\]\) > section,[^{]*:not\(\[data-scene\], \.ml-ohero, \.ml-page-hero, \.ml-qs-page, #brand\) \{[^}]*min-height: var\(--ml-screen\);/,
    );
  });

  it('no page has a breadcrumb (the section bar says where you are)', () => {
    const withCrumbs = sources('src/views').filter((f) => /crumbs=\{|<Breadcrumbs/.test(read(f)));
    expect(withCrumbs).toEqual([]);
    expect(read('src/components/brand/GuidePage.tsx')).not.toMatch(/crumbs=/);
  });

  it('heroes are flat dark or white; section bars are frosted like the top menu', () => {
    const tokens = read('src/styles/tokens.css');
    expect(tokens).toMatch(/--ml-section-bar-light: color-mix\(in srgb, var\(--ml-white\) 74%, transparent\);/);
    expect(tokens).toMatch(/--ml-section-bar-dark: color-mix\(in srgb, var\(--ml-dark\) 74%, transparent\);/);
    expect(tokens).toMatch(/--ml-section-bar-blur: saturate\(180%\) blur\(20px\);/);
    expect(read('src/styles/site.css')).toMatch(/\.ml-nav\[data-scrolled='true'\] \{[^}]*74%[^}]*saturate\(180%\) blur\(20px\)/);
    expect(read('src/styles/product.css').match(/\.ml-pbar \{[^}]*\}/)?.[0]).toMatch(
      /backdrop-filter: var\(--ml-section-bar-blur\)/,
    );
    expect(read('src/styles/pages.css').match(/\.ml-ohero \{[^}]*\}/)?.[0]).toMatch(/background: var\(--ml-dark\);/);
    expect(read('src/styles/product.css').match(/\.ml-phero \{[^}]*\}/)?.[0]).toMatch(/background: var\(--ml-dark\);/);
  });

  it('the footer continues the last section (dark, Paper or White); heroes are never Paper', () => {
    const ft = read('src/components/site/FooterTheme.tsx');
    expect(ft).toMatch(/el\.dataset\.theme = tone;/);
    expect(ft).toMatch(/function toneOf\(el: HTMLElement\): 'dark' \| 'paper' \| 'light'/);
    expect(ft).toMatch(/classList\.contains\('ml-footnotes'\)/);
    for (const f of sources('src').filter((x) => /Hero|hero/.test(x)))
      expect(read(f), f).not.toMatch(/ml-[a-z]*hero[^"]*" data-theme="paper"|theme="paper"/);
  });

  it('the burger menu opens one group at a time', () => {
    const nav = read('src/components/site/Nav.tsx');
    expect(nav).toMatch(/className="ml-mnav__group"\s*name="ml-mnav"/);
    expect(nav).toMatch(/if \(o !== d\) o\.open = false/);
  });

  it('the burger menu keeps the headings of the second-column lists (they were dropped)', () => {
    const nav = read('src/components/site/Nav.tsx');
    expect(nav).not.toMatch(/g\.secondary\s*\.flatMap/);
    expect(nav).toMatch(/className="ml-mnav__heading">\{c\.title\}/);
  });

  it('sponsor tiers show no count; gold and silver lead with a metal coin', () => {
    const wall = read('src/components/content/SponsorWall.tsx');
    expect(wall).not.toMatch(/swall__count|sponsors\.length/);
    expect(wall).toMatch(/\(gold\|silver\)\$\/i\.test\(name\) && <span className="ml-swall__coin"/);
    const css = read('src/styles/content.css');
    expect(css).toMatch(/\.ml-swall__tier--gold \{\s*--coin:/);
    expect(css).toMatch(/\.ml-swall__tier--silver \{\s*--coin:/);
  });

  it('the burger menu type is sized for a phone (group titles were 28 px)', () => {
    const css = read('src/styles/site.css');
    expect(css.match(/\.ml-mnav__group summary \{[^}]*\}/)?.[0]).toMatch(/font-size: var\(--ml-text-h4\)/);
    expect(css.match(/\.ml-mnav__link-label \{[^}]*\}/)?.[0]).toMatch(/font-size: 1rem/);
  });

  it('the menus are checked at every width (scripts/check-menus.mjs)', () => {
    const scripts = JSON.parse(read('package.json')).scripts;
    expect(scripts['check:menus']).toMatch(/check-menus\.mjs/);
    expect(scripts['check:all']).toMatch(/check:menus/);
  });

  it('the dev and preview servers listen on 127.0.0.1 only', () => {
    expect(read('astro.config.ts')).toMatch(/server: \{ host: '127\.0\.0\.1', port: 3000 \}/);
    expect(read('package.json')).not.toMatch(/--host|0\.0\.0\.0/);
  });
});
