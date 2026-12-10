# Architecture

A static Astro 5 site with React 19 components, live MapLibre GL JS maps, Three.js for the exploded map, and
GSAP for scroll-driven motion. Content is data; components are layered from generic to specific.

## How a page is built

1. `src/pages/<route>/index.astro` imports the page's view and metadata from `src/views/<route>/Page.tsx`
   (and `getStaticPaths` from its `generateStaticParams` for dynamic routes).
2. `src/layouts/BaseLayout.astro` writes `<head>` from that metadata (`src/lib/seo.ts`, the same merge rules
   Next.js used), the fonts (`styles/fonts.css`, self-hosted), and the global CSS in a fixed order.
3. `src/views/RootBody.tsx` renders the React tree: menu, search, `<main>`, footer, inside `PageRoot`, which
   provides the current path (`usePathname()` from `@/lib/navigation`) and the island counter.
4. React renders that tree to static HTML. Components from `'use client'` modules become **islands**: the build
   plugin (`lib/islands/plugin.ts`) wraps their exports on the server, so each one renders as
   `<ml-island data-id data-props>` (display: contents) with its HTML inside. Props cross like React Server
   Components: server components inside props run on the server; client components inside props stay part of
   the island's tree (so contexts such as the scroll story's step keep working). `lib/islands/client.tsx`
   hydrates each island in the browser.
5. `lib/islands/css.ts` lets CSS sibling and child selectors (`A + B`, `A > B`, `:has(> B)`) also match through
   an island wrapper, so the stylesheets stay exactly as written.
6. `src/middleware.ts` moves a page's meta refresh and canonical link into `<head>`, as React 19 did under Next.

## Layers

```
src/
├─ pages/                Astro routes, OG image endpoints (opengraph-image.ts), design-guidelines.md.ts
├─ layouts/              BaseLayout.astro
├─ views/                One React page body per route, with its metadata; RootBody.tsx (the shared frame)
├─ content/              Data and copy (single source of truth)
│  ├─ links.ts           Every URL used on the site
│  ├─ projects.ts        The five official projects + ecosystem integrations
│  ├─ community.ts       Sponsorship tiers, channels, ways to contribute, socials
│  ├─ platforms.ts       Platform install/code snippets
│  ├─ layers.ts          Exploded-map layer descriptions
│  ├─ site.ts            Typed accessors for imported content (server-only)
│  ├─ guidelines/        The design guidelines, one module per part (designGuidelines.ts assembles them)
│  └─ generated/*.json   Imported from maplibre.org — do not edit by hand (schemas: src/content.config.ts)
├─ lib/                  Framework-free utilities
│  ├─ maplibre.ts        Lazy MapLibre loader, WebGL check, idle helpers
│  ├─ mapStyles.ts       Tile/terrain/imagery sources, skies, decorateStyle(), layer grouping
│  ├─ hooks.ts           useMapLibre, useInView, useReducedMotion, useShuffled, useGitHub …
│  ├─ islands/           Server/client boundary: plugin, serializer, hydrator, CSS step
│  ├─ seo.ts             Head tags from page metadata
│  ├─ navigation.ts      usePathname, useRouter, notFound
│  └─ avatars.ts
├─ components/
│  ├─ ui/                Design-system primitives (no MapLibre knowledge)
│  ├─ maps/              MapFrame, LiveMap, useMapMotion
│  ├─ site/              Nav, Footer, PageHero, CodeBlock, Icons, Logo
│  ├─ sections/          Homepage sections (Hero, EcosystemMap, Platforms, Community, Sponsorship…)
│  ├─ demos/             Interactive demos (gallery/, QuickstartDemo, StyleEditor, ProjectDemo)
│  ├─ exploded/          The signature exploded map (capture → Three.js scene → controls)
│  ├─ product/           Apple-style product page template; content/ holds one module per product
│  └─ content/           Renderers for imported content (Prose, PostList, PeopleGrid, SponsorWall…)
└─ styles/               tokens.css → base.css → site/home/exploded/pages/content/product.css
```

The code rules, and the ones that keep the built site unchanged, are in [CONVENTIONS.md](CONVENTIONS.md).

Dependencies only point downwards: `pages → views → components → content/lib`. `ui/` and `maps/` never import from `sections/`.

## Primitives (`@/components/ui`)

| Component                              | Use it for                                                                                                                              |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `SmartLink`                            | **Every** link. Internal → a plain anchor (`ui/Link`); external → new tab with `rel="noopener"`. ESLint warns on raw `target="_blank"`. |
| `ButtonLink`, `ArrowLink`, `ButtonRow` | Call-to-action buttons and arrow links (`arrow` picks ↗ vs →).                                                                          |
| `Section`                              | Section wrapper; `theme` (`light`, `paper` or `dark`) also sets the nav colour.                                                         |
| `SectionHeader`                        | Eyebrow + title + lead.                                                                                                                 |
| `LinkRows`                             | Hairline-separated lists of links (news, channels, docs).                                                                               |
| `FeatureCards`                         | Grid of linked feature cards.                                                                                                           |
| `Tag`                                  | Labels, including maintainer tags (`official`, `org`, `third`).                                                                         |
| `StatStrip`                            | A row of big figures with labels (homepage proof strip, About at-a-glance, directory stats).                                            |

## Maps (`@/components/maps`)

- **`<LiveMap>`** — use for any map that is not a bespoke experience. Handles lazy creation, WebGL fallback,
  loading state, globe/sky/terrain (`decorateStyle`), cooperative gestures and ambient motion that pauses offscreen.
  Use `onReady(map, ml)` for imperative additions (markers, layers) and return a cleanup.
- **`useMapMotion(map, 'spin' | 'orbit')`** — ambient motion for custom maps.
- **`useMapLibre`** (in `lib/hooks`) — lower level, for complex experiences (hero tour, gallery, exploded view).

Respect `prefers-reduced-motion` (all hooks do) and keep the number of simultaneous maps per page small (≤ 4).

## Recipes

**Add a page** — create `src/views/<route>/Page.tsx` (export `metadata`, compose `PageHero` + `Section`s) and
`src/pages/<route>/index.astro` rendering it like its neighbours. Add it to `components/site/nav-data.ts` and/or
`Footer.tsx`, then run `npm run check`.

**Make something interactive** — put it in a module that starts with `'use client'`. Server code that renders it
gets an island; its props must be data or JSX (no functions), as with React Server Components.

**Add or change a project** — edit `content/projects.ts` (data, install, docs) and the matching entry in
`components/product/content/<slug>.tsx` (hero, highlights, story, bento). Both are keyed by `ProjectSlug`, so TypeScript
flags a missing project.

**Add a gallery demo** — append to `demos` in `components/demos/gallery/demos.ts`: a style, camera, optional
`transform`, `setup()` returning `{ cleanup, options }`, code snippet and the official example slug.

**Change a menu or overview page** — edit `components/site/nav-data.ts`. The mega menu _and_ the `OverviewIndex` at the
top of each overview page (/explore, /developers, /community, /about) render from it, so they always match.

**Change a link** — most URLs live in `content/links.ts`, but some views, sections and demos still hard-code theirs
(and the site origin is kept in `lib/seo.ts`, `content/links.ts` and `astro.config.ts`): search the tree before changing one.

**Refresh imported content** (news, roadmap, team, sponsors, jobs, reports, brand) — `npm run import:content`.

**Design tokens** — colours, type scale, spacing, radii and motion live in `styles/tokens.css`.

## Quality gates

```bash
npm run check   # tsc + astro check → lint → test → build → check:site (links, anchors, assets) → route smoke tests
npm run format  # Prettier
```

`scripts/baseline.mjs`, `compare-baseline.mjs` and `compare-pages.mjs` compare any two builds (head tags, text, links,
screenshots); they were used to prove the Astro build matches the Next.js one. The user-flow and performance
comparisons (`interactions.mjs`, `lighthouse.mjs`) are archived in `docs/history/scripts/` and no longer maintained.
