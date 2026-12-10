# Code conventions

These rules were written for the 2026 code-quality refactor, from the code at commit fcc5606, and every later change
is held to them. Each rule names the file that already does it best. Line numbers and counts are as of fcc5606 and
drift as the code changes; the file names are the point. `inventory.txt` and `PLAN.md`
are the refactor's planning records, kept outside the repo.

Where the codebase is inconsistent, a rule picks the majority or the safer form and says so. Rules marked **HARD**
protect "no behaviour change"; break one only with the site owner's approval.

## 0. Hard constraints (read first)

1. **HARD: never move or rename a `'use client'` file, and never rename a component it exports.**
   The island id written into the HTML is `<path>#<Export>` (`src/lib/islands/plugin.ts:133`,
   `inventory.txt` F1: 63 ids in `out/`, all of that form). A move changes `data-id` and every
   `data-props` that references it.
2. **HARD: a module you extract out of a client module does NOT get `'use client'`.** It is imported by
   the client module and bundled with it. With the directive it would become a hydration entry
   point listed in `virtual:ml-islands` and be scanned for heaviness (`plugin.ts:25-36, 111-115`).
   Precedent: `components/studio/config.ts`, `share.ts`, `templates.ts`, `codegen/*`,
   `components/sections/heroTrails.ts`, `platformMap.ts` are plain modules used by client modules.
   Exception: an extracted module that _itself_ exports a PascalCase component used from server code
   must stay client; do not create such modules in this refactor.
3. **HARD: keep exported PascalCase components exported where they are.** Server code may render
   them; the plugin only wraps exports it finds with the `FN`/`CONST` regexes (`plugin.ts:19-20`):
   `export function Name(` or `export const Name = (forwardRef|memo|(|function|async)`. Do not
   convert a client component to `export default`, `export { X }` lists or `export const X: FC = ...`
   forms the regex does not match.
4. **HARD: CSS order is behaviour.** Do not reorder rules, move rules between files, or change the
   import order in `src/layouts/BaseLayout.astro:6-21`. Comment-only CSS edits are safe (the build
   minifies comments away; verify with `outdiff.sh`, which compares per-page CSS bytes).
5. **HARD: code inside template strings is visitor-facing text.** `components/demos/gallery/demos.ts`
   (`code:` fields), `gallery/pages.ts`, `studio/codegen/*` outputs, `studio/templates.ts`,
   `lib/navTheme.ts:84` and `lib/heroEnd.ts` (inline scripts) are output, not source to tidy.
   Do not reformat, rename or "deduplicate" anything inside them.
6. **HARD: tests that read source text pin text to a file** (28 files, `inventory.txt` F7). When code a
   test greps for moves, update the test's path in the same commit; never let a `not.toMatch` test go
   vacuous by pointing it at a file that no longer holds the code. Test count must not change.
7. **HARD: comments and docs pass the inclusive-language test** (`tests/guidelines-rules.test.tsx`, "Language":
   scans `src`, `scripts`, `tests`, every `.md` under `docs/`, `docs/history/scripts/`, `README.md`, `DEVELOPMENT.md`,
   `DEPLOYMENT.md`).

## 1. Files and folders

- One component group per folder under `src/components/<group>/`; a feature with internals gets its own
  subfolder (`studio/codegen/`, `demos/gallery/`, `product/content/`).
- **Component files are PascalCase** and named after their main export (`ui/Section.tsx`,
  `maps/LiveMap.tsx`). **Hooks are `useX.ts`** (`studio/useHistory.ts`, `maps/useMapMotion.ts`).
- **Plain modules are camelCase** (`heroTrails.ts`, `platformMap.ts`, `tileThemes.ts`, `martinTrips.ts`,
  `logoPaths.ts`; 5 camelCase vs 1 kebab `site/nav-data.ts`). Exception: files named after a slug keep
  the slug (`product/content/gl-js.tsx`, `content/munich-route.ts`). New files follow camelCase;
  existing kebab files are not renamed for its own sake (renames change chunk names).
- Extracted internals of a large component sit beside it, named `<Component><Part>.ts(x)`
  (e.g. `studio/StudioPanel.tsx`, `sections/heroTour.ts`), not in a generic `utils.ts`.
- Generic helpers used by two or more groups go to `src/lib/` (framework-free) or `src/lib/hooks.ts`
  (React hooks); group-specific helpers stay in the group.
- `src/content/` holds data and copy only; it may import types and `lib/` helpers, not components
  (current exception: `content/footnotes.tsx:2` renders `SmartLink`).

## 2. Component size and splitting

- A component function over ~250 lines, or a file over ~600 lines that mixes data, pure functions and
  JSX, is a split candidate. Split **in this order**: module-level data -> pure functions -> custom hooks
  -> sub-components. Data and pure functions are free to move (no React semantics); hooks and
  sub-components need the `dist/` diff and jsdom tests.
- Precedent for a good split: Studio's support modules (`config.ts` options, `share.ts` link encoding,
  `codegen/<target>.ts` one per target, `atoms.tsx` small controls, `devices.tsx` frames).
- **Extract a custom hook** when a group of `useState`/`useRef`/`useEffect` serves one concern
  (e.g. "map lifecycle", "share link", "URL hash"). Name it `use<Concern>` and keep it in the same
  folder. Keep effect order: React runs effects in declaration order, so a hook that holds effects
  formerly interleaved with others must be called at the same point. Model: `lib/hooks.ts`
  `useNearView` / `useSaveData` feeding `useMapLibre`.
- **Extract a sub-component** only along an existing JSX landmark (`<aside className="ml-studio__panel">`,
  `<section className="ml-studio__stage-wrap">`, `Studio.tsx:712, 1375`). A sub-component must render
  the same elements in the same order; wrapping in an extra component is fine, adding a DOM element or
  a Fragment around an array is not (it can change `useId` values and the HTML).
- Prefer passing a small typed object over 20 loose props when a sub-component needs much of the parent's
  state; do not introduce a new React context for a one-file split.

## 3. Props and types

- Props are typed inline in the signature with JSDoc only on non-obvious props (majority: 75 inline vs 4
  named `*Props` types). Model: `ui/Section.tsx:9-31` (`fill` documented, the rest self-evident).
  Use a named `interface XProps` once the list passes ~8 props or is shared (`maps/LiveMap.tsx:18`).
- Domain types live with their data: `content/projects.ts` (`ProjectSlug`), `studio/codegen/types.ts`,
  `content/guidelines/types.ts`. Shared geo types go in `src/lib` (one `LngLat`, one camera-view type;
  today `LngLat` is declared in `lib/sun.ts:9` and `lib/trail.ts:6`, and the same optional-pitch camera
  shape in `maps/LiveMap.tsx:11`, `demos/gallery/demos.ts:59`, `brand/LiveDataMap.tsx:69`).
- `import type` for type-only imports (used throughout, e.g. `views/RootBody.tsx:1`); the islands plugin
  relies on it to skip type imports when judging heaviness (`plugin.ts:47-48`).
- No `any` (5 today) and no `@ts-ignore`; a justified eslint-disable carries a reason after `--`
  (`lib/clientOnly.tsx:8` is the model; the 4 `react-hooks/exhaustive-deps` disables lack one).

## 4. Hooks and helpers placement

- Browser-state hooks go in `lib/hooks.ts` (`useInView`, `useReducedMotion`, `useMediaQuery`).
  Inline `window.matchMedia('(prefers-reduced-motion: reduce)').matches` inside an effect is fine for a
  one-shot read; for a reusable one-shot read add one `prefersReducedMotion()` to `lib/` rather than
  copying the query string (9 copies, `inventory.txt` F3).
- Colour maths (hex -> rgb, WCAG contrast) belongs in one `lib/colour.ts`; easing/lerp in one
  `lib/ease.ts`. The _formatting_ of a result (e.g. `"RGB 1 2 3"`, `"6.5:1"`) stays with its caller.
- Scripts share helpers through `scripts/lib/*.mjs` (`lib/contrast.mjs` is the model: one export,
  header says who uses it and how). Functions passed to `page.evaluate` must be self-contained; do not
  "share" code into them by import.

## 5. Comments (why, not what)

- Every module starts with a block comment saying what it is for and anything surprising about how it
  is used. Models: `src/middleware.ts:3-7`, `lib/islands/wrap.ts:7-11`, `scripts/build.mjs:1-4`,
  `lib/hooks.ts` `useMapLibre` doc, `content/sections.ts:11-14`.
- Exported functions and components get a one-sentence JSDoc that says what they return or render and
  any contract ("Always true when `active` is false", `lib/hooks.ts:96-99`). Do not restate the name.
- Inline comments explain _why_: a browser quirk, a test that pins it, a measured number
  (`astro.config.ts:44-55`, `lib/islands/plugin.ts:78, 91`). No commented-out code; no history
  ("was", "used to", "after review round 2") except when the old behaviour is a live compatibility
  promise (Next.js parity, old URLs), which this codebase states deliberately.
- Refer to files by repo path (`src/lib/seo.ts`), never to stray reports by id (`ASSUMPTIONS A-09`,
  `DECISIONS_PENDING D-08`): inline the reason instead, because those reports may be archived.
- Section dividers inside long files use the existing form `/* ---------- Name ---------- */`
  (`Studio.tsx:73`, `base.css:137`). Do not leave empty headers (`pages.css:31-32, 92-95`).

## 6. CSS

- Tokens only: colours, spacing, radii, motion come from `var(--ml-*)` in `tokens.css`; raw hex outside
  `tokens.css` needs a comment saying why (e.g. a third-party brand colour). Tests enforce defined
  tokens and ban retired names (`tests/tokens-usage.test.ts`).
- Class names `ml-<block>__<element>--<modifier>`; state in data attributes. One root block per file
  (`tests/css-collisions.test.ts`; it reads only the top level of `src/styles/`, so keep stylesheets flat
  in that folder, do not add subfolders).
- A stylesheet's sections follow its components and say which component they style
  (`base.css:470` "Card (components/ui/Card)", `base.css:856` "Stat strip (components/ui/StatStrip)").
- Formatting: Prettier (`.prettierrc.json`: single quotes, width 130, trailing commas). The repo is
  Prettier-clean and `npm run format-check` (the official pull-request check) must pass; `npm run format` fixes it.

## 7. Scripts and tests

- A script starts with a comment: what it checks, what it needs (server, Chrome, env vars), how to run
  it, exit codes. Model: `scripts/check-menus.mjs:1-7`, `scripts/build.mjs:1-4`.
- Env overrides use `process.env.X ?? default`; keep defaults loopback-only (`127.0.0.1`).
- Tests: `describe` per subject, `it('<behaviour in plain words>')` (`tests/lib.test.ts`). jsdom suites
  start with `// @vitest-environment jsdom`. Fakes live in `tests/fakes/`, shared helpers in
  `tests/helpers/` (Studio's are in `tests/helpers/studio.ts`).
  A skipped test names its `tests/FINDINGS.md` item (`guidelines-rules.test.tsx:175`).

## 8. Import order

Observed majority (75 of ~125 component files start with `react`): group, in this order, with no blank
lines required between groups:

1. `react` and React types
2. third-party packages (`maplibre-gl`, `three`, `gsap`)
3. `@/lib/*`
4. `@/content/*`
5. `@/components/*`
6. relative `./` (same folder)
7. side-effect CSS imports last (`brand/DesignGuide.tsx:3` puts it third; move it last only when touching the file).

Use `@/` for anything outside the current folder; `../` only inside a feature folder's own subfolder
(`product/content/*.tsx` is the existing case). Only reorder imports in files a step already edits:
import order changes module evaluation order, which matters for the islands registry
(`lib/islands/shared.tsx:12-13`), so leave side-effect and `wrap`/`shared` imports where they are.
