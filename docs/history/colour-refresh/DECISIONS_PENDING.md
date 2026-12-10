# Decisions pending — section backgrounds and tile colours

Items from the colour refresh (see `REPORT.md`), each with options and a recommendation.

**Status (16 November 2026): all eight resolved with the recommended option.**

| Item                              | Decision                                                             | Done in     |
| --------------------------------- | -------------------------------------------------------------------- | ----------- |
| D-01 Tile rule in the guideline   | A: guideline updated to the new tile rule                            | `38c5693`   |
| D-02 Rhythm rule in the guideline | A: guideline updated (at most two dark sections)                     | `38c5693`   |
| D-03 Home exploded map            | A: stays dark; the one named exception (guideline and `check:ratio`) | `38c5693`   |
| D-04 Tint sections                | B: White and Paper only                                              | no change   |
| D-05 OS dark mode                 | A: per-section themes, no OS dark mode                               | no change   |
| D-06 Highlights art on White      | A: art redrawn in the deepened product colour, firmer lines          | `01220dd`   |
| D-07 Footer colour                | A: black, as every dark surface                                      | no change   |
| D-08 Live GitHub data in checks   | A: screen tests serve recorded responses (`tests/fixtures/github`)   | this commit |

The original items follow.

---

## D-01 · The guideline still says "every tile is black"

**Where:** `src/content/guidelines/components.ts` (Cards and tiles) and `src/content/guidelines/foundations.ts`
(Tile grid). The guideline files were read-only for this task, so they were not edited.

**What happened:** the brief asks for tiles that "stand out a little from their section". Black tiles on
White sections stand out a lot, so tiles now take one step from their section (Paper tiles on White, White
tiles on Paper, raised black on dark), with a hairline, a soft shadow and a small lift on hover. The black
tile with a corner glow survives as the one highlighted tile per bento grid. The site and the guideline
text now disagree on this one rule.

| Option                                                         | Effect                                                                                          |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **A. Update the guideline to the new tile rule** (recommended) | One paragraph in each file; the site and the guideline agree again.                             |
| B. Go back to all-black tiles                                  | Revert the tile part of commit `258ad29`; tiles stop "standing out a little" on White sections. |
| C. Black tiles only on dark sections                           | A middle way; most pages have no dark mid-page section any more, so it would look like A.       |

**Recommendation:** A. Suggested text: "Tiles are one step from their section (Paper on White, White on
Paper, raised black on dark) with a hairline and a soft shadow, and lift 2 px on hover and focus. At most
one tile per grid is highlighted: a bento grid's anchor, black with a corner glow of the grid's accent."

---

## D-02 · "Dark band in the middle third" vs "at most two dark sections"

**Where:** `src/content/guidelines/foundations.ts`, rule "Keep the rhythm" (read-only).

**What happened:** the brief allows a dark section at most twice per page. The hero and the closing call
to action set the look of the header and the footer (which must not change), so they stay dark; that
uses both. The guideline's "put a dark band in the middle third" can no longer hold. `check:ratio` now
enforces the brief's rule (never the same background more than twice in a row; at most two dark sections).

| Option                                                               | Effect                                                                                      |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **A. Update the guideline rule to the brief's rhythm** (recommended) | Guideline and check agree.                                                                  |
| B. Allow three dark sections (hero, one mid-page band, close)        | Brings back a mid-page dark band; needs a change to `check:ratio` and to this brief's rule. |

**Recommendation:** A.

---

## D-03 · The home page's exploded map stays dark (three dark sections on home)

**Where:** `src/components/exploded/ExplodedSection.tsx`, `src/styles/exploded.css`.

**What happened:** the section was moved to White and broke: its 3D layer stack (outlines, labels and
glows) is drawn in light colours for black, and on White it all but disappears. Per the brief it was
undone and logged. Home has three dark sections (hero, exploded map, close); `check:ratio` lists it as a
known exception.

| Option                                      | Effect                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **A. Keep it dark** (recommended for now)   | The 3D scene is the site's showpiece and reads best on black. Home keeps three dark sections.                |
| B. Redraw the 3D scene for light            | Layer colours, glows, labels and the story panel all need a light version: a design task, not a colour swap. |
| C. Move the close of the home page to light | Not allowed: the footer would change tone.                                                                   |

**Recommendation:** A, and allow three dark sections on home only.

---

## D-04 · No "light brand tint" sections

**What happened:** the brief suggests alternating White, light grey and a light brand tint. The palette's
only light brand tint is `--ml-blue-100` (#E8F0FD), which the guideline reserves for "tints, selected
rows". Section themes in the guideline are White, Paper and dark only. No tinted sections were added.

| Option                                                                                | Effect                                                                                          |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| A. Add a "Tint" section theme (blue-100) to the guideline, used at most once per page | More colour; text roles need checking on it (navy text passes AA; muted grey must be checked).  |
| **B. Keep White and Paper only** (recommended)                                        | Calmer, closer to the brand proportion (now 62 % White, 17 % Paper, 21 % dark across 34 pages). |

**Recommendation:** B. If a tint is wanted, try it on one section first (home "Built in the open").

---

## D-05 · There is no OS dark mode

**What happened:** the brief asks for AA "in light and dark mode". The site does not follow the operating
system's dark mode (the guideline says so, and no stylesheet uses `prefers-color-scheme`). "Dark mode" was
read as the dark sections, and contrast was checked on every light and dark section of 34 pages at 1440
and 390 px: all pass.

| Option                                                                 | Effect                                                            |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **A. Keep sections themed per section, no OS dark mode** (recommended) | As today.                                                         |
| B. Add an OS dark mode                                                 | Every light section needs a dark counterpart; a separate project. |

---

## D-06 · Highlights carousel art is faint on its new White cards

**Where:** `src/components/product/Highlights.tsx`, art in `src/components/product/` (Pictures / Art).

**What happened:** the five product pages' Highlights cards were all black (five highlighted tiles in one
carousel). They now take the tile rule (White on the Paper section, none highlighted). Text passes AA, but
the illustrations (the globe, the terrain sheets) were drawn in pale lines for black and look faint on White.

| Option                                                              | Effect                                                            |
| ------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **A. Redraw the Highlights art for light** (recommended)            | Stronger lines in the product colour; art only, no layout change. |
| B. Make the whole Highlights section dark again, cards raised black | Brings back a third dark section on product pages.                |
| C. Keep as is                                                       | Clean but quiet.                                                  |

---

## D-07 · Footer colour vs the pre-migration backup

**What happened:** you asked to copy the footer from the backup before the Astro migration
(`backups/maplibre-org-pre-astro-20261114.zip`). Its component and CSS are identical to today's
(`tests/footer-v1.test.tsx` pins them to commit `f612159`), so the content is the backup's. The colour
differs: the backup footer is flat navy (#111725); today's dark footer is black with the shared lighting
(an earlier request, "black, not blue"). The brief did not allow footer changes, so it was left as is.

| Option                          | Effect                                                                                       |
| ------------------------------- | -------------------------------------------------------------------------------------------- |
| **A. Keep black** (recommended) | Matches every other dark surface.                                                            |
| B. Flat navy like the backup    | One rule (`.ml-footer` out of the lighting, navy background); contradicts "black, not blue". |

---

## D-08 · Live GitHub data in checks

**What happened:** the product fact sheets ("Releases"), the community avatars and the contributor list
load live from GitHub. After many test runs GitHub rate-limited the browser (403), those rows came back
empty, and the pages were up to a few hundred px shorter. This looked like a layout shift in the
before/after comparison; it is not a colour change (verified on the screenshots).

| Option                                                                             | Effect                                     |
| ---------------------------------------------------------------------------------- | ------------------------------------------ |
| **A. Serve recorded GitHub data to the screen and comparison tests** (recommended) | Stable checks; real data on the live site. |
| B. Leave as is                                                                     | Checks can flap after many runs.           |
