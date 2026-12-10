# Development

How to set up, run, test and change the site. For what the site is and the folder map, see [README.md](README.md);
for building and serving `dist/`, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Setup

- **Node.** The repo does not pin a Node version (no `engines`, `.nvmrc` or `.node-version`). Astro 5.7 needs
  Node `^18.17.1 || ^20.3.0 || >=22.0.0` and npm 9.6.5 or later (`node_modules/astro/package.json`). The official
  maplibre.org builds with Node 24, and Node 24 is what this repo is checked with.
- **Python 3** for the content importers (`npm run import:*`) and for the loopback file server the browser checks start.
- **Install** from the lockfile:

  ```bash
  npm ci
  ```

  `postinstall` runs `scripts-copy-worker.mjs`, which copies MapLibre's web worker to `public/maplibre-gl-worker.mjs`
  (gitignored). `predev` and `prebuild` run it again, so the worker always matches the installed `maplibre-gl`.

## npm scripts

Everything below is a script in `package.json`; run it as `npm run <name>` (`npm start` for `start`).

### Run

| Script                              | What it does                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dev`                               | `astro dev` on http://127.0.0.1:3000 (loopback only, set in `astro.config.ts`).                                                                                                                                                                                                                                                      |
| `build`                             | `node scripts/build.mjs`: `astro build` into `.dist-next/`, then swaps it in for `dist/` once it has finished, so a server on `dist/` never sees a half-built folder. Exits 1 if the build prints a warning (`[WARN]` or `warning:`); that build has already replaced `dist/`. A build that fails outright leaves `dist/` as it was. |
| `start`                             | `npx serve@14 dist -c ../serve.json -l tcp://127.0.0.1:3000`: serves the built `dist/` with the cache headers in `serve.json` (see DEPLOYMENT.md).                                                                                                                                                                                   |
| `preview`                           | `astro preview` of the built site.                                                                                                                                                                                                                                                                                                   |
| `predev`, `prebuild`, `postinstall` | Run `scripts-copy-worker.mjs` (see Setup). npm runs them for you.                                                                                                                                                                                                                                                                    |

`dev` and `start` both use port 3000. To run a second server next to one that is already on 3000, pick another
loopback port, for example `npx astro dev --port 4490` or `npx serve@14 dist -c ../serve.json -l tcp://127.0.0.1:4490`.

### Check lanes

| Script          | What it does                                                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check`         | The main gate, in order: `typecheck`, `lint`, `test`, `build`, `check:site`, `test:routes`. Stops at the first failure.                                                       |
| `typecheck`     | `tsc --noEmit && astro check`.                                                                                                                                                |
| `lint`          | `eslint src` (TypeScript, React, hooks, an a11y subset, Astro; warns on a raw `target="_blank"`).                                                                             |
| `test`          | `vitest run`: every `tests/**/*.test.ts(x)` except `tests/routes/`.                                                                                                           |
| `test:routes`   | `vitest run --config vitest.routes.config.ts`: `tests/routes/routes.test.ts` over the built `dist/` (run `build` first).                                                      |
| `test:coverage` | `vitest run --coverage` (v8; thresholds in `vitest.config.ts`). Writes `coverage/`, which is gitignored.                                                                      |
| `check:site`    | `scripts/check-site.mjs` over `dist/`, no server: every internal link and `#anchor` resolves, every local asset exists, one `<h1>` per page.                                  |
| `format`        | `prettier --write .`                                                                                                                                                          |
| `format-check`  | `prettier --check .`, the check the official maplibre.org pull-request workflow runs. Not part of `check`; run it before you open a pull request. `format:check` is the same. |

### Browser lanes

These drive a real headless Chrome through `puppeteer-core` (a devDependency). They serve the folder they are given
with `python3 -m http.server --bind 127.0.0.1` on a free port (`scripts/lib/browser.mjs`), or use a URL you pass.

| Script           | What it does                                                                                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check:browser`  | `scripts/check-browser.mjs dist`: every island hydrates, no page or console errors, fonts load, the menu and footer take the tone of the section under them, maps draw, Explode and Auto-play work.                                                      |
| `check:dev`      | The same checks against `astro dev`, started on a free 127.0.0.1 port.                                                                                                                                                                                   |
| `check:menus`    | `scripts/check-menus.mjs dist`: the top menu, mega panels, burger panel and section bar at every width from 320 to 1920 px. `--shots` saves screenshots to `/tmp/menus/`.                                                                                |
| `check:contrast` | `scripts/check-contrast.mjs dist --pages ...`: WCAG AA text contrast on 19 key pages.                                                                                                                                                                    |
| `check:ratio`    | `scripts/bg-ratio.mjs dist`: the share of white, paper and dark section backgrounds against the brand proportion.                                                                                                                                        |
| `check:bars`     | `scripts/check-bars.mjs dist`: the top menu and section bar while scrolling (no gap, right tone, black not navy).                                                                                                                                        |
| `test:screens`   | `scripts/test-screens.mjs dist`: every template at 390, 768, 1440 and 1920 px, asserted (errors, sideways scroll, tones, fonts, maps ready, contrast) and compared with `tests/screens/baseline/`. New shots go to `tests/screens/latest/` (gitignored). |
| `test:smoke`     | `test-screens.mjs --smoke` on the home page and the six product routes: every check, no screenshot comparison.                                                                                                                                           |
| `test:visual`    | `scripts/visual.mjs`: full-page screenshots of one page per template against a reference build, by default `../backups/baseline-out` (outside the repo); set `VISUAL_BASELINE` to another folder or URL.                                                 |
| `check:og`       | `scripts/check-og-img.mjs [base-url]`: the link-preview images on the brand pages load. Needs a running server; the default URL is http://127.0.0.1:3000, so pass your own, for example `npm run check:og -- http://127.0.0.1:4490`.                     |
| `check:all`      | `check`, then `test:coverage`, `check:browser`, `check:menus`, `check:contrast`, `check:ratio`, `check:bars`, `test:screens`, `check:dev`, `test:visual`.                                                                                                |

**Chrome.** Every browser script reads the `CHROME` environment variable; its default is the macOS app
(`/Applications/Google Chrome.app/...`). On Linux, point it at a Chrome or `chrome-headless-shell` binary. The build of
headless shell that matches puppeteer-core 23.11.1 is Chrome 131.0.6778.204; once it is in the puppeteer cache:

```bash
export CHROME=~/.cache/puppeteer/chrome-headless-shell/linux-131.0.6778.204/chrome-headless-shell-linux64/chrome-headless-shell
npm run build && npm run test:smoke && npm run check:menus
```

If it is not cached yet, `npx @puppeteer/browsers install chrome-headless-shell@131.0.6778.204 --path ~/.cache/puppeteer`
downloads it there. `PUPPETEER` overrides which puppeteer-core is loaded (package name or path to its entry file).

`test:smoke` and `test:screens` replace the shots in `tests/screens/latest/` for the screens they run, as they go, and
rewrite `tests/screens/report.md` and `report.json` at the end of every run that completes (results only for the
screens that ran), keeping no backup. To keep the current report, save it to a private folder first and copy it back
after the run, in the same shell: `d=$(mktemp -d) && cp tests/screens/report.md tests/screens/report.json "$d"/`, then
after the run `cp "$d"/report.md "$d"/report.json tests/screens/ && rm -r "$d"`. `test:screens` also writes a baseline
for any screen it runs that has none (with `--approve`, for every screen it runs); before the copy-back, list what it
wrote with `find tests/screens/baseline -type f -newer "$d"/report.md` and check those before keeping them.

## Tests

- **Unit and jsdom suites** (`npm run test`, `vitest.config.ts`): one file per subject in `tests/`. Node is the
  default environment; a component suite opts into a DOM with `// @vitest-environment jsdom` as its first line.
  MapLibre, React Three Fiber, `astro:middleware` and `virtual:ml-islands` are replaced by fakes in `tests/fakes/`;
  shared helpers are in `tests/helpers/`, recorded GitHub responses and the saved footer labels
  (`footer-v1-labels.json`) in `tests/fixtures/`. On this branch the run counts 591 tests, 3 of them skipped; every
  skipped test names its item in [tests/FINDINGS.md](tests/FINDINGS.md).
- **Tests that read source text.** Several suites read files under `src/` and `scripts/` and match their text (for
  example `tests/regressions.test.ts`, `tests/nav-theme.test.ts`). When you move code such a test looks for, update
  the test's path in the same commit, so the test keeps checking the code instead of passing on an empty match.
- **Routes lane** (`npm run test:routes`): every URL of the pre-migration site
  (`docs/history/migration/baseline/pages-before.json`) must still be built with the same title, canonical link and
  redirect; social images, the Markdown export and the 404 page must exist.
- **Manual contrast checkers.** Not wired into `package.json`; run them by hand against a running build after changing
  the home hero or the product heroes:

  ```bash
  npm run build
  npx serve@14 dist -c ../serve.json -l tcp://127.0.0.1:4490 &   # any free loopback port
  node scripts/check-home-hero-contrast.mjs http://127.0.0.1:4490   # home hero copy over every frame of the camera tour (about 110 s per window size)
  node scripts/check-phero-contrast.mjs http://127.0.0.1:4490       # product heroes and the home hero, at every scroll position
  node scripts/check-phero-copy.mjs http://127.0.0.1:4490           # the pinned product hero copy stays put and visible
  ```

  Each script's header lists its options (`--viewports`, `--routes`, `--json`, `--shots`...). They need `CHROME` as above.
  Stop the server you started when you are done.

## Other scripts

| Command                                                                                 | What it does                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run import:content`                                                                | `scripts/import-content.py`: refreshes `src/content/generated/{news,people,roadmap,pages}.json` and `public/m/` from https://maplibre.org. Rewrites links to the new routes and keeps an allowlist of HTML tags. |
| `npm run import:makewith`                                                               | `scripts/import-makewith.py`: `src/content/generated/makewith.json` and `public/logos/trusted/` from Make with MapLibre. Edit its `TRUSTED` list to change the home page marquee.                                |
| `node scripts/github-snapshot.mjs`                                                      | Rebuilds `src/content/generated/github-snapshot.json` (stars, releases, contributors shown before live data arrives) from `tests/fixtures/github/`.                                                              |
| `node scripts/make-favicon.mjs`                                                         | Writes `public/favicon.ico` from `public/icons/app/ml-app-icon-{16,32}.png`. Run it again when those PNGs change.                                                                                                |
| `python3 scripts/make-slides.py`, then `node scripts/slide-previews.mjs`                | The slide decks on /brand-assets/ (`public/brand/slides/`) and their preview images.                                                                                                                             |
| `node scripts/baseline.mjs`, `compare-baseline.mjs`, `compare-pages.mjs`, `screens.mjs` | Compare two builds (head tags, text, links, screenshots). Used to prove the Astro build matched the Next.js one.                                                                                                 |

Scripts that are no longer used are archived in [docs/history/scripts/](docs/history/scripts/); they are not wired into
`package.json` and their paths are as they were.

## Conventions

Read [docs/CONVENTIONS.md](docs/CONVENTIONS.md) before changing code. The rules that matter most, because breaking
them changes the built site:

- **The island id trap.** Each island in the HTML is written as
  `<ml-island data-id="src/<path of the file>#<ExportName>" data-props=...>` (`src/lib/islands/plugin.ts`). Moving or
  renaming a `'use client'` file, or renaming a component it exports, changes every `data-id` and every `data-props`
  that refers to it, on every page that uses it. Keep client components exported as `export function Name(` or
  `export const Name = ...` (the forms the plugin matches). A plain module split out of a client module does **not**
  get `'use client'`: with it, it would become a hydration entry of its own. Island props must be data or JSX, never
  functions (a build error, `src/lib/islands/serialize.ts`).
- **CSS order is behaviour.** The import order in `src/layouts/BaseLayout.astro` is the cascade order. Don't reorder
  it or move rules between stylesheets.
- **Template strings in the gallery and Studio are visitor-facing code samples**, not source to tidy.
- **Inclusive language** in code, comments and docs is a test (`tests/guidelines-rules.test.tsx`, "Language"): it
  scans `src`, `scripts`, `tests`, every `.md` under `docs/`, the archived scripts, and `README.md`, `DEVELOPMENT.md`
  and `DEPLOYMENT.md`.

To prove a refactor changed nothing, build both sides into folders outside the checkout
(`npx astro build --outDir <abs path>`) and compare them file by file. **News stale note:** a news post more than two
years old at build time shows a "This post is from <year>" note (`src/views/about/news/[slug]/Page.tsx`). The note is
decided by the build machine's clock, so two builds made on different days can differ on the posts that crossed the
two-year line in between. Compare builds made on the same day.

## How to

**Add a page.** Create `src/views/<route>/Page.tsx`: a default-export view and a `metadata` export (or
`generateMetadata`, and `generateStaticParams` for a dynamic route). Then add `src/pages/<route>/index.astro`, copied
from a neighbour such as `src/pages/about/index.astro`, so it renders `<BaseLayout metadata>` around
`<PageRoot pathname view props />`. Link it from `src/components/site/nav-data.ts` (menu and overview pages) and/or
the footer, then run `npm run check`. `check:site` fails on a broken link; `test:routes` does not need a change for a
new page. More recipes (interactive parts, projects, gallery demos, links, tokens) are in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#recipes).

**Add a news post.** News is not written in this repo. Posts come from maplibre.org: publish the post there (in the
[maplibre.github.io](https://github.com/maplibre/maplibre.github.io) repository), then run `npm run import:content`,
review the change to `src/content/generated/news.json` and `public/m/`, and run `npm run check`. Each post becomes
`/about/news/<slug>/`, and `/news/index.xml` and the home page's latest posts pick it up. Don't edit
`src/content/generated/*.json` by hand: the next import overwrites it.
