# Migration plan: Next.js 15 → Astro 5 + MDX + TypeScript

Based on `STACK_REPORT.md` and `CODE_REVIEW.md`. Decisions are numbered in `ASSUMPTIONS.md` (A-xx).

## Target structure

```
src/
  pages/        thin .astro routes, the same paths as today with trailing slashes; getStaticPaths
                for dynamic segments; endpoints for OG images (extensionless) and design-guidelines.md
  layouts/      BaseLayout.astro (head, SEO, fonts, CSS order, analytics, nav-theme script, Nav, search,
                Footer, page-wide islands), RedirectLayout.astro (meta refresh + noindex + canonical)
  views/        the React page bodies that were src/app/**/page.tsx: server components, no Next imports;
                each exports its page component and its metadata
  components/   unchanged folders; React server components render to HTML, 'use client' ones are islands
  content/      typed data modules; generated JSON loaded through content collections with zod schemas
                (src/content.config.ts); design guidelines split by part
  lib/          pure TypeScript: islands (boundary, serialization, hydration), seo, navigation, link,
                clientOnly, og, plus the existing modules (mapStyles, tiles, earth, …)
  styles/       the same 14 CSS files, imported once in BaseLayout in today's order, + fonts.css
public/         the same paths; adds /fonts (the woff2 files next/font used to generate)
baseline/       JSON summaries of the old and the new build (not part of the site)
scripts/        the same tools; check-site reads out/ as before; baseline, screens, lighthouse, compare
tests/          Vitest (216 existing tests) + route smoke tests
```

## How each part of the stack is handled

| Part                                             | Decision                                                                                                                                                     | Why                                                           |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Next.js (routing, build, export)                 | Replaced by Astro `output: 'static'`, `trailingSlash: 'always'`, `build.format: 'directory'`, `outDir: 'out'`                                                | The goal of the migration; same URLs and output folder (A-01) |
| React 19                                         | Kept, through `@astrojs/react`                                                                                                                               | Components stay as they are (A-03)                            |
| Server/client split                              | Kept, through `src/lib/islands`                                                                                                                              | Only interactive components ship JS (A-03, A-04)              |
| `next/link`                                      | Replaced by `@/components/ui/Link` (`<a>`)                                                                                                                   | A-05                                                          |
| `next/navigation`                                | Replaced by `@/lib/navigation`; `notFound()` is not needed with getStaticPaths                                                                               | A-06                                                          |
| `next/dynamic`                                   | Replaced by `@/lib/clientOnly`                                                                                                                               | Same behaviour: rendered only after mount                     |
| `next/font`                                      | Replaced by self-hosted copies of the same files                                                                                                             | A-08                                                          |
| `next/og`                                        | Replaced by satori + resvg endpoints                                                                                                                         | A-09                                                          |
| `metadata`                                       | Kept as data; rendered by `seo.ts` + `<Seo>`                                                                                                                 | A-10                                                          |
| `react-dom` preconnect/preload                   | Replaced by `<link>` tags in the home page's head                                                                                                            | Same tags in the HTML                                         |
| CSS                                              | Kept as is, in the same order                                                                                                                                | No visual change                                              |
| Vitest, Prettier, tsc                            | Kept; Vitest gains the Astro-free `@/` alias it already has                                                                                                  | —                                                             |
| ESLint                                           | Kept, as a flat config of `typescript-eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-astro`; `eslint-config-next` and `@eslint/eslintrc` are removed | The Next rules no longer apply                                |
| Import scripts (Python)                          | Kept                                                                                                                                                         | A-12                                                          |
| `next`, `eslint-config-next`, `@eslint/eslintrc` | Removed at the end                                                                                                                                           | Unused after the migration                                    |

## File mapping

| Today                                                                                               | After                                                                                                                                                |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/layout.tsx`                                                                                | `src/layouts/BaseLayout.astro` + `src/views/RootBody.tsx` (Nav, search, main, Footer, the page-wide islands); metadata → `src/views/rootMetadata.ts` |
| `src/app/page.tsx`                                                                                  | `src/pages/index.astro` + `src/views/HomePage.tsx`                                                                                                   |
| `src/app/<path>/page.tsx`                                                                           | `src/pages/<path>/index.astro` + `src/views/<path>/Page.tsx`                                                                                         |
| `src/app/<path>/[param]/page.tsx`                                                                   | `src/pages/<path>/[param]/index.astro` (getStaticPaths from the old generateStaticParams) + `src/views/<path>/[param]/Page.tsx`                      |
| Alias pages (`explore`, `sponsor`, `jobs`, `news/**`, `roadmap/**`, `categories/**`, `projects/**`) | `src/pages/<same path>/index.astro` using `RedirectLayout`                                                                                           |
| `src/app/**/opengraph-image.tsx` (9)                                                                | `src/pages/**/opengraph-image.ts` endpoints, using `src/lib/og.tsx`                                                                                  |
| `src/app/design-guidelines.md/route.ts`                                                             | `src/pages/design-guidelines.md.ts`                                                                                                                  |
| `src/app/not-found.tsx`                                                                             | `src/pages/404.astro` + `src/pages/404/index.astro` + `src/views/NotFoundPage.tsx`                                                                   |
| `src/app/loading.tsx`                                                                               | Removed (A-05)                                                                                                                                       |
| `next.config.mjs`, `next-env.d.ts`                                                                  | `astro.config.mjs`, `src/env.d.ts`                                                                                                                   |
| `src/components/**`, `src/content/**`, `src/lib/**`, `src/styles/**`                                | Same place; imports of `next/*` replaced                                                                                                             |
| `src/content/generated/*.json`                                                                      | Same files, read through `src/content.config.ts` collections                                                                                         |

## Order of work (lowest risk first)

1. Install Astro and set it up beside Next, with strict TypeScript and the `@/` alias. Nothing is served by Astro yet.
2. Write `lib/navigation`, `ui/Link` and `lib/clientOnly`; replace the `next/*` imports in components. Next still builds and the tests pass.
3. Write `lib/islands` (boundary plugin, serializer, hydrator), with unit tests.
4. Write `lib/seo`, BaseLayout, the fonts and the CSS order, and move the layout body into `RootBody`.
5. Move the routes to `views/` + `pages/`, group by group, with each group built and compared:
   1. redirects and 404;
   2. static content pages;
   3. lists (news, people, roadmap, categories);
   4. developers;
   5. community and sponsors;
   6. products;
   7. brand and design guidelines;
   8. home.
6. The OG endpoints and the Markdown endpoint.
7. Content collections with zod schemas for the generated JSON.
8. Remove Next, switch the npm scripts, switch ESLint.
9. Full verification, the report, the README.

## Risks and how each is checked

| Risk                                        | Check                                                                                                                         |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Missing or changed head tags                | `compare-baseline`: title, metas, links and canonical match on all 407 pages                                                  |
| Missing pages, links, anchors or assets     | Page list equality + `check-site.mjs`                                                                                         |
| Changed text or structure                   | `compare-baseline`: text, headings, hrefs, srcs and ids per page                                                              |
| Layout shifts from island wrappers or fonts | `screens.mjs` before and after (47 templates × 2 widths) + pixel diff                                                         |
| Hydration mismatches                        | Console errors per page (`baseline.mjs` records them) must not grow                                                           |
| Broken interactivity                        | Interaction script: Explode / Auto-play, Studio "Get code", gallery copy, search and ⌘K, the data-map menus, tabs, accordions |
| Lost context across islands                 | The StickyStory steps and the footnote numbers, checked in the interaction script and the text compare                        |
| OG images                                   | Each endpoint returns a 1200 × 630 PNG at the same URL                                                                        |
| Performance                                 | `lighthouse.mjs` before and after                                                                                             |

## Changes made to this plan during the work

- The redirect aliases kept their own markup instead of moving to a `RedirectLayout`, because their visible texts differ (A-14).
- `/404/` is a copy of `/404.html` written after the build, because Astro reserves the `404` route name (A-15).
- No content became MDX (A-11, A-22).
- CSS selectors that cross an island edge are handled by a build step rather than by editing the CSS (A-24).
