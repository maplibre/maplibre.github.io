# Task: Review, modularize, and migrate maplibre.org to Astro + MDX + TypeScript

## Goal

Review the maplibre.org redesign in `maplibre-org/`,
split it into clean modules, and migrate it from **Next.js 15 (static export)** to
**Astro**, with **MDX** for content pages and **TypeScript** for all logic, without
breaking any existing behavior. Keep a full backup so every change can be rolled back.

**Run all phases from start to finish without stopping for approval.**

## What is already known about this project

Confirm each point in Phase 1, and correct it in `STACK_REPORT.md` if it's wrong.

- **Not a git repository.** Phase 0 must run `git init` and make the first commit
  before anything else.
- **Framework:** Next.js 15.5 App Router with `output: 'export'`, `trailingSlash: true`
  and `images.unoptimized` (`next.config.mjs`). The build output goes to `out/`.
  React 19 runs in strict mode.
- **Runtime:** Node 18.20.2 locally. The README says "Node ≥ 18.18" and there is no
  `.nvmrc`. The package manager is npm (`package-lock.json`).
- **Size:**
  - about 29,000 lines of TS/TSX in 220 files, with 70 `'use client'` files;
  - about 17,600 lines of plain CSS in `src/styles/*.css`, using `--ml-*` tokens and
    `ml-*` BEM classes, with no Tailwind and no CSS-in-JS;
  - 38 `page.tsx` routes, which build to 407 HTML pages.
- **Oversized files:**

  | File                                | Lines |
  | ----------------------------------- | ----- |
  | `components/studio/Studio.tsx`      | 1677  |
  | `components/sections/Hero.tsx`      | 1515  |
  | `components/demos/gallery/demos.ts` | 1456  |
  | `components/demos/gallery/pages.ts` | 1077  |
  | `content/designGuidelines.ts`       | 2132  |
  | `components/product/content.tsx`    | 866   |
  | `components/brand/DesignGuide.tsx`  | 622   |

- **Content:**
  - `src/content/generated/*.json` holds news (106 posts as HTML), people, roadmap
    (52 items) and pages. These files are produced by `scripts/import-content.py` and
    `scripts/import-makewith.py`.
  - Hand-written data lives in `src/content/*.ts`: projects, links, brand, footnotes,
    layers, platforms, tileGrid and designGuidelines.
- **Special routes:**
  - 9 `opengraph-image.tsx` routes that use `next/og` (`ImageResponse`), with the fonts
    in `src/assets/fonts/`.
  - `src/app/design-guidelines.md/route.ts`, which serves the Markdown export.
  - `not-found.tsx` (the Null Island 404), plus `loading.tsx`.
- **Redirects:** these alias routes are static meta-refresh pages, and each one also
  sets `robots: noindex` and a canonical link:
  - `/explore/` → `/products/`
  - `/sponsor/` → `/sponsors/`
  - `/jobs/` → `/about/jobs/`
  - `/projects/*` → `/products/*`
  - `/news/*` → `/about/news/*`
  - `/roadmap/*` → `/about/roadmap/*`
  - `/categories/*` → `/about/news/categories/*`
- **Next.js APIs in use:**

  | API                                                         | Uses        |
  | ----------------------------------------------------------- | ----------- |
  | `next/link`                                                 | 39          |
  | `next/navigation` (`usePathname` etc.)                      | 12          |
  | `next/dynamic` with `ssr: false` (`ExplodedSection`)        | 1           |
  | `next/font/google` (Inter, JetBrains Mono, in `layout.tsx`) | 1           |
  | `next/og`                                                   | 1           |
  | `react-dom` `preconnect` / `preload` (home page)            | 1           |
  | `Metadata` / `generateMetadata` / `generateStaticParams`    | every route |

- **Heavy client code.** These must stay as React islands, not be rewritten:
  - the Quickstart Studio and its codegen;
  - the home Hero globe tour;
  - the gallery demos;
  - the exploded-layers 3D scene (`@react-three/fiber`, `three`, `three-stdlib`, `gsap`);
  - the live maps (`maplibre-gl`, `@maplibre/maplibre-gl-geocoder`,
    `@maplibre/maplibre-gl-directions`);
  - SiteSearch and the command palette;
  - Nav, SectionNav and FooterTheme, which use `data-nav-theme` scroll tracking;
  - the design-guideline live components.
- **Static assets:**
  - `public/` is 117 MB, of which `public/m` (105 MB) is imported maplibre.org media.
    All of it is referenced.
  - `public/tile-sw.js` is a service worker registered by `TileCache.tsx`.
  - `public/maplibre-gl-worker.mjs` is copied in by `scripts-copy-worker.mjs`
    (`predev`, `prebuild`, `postinstall`) and is gitignored.
- **Environment variables** (names only): `NEXT_PUBLIC_ANALYTICS_DOMAIN`,
  `NEXT_PUBLIC_ANALYTICS_SRC`, `NEXT_PUBLIC_BASE_PATH`, `NEXT_DIST_DIR`, `NODE_ENV`, plus
  the script-only `BASE`, `CHROME`, `PUPPETEER` and `VERBOSE`.
- **Checks today:** `npm run check` runs `tsc --noEmit`, `eslint src`
  (`eslint-config-next` through FlatCompat), `vitest run` (216 tests in 22 files under
  `tests/`, using the `@/` alias), `next build`, and `scripts/check-site.mjs`.
  `check-site.mjs` crawls `out/` for broken links, anchors and assets. There is also
  `scripts/check-nav.mjs`, a menu-contrast probe.
- **Tooling scripts** in `scripts/`: Python for import and slides, and Node `.mjs` for
  the checks and slide previews.
- **Deploy:** "Deploy `out/` to any static host". There is no CI/CD config in the repo.
- **Local rules that must not change:**
  - Dev servers bind to loopback only: `next dev -H 127.0.0.1 -p 3000`.
  - Static checks use `python3 -m http.server <port> --bind 127.0.0.1`.
  - Port 4173 is used by another app; use 4180 for static checks.
  - Background servers stop after 2 hours.
- **Headless browser:** puppeteer-core lives in `/tmp/ppcheck`. Chrome is at
  `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. Live maps need the
  flags `--enable-gpu --ignore-gpu-blocklist --use-angle=metal`.

## Hard constraints (non-negotiable)

1. **Don't break anything.** All 407 pages, every URL, link, anchor, asset, live map,
   3D scene, search and palette, copy button, menu, tab and dropdown, and the service
   worker, must work exactly as they do now. Visual layout must stay the same in both
   light and dark sections.
2. **Keep URLs the same, with trailing slashes.**
   - Keep every alias redirect as a static page with meta refresh, `noindex` and a
     canonical link.
   - `/design-guidelines.md` and every `opengraph-image` URL must still resolve to the
     same type of file.
   - If a path has to change, add a redirect and record it in the report.
3. **No feature changes.** Don't add, remove, or redesign features, and don't change any
   visible text, class name, CSS token or icon. Log bugs you find in the report, but
   don't fix them.
4. **Work in small steps.** Migrate one module or route at a time and verify it before
   moving on.
5. **Make decisions yourself.** If something is unclear, pick the option that best keeps
   current behavior, write it to `ASSUMPTIONS.md` with your reasoning, and continue.
6. **Revert, don't push through.** If a step fails verification and you can't fix it,
   revert that step's commit, log it in the report, and move on to the next unit.
7. **No silent deletions.** You may remove files that the migration replaces, but list
   every removed file in the report.
   - Keep React. Remove `next`, `eslint-config-next` and `@eslint/eslintrc` only once
     nothing needs them.
   - Add only Astro, `@astrojs/mdx`, `@astrojs/react`, `@astrojs/check`, `satori` /
     `@resvg/resvg-js` (for the social images), and the lint and types packages the
     migration needs.
8. **Stay private.** Every dev, preview and check server binds to `127.0.0.1`. Never
   bind to `0.0.0.0` or `--host`.

## Phase 0: Backup (do this before touching any code)

- Run `git init`, add a `.gitignore` entry for everything already ignored
  (`node_modules`, `.next*`, `out`, `dist`, `.astro`, `tsconfig.tsbuildinfo`,
  `public/maplibre-gl-worker.mjs`), and commit all current files as the baseline.
- Create the branch `backup/pre-astro-migration` and the tag
  `pre-astro-migration-<YYYYMMDD>`.
- Make a full zip of the project outside the repo, without `node_modules` or build
  output: `../backups/maplibre-org-pre-astro-<YYYYMMDD>.zip`.
- Do all the work on a new branch: `feat/astro-mdx-ts-migration`.
- Write `MIGRATION_ROLLBACK.md` with the exact commands to restore from the git tag or
  from the zip, followed by `npm ci` and `npm run check`.
- Check that the backup can actually be restored:
  1. Unzip it into a temporary folder.
  2. Run `npm ci` and `npm run check` there, and make sure they pass.
  3. Delete the temporary folder.

  If the restore fails, stop. This is the only condition that halts the task.

## Phase 1: Identify the current stack (read-only)

Confirm and complete the "already known" list above from `package.json`,
`package-lock.json`, `next.config.mjs`, `tsconfig.json`, `eslint.config.mjs`,
`vitest.config.ts`, `README.md`, `docs/ARCHITECTURE.md`, `scripts/` and `src/`.
Record each item below, along with the file you found it in:

- **Languages:** share of TS/TSX, CSS, Python, `.mjs`, JSON, and the HTML strings inside
  the generated JSON.
- **Framework(s) and versions:** next, react, react-dom, maplibre-gl, three and the
  `@react-three/*` packages, gsap.
- **Build tool:** Next's webpack build, the static export, and the worker-copy pre-step.
- **Package manager and runtime:** npm, Node version, and the `engines` field (absent).
- **Routing:** the App Router tree, dynamic segments (`[slug]`, `[person]`, `[project]`,
  `[item]`, `[part]`, `[category]`), the meta-refresh aliases, and the
  `trailingSlash: true` setting.
- **Content sources:** the generated JSON, the TS data modules, and the import scripts
  that fetch from maplibre.org and makewithmaplibre.com.
- **Styling:** global CSS files and the order they're imported in `layout.tsx`, the
  token file, `tests/css-collisions.test.ts`, and the fonts from `next/font/google`.
- **Client-side interactivity:**
  - list every `'use client'` file and the browser APIs it uses: IntersectionObserver,
    `elementsFromPoint`, WebGL, service worker, clipboard, `matchMedia`;
  - note any shared state (React contexts such as `FootnoteScope`).
- **Third-party integrations:**
  - tile and style hosts: OpenFreeMap, demotiles, AWS terrain tiles, NASA GIBS;
  - the GitHub API (live star and contributor counts);
  - Photon geocoding;
  - USGS earthquake data;
  - Open Collective;
  - the optional analytics script controlled by `NEXT_PUBLIC_ANALYTICS_*`;
  - Google Fonts through `next/font`.
- **Testing and linting:** Vitest, ESLint, Prettier, `tsc`, `check-site.mjs`,
  `check-nav.mjs`.
- **Environment variables:** names only, never values.
- **CI/CD and deploy target:** none in the repo; record the static `out/` folder and
  `NEXT_PUBLIC_BASE_PATH`.
- **Commands:** run `npm ci`, `npm run dev` (on 127.0.0.1:3000), `npm run build`,
  `npm run test`, `npm run check` and `npm start`, and record that each works.

Write the findings to `STACK_REPORT.md`, and include:

- a short summary of the stack;
- anything outdated, unusual, or risky to migrate. Cover at least:
  - `next/og` social images;
  - `next/font`;
  - `usePathname` in the nav bars;
  - `next/dynamic` with `ssr: false`;
  - the `react-dom` preload calls;
  - `metadata` in every route;
  - the `.md` route handler;
  - the meta-refresh aliases;
  - the service worker's scope with a base path;
  - the GL worker copy;
  - Node 18, against Astro's minimum version;
- anything you couldn't determine, plus the assumption you made (also add it to
  `ASSUMPTIONS.md`);
- Astro compatibility notes, saying what maps directly and what needs an island or a
  rewrite:

  | Next.js today                    | Astro equivalent                            |
  | -------------------------------- | ------------------------------------------- |
  | `generateStaticParams`           | `getStaticPaths`                            |
  | `metadata`                       | a typed `<SEO>` component in the layout     |
  | `next/link`                      | `<a>`                                       |
  | `usePathname`                    | `Astro.url.pathname`, passed in as a prop   |
  | `next/dynamic` with `ssr: false` | `client:only="react"`                       |
  | `next/og`                        | a `.png.ts` endpoint using satori + resvg   |
  | `.md/route.ts`                   | a `.md.ts` endpoint                         |
  | `next/font`                      | `@fontsource` packages or self-hosted fonts |
  | `not-found.tsx`                  | `src/pages/404.astro`                       |

Continue straight to Phase 2.

## Phase 2: Review and baseline (read-only)

- Inventory every route, component, CSS file, script, asset, data file and external
  dependency.
- Capture a baseline in `baseline/`, which is committed but excluded from the build:
  - a list of all 407 URLs and their HTTP status, served from `out/` on 127.0.0.1:4180;
  - the built HTML of every page, saved as a snapshot, with build hashes normalised;
  - screenshots of one page per template (about 57) at 1440 × 900 and 390 × 844. Take
    them with motion paused and live maps given time to load. Mask the regions that
    change from run to run: live GitHub numbers, shuffled people and sponsor order, the
    globe's sun position, and the date-based next meeting;
  - the current test results, build output and `check-site` result;
  - the console errors and warnings already present on each page. Known so far: the
    Vimeo embed on the CalTopo post logs two console messages.
  - Lighthouse scores for `/`, `/products/gl-js/`, `/developers/quickstart/`,
    `/design-guidelines/` and `/about/news/`.
- Write `CODE_REVIEW.md` covering:
  - duplicated code, for example the search inputs in PostBrowser and DocFinder, the
    several near-identical section navs, and the repeated meta-refresh alias pages;
  - tight coupling to Next.js;
  - dead code, using `knip` as a starting point and checking each result by hand;
  - the oversized files listed above;
  - global state and contexts;
  - `any` and `as unknown as` casts;
  - CSS that only works because of import order;
  - risky areas: the WebGL scenes, the service worker, the generated HTML rendered with
    `dangerouslySetInnerHTML`, and the scroll-linked animations.

## Phase 3: Migration plan

- Base the plan on `STACK_REPORT.md` and `CODE_REVIEW.md`.
- Target structure:
  ```
  src/
    pages/        .astro routes; .mdx for editorial pages; the same paths with trailing
                  slashes; [slug] routes use getStaticPaths;
                  og/*.png.ts and design-guidelines.md.ts endpoints
    layouts/      BaseLayout (head, SEO, fonts, analytics, Nav, Footer), ContentLayout,
                  RedirectLayout (meta refresh + noindex + canonical)
    components/   .astro for static markup; React .tsx islands only where the page is
                  interactive, grouped by area (site, maps, studio, gallery, exploded,
                  brand, product, sections)
    content/      collections with typed zod schemas:
                    news (106 posts as MDX or HTML-in-frontmatter), people, roadmap,
                    pages (jobs, reports, privacy);
                  data collections for projects, ecosystem, links, brand and footnotes;
                  the design guidelines split into one module per part
    lib/          pure TypeScript (mapStyles, tiles, earth, summarize, navTheme,
                  analytics, codegen, ...), with no React or Astro imports
    styles/       the same CSS files, imported once in BaseLayout in today's order
  public/         the same paths as today (/m/, /brand/, /icons/, /logos/, /data/,
                  tile-sw.js, maplibre-gl-worker.mjs)
  scripts/        the same tools, now pointed at dist/ (or the build still writes out/)
  tests/          Vitest, plus route smoke tests
  ```
- Map every existing file to its new location in a table in `MIGRATION_PLAN.md`.
- Say how each part of the stack will be handled (kept, replaced or removed) and why.
  Defaults:
  - **Kept:** React (islands), maplibre-gl, three, the `@react-three/*` packages, gsap,
    Vitest, Prettier, the CSS files, the Python import scripts.
  - **Replaced:** Next routing, metadata, fonts, OG images and `next/link`.
  - **Removed:** `next` and `eslint-config-next`, once they're unused.
- Order the work from lowest to highest risk:
  1. Astro scaffolding, plus the `lib/` modules and data (no UI).
  2. BaseLayout, SEO, CSS order, fonts, Nav and Footer.
  3. The redirect aliases and the 404 page.
  4. Simple content pages: governance, mission, leadership, jobs, reports, privacy.
  5. The data-driven lists: news, categories, people, roadmap, documentation, plugins.
  6. The product pages and the products overview.
  7. Brand assets, then the design guidelines (5 parts) and the Markdown endpoint.
  8. The OG image endpoints.
  9. The heavy islands: the gallery, live maps, the Quickstart Studio, the home Hero,
     and the exploded 3D scene.
  10. The service worker and the analytics check.
- For each risk, say how it will be checked: a screenshot diff, an HTML diff,
  check-site, a console log check, a Lighthouse run, or a manual interaction script
  (Explode / Auto-play, the Studio's Get code, a gallery copy, search, the ⌘K palette,
  the data-map technique and colour menus).
- Save the plan as `MIGRATION_PLAN.md`, then go straight into Phase 4.

## Phase 4: Incremental migration

- Set up Astro (static output, `trailingSlash: 'always'`, `build.format: 'directory'`)
  with `@astrojs/mdx` and `@astrojs/react`.
  - Use TypeScript `strict` (`astro/tsconfigs/strict`), and keep the `@/*` path alias so
    the tests still resolve.
  - Bind the dev and preview servers to 127.0.0.1 (`server.host: '127.0.0.1'`, port
    3000).
- For each unit of work:
  1. Pull it out into a module with a single responsibility. Split any file over about
     300 lines along its natural seams; for example, split Studio into panels, state
     and codegen, and the Hero into the tour, globe and controls. Don't change its
     behavior.
  2. Keep all code in TypeScript with real types, and no `any` unless a comment
     justifies it. Convert the remaining `.mjs` scripts to `.ts` (run them with
     `tsx` or `node --experimental-strip-types`), or justify keeping them in
     `ASSUMPTIONS.md`. Keep the Python import scripts; record that choice too.
  3. Convert editorial content to MDX, keeping its frontmatter and metadata: the jobs,
     reports and privacy pages, and the news posts if their HTML converts losslessly.
     If it doesn't, keep the HTML in a content collection and record that.
  4. Build it, run the checks, and compare against the baseline.
  5. If the checks pass, commit with a clear message, one logical change per commit.
     If they fail and can't be fixed, revert and log it.
- Keep client-side JS to what's needed.
  - Pages that are only static markup ship no React.
  - Use `client:visible` for below-the-fold islands, `client:load` only for Nav, Hero
    and Search, and `client:only="react"` for WebGL-only scenes.
- Keep, on every page:
  - the `<title>` and description;
  - canonical links and `robots` tags;
  - Open Graph and Twitter tags, with the same OG image URLs;
  - the favicons and app icons from `layout.tsx` metadata;
  - the analytics snippet and its env switch (rename it to `PUBLIC_ANALYTICS_*` and
    record the rename);
  - the `preconnect` / `preload` hints on the home page;
  - `<html lang>`;
  - the skip link;
  - each section's `data-theme` and `data-nav-theme` attributes.
    There is no sitemap or `robots.txt` today; don't add one, but note it as a follow-up.
- Keep the static deploy working.
  - Either keep the output folder as `out/` (`outDir: './out'`), or change
    `check-site.mjs`, `check-nav.mjs` and the README to the new folder and record it.
  - Keep `NEXT_PUBLIC_BASE_PATH` behavior through Astro's `base` option.
  - Keep `npm run dev`, `build`, `start`, `test` and `check` as the same command names.

## Phase 5: Verification

- `astro check` and `tsc --noEmit` pass with zero errors. ESLint passes, using a flat
  config for TS + React + Astro.
- `astro build` succeeds with no new warnings and produces the same 407 HTML files,
  plus the same `.md` and `opengraph-image` files.
- Every baseline URL returns the same status and equivalent content.
  - The HTML diff ignores only hashes, whitespace and attribute order.
  - `check-site` reports no broken links, anchors or assets.
- The visual diff against the baseline screenshots, at 1440 and 390 px, shows no
  unintended differences above a small threshold (masked regions excluded).
  - Repeat the responsive sweep at 320, 390, 768 and 1024 px: no sideways scroll, and
    no element wider than the screen.
- All 216 existing tests pass, after only import-path changes. Add a smoke test per
  route template that checks the status, the single `<h1>`, the title and the
  canonical link.
- No new console errors on any page.
- Report Lighthouse scores and JS bytes per page, before and after.

## Deliverables

- The migrated code on `feat/astro-mdx-ts-migration`.
- `STACK_REPORT.md`: current stack findings.
- `CODE_REVIEW.md`: review findings.
- `MIGRATION_PLAN.md`: the plan and the file mapping.
- `ASSUMPTIONS.md`: every decision made without input, with reasoning.
- `MIGRATION_REPORT.md`: what changed, removed files, redirects added, reverted steps,
  bugs found, verification results, Lighthouse before and after, and follow-ups.
- `MIGRATION_ROLLBACK.md`: tested restore steps.
- An updated `README.md` and `docs/ARCHITECTURE.md` with the new dev, build, check and
  deploy commands.

## Acceptance criteria

- [ ] The git repo, backup branch, tag and zip exist, and a restore from the zip has
      been tested (`npm ci && npm run check` green).
- [ ] `STACK_REPORT.md` and `ASSUMPTIONS.md` are complete.
- [ ] All 407 pages, every redirect alias, `/design-guidelines.md` and the OG images
      behave the same as the baseline.
- [ ] All app source is TypeScript (`.ts`, `.tsx`, `.astro` with TS), and editorial
      pages are MDX. Any exceptions are listed in `ASSUMPTIONS.md`.
- [ ] No file is over about 300 lines without a written reason, and there is no
      duplicated logic.
- [ ] `astro check`, `tsc`, lint, tests, build and `check-site` are all green.
- [ ] The static output deploys as before (same folder, or a documented change).
- [ ] Rollback is possible with one documented command
      (`git checkout pre-astro-migration-<YYYYMMDD>`).

## Don'ts

- Don't stop to ask for approval. Decide, document it, and continue.
- Don't force-push, rewrite history, or delete the backup branch or tag.
- Don't upgrade unrelated dependencies (React, maplibre-gl, three, gsap, Vitest stay
  on their current versions).
- Don't change visible text, styling, class names, tokens or behavior "while you're
  there."
- Don't mark a step done without running its checks.
- Don't commit a step that fails verification.
- Don't put secret values in any report.
- Don't bind any server to anything other than 127.0.0.1, and don't touch the other
  app on port 4173.
