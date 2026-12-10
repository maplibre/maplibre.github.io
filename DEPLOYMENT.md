# Deployment

The site is a folder of static files. Build `dist/`, then serve it from any static host: there is no server code,
no database and no runtime environment. For setup and the other scripts, see [DEVELOPMENT.md](DEVELOPMENT.md).

## Build `dist/`

```bash
npm ci
npm run check    # or just: npm run build
```

- `npm run build` runs `scripts/build.mjs`: `astro build` into `.dist-next/`, then two quick renames swap it in for `dist/` once the
  build has finished, so a server running on `dist/` never sees a half-built folder. If `astro build` fails, `dist/`
  keeps the previous site. If it succeeds but prints a warning (`[WARN]` or `warning:`), the new site is swapped in
  first and the script then exits 1: treat that exit as "do not publish", even though `dist/` already holds the new build.
- `npm run check` adds the type check, lint, unit tests, the link and asset check over `dist/` (`check:site`) and the
  route tests (`test:routes`). Run it before you publish a build.
- `dist/` has one folder per page with an `index.html`, trailing-slash URLs, `404.html` (and a copy at
  `404/index.html`), hashed bundles in `_astro/`, self-hosted fonts in `fonts/`, the imported media in `m/`, the
  social images, `news/index.xml`, `design-guidelines.md`, the MapLibre worker `maplibre-gl-worker.mjs` and the tile
  service worker `tile-sw.js`. It is about 210 MB, most of it `m/`.
- The build reads the machine's clock once: news posts more than two years old get a "This post is from <year>"
  note. Rebuild now and then so that note stays current.

## Environment variables

All are optional and read **at build time** only; with none set, the output is the plain maplibre.org build. They are
all `PUBLIC_*`, so their values end up in the built pages: never put a secret in one. The repo has no `.env` file.

| Variable                  | Default                             | Effect                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_BASE_PATH`        | empty (site at the domain root)     | Serve the site under a sub-path, for example `/maplibre-org` for a GitHub project page. Sets Astro's `base` (`astro.config.ts`) and prefixes the logo, trusted-by logos, map worker, tile service worker and city-lights data. Head URLs (canonical, og:url) stay the site's own. Known gap: fonts are referenced as `/fonts/...` (`src/styles/fonts.css`, the preloads in `src/layouts/BaseLayout.astro`) and do not get the prefix. |
| `PUBLIC_ANALYTICS_DOMAIN` | unset (no analytics)                | Turns on the cookieless Plausible-compatible script (`src/views/RootBody.tsx`, `src/lib/analytics.ts`) with this `data-domain`, for example `maplibre.org`.                                                                                                                                                                                                                                                                           |
| `PUBLIC_ANALYTICS_SRC`    | `https://plausible.io/js/script.js` | The analytics script URL, for a self-hosted instance. Only used when `PUBLIC_ANALYTICS_DOMAIN` is set.                                                                                                                                                                                                                                                                                                                                |

The old Next.js names (`NEXT_PUBLIC_ANALYTICS_DOMAIN`, `NEXT_PUBLIC_ANALYTICS_SRC`, `NEXT_PUBLIC_BASE_PATH`) are no
longer read. Example:

```bash
PUBLIC_ANALYTICS_DOMAIN=maplibre.org npm run build
```

## Serve locally

```bash
npm start        # npx serve@14 dist -c ../serve.json -l tcp://127.0.0.1:3000
```

The server listens on 127.0.0.1 only. To use another port, run the same command with a different
`-l tcp://127.0.0.1:<port>`. `npm run preview` (`astro preview`) also works but does not apply `serve.json`.

### Caching (`serve.json`)

`serve.json` at the repo root sets `Cache-Control: public, max-age=31536000, immutable` on `_astro/**` and
`fonts/**`. Every file there has a content-hashed name, so a changed file always gets a new URL. Everything else
(HTML, both workers, `/brand/*.svg`, `m/` and the rest) gets no `Cache-Control` rule and is revalidated (`304`). serve 14 resolves `-c`
relative to the served folder, which is why `start` passes `-c ../serve.json`.

`serve.json` is read only by `serve`. On another host, set the same two rules in that host's own header config. On
GitHub Pages it cannot be set at all: Pages sends its own short cache lifetime on every file and has no custom headers.

## How the official maplibre.org deploys

Read from [maplibre/maplibre.github.io](https://github.com/maplibre/maplibre.github.io) (its
[build-deploy.yml](https://github.com/maplibre/maplibre.github.io/blob/main/.github/workflows/build-deploy.yml) and
[build.yml](https://github.com/maplibre/maplibre.github.io/blob/main/.github/workflows/build.yml), checked 2026-12-02, re-read 2026-12-03):

- It is an Astro site too. GitHub Actions builds it and publishes it to GitHub Pages under the custom domain
  `maplibre.org`.
- On every pull request to `main` (`build.yml`): checkout, Node 24, `npm ci`, `npm run build`, `npm run format-check`.
- On every push to `main` (`build-deploy.yml`): the same steps, then
  [peaceiris/actions-gh-pages](https://github.com/peaceiris/actions-gh-pages) `v4.1.0` pushes `./dist` to the
  `gh-pages` branch with the workflow's built-in `GITHUB_TOKEN` and `cname: maplibre.org`. No other secret is used.

### The same for this site

This repo has no workflow file and no git remote. A workflow modelled on theirs would differ only in the build step:

```yaml
# .github/workflows/build-deploy.yml (not in the repo; see "What it would take" below)
name: Build & Deploy
on:
  push:
    branches: [main]
permissions:
  contents: write # lets GITHUB_TOKEN push the gh-pages branch
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7.0.1
      - uses: actions/setup-node@v7.1.0
        with:
          node-version: '24'
      - run: npm ci
      - run: npm run check # build + all checks; dist/ is the site
      - run: npm run format-check
      - uses: peaceiris/actions-gh-pages@v4.1.0
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
          cname: maplibre.org
```

Differences from theirs, and why:

- `npm run check` instead of `npm run build`: our build is part of `check`, which also runs the type check, lint,
  unit tests, link check and route tests. `npm run format-check` and `publish_dir: ./dist` are the same as theirs
  (Astro writes the site to `dist/`, `astro.config.ts`).
- `actions-gh-pages` adds a `.nojekyll` file by default. Keep it: without it, Pages runs Jekyll, which drops folders
  that start with `_`, such as `_astro/`.
- The pull-request workflow would be the same file without the deploy step, on `pull_request`.

### What it would take

Nothing here has been run, pushed or deployed. Before this site can replace the official one, the site owner (with the
MapLibre maintainers who own maplibre.org) would need:

1. A GitHub repository for this code, with the workflow above committed, and Actions allowed to write to the repo
   (Settings > Actions > Workflow permissions, or the `permissions` block above).
2. GitHub Pages set to deploy from the `gh-pages` branch.
3. The `maplibre.org` custom domain moved to that repository. The domain is the official site's today, so this is the
   MapLibre organisation's call. To try it without touching maplibre.org, drop `cname`, set
   `PUBLIC_BASE_PATH=/<repo name>` on the build step and use the project page URL (mind the font gap above).
4. Optional: a Plausible site and `PUBLIC_ANALYTICS_DOMAIN` set on the build step.

No secret, token or credential is needed beyond the built-in `GITHUB_TOKEN`. When adopting the snippet, consider
pinning the actions to commit SHAs and giving `contents: write` only to a separate deploy job, so `npm ci` and the
build do not run with a token that can write to the repo.
