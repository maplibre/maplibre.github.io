# Findings

Guideline breaks and experience problems found while writing the unit, screen and guideline tests.
None is fixed here (the task was tests only). Each has a skipped or known-exception test that
names it, so fixing it turns that test on.

---

F-01 · minor · guideline (Language: inclusive language)
Where: `src/content/footnotes.tsx:18`, `src/content/footnotes.tsx:98`, `src/lib/mapStyles.ts:44`
Expected: "Use inclusive language" (Writing guideline): no non-inclusive terms in code, copy or comments.
Actual: three links to the Mapzen terrain attribution page use a third-party repository URL whose branch segment is the old default-branch name (`…/joerd/blob/<branch>/docs/attribution.md`). All other code, copy and comments pass.
Why it wasn't fixed: tests-only task
Suggested fix: link to `https://github.com/tilezen/joerd/blob/HEAD/docs/attribution.md`, which GitHub resolves to the default branch.
Test: `tests/guidelines-rules.test.tsx` › Language › "F-01 · no third-party URL names a branch with a non-inclusive term" (skipped)

F-02 · minor · guideline (Colour: tokens and roles) · FIXED (all 213 raw colours now use tokens; see below)
Where: component stylesheets: `home.css` (70 raw hex values), `studio.css` (34), `heroes.css` (33), `product.css` (30), `content.css` (29), `site.css` (14), `pages.css` (14), `base.css` (11), `not-found.css` (5), `map-controls.css` (2)
Expected: "Colour comes from the four brand colours … Interfaces use colour roles, never palette steps, so every surface works in light and dark." (Foundations › Colour)
Actual: about 240 raw hex colours outside `tokens.css`. Many are illustration and syntax-highlighting colours, and some are mixed into `color-mix()` as the dark ink (`#0b1a33`, `#0b1d33`). They render correctly today, but they don't follow a theme switch.
Why it wasn't fixed: tests-only task
Suggested fix: move each recurring value to a token (or a role) in `tokens.css` and reference it; leave one-off illustration colours as named tokens in an "illustration" group.
Test: `tests/guidelines-rules.test.tsx` › Colour › "F-02 · component CSS takes every colour from tokens.css" (skipped)

F-03 · major · experience and guideline (Accessibility: tap targets)
Where: home page and every page with the quote carousel, all widths; `.ml-qcar__dot` in `src/styles/base.css:1063`
Expected: "every control is at least 24 × 24 px (32 px on touch)" (Menus/Accessibility rules; WCAG 2.2 · 2.5.8).
Actual: the dots are 28 × 4 px. A `::before` is meant to enlarge the hit area ("Larger hit area than the visible bar"), but the dot's `overflow: hidden` clips it: in Chrome, a tap 8 px above or below the centre of a dot misses it.
Why it wasn't fixed: tests-only task
Suggested fix: remove `overflow: hidden` from `.ml-qcar__dot` (round the fill with `border-radius` instead), or give the button 24 px of height and draw the 4 px bar inside it.
Test: `scripts/test-screens.mjs` tap-target check (reported as "known F-03", not failed)

F-04 · minor · guideline (Accessibility: tap targets)
Where: home page and the exploded-map section, all widths; the layer label buttons (`aria-label="Layer n: …"`, `src/components/exploded/ExplodedSection.tsx:401`)
Expected: controls at least 24 × 24 px (WCAG 2.2 · 2.5.8).
Actual: about 44 × 14 px each.
Why it wasn't fixed: tests-only task
Suggested fix: add vertical padding (or `min-height: 24px`) to the label buttons; the visual text size can stay.
Test: `scripts/test-screens.mjs` tap-target check (reported as "known F-04")

F-05 · minor · guideline (Accessibility: tap targets)
Where: "How the products relate" (`src/components/sections/EcosystemMore.tsx:54`, 193 × 23 px) and "More examples in the MapLibre GL JS docs" (`src/components/demos/gallery/Gallery.tsx:284`, 318 × 22 px), home page at 1440 px
Expected: controls at least 24 × 24 px; standalone links count as controls (only links inside running text are exempt).
Actual: 22–23 px tall.
Why it wasn't fixed: tests-only task
Suggested fix: `min-height: 24px` (or 1–2 px more vertical padding) on these standalone arrow links.
Test: `scripts/test-screens.mjs` tap-target check (reported as "known F-05")

F-06 · minor · guideline (Motion: reduced motion)
Where: `src/styles/exploded.css:166` (`.ml-xsec__details`, `details-in 420ms`) and `src/styles/exploded.css:406` (the story sheet, `sheet-in 420ms`)
Expected: "Respect prefers-reduced-motion" (Motion guideline); every other stylesheet with keyframes handles it.
Actual: both animations play with reduced motion on: their durations are fixed (420 ms), not the duration tokens that drop to 0, and the file has no reduced-motion rule.
Why it wasn't fixed: tests-only task
Suggested fix: use `var(--ml-duration-medium)` for both durations, or add `@media (prefers-reduced-motion: reduce) { .ml-xsec__details, .ml-xsec__story { animation: none } }`.
Test: `tests/guidelines-rules.test.tsx` › Accessibility › "F-06 · every stylesheet that defines keyframes also handles prefers-reduced-motion" (skipped; a companion test pins the list to this one file)

F-07 · minor · guideline (Type: weights)
Where: `src/components/sections/ProjectCards.tsx:262` (the "martin" label in the Martin card's diagram)
Expected: "exactly three Inter weights" (400, 500, 600) (Foundations › Typeface).
Actual: `fontWeight="700"`: the weight isn't loaded, so the browser synthesizes a bold.
Why it wasn't fixed: tests-only task
Suggested fix: `fontWeight="600"`.
Test: `tests/guidelines-rules.test.tsx` › Type › "F-07 · inline SVG text uses only the loaded Inter weights" (skipped; a companion test pins the list to this one label)

F-08 · major · experience and guideline (Accessibility: text contrast) · FIXED (the cards carry data-theme="light")
Where: every news page with the stacked-cards hero: `/about/news/`, `/about/news/categories/*/`, `/categories/*/`, at all widths; `.ml-nstack__kind` and `.ml-nstack__date` in `src/styles/heroes.css:159` and `:174`
Expected: "Text meets WCAG 2.2 AA contrast: 4.5:1 for body text, 3:1 for large text" (Accessibility); the hero's cards are white with navy text.
Actual: the category label is 1.67:1 and the date 2.57:1. The cards keep `background: var(--ml-white)`, but the label and date take the theme roles `--ml-accent` and `--ml-fg-muted`, which are light inside the dark hero. Introduced by commit ec6b456 (content-page heroes became dark compact heroes), which changed the hero's theme but not these two colours.
Why it wasn't fixed: tests-only task
Suggested fix: put `data-theme="light"` on `.ml-nstack__card`, so the card's roles are the light ones, or set the two colours to `var(--ml-blue-500)` and `var(--ml-gray-500)` in the card.
Test: `scripts/test-screens.mjs` contrast check (reported as "known F-08", not failed)

F-09 · minor · guideline (Accessibility: tap targets)
Where: range sliders, 16 px tall: the Martin demo's hour slider (`/products/martin/`, `.ml-mdemo__hour input`) and the Quickstart Studio's sliders (`/developers/quickstart/`); switches under 24 px tall: the Studio's switches (34 × 20 px: Globe projection, 3D terrain, Repeat the world) and the toggle (`.ml-toggle`, 38 × 22 px) on `/design-guidelines/components/`; all widths
Expected: controls at least 24 × 24 px (32 px tall on touch), WCAG 2.2 · 2.5.8.
Actual: as listed.
Why it wasn't fixed: tests-only task
Suggested fix: give range inputs `min-height: 24px` (the thumb can stay its size), and the switch buttons 24 px of height around the drawn track.
Test: `scripts/test-screens.mjs` tap-target check (reported as "known F-09")

F-10 · minor · guideline (Type: weights)
Where: `/design-guidelines/components/`, the hero-types list labels (`<strong>{h.name}</strong>` in `src/components/brand/GuideMore.tsx:46`: Home, Overview, Product…), all widths
Expected: "exactly three Inter weights" (400, 500, 600) (Foundations › Typeface).
Actual: computed weight 700, which isn't loaded, so the browser synthesizes a bold. The site sets no weight for `strong`/`b`, so any `<strong>` without a component rule falls back to the browser's bold.
Why it wasn't fixed: tests-only task
Suggested fix: in `base.css`, `b, strong { font-weight: var(--ml-weight-semibold); }`.
Test: `scripts/test-screens.mjs` font check ("font Inter 700 is used", reported as "known F-10")

F-11 · minor · guideline (Type: weights)
Where: the footnote numbers inside Alata headings (`.ml-fnref`, weight 500: home page "Teams around the world…⁵", `/developers/plugins-and-tools/`), and a specimen line in the design-guidelines hero ("Maps for everyone", "Five products, one stack", weight 600), all widths
Expected: "one Alata weight" (400) (Foundations › Typeface).
Actual: computed Alata 500 and 600, which aren't loaded, so the browser synthesizes them.
Why it wasn't fixed: tests-only task
Suggested fix: `.ml-fnref { font-weight: inherit }` inside headings (or set it in Inter, as body text), and `font-weight: 400` on the specimen line.
Test: `scripts/test-screens.mjs` font check ("font Alata 500/600 is used", reported as "known F-11")

---

Fixed after review (the colour findings were fixed on request):

- F-02: the 213 raw colours in component CSS now use tokens. Mask gradients keep `#000` (there it means opaque, not a colour). Colours that depict real things got named tokens in `tokens.css`: the window controls (`--ml-window-close`, `--ml-window-minimise`, `--ml-window-zoom`), the coin metals (`--ml-coin-gold-*`, `--ml-coin-silver-*`), the logo transparency grid (`--ml-checker-*`) and `--ml-black`. Every other raw colour became the nearest palette step. The test is no longer skipped.
- F-08: the news hero cards carry `data-theme="light"`, so their label and date use the light roles (blue-500 and gray-500 on white). The screen test enforces it again.
