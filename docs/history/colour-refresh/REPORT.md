# Colour refresh: section backgrounds and tile colours

**Scope:** section background colours, tile and card colours, tile hover and focus colours. Not touched: the
header and navigation, the footer, text content, layout, fonts, images, behaviour and the guideline files.
**Commits:** `258ad29` (tiles and sections), `99c3708` (recoloured sections keep their spacing), on
`feat/astro-mdx-ts-migration`. Nothing is pushed.

The items that needed a decision are in [`DECISIONS_PENDING.md`](DECISIONS_PENDING.md) (D-01 to D-08); all eight are resolved with the recommended option.

---

## 1. What changed

### Sections

- **At most two dark sections per page: the hero and the closing call to action.** Both stay exactly as
  they were, because they set the look of the header and the footer. Every mid-page dark section became
  White or Paper:
  - home: the product story (→ Paper) and "Run by its community" (→ Paper);
  - product pages: the scroll story (→ White), the Style Spec and Martin demos (→ Paper);
  - Developers: "Install for your platform" (→ Paper, as before the migration);
  - Sponsors: "Where the money goes" (→ White).
- **Rhythm:** no page repeats a background more than twice in a row (`check:ratio` enforces it).
- **Proportion** across 34 pages: **62 % White, 17 % Paper, 21 % dark** (before: 53 / 15 / 32). The brand
  asks for about 60 % White.
- **Undone:** the home page's exploded map was moved to White and broke (its 3D layers are drawn for
  black), so it stays dark; home keeps three dark sections (D-03).
- Recoloured sections keep their spacing (`data-keep-space`), so a colour change never moves the page.

### Tiles

- **Tiles stand out a little from their section:** Paper tiles on White, White tiles on Paper, raised black
  on dark; a hairline edge and a soft shadow.
- **Hover and keyboard focus:** a 2 px lift, a deeper shadow and a Primary-tinted edge (Accent on dark);
  no lift with reduced motion.
- **At most one highlighted tile per grid:** a bento grid's anchor, black with a corner glow of the grid's
  accent (the product colour on product pages). The Highlights carousel has none.
- Applies to every tile type in one place (`src/styles/lighting.css`, roles in `tokens.css`): product
  feature tiles, overview and row tiles, Highlights cards, product cards, ecosystem and directory cards, doc
  cards, roadmap cards, developer tasks, guideline cards, news teasers, governance links, fact panels and
  the brand cards.
- Fixed on the way: tiles on Paper used `--ml-bg-subtle`, which _is_ Paper, so they were invisible there.

### Colours used

Only palette tokens from the guidelines: White, Paper (`--ml-gray-50`), black (`--ml-ink`, raised
`--ml-ink-raised`), the hairlines, Primary / Accent for edges and the product accents for the highlight
glow. No new colours.

---

## 2. Audit (every section and tile type)

| Element                                               | Before           | Problem                               | Change                                                          |
| ----------------------------------------------------- | ---------------- | ------------------------------------- | --------------------------------------------------------------- |
| Hero (every page)                                     | Dark or White    | —                                     | Unchanged (sets the header)                                     |
| Closing call to action                                | Dark             | —                                     | Unchanged (sets the footer)                                     |
| Home product story                                    | Dark             | Third of five dark sections; heavy    | Paper                                                           |
| Home exploded map                                     | Dark             | Over the dark limit                   | **Tried White: broke, undone** (D-03)                           |
| Home "Run by its community"                           | Dark             | Over the dark limit                   | Paper                                                           |
| Product scroll story                                  | Dark             | Three screens of black mid-page       | White                                                           |
| Style Spec / Martin demo                              | Dark             | Over the dark limit                   | Paper (demo controls restyled for light)                        |
| Developers platforms                                  | Dark             | Over the dark limit                   | Paper                                                           |
| Sponsors funding                                      | Dark             | Over the dark limit                   | White (its outline buttons restyled for light)                  |
| Logo walls, sponsor bands                             | Paper            | —                                     | Unchanged                                                       |
| Product feature tiles                                 | All black        | Too strong on Paper; no hover         | Section tiles + one black anchor                                |
| Overview / row tiles                                  | All black        | Too strong on White                   | Section tiles + one black anchor (bento)                        |
| Highlights carousel                                   | All black        | Five highlighted cards                | White cards, none highlighted (art faint: D-06)                 |
| Product cards (Products)                              | Black            | Too strong on White                   | Paper tiles                                                     |
| Ecosystem, docs, roadmap, task, news, guideline cards | Paper, flat      | Invisible on Paper; no edge, no hover | Section tiles, edge, shadow, lift                               |
| Code blocks, device frames, maps, specimens           | Black / pictures | Pictures, not tiles                   | Reviewed, unchanged                                             |
| Footer                                                | Black (lit)      | —                                     | Unchanged; content identical to the pre-migration backup (D-07) |

---

## 3. Colour map per page (desktop; bold = changed)

#### `/`

| Section                                              | Before | After     | Tiles after          |
| ---------------------------------------------------- | ------ | --------- | -------------------- |
| Hero (live map)                                      | Dark   | Dark      | —                    |
| Logo wall                                            | Paper  | Paper     | —                    |
| #switch “Switching is less work than you might ex”   | White  | White     | ml-switch__quotes ×1 |
| Product story                                        | Dark   | **Paper** | —                    |
| “Also in the ecosystem.”                             | White  | White     | ml-ecomore__card ×8  |
| Exploded map                                         | Dark   | Dark      | —                    |
| #build “Live examples, ready to copy.”               | Paper  | Paper     | —                    |
| #platforms “One style, on every platform.”           | White  | White     | —                    |
| #sponsors “Supported by the organizations that buil” | Paper  | Paper     | —                    |
| #community “Run by its community, not a vendor.”     | Dark   | **Paper** | ml-community__cta ×1 |
| #news “Latest from MapLibre.”                        | White  | White     | —                    |
| Call to action (close)                               | Dark   | Dark      | —                    |

#### `/products/`

| Section                                                   | Before | After | Tiles after        |
| --------------------------------------------------------- | ------ | ----- | ------------------ |
| Overview hero                                             | Dark   | Dark  | —                  |
| #projects “The core products.”                            | White  | White | ml-pcard ×5        |
| #relationships “They work well together, but none needs ” | Paper  | Paper | —                  |
| #ecosystem “Built on MapLibre.”                           | White  | White | ml-ecodir__card ×8 |
| Call to action (close)                                    | Dark   | Dark  | —                  |

#### `/products/gl-js/`

| Section             | Before | After     | Tiles after        |
| ------------------- | ------ | --------- | ------------------ |
| Product hero        | Dark   | Dark      | —                  |
| Highlights          | Paper  | Paper     | ml-phigh__card ×5  |
| Capabilities strip  | White  | White     | —                  |
| Scroll story        | Dark   | **White** | —                  |
| Feature tiles       | Paper  | Paper     | ml-pbento__card ×7 |
| Interactive demos   | Paper  | Paper     | —                  |
| Fact sheet          | White  | White     | —                  |
| Get started (close) | Dark   | Dark      | —                  |

#### `/products/native/`

| Section                      | Before | After     | Tiles after        |
| ---------------------------- | ------ | --------- | ------------------ |
| Product hero                 | Dark   | Dark      | —                  |
| Highlights                   | Paper  | Paper     | ml-phigh__card ×4  |
| Capabilities strip           | White  | White     | —                  |
| Scroll story                 | Dark   | **White** | ml-pphone ×1       |
| Feature tiles                | Paper  | Paper     | ml-pbento__card ×7 |
| “One engine across devices.” | Paper  | Paper     | —                  |
| Fact sheet                   | White  | White     | —                  |
| Get started (close)          | Dark   | Dark      | —                  |

#### `/products/style-spec/`

| Section                               | Before | After     | Tiles after        |
| ------------------------------------- | ------ | --------- | ------------------ |
| Product hero                          | Dark   | Dark      | —                  |
| Highlights                            | Paper  | Paper     | ml-phigh__card ×4  |
| Capabilities strip                    | White  | White     | —                  |
| Scroll story                          | Dark   | **White** | —                  |
| Feature tiles                         | Paper  | Paper     | ml-pbento__card ×7 |
| “Edit a style. Watch the map change.” | Dark   | **Paper** | ml-editor__pane ×1 |
| Fact sheet                            | White  | White     | —                  |
| Get started (close)                   | Dark   | Dark      | —                  |

#### `/products/tile-spec/`

| Section             | Before | After     | Tiles after        |
| ------------------- | ------ | --------- | ------------------ |
| Product hero        | Dark   | Dark      | —                  |
| Highlights          | Paper  | Paper     | ml-phigh__card ×4  |
| Capabilities strip  | White  | White     | —                  |
| Scroll story        | Dark   | **White** | —                  |
| Feature tiles       | Paper  | Paper     | ml-pbento__card ×6 |
| Fact sheet          | White  | White     | —                  |
| Get started (close) | Dark   | Dark      | —                  |

#### `/products/martin/`

| Section                                    | Before | After     | Tiles after        |
| ------------------------------------------ | ------ | --------- | ------------------ |
| Product hero                               | Dark   | Dark      | —                  |
| Highlights                                 | Paper  | Paper     | ml-phigh__card ×4  |
| Capabilities strip                         | White  | White     | —                  |
| Scroll story                               | Dark   | **White** | —                  |
| Feature tiles                              | Paper  | Paper     | ml-pbento__card ×7 |
| “114 million taxi trips, filtered as you ” | Dark   | **Paper** | ml-mdemo ×1        |
| Fact sheet                                 | White  | White     | —                  |
| Get started (close)                        | Dark   | Dark      | —                  |

#### `/developers/`

| Section                                 | Before | After     | Tiles after   |
| --------------------------------------- | ------ | --------- | ------------- |
| Overview hero                           | Dark   | Dark      | —             |
| ml-section                              | White  | White     | ml-scard ×3   |
| #platforms “Install for your platform.” | Dark   | **Paper** | —             |
| #tasks “What will you build first?”     | White  | White     | ml-devtask ×8 |
| #products “Docs for every project.”     | Paper  | Paper     | —             |
| #whats-new “The latest releases.”       | White  | White     | —             |
| Call to action (close)                  | Dark   | Dark      | —             |

#### `/developers/quickstart/`

| Section                                        | Before | After | Tiles after |
| ---------------------------------------------- | ------ | ----- | ----------- |
| “Build your first map app.”                    | Dark   | Dark  | —           |
| #from-scratch “Start from a single HTML file.” | Paper  | Paper | —           |

#### `/developers/documentation/`

| Section         | Before | After | Tiles after    |
| --------------- | ------ | ----- | -------------- |
| “Documentation” | White  | White | ml-doccard ×19 |

#### `/developers/plugins-and-tools/`

| Section                                    | Before | After | Tiles after         |
| ------------------------------------------ | ------ | ----- | ------------------- |
| “Plugins & tools”                          | White  | White | ml-ecodir__card ×16 |
| “A large ecosystem around the core produc” | Paper  | Paper | —                   |

#### `/community/`

| Section                   | Before | After | Tiles after      |
| ------------------------- | ------ | ----- | ---------------- |
| Overview hero             | Dark   | Dark  | —                |
| “Three ways in.”          | White  | White | ml-scard ×3      |
| ml-section                | Paper  | Paper | —                |
| #loop “What’s happening.” | White  | White | ml-loop__lead ×1 |

#### `/community/contribute/`

| Section                         | Before | After | Tiles after   |
| ------------------------------- | ------ | ----- | ------------- |
| “Every kind of help counts.”    | White  | White | ml-feature ×4 |
| #map “Contributors worldwide.”  | Dark   | Dark  | —             |
| “The people who make MapLibre.” | Paper  | Paper | —             |

#### `/community/participate/`

| Section                  | Before | After | Tiles after   |
| ------------------------ | ------ | ----- | ------------- |
| “Join the conversation.” | White  | White | —             |
| “Monthly meetings”       | Paper  | Paper | ml-meeting ×1 |

#### `/sponsors/`

| Section                                              | Before | After     | Tiles after      |
| ---------------------------------------------------- | ------ | --------- | ---------------- |
| Manifesto hero                                       | Dark   | Dark      | —                |
| #why “You build on MapLibre. Help keep it stro”      | White  | White     | —                |
| #funding “Three ways funding keeps MapLibre health”  | Dark   | **White** | —                |
| #individual “Every contribution helps.”              | Paper  | Paper     | ml-give__card ×2 |
| #tiers “Sponsorship tiers and benefits”              | Dark   | Dark      | —                |
| #sponsors “Supported by the organizations that buil” | Paper  | Paper     | —                |

#### `/about/`

| Section                                   | Before | After | Tiles after         |
| ----------------------------------------- | ------ | ----- | ------------------- |
| Overview hero                             | Dark   | Dark  | —                   |
| #who “Who we are and how we work.”        | White  | White | ml-scard ×5         |
| #news “Latest from MapLibre.”             | Paper  | Paper | ml-ateaser__card ×3 |
| #transparency “Open books, open process.” | Dark   | Dark  | ml-scard ×3         |
| #brand “Show MapLibre the right way.”     | Paper  | Paper | ml-scard ×2         |

#### `/about/mission/`

| Section                                    | Before | After | Tiles after |
| ------------------------------------------ | ------ | ----- | ----------- |
| Manifesto hero                             | Dark   | Dark  | —           |
| “Free access to the tools for the best ma” | White  | White | —           |
| “Built in the open since 2020.”            | Paper  | Paper | —           |
| “More about MapLibre.”                     | White  | White | ml-scard ×2 |

#### `/about/leadership/`

| Section                                  | Before | After | Tiles after |
| ---------------------------------------- | ------ | ----- | ----------- |
| “An elected board and a dedicated team.” | White  | White | —           |
| “More about MapLibre.”                   | Paper  | Paper | ml-scard ×2 |

#### `/about/bart-louwers/`

| Section                | Before | After | Tiles after              |
| ---------------------- | ------ | ----- | ------------------------ |
| “Bart Louwers”         | White  | White | ml-bio-hero__portrait ×1 |
| ml-section.ml-bio-body | White  | White | —                        |
| “Writing · 39”         | Paper  | Paper | —                        |
| “Meet the team”        | White  | White | —                        |

#### `/about/governance/`

| Section                            | Before | After | Tiles after    |
| ---------------------------------- | ------ | ----- | -------------- |
| “Community-governed, in the open.” | White  | White | —              |
| “Follow and join the process.”     | Paper  | Paper | ml-gov-link ×4 |
| “More about MapLibre.”             | White  | White | ml-scard ×2    |

#### `/about/news/`

| Section    | Before | After | Tiles after                  |
| ---------- | ------ | ----- | ---------------------------- |
| Page hero  | White  | White | ml-facts ×1                  |
| ml-section | White  | White | ml-postlead ×1, ml-follow ×1 |

#### `/about/news/2026-01-03-maplibre-newsletter-december-2025/`

| Section                             | Before | After | Tiles after            |
| ----------------------------------- | ------ | ----- | ---------------------- |
| “MapLibre Newsletter December 2025” | White  | White | ml-post__pager-link ×2 |

#### `/about/news/categories/newsletter/`

| Section    | Before | After | Tiles after |
| ---------- | ------ | ----- | ----------- |
| Page hero  | Dark   | Dark  | —           |
| ml-section | White  | White | —           |

#### `/about/roadmap/`

| Section    | Before | After | Tiles after      |
| ---------- | ------ | ----- | ---------------- |
| Page hero  | White  | White | —                |
| ml-section | White  | White | ml-rm-project ×5 |

#### `/about/roadmap/maplibre-gl-js/`

| Section         | Before | After | Tiles after   |
| --------------- | ------ | ----- | ------------- |
| Page hero       | Dark   | Dark  | —             |
| “In Progress 1” | White  | White | ml-rm-card ×9 |

#### `/about/roadmap/maplibre-gl-js/globe-view/`

| Section      | Before | After | Tiles after |
| ------------ | ------ | ----- | ----------- |
| “Globe View” | Dark   | Dark  | —           |
| ml-section   | White  | White | —           |

#### `/about/reports/`

| Section    | Before | After | Tiles after |
| ---------- | ------ | ----- | ----------- |
| Page hero  | White  | White | ml-facts ×1 |
| ml-section | White  | White | —           |

#### `/about/jobs/`

| Section    | Before | After | Tiles after         |
| ---------- | ------ | ----- | ------------------- |
| Page hero  | White  | White | ml-facts ×1         |
| ml-section | White  | White | ml-content-aside ×1 |

#### `/brand-assets/`

| Section                  | Before | After | Tiles after                     |
| ------------------------ | ------ | ----- | ------------------------------- |
| Page hero                | White  | White | —                               |
| “The name”               | White  | White | ml-bx-table ×2, ml-bx-lockup ×1 |
| “Put the brand to work.” | Paper  | Paper | ml-brand-next__card ×1          |

#### `/design-guidelines/`

| Section                 | Before | After | Tiles after                                          |
| ----------------------- | ------ | ----- | ---------------------------------------------------- |
| Page hero               | Dark   | Dark  | ml-dspec ×1                                          |
| “The essentials”        | White  | White | ml-scard ×5, ml-dguide__card ×3, ml-doverlay__map ×2 |
| “Start from the brand.” | Paper  | Paper | ml-brand-next__card ×1                               |

#### `/design-guidelines/components/`

| Section                 | Before | After | Tiles after                                 |
| ----------------------- | ------ | ----- | ------------------------------------------- |
| “Components.”           | Dark   | Dark  | —                                           |
| “Accordion”             | White  | White | ml-ms-card ×4, ml-navspec ×2, ml-callout ×2 |
| “Start from the brand.” | Paper  | Paper | ml-brand-next__card ×1                      |

#### `/explore/`

| Section                                                   | Before | After | Tiles after        |
| --------------------------------------------------------- | ------ | ----- | ------------------ |
| Overview hero                                             | Dark   | Dark  | —                  |
| #projects “The core products.”                            | White  | White | ml-pcard ×5        |
| #relationships “They work well together, but none needs ” | Paper  | Paper | —                  |
| #ecosystem “Built on MapLibre.”                           | White  | White | ml-ecodir__card ×8 |
| Call to action (close)                                    | Dark   | Dark  | —                  |

#### `/privacy-policy-ios-testapp/`

| Section          | Before | After | Tiles after |
| ---------------- | ------ | ----- | ----------- |
| “Privacy Policy” | White  | White | —           |
| ml-section       | White  | White | —           |

#### `/404.html`

| Section   | Before | After | Tiles after |
| --------- | ------ | ----- | ----------- |
| Page hero | Dark   | Dark  | —           |

---

## 4. Checks

| Check                                   | Result                                                                                                                                                                                                                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header unchanged                        | Pixel-identical on 100 of 102 page loads; on home (390 px: 10 pixels; 768 px) only where the live hero map animates behind the header                                                                                                                                                             |
| Footer unchanged                        | Pixel-identical on 84 of 102 page loads; the other 18 are visually identical, with text 1 px lower or higher where the page height rounds differently (checked side by side)                                                                                                                      |
| Nothing moved                           | Section and tile boxes identical (±2 px) on every page load, except rows filled by live GitHub data: GitHub rate-limited the browser after many runs (403), so the fact-sheet "Releases" rows, the community avatars and the contributor list came back empty (verified on the screenshots; D-08) |
| Console errors                          | None from the site; the only errors are those GitHub 403s                                                                                                                                                                                                                                         |
| Text contrast (AA)                      | Passes on all 34 template routes at 1440 and 390 px, light and dark sections (`check:contrast`)                                                                                                                                                                                                   |
| Rhythm, proportion, one colour per grid | `check:ratio` passes (home's third dark section is a known exception, D-03)                                                                                                                                                                                                                       |
| Menus and section bars                  | `check:menus`, `check:bars` pass                                                                                                                                                                                                                                                                  |
| Unit tests                              | 418 pass, 3 skipped (findings F-01, F-06, F-07); tests that pinned the previous colours were updated to the new rules                                                                                                                                                                             |
| Screen tests                            | Baselines re-approved for the new colours after the layout comparison above; compare pass: 171 of 172 screens; the one difference (a roadmap item at 1920 px, 3 %) passed on a re-run                                                                                                             |
| Original, not a copy                    | Brand palette, type and layout unchanged; no Apple or Tesla colours, imagery or code                                                                                                                                                                                                              |

---

## 5. Before and after

Side by side, every template route (full pages). The repository keeps these pairs, at 390 and 1440 px,
in [`pairs/`](pairs/); the separate full-resolution originals are
no longer kept.

| Page                                                      | Desktop (1440 px)                                                                 | Mobile (390 px)                                                                 |
| --------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `404.html`                                                | [desktop](pairs/404.html@1440.jpg)                                                | [mobile](pairs/404.html@390.jpg)                                                |
| `about`                                                   | [desktop](pairs/about@1440.jpg)                                                   | [mobile](pairs/about@390.jpg)                                                   |
| `about/bart-louwers`                                      | [desktop](pairs/about_bart-louwers@1440.jpg)                                      | [mobile](pairs/about_bart-louwers@390.jpg)                                      |
| `about/governance`                                        | [desktop](pairs/about_governance@1440.jpg)                                        | [mobile](pairs/about_governance@390.jpg)                                        |
| `about/jobs`                                              | [desktop](pairs/about_jobs@1440.jpg)                                              | [mobile](pairs/about_jobs@390.jpg)                                              |
| `about/leadership`                                        | [desktop](pairs/about_leadership@1440.jpg)                                        | [mobile](pairs/about_leadership@390.jpg)                                        |
| `about/mission`                                           | [desktop](pairs/about_mission@1440.jpg)                                           | [mobile](pairs/about_mission@390.jpg)                                           |
| `about/news`                                              | [desktop](pairs/about_news@1440.jpg)                                              | [mobile](pairs/about_news@390.jpg)                                              |
| `about/news/2026-01-03-maplibre-newsletter-december-2025` | [desktop](pairs/about_news_2026-01-03-maplibre-newsletter-december-2025@1440.jpg) | [mobile](pairs/about_news_2026-01-03-maplibre-newsletter-december-2025@390.jpg) |
| `about/news/categories/newsletter`                        | [desktop](pairs/about_news_categories_newsletter@1440.jpg)                        | [mobile](pairs/about_news_categories_newsletter@390.jpg)                        |
| `about/reports`                                           | [desktop](pairs/about_reports@1440.jpg)                                           | [mobile](pairs/about_reports@390.jpg)                                           |
| `about/roadmap`                                           | [desktop](pairs/about_roadmap@1440.jpg)                                           | [mobile](pairs/about_roadmap@390.jpg)                                           |
| `about/roadmap/maplibre-gl-js`                            | [desktop](pairs/about_roadmap_maplibre-gl-js@1440.jpg)                            | [mobile](pairs/about_roadmap_maplibre-gl-js@390.jpg)                            |
| `about/roadmap/maplibre-gl-js/globe-view`                 | [desktop](pairs/about_roadmap_maplibre-gl-js_globe-view@1440.jpg)                 | [mobile](pairs/about_roadmap_maplibre-gl-js_globe-view@390.jpg)                 |
| `brand-assets`                                            | [desktop](pairs/brand-assets@1440.jpg)                                            | [mobile](pairs/brand-assets@390.jpg)                                            |
| `community`                                               | [desktop](pairs/community@1440.jpg)                                               | [mobile](pairs/community@390.jpg)                                               |
| `community/contribute`                                    | [desktop](pairs/community_contribute@1440.jpg)                                    | [mobile](pairs/community_contribute@390.jpg)                                    |
| `community/participate`                                   | [desktop](pairs/community_participate@1440.jpg)                                   | [mobile](pairs/community_participate@390.jpg)                                   |
| `design-guidelines`                                       | [desktop](pairs/design-guidelines@1440.jpg)                                       | [mobile](pairs/design-guidelines@390.jpg)                                       |
| `design-guidelines/components`                            | [desktop](pairs/design-guidelines_components@1440.jpg)                            | [mobile](pairs/design-guidelines_components@390.jpg)                            |
| `developers`                                              | [desktop](pairs/developers@1440.jpg)                                              | [mobile](pairs/developers@390.jpg)                                              |
| `developers/documentation`                                | [desktop](pairs/developers_documentation@1440.jpg)                                | [mobile](pairs/developers_documentation@390.jpg)                                |
| `developers/plugins-and-tools`                            | [desktop](pairs/developers_plugins-and-tools@1440.jpg)                            | [mobile](pairs/developers_plugins-and-tools@390.jpg)                            |
| `developers/quickstart`                                   | [desktop](pairs/developers_quickstart@1440.jpg)                                   | [mobile](pairs/developers_quickstart@390.jpg)                                   |
| `explore`                                                 | [desktop](pairs/explore@1440.jpg)                                                 | [mobile](pairs/explore@390.jpg)                                                 |
| `home`                                                    | [desktop](pairs/home@1440.jpg)                                                    | [mobile](pairs/home@390.jpg)                                                    |
| `privacy-policy-ios-testapp`                              | [desktop](pairs/privacy-policy-ios-testapp@1440.jpg)                              | [mobile](pairs/privacy-policy-ios-testapp@390.jpg)                              |
| `products`                                                | [desktop](pairs/products@1440.jpg)                                                | [mobile](pairs/products@390.jpg)                                                |
| `products/gl-js`                                          | [desktop](pairs/products_gl-js@1440.jpg)                                          | [mobile](pairs/products_gl-js@390.jpg)                                          |
| `products/martin`                                         | [desktop](pairs/products_martin@1440.jpg)                                         | [mobile](pairs/products_martin@390.jpg)                                         |
| `products/native`                                         | [desktop](pairs/products_native@1440.jpg)                                         | [mobile](pairs/products_native@390.jpg)                                         |
| `products/style-spec`                                     | [desktop](pairs/products_style-spec@1440.jpg)                                     | [mobile](pairs/products_style-spec@390.jpg)                                     |
| `products/tile-spec`                                      | [desktop](pairs/products_tile-spec@1440.jpg)                                      | [mobile](pairs/products_tile-spec@390.jpg)                                      |
| `sponsors`                                                | [desktop](pairs/sponsors@1440.jpg)                                                | [mobile](pairs/sponsors@390.jpg)                                                |
