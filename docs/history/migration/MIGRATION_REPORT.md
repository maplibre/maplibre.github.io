# Migration report: Next.js 15 → Astro 5 + MDX + TypeScript

Branch `feat/astro-mdx-ts-migration`, from `pre-astro-migration-20261114` (also `backup/pre-astro-migration`).
Rollback with one command: see `MIGRATION_ROLLBACK.md`.

## Result

The site is built by Astro 5.7 (static output to `out/`, as before). All 407 pages, the 9 social images, `/design-guidelines.md` and both 404 files are built. Compared with the pre-migration build they show:

| Check                                                                                                                                                                            | Before (Next.js)           | After (Astro)                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pages and files built                                                                                                                                                            | 407 pages + 14 files       | 407 pages + 14 files, the same URLs                                                                                                                                           |
| Content compare (`compare-baseline.mjs`): status, title, every meta and link tag, refresh, headings, text, hrefs, srcs, ids, section themes                                      | —                          | **0 differences** on 407 pages                                                                                                                                                |
| Screenshots, 47 templates × 1440 and 390 px (`compare-pages.mjs`)                                                                                                                | —                          | Identical, except areas that also vary between two loads of the old site: shuffled people order, live areas on the home page, and the footer tone before hydration (see R-18) |
| User flows (`interactions.mjs`): menu, ⌘K search, news and documentation filters, tabs, scroll story, footnotes, exploded 3D view, Quickstart code, gallery, data map, 404 globe | —                          | **12/12 behave the same**                                                                                                                                                     |
| Responsive sweep: 57 page types × 320, 390, 768 and 1024 px                                                                                                                      | —                          | 0 pages scroll sideways; 0 elements wider than the screen                                                                                                                     |
| New console errors                                                                                                                                                               | —                          | 0 (the only existing one is the Vimeo embed, R-16)                                                                                                                            |
| `tsc --noEmit` / `astro check`                                                                                                                                                   | pass                       | pass / 0 errors, 0 warnings (302 files)                                                                                                                                       |
| ESLint                                                                                                                                                                           | pass                       | pass                                                                                                                                                                          |
| Unit tests                                                                                                                                                                       | 216                        | 220 (216 existing + 4 for the island CSS step)                                                                                                                                |
| Route smoke tests                                                                                                                                                                | —                          | 828 (every baseline URL: title, canonical, refresh, one `<h1>`; every file)                                                                                                   |
| `check-site.mjs`                                                                                                                                                                 | 407 pages, no broken links | 407 pages, no broken links, anchors or assets                                                                                                                                 |
| Build warnings                                                                                                                                                                   | —                          | none                                                                                                                                                                          |

### Lighthouse (desktop preset, served from 127.0.0.1 without compression)

| Page                      | Performance | Accessibility | Best practices | SEO       | LCP (ms)        | JS (KB)         |
| ------------------------- | ----------- | ------------- | -------------- | --------- | --------------- | --------------- |
| `/`                       | 84 → **88** | 97 → 97       | 100 → 100      | 100 → 100 | 1607 → **1088** | 1799 → **1512** |
| `/products/gl-js/`        | 94 → **96** | 100 → 100     | 100 → 100      | 100 → 100 | 1391 → **1109** | 1710 → **1449** |
| `/developers/quickstart/` | 92 → **96** | 100 → 100     | 100 → 100      | 100 → 100 | 1653 → **1188** | 1818 → **1448** |
| `/design-guidelines/`     | 92 → **96** | 96 → 96       | 100 → 100      | 100 → 100 | 1665 → **1267** | 675 → **291**   |
| `/about/news/`            | 96 → **97** | 96 → 96       | 100 → 100      | 100 → 100 | 1350 → **1126** | 667 → **289**   |
| `/about/governance/`      | 97 → **99** | 100 → 100     | 100 → 100      | 100 → 100 | 1232 → **925**  | 657 → **271**   |

TBT is 0 and CLS 0 on every page, before and after. Raw numbers: `baseline/lighthouse-before.json`, `baseline/lighthouse-after.json`.

## What changed

- **Routing.** The 38 `src/app/**/page.tsx` routes became `src/pages/**/index.astro` (thin), rendering their React body from `src/views/**/Page.tsx`. Dynamic routes use `getStaticPaths` from the old `generateStaticParams`.
- **Islands** (`src/lib/islands/`). The server/client split works as it did in Next.js:
  - modules that start with `'use client'` hydrate as islands, and everything else is static HTML;
  - island props are resolved like React Server Components, so contexts that cross islands (the footnote keys, the current path, the scroll story's step) keep working;
  - each island gets its own `useId` prefix.
- **Island wrappers in CSS.** `<ml-island>` wrappers use `display: contents`. A build step (`css.ts`) lets sibling and child selectors match through them, so `src/styles/*.css` is byte-identical to before.
- **Head tags** come from the same `metadata` objects through `src/lib/seo.ts`. It uses Next's rules: title template, shallow replace of `openGraph`/`alternates`, the nearest OG image, Twitter tags copied from Open Graph, and absolute URLs. The tags match on all 407 pages.
- **Moved tags.** `src/middleware.ts` moves a body `<meta http-equiv=refresh>` and `<link rel=canonical>` into `<head>`, as React 19 did.
- **Fonts.** These are the same woff2 files and `@font-face` rules that `next/font` generated, self-hosted in `public/fonts/` with `src/styles/fonts.css`, and the same three preloads.
- **OG images** are Astro endpoints using `@vercel/og` 0.7.2, the library inside `next/og`, at the same extensionless URLs. `/design-guidelines.md` is an endpoint.
- **Next.js APIs replaced by local modules:**
  - `next/link` → `@/components/ui/Link` (a plain `<a>`);
  - `next/navigation` → `@/lib/navigation`;
  - `next/dynamic` with `ssr: false` → `@/lib/clientOnly`;
  - `react-dom`'s `preconnect`/`preload` → `<link>` tags in the home page's head.
- **Content.** The imported JSON is declared as content collections with zod schemas (`src/content.config.ts`) and validated on every build.
- **Modularised (see the "Oversized files" section below):**
  - the design guidelines became 5 part modules plus a types file (`designGuidelines.ts` went from 2,132 to 133 lines, and `/design-guidelines.md` was byte-identical at the migration; two process rules were later reworded for Astro);
  - the product page content became one module per product (866 → 39 lines, plus 5 modules);
  - one shared `SearchField` and matcher for the news list and the documentation finder.
- **Tooling.**
  - ESLint uses a flat config with the same rule sets Next applied (typescript-eslint, react, react-hooks, the jsx-a11y subset) plus eslint-plugin-astro.
  - `npm run check` now also runs `astro check` and the route smoke tests.
  - The npm script names are unchanged; `preview` and `test:routes` were added.
- **Dependencies.**
  - Added: `astro` 5.7.14, `@astrojs/react` 4.2.7, `@astrojs/mdx` 4.2.6, `@astrojs/check` 0.9.4, `@vercel/og` 0.7.2, `typescript-eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-plugin-astro`, and later `postcss` 8.5.33 (already installed through Astro; declared because the islands CSS plugin imports its types). The ESLint plugin versions are the ones `eslint-config-next` had installed.
  - Removed: `next`, `eslint-config-next`, `@eslint/eslintrc`.
  - Override: `@astrojs/language-server` 2.16.16 (A-20).
  - No other version changed: React 19.3.1, maplibre-gl 6.16.0, three 0.187.0 and gsap stay as they were.
- **Deploy.** The output is unchanged: still the static folder `out/`, one folder per page with `index.html` and trailing slashes. The `NEXT_PUBLIC_*` variables are now `PUBLIC_*` (`PUBLIC_ANALYTICS_DOMAIN`, `PUBLIC_ANALYTICS_SRC`, `PUBLIC_BASE_PATH`); a deploy that sets them must use the new names. There is no CI in the repo to update.
- **Servers.** Dev and preview servers listen on 127.0.0.1:3000 only (checked with `lsof`).

## Removed files

The 51 files of `src/app/` (every `page.tsx`, the 9 `opengraph-image.tsx`, `layout.tsx`, `loading.tsx`, `not-found.tsx` and `design-guidelines.md/route.ts`), `next.config.mjs`, and the generated, untracked `next-env.d.ts`. The full list is in `baseline/removed-files.txt`. Each one is replaced by the file given in `MIGRATION_PLAN.md`'s mapping. `loading.tsx` has no replacement: it was only shown during client-side transitions, which no longer happen (A-05).

Also removed:

- `scripts/convert-routes.py`, the one-off converter written and used during this migration;
- the tracked `.DS_Store` files (Finder metadata, now in `.gitignore`).

## Redirects added

None. Every URL keeps its path, including the existing alias pages (`/explore/`, `/sponsor/`, `/jobs/`, `/projects/*`, `/news/*`, `/roadmap/*`, `/categories/*`), which stay as they were.

## Reverted steps

None were reverted. One commit went in with a failing test (`45577c1`: the island CSS step had been worked around by editing `site.css` and `home.css`, and `lib.test.ts` checks the original selector). It was fixed in the very next commit (`c5aa982`), which restored the original CSS and handled `:has()` in the CSS step instead. Every commit after that ran the checks before committing.

## Bugs found (not fixed)

| #    | Where                                                                           | Bug                                                                                                                                                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-16 | `/about/news/2026-02-16-caltopo-announcement/`                                  | The Vimeo embed logs two console messages. They come from the third-party player and appear before and after the migration.                                                                                                                                                                                           |
| R-17 | Every page                                                                      | `og:image` URLs use the production domain, even in local builds. This is by design; it is kept.                                                                                                                                                                                                                       |
| R-18 | Old site, pages reached by a redirect alias (seen on `/jobs/` → `/about/jobs/`) | Next streamed the page content after hydration, so `FooterTheme` sometimes read the "Loading" placeholder and gave the footer a dark tone instead of the page's. The new build always gives the intended tone. This is the only behavioural difference found, and it is the old site's race condition, not a new one. |
| R-4  | Alias pages                                                                     | They duplicate their markup; this is kept because their texts differ (A-14).                                                                                                                                                                                                                                          |

## Acceptance criteria

- [x] **Backup exists and restore was tested.** The tag, the branch and the zip exist. A restore from the zip into an empty folder passed `npm ci && npm run check`.
- [x] **`STACK_REPORT.md` and `ASSUMPTIONS.md` are complete.** There are 26 recorded decisions.
- [x] **All routes and features work the same as the baseline.** This is backed by the content compare, screenshots, interactions, the responsive sweep and the console checks above.
- [~] **100% TypeScript, and content pages in MDX.** All application source is TypeScript (`.ts`, `.tsx`, and `.astro` with TS), and the one `any` has a written justification. **No page is in MDX:** MDX is installed and configured, but every long text is imported HTML or a TSX composition, and converting either would change markup or break the re-import (A-11, A-22). The build and import scripts stay in Python and `.mjs` (A-12, A-26).
- [~] **No file over about 300 lines without a reason, and no duplicated logic.** The design guidelines, product content and search duplication are done. Files still over 300 lines are listed with reasons in A-25 and below. Alias-page duplication remains (A-14).
- [x] **Type check, build and tests are all green.**
- [x] **The deploy works with the new build.** It is the same static `out/` folder, and there is no pipeline to change.
- [x] **Rollback is one documented command:** `git checkout pre-astro-migration-20261114 && npm ci && npm run check`.

## Oversized files kept (A-25)

| File                                                                                                                                                                                                                                       | Lines        | Why it stays                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `components/studio/Studio.tsx`                                                                                                                                                                                                             | 1,677        | One stateful component (config, history, panels, preview, code view) sharing refs and state                                    |
| `components/sections/Hero.tsx`                                                                                                                                                                                                             | 1,515        | The globe tour: one map instance, camera timeline and controls sharing state                                                   |
| `components/demos/gallery/demos.ts`, `pages.ts`                                                                                                                                                                                            | 1,456, 1,077 | Data: one entry per gallery demo                                                                                               |
| `content/guidelines/components.ts`, `foundations.ts`                                                                                                                                                                                       | 896, 659     | Data: one entry per guideline section (30 and 12 sections)                                                                     |
| `brand/DesignGuide.tsx`, `brand/LiveDataMap.tsx`, `exploded/*`, `sections/EcosystemStory.tsx`, `site/Nav.tsx`, `product/Art.tsx`, `gallery/Gallery.tsx`, `sections/ProjectCards.tsx`, `content/projects.ts`, `views/brand-assets/Page.tsx` | 330–622      | Interactive components with shared state, or page and data modules; splitting them is a behaviour risk without a matching gain |
| `src/styles/*.css`                                                                                                                                                                                                                         | up to 2,853  | They must stay byte-identical to keep the look (A-24)                                                                          |

## Bugs found after the migration, and fixed

Each one has a test that fails if it comes back: `tests/regressions.test.ts`, `tests/islands.test.ts`, `tests/islands-dom.test.ts`, and the browser checks in `scripts/check-browser.mjs` (`npm run check:browser` / `check:dev`).

| Reported                                                                                                                      | Cause                                                                                                                                                                     | Systemic fix                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No map loads, the menu doesn't change colour, Explode does nothing (dev server)                                               | React's Fast Refresh preamble was missing, so no island hydrated in dev; `process.env` is undefined in the browser in dev                                                 | The preamble is in `BaseLayout`; all code reads `import.meta.env` (a test forbids `process.env` in `src`)                                                                                                                                                                                                                  |
| Pages break after a while in dev                                                                                              | Vite found libraries page by page and answered "504 Outdated Optimize Dep"                                                                                                | `optimizeDeps.include` lists every library the islands load (a test compares it with the imports)                                                                                                                                                                                                                          |
| React "unique key" warnings on Jobs and News (dev)                                                                            | Island children were rebuilt as a `children` array                                                                                                                        | Children go back as `createElement` arguments, as JSX does (a unit test fails on the old code)                                                                                                                                                                                                                             |
| Social images 404 in dev                                                                                                      | `trailingSlash: 'always'` refuses extensionless URLs in dev                                                                                                               | `trailingSlash: 'ignore'`; the build is identical                                                                                                                                                                                                                                                                          |
| Explode does nothing (also when built); the home page's products section doesn't stay; wheel paging lands in the wrong places | The section-snapping script looked for `main > section`, which misses sections rendered by islands, so the exploded map was scrolled until its toolbar sat off the screen | `islandSelector()` and `lastChildThroughIslands()` (`src/lib/islands/dom.ts`) see through island wrappers in scripts, as the CSS step does in stylesheets; a test fails on any DOM selector or `lastElementChild` walk that bypasses them; the browser check wheel-scrolls the home page and clicks Explode with the mouse |
| Map loading slow, memory                                                                                                      | Every island hydrated at load (21 React roots on the home page); the dev server transformed modules on the first request                                                  | Islands hydrate on approach, then at idle (A-27); dev warm-up (A-28). The browser check fails if the hero map isn't ready within budget, if the heap is over budget, or if there are too many listeners at load                                                                                                            |
| Menu at narrow widths                                                                                                         | Not a regression: the same as the old site at 390, 960 and 1000 px                                                                                                        | The browser check opens and closes the burger at 390 and 960 px                                                                                                                                                                                                                                                            |
| Fonts look different                                                                                                          | Not reproducible: the same files and faces load on every page (checked against the old site)                                                                              | The browser check fails if a face doesn't load; a test checks the self-hosted `@font-face` rules                                                                                                                                                                                                                           |

Measured on the home page (`scripts/perf.mjs`; old → new): hero map ready 800–880 ms → 700–850 ms; JS heap after scrolling the whole page 28 → 26 MB; 4 WebGL canvases in both. On the dev server the first hero map went from 3.2 s to 2.7 s on a fresh server, and 1.0 s after that.

## Follow-ups

1. Split `Studio.tsx` and `Hero.tsx` into state, panels and controls, with the interaction checks as a safety net.
2. Merge the alias pages into one layout once their texts can be unified (R-4).
3. Consider a sitemap and `robots.txt`. There were none before, so none were added.
4. Move to Node 20 or 22. That allows Astro ≥ 5.8 and removes the `@astrojs/language-server` override.
5. Convert hand-written long-form pages to MDX when the site gets some (for example guides). The MDX setup is ready.
6. Optionally hydrate below-the-fold islands only when visible, for less JavaScript up front. Today every island hydrates on load, as Next did.

## How the verification was done

The baseline is the build made from the tested backup zip (`../backups/baseline-out/`), plus the files below.

| What                                | Where                             |
| ----------------------------------- | --------------------------------- |
| Screenshots                         | `../backups/shots-before/`        |
| Head, text, link and asset captures | `baseline/pages-before.json`      |
| Lighthouse                          | `baseline/lighthouse-before.json` |

The same scripts (`scripts/baseline.mjs`, `compare-baseline.mjs`, `compare-pages.mjs`, `screens.mjs`, `interactions.mjs`, `lighthouse.mjs`) ran on the new build. They serve each build on a free 127.0.0.1 port. Other apps on this machine use ports 4173, 4181, 4192 and 5180; they were not touched.
