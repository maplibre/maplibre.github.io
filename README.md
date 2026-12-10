# maplibre.org redesign

A map-first redesign of [maplibre.org](https://maplibre.org). Every map on the site is a live MapLibre map, with no
videos or static mockups. The news, roadmap, people, jobs, reports and brand pages are imported from today's
maplibre.org, which stays the source of truth for that content.

## Stack

- **Astro 5** (`output: 'static'`): the build writes plain files to `dist/`, one folder per page with an `index.html`
  and trailing-slash URLs (`astro.config.ts`). About 408 HTML pages, plus social images (`opengraph-image`),
  `/news/index.xml` and `/design-guidelines.md`.
- **React 19** for every page body, rendered to HTML at build time. Interactive parts are **islands**: any module that
  starts with `'use client'` hydrates in the browser. This is a home-grown layer in `src/lib/islands/` that keeps
  Next.js `'use client'` semantics; it does not use Astro's `client:*` directives.
- **MapLibre GL JS 6** for the maps, **Three.js / React Three Fiber** for the exploded map, **GSAP** for scroll motion,
  **MDX** and **TypeScript** throughout.
- **Vitest** (unit and jsdom suites, plus a route lane over the built site), **ESLint 9**, **Prettier 3**, and
  browser checks with **puppeteer-core** and a local Chrome.

## Quick start

```bash
npm ci          # install; also copies the MapLibre web worker into public/
npm run dev     # dev server on http://127.0.0.1:3000 (loopback only)
npm run build   # the static site in dist/
npm start       # serve dist/ on http://127.0.0.1:3000
npm run check   # types, lint, unit tests, build, link check, route tests
```

## Folder map

| Path                           | What is there                                                                                                                                                                                                                                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/pages/`                   | Astro routes. Each `index.astro` is a short shell: `BaseLayout` + `PageRoot` + the page's view. Also the `opengraph-image.ts` endpoints, `news/index.xml.ts` and `design-guidelines.md.ts`.                                                                                                                                                |
| `src/layouts/BaseLayout.astro` | The `<html>` document: head tags from page metadata (`src/lib/seo.ts`), font preloads, all global CSS in a fixed order, the island hydrator.                                                                                                                                                                                               |
| `src/views/`                   | One `Page.tsx` per route: the page body plus `metadata` / `generateMetadata` / `generateStaticParams` (Next.js names, kept on purpose). `RootBody.tsx` is the shared frame (menu, search, main, footer).                                                                                                                                   |
| `src/components/`              | Components by group: `ui/` (primitives), `maps/`, `site/` (menu, footer, heroes, shared blocks), `sections/` (home page), `studio/` (Quickstart Studio), `product/`, `brand/`, `demos/`, `exploded/`, `content/` (renderers for imported content), and small page groups (`about/`, `community/`, `developers/`, `heroes/`, `footnotes/`). |
| `src/content/`                 | Hand-written data and copy (`projects.ts`, `links.ts`, `community.ts`, `guidelines/`...) and `generated/*.json` imported from maplibre.org and makewithmaplibre.com. `site.ts` is the server-only typed accessor for the imported JSON.                                                                                                    |
| `src/content.config.ts`        | zod schemas that validate the imported JSON on every build.                                                                                                                                                                                                                                                                                |
| `src/lib/`                     | Framework-free helpers (geo, colour, easing, SEO, dates), React hooks (`hooks.ts`), the MapLibre loader and `islands/`.                                                                                                                                                                                                                    |
| `src/middleware.ts`            | Moves `<meta http-equiv="refresh">` and `<link rel="canonical">` into `<head>` on every page.                                                                                                                                                                                                                                              |
| `src/styles/`                  | Global stylesheets: `tokens.css` (design tokens), `base.css`, then one file per area. Load order is cascade order.                                                                                                                                                                                                                         |
| `scripts/`                     | Build wrapper, content importers (Python), browser checks, generators; shared helpers in `scripts/lib/`.                                                                                                                                                                                                                                   |
| `tests/`                       | Vitest suites, `routes/` (runs over `dist/`), `fakes/`, `fixtures/`, `helpers/`, screenshot baselines in `screens/`.                                                                                                                                                                                                                       |
| `public/`                      | Static files copied as they are: imported media (`public/m/`), fonts, icons, logos, the tile service worker.                                                                                                                                                                                                                               |
| `docs/`                        | [Architecture](docs/ARCHITECTURE.md), [conventions](docs/CONVENTIONS.md) and the archived records in [docs/history/](docs/history/).                                                                                                                                                                                                       |

## Guides

- [DEVELOPMENT.md](DEVELOPMENT.md): setup, every npm script, tests and browser checks, conventions, adding a page.
- [DEPLOYMENT.md](DEPLOYMENT.md): how `dist/` is built and served, environment variables, caching, and how the
  official maplibre.org deploys.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how a page is built, the layers, primitives and recipes.
- [docs/CONVENTIONS.md](docs/CONVENTIONS.md): the code rules, including the ones that keep the built site unchanged.
- [docs/history/](docs/history/): the Next.js to Astro migration record (`migration/`, including the rollback steps
  and the `baseline/` page list the route tests read), the colour-refresh record (`colour-refresh/`) and archived
  scripts (`scripts/`). Kept for reference and not kept up to date. One file there is live test input:
  `migration/baseline/pages-before.json`, read by `npm run test:routes`, `test:visual` and `scripts/screens.mjs`.

## Notes

- **Content accuracy.** Project descriptions, sponsor tiers, funding pillars, community channels and news were taken
  from maplibre.org (audited 2026-11-04). Governance details (board/TSC members) and the current sponsor list link out
  to maplibre.org rather than being duplicated.
- **Maintainer labels.** Ecosystem items are tagged _Official project_, _MapLibre organization_ or
  _Community / third-party_.
- **Exploded view** is a conceptual composition of a map, not MapLibre's internal render pipeline.
- **Accessibility.** Reduced motion turns off tours, auto-rotation and scroll-linking; all controls are labelled
  buttons; maps use cooperative gestures so page scroll is never trapped; WebGL 2 fallbacks are shown when unsupported.
- **Trusted by.** The home page marquee and ecosystem counts come from [Make with MapLibre](https://makewithmaplibre.com/)
  (`npm run import:makewith`). Directory data is CC-BY-4.0 (Make with MapLibre, by Birk Skyum); logos are trademarks of
  their owners.
- **Data attributions:** © OpenStreetMap contributors / OpenMapTiles via OpenFreeMap; Mapzen Terrain Tiles; EOxCloudless 2016
  (Sentinel-2 cloudless) by EOX IT Services GmbH, CC BY 4.0 (EOX's layers from 2018 onwards are licensed
  CC BY-NC-SA 4.0, for non-commercial use only); USGS earthquake feed;
  MapLibre demotiles; Natural Earth populated places (public domain, trimmed to `public/data/city-lights.geojson`) for
  the hero night lights.
