# Stack report (before the migration)

Inspected on 2026-11-14 at the tag `pre-astro-migration-20261114`.

## Summary

A static website made with **Next.js 15.5 (App Router) and React 19**, exported as plain HTML,
CSS and JS to `out/` (`next.config.mjs`: `output: 'export'`, `trailingSlash: true`,
`images.unoptimized`). It is written in TypeScript and styled with hand-written global CSS.
Interactive parts are React client components (`'use client'`):

- live MapLibre GL JS maps;
- a three.js / react-three-fiber scene;
- the Quickstart code builder;
- search and a command palette.

Content comes from JSON imported from maplibre.org by Python scripts, plus TypeScript data
modules. There is no CI/CD, and no server at run time.

## Findings

| Area                        | Finding                                                                                                                                                                                                                                                                                                                                                                                                                               | Found in                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Languages                   | TSX 19,233 lines (168 files) · TS 9,728 (52) · CSS 17,636 (14) · generated JSON 4,936 lines (5 files, 948 KB) · Python 3 tooling scripts · Node `.mjs` 3 check scripts · tests 23 `.ts` files                                                                                                                                                                                                                                         | `src/`, `scripts/`, `tests/`                            |
| Framework                   | `next` ^15.5.29, `react` / `react-dom` ^19.3.1                                                                                                                                                                                                                                                                                                                                                                                        | `package.json`                                          |
| Other runtime libraries     | `maplibre-gl` ^6.16, `@maplibre/maplibre-gl-geocoder` ^1.9.4, `@maplibre/maplibre-gl-directions` ^0.10.1, `three` ^0.187 + `three-stdlib` ^2.36, `@react-three/fiber` ^9.8, `gsap` ^3.15                                                                                                                                                                                                                                              | `package.json`                                          |
| Build tool                  | Next's webpack build with static export. `scripts-copy-worker.mjs` copies the MapLibre CSP worker to `public/maplibre-gl-worker.mjs` (`predev`, `prebuild`, `postinstall`)                                                                                                                                                                                                                                                            | `package.json`, `next.config.mjs`                       |
| Package manager and runtime | npm (`package-lock.json`). Node 18.20.2 locally. No `engines` field and no `.nvmrc`; the README says "Node ≥ 18.18"                                                                                                                                                                                                                                                                                                                   | `README.md`                                             |
| Routing                     | File-based App Router: 38 `page.tsx` files producing 407 pages, with dynamic segments `[slug]`, `[person]`, `[project]`, `[item]`, `[part]` and `generateStaticParams` with `dynamicParams = false`. 9 `opengraph-image.tsx` routes (extensionless PNG files), the `design-guidelines.md/route.ts` route, `not-found.tsx` (exported as `404.html` and `404/index.html`), and `loading.tsx` (only shown during client-side navigation) | `src/app/`                                              |
| Redirects                   | Static pages that combine a meta refresh, `robots: noindex` and a canonical link: `/explore/`, `/sponsor/`, `/jobs/`, `/projects/[slug]/`, `/news/`, `/news/[slug]/`, `/roadmap/**`, `/categories/[slug]/` (`src/components/site/Redirect.tsx` and the alias pages)                                                                                                                                                                   | `src/app/*`                                             |
| Content                     | `src/content/generated/{news,people,roadmap,pages,makewith}.json` (106 posts and the jobs, reports and privacy pages, all as HTML strings), produced by `scripts/import-content.py` and `scripts/import-makewith.py`. Hand-written data in `src/content/*.ts`: projects, links, brand, footnotes, layers, platforms, tileGrid, devTasks, about, community, and designGuidelines (2,132 lines)                                         | `src/content/`                                          |
| Styling                     | 14 global CSS files imported in a fixed order in `layout.tsx`, plus `maplibre-gl/dist/maplibre-gl.css`. `--ml-*` tokens in `tokens.css` and `ml-*` BEM classes; no Sass, Tailwind or CSS-in-JS. Fonts from `next/font/google` (Inter 400/500/600, JetBrains Mono 400, Alata 400, latin) as the variables `--ml-face-inter`, `--ml-face-mono` and `--ml-face-alata`. `tests/css-collisions.test.ts` guards class collisions            | `src/app/layout.tsx`, `src/styles/`                     |
| Client-side interactivity   | 70 `'use client'` modules, which 80+ server modules import. Two React contexts: `FootnoteScope`, and `StickyStory`'s step context, which client components passed in props as JSX consume. Browser APIs in use: IntersectionObserver, `elementsFromPoint`, WebGL, a service worker, the clipboard, `matchMedia`, `localStorage` (Studio)                                                                                              | `src/components/**`                                     |
| Third-party services        | OpenFreeMap styles and tiles, demotiles, AWS terrain tiles, NASA GIBS imagery, the GitHub REST API (live stars, releases, contributors), Photon geocoding, USGS earthquake GeoJSON, Open Collective links, the Vimeo embed in one post, Plausible analytics (optional)                                                                                                                                                                | `src/lib/*`, `src/components/**`                        |
| Testing and linting         | Vitest 2 (216 tests in 22 files, `@/` alias), ESLint 9 flat config through FlatCompat with `next/core-web-vitals` and `next/typescript`, Prettier 3, `tsc --noEmit`, `scripts/check-site.mjs` (links, anchors and assets in `out/`), `scripts/check-nav.mjs` (menu contrast)                                                                                                                                                          | `package.json`, `eslint.config.mjs`, `vitest.config.ts` |
| Environment variables       | `NEXT_PUBLIC_ANALYTICS_DOMAIN`, `NEXT_PUBLIC_ANALYTICS_SRC`, `NEXT_PUBLIC_BASE_PATH`, `NEXT_DIST_DIR`, `NODE_ENV`; scripts only: `BASE`, `CHROME`, `PUPPETEER`, `VERBOSE`. No secrets                                                                                                                                                                                                                                                 | `grep process.env`                                      |
| CI/CD and deploy            | No pipeline in the repo. "Deploy `out/` to any static host"                                                                                                                                                                                                                                                                                                                                                                           | `README.md`                                             |
| SEO                         | `metadata` and `generateMetadata` on every route: title template `%s · MapLibre`, description, Open Graph, Twitter, canonical links, `robots`, icons, an RSS alternate link, `viewport` and `theme-color`. No sitemap and no `robots.txt`                                                                                                                                                                                             | `src/app/**`                                            |

## Commands, confirmed on 2026-11-14

| Command         | Result                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm ci`        | Passed (in a clean copy made from the backup zip)                                                                              |
| `npm run dev`   | `next dev -H 127.0.0.1 -p 3000` serves the site on loopback                                                                    |
| `npm run build` | Static export to `out/`: 407 HTML pages, 9 OG images, `design-guidelines.md`, `404.html`                                       |
| `npm run test`  | 216 of 216 passed                                                                                                              |
| `npm run check` | Type check, lint, tests, build and check-site all passed. check-site: "Checked 407 pages. No broken links, anchors or assets." |
| `npm start`     | `serve` on 127.0.0.1:3000                                                                                                      |

## Outdated, unusual or risky to migrate

- **`next/og` social images.** They need satori and resvg in Astro. The URLs have no file
  extension (`/products/gl-js/opengraph-image`) and Next adds a `?<hash>` query to them in
  the meta tags.
- **`next/font`.** The font files are generated at build time and preloaded, with fallback
  metrics adjusted to match.
- **`next/link` (39 files) and `next/navigation`** (`usePathname` in 5 client modules,
  `useRouter` in SiteSearch, `notFound` in 7 pages).
- **`next/dynamic` with `ssr: false`** for the 3D scene and the layer demo.
- **`react-dom`'s `preconnect` / `preload`** calls on the home page.
- **Metadata merge rules.** These are Next-specific: which page fields replace the parent's
  Open Graph values, and how the OG image is inherited from the nearest `opengraph-image`.
- **Client components inside server-rendered JSX props** (for example
  `StickyStory visual={…}` and `Bento items[].art`) that read a live context. A naive island
  split would break them.
- **The Node version.** Node 18.20.2 is below Astro ≥ 5.8's minimum (18.20.8). Astro 5.7.14,
  `@astrojs/react` 4.2.x and `@astrojs/mdx` 4.2.x are the newest that support it.
- **The service worker** (`/tile-sw.js`), registered relative to `NEXT_PUBLIC_BASE_PATH`.
- **Large single files:** `Studio.tsx` (1,677 lines), `Hero.tsx` (1,515), `demos.ts`
  (1,456), `pages.ts` (1,077) and `designGuidelines.ts` (2,132).

## Could not determine (assumptions recorded in `ASSUMPTIONS.md`)

- **Production host.** None is configured; assumed to be any static host serving `out/`
  (A-01).
- **Whether `NEXT_PUBLIC_BASE_PATH` is set anywhere.** Assumed to be optional and empty by
  default (A-07).

## Astro compatibility

| Today                               | In Astro                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------- |
| `page.tsx` + `generateStaticParams` | `src/pages/**/*.astro` + `getStaticPaths`                                       |
| `layout.tsx`                        | `src/layouts/BaseLayout.astro`                                                  |
| `metadata` / `generateMetadata`     | The same metadata objects, resolved by `src/lib/seo.ts` and rendered by `<Seo>` |
| Server components                   | Rendered to static HTML on the server (no client JS)                            |
| `'use client'` components           | Hydrated islands, reproduced exactly by `src/lib/islands`                       |
| `next/link`                         | `<a>` (`@/components/ui/Link`); navigation becomes full page loads              |
| `usePathname` / `useRouter`         | `@/lib/navigation`, with the path passed from `Astro.url`                       |
| `next/dynamic` with `ssr: false`    | `@/lib/clientOnly` (React `lazy` after mount)                                   |
| `next/font`                         | The same woff2 files and `@font-face` CSS, self-hosted in `public/fonts`        |
| `next/og`                           | `*.ts` endpoints using satori + resvg, at the same extensionless URLs           |
| `design-guidelines.md/route.ts`     | `src/pages/design-guidelines.md.ts`                                             |
| `not-found.tsx`                     | `src/pages/404.astro` (and `/404/`)                                             |
| `loading.tsx`                       | Not applicable: there are no client-side transitions                            |
| Generated JSON                      | Astro content collections with zod schemas                                      |
