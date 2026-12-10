import type { GuideSection } from './types';

/** Content: the sections of this part of the guidelines. */
export const SECTIONS: GuideSection[] = [
  {
    id: 'writing',
    title: 'Writing',
    summary:
      'Write like a maintainer explaining the project to a colleague over coffee: one person talking to one person, about something they know first-hand. Short sentences, concrete nouns, real examples, and numbers only when they are sourced.',
    rules: [
      {
        level: 'must',
        text: 'Use the exact product names: MapLibre GL JS, MapLibre Native, MapLibre Style Specification, MapLibre Tile Specification (the format is MapLibre Tile, MLT), Martin; where space is tight: GL JS, Native, Style Spec, Tile Spec.',
      },
      { level: 'must', text: 'Never invent facts, figures, quotes or customer names. Quotes are real, attributed and linked.' },
      {
        level: 'should',
        text: 'Use plain British English with -ize endings (Oxford spelling); sentence case; at most one dash in a paragraph.',
      },
      { level: 'should', text: 'Lead with what the reader can do (“Render vector maps in the browser”), not with adjectives.' },
      {
        level: 'must',
        text: 'Write for one reader with one task. Before you write, name them (a web developer choosing a map library, a contributor fixing a bug, a company thinking of sponsoring) and say only what they need for that task.',
      },
      {
        level: 'must',
        text: 'Say the specific thing. Name the product, the version, the file, the command, the city, the number. If a sentence would be just as true of any other project, replace it with one that is only true of MapLibre.',
      },
      {
        level: 'must',
        text: 'Use the short, plain word: use, help, start, show, need, make (not utilise, facilitate, commence, showcase, require, craft).',
      },
      {
        level: 'must',
        text: 'Write in the active voice, with the thing that acts as the subject (“GL JS draws the map with WebGL”, not “The map is drawn using WebGL”). Use “we” for the MapLibre project and “you” for the reader.',
      },
      {
        level: 'should',
        text: 'Mix sentence lengths: mostly short (10–20 words), some shorter, none over 30. One idea per sentence; if a sentence needs a semicolon, it is usually two sentences.',
      },
      {
        level: 'should',
        text: 'Every sentence earns its place. Cut sentences that repeat the one before, introductions that say what is coming (“In this section we will…”), and endings that sum up what was just said.',
      },
      {
        level: 'should',
        text: 'Read it aloud. If you would not say it to a colleague in those words, rewrite it until you would.',
      },
      {
        level: 'should',
        text: 'Give an example instead of a list of qualities: show the one-line install, the map that loads, the style that changes, rather than calling it easy, flexible or powerful.',
      },
      {
        level: 'avoid',
        text: 'Hype and filler: blazing, seamless, effortless, unlock, supercharge, empower, cutting-edge, robust, leverage, “everything you need”, “not X but Y”, exclamation marks and emoji.',
      },
      {
        level: 'avoid',
        text: 'Stock patterns: three adjectives in a row by habit (“fast, flexible and free”), questions as headings, “Whether you’re X or Y…”, “In today’s world…”, “It’s not just X, it’s Y”, colon titles (“Maps: the future of…”), and paragraphs that all start the same way.',
      },
      {
        level: 'avoid',
        text: 'Softeners and intensifiers that add nothing: very, really, quite, simply, just, actually, truly, incredibly, extremely, and “easy” or “simple” about anything the reader has not tried yet.',
      },
    ],
    table: {
      head: ['Write', 'Not'],
      rows: [
        ['Render vector maps in the browser with WebGL.', 'Unlock blazing-fast, next-generation mapping.'],
        ['MapLibre itself needs no API key.', 'Everything you need, and nothing you don’t.'],
        ['Martin serves tiles from PostGIS, PMTiles and MBTiles.', 'Seamlessly supercharge your geospatial workflows!'],
        [
          'Install it with npm install maplibre-gl, then create a map with new maplibregl.Map().',
          'Getting started is simple and easy.',
        ],
        [
          'GL JS began in 2020 as a fork of Mapbox GL JS v1.',
          'Born from a vision of open mapping, GL JS has grown into something truly special.',
        ],
        ['MapLibre GL JS is released under the BSD-3-Clause licence.', 'Openness is at the heart of everything we do.'],
        ['Changing the style keeps the camera where it is.', 'Lightning-fast performance across all devices.'],
        [
          'You can host the tiles yourself, or use any provider.',
          'Whether you’re a startup or an enterprise, we’ve got you covered.',
        ],
      ],
    },
  },
  {
    id: 'mechanics',
    title: 'Writing mechanics',
    summary:
      'The small rules that keep copy consistent across pages, docs and slides, so it reads as one voice whoever wrote it.',
    rules: [
      { level: 'must', text: 'Capitalise only the first word and proper nouns in headings, buttons, labels and menus.' },
      {
        level: 'must',
        text: 'Write product names in full the first time on a page (MapLibre GL JS), then the short form (GL JS). Never “Maplibre” or “MapLibreGL”.',
      },
      {
        level: 'must',
        text: 'Write dates as 11 November 2026 in prose and 2026-11-11 in tables and code; times in 24-hour form with a time zone.',
      },
      {
        level: 'must',
        text: 'Use numerals for 10 and above, and for any number with a unit (5 px, 3 MB); spell out one to nine in prose otherwise (three projects). Use thin non-breaking spaces before units.',
      },
      {
        level: 'should',
        text: 'Use British English with -ize endings as the site does (colour, organization), the serial comma only to avoid ambiguity, and “and” rather than “&” in prose.',
      },
      { level: 'should', text: 'Use contractions (it’s, don’t) for a friendly, direct tone, and no exclamation marks.' },
      {
        level: 'must',
        text: 'Headings say the point, not the topic: “Martin serves tiles from PostGIS”, not “Introducing Martin”; “Switching is less work than you might expect.”, not “Why switch?”.',
      },
      {
        level: 'must',
        text: 'Call one thing by one name, everywhere: the words in “Words we use” below. Do not swap in synonyms for variety (style, then theme, then skin).',
      },
      {
        level: 'must',
        text: 'Give exact numbers with their unit and source (“N contributors on GitHub, fetched live”); never vague amounts (“thousands of”, “countless”, “huge”). Round only when the source does.',
      },
      {
        level: 'must',
        text: 'Punctuate plainly: full stops over semicolons, commas where you would pause, curly quotes and apostrophes (’), an en dash for ranges (10–20), and no more than one dash in a paragraph.',
      },
      {
        level: 'should',
        text: 'Link text is two to five words that name the destination (“Read the Style Spec”); the rest of the sentence stays outside the link.',
      },
      {
        level: 'should',
        text: 'Start buttons and menu items with a verb, and errors with what happened, then what to do: “Style failed to load. Check the URL, then retry.”',
      },
      {
        level: 'avoid',
        text: 'Latin abbreviations (e.g., i.e., etc.) in UI copy, ALL CAPS for emphasis, and ampersands in headings.',
      },
    ],
    table: {
      title: 'Words we use',
      head: ['Say', 'Meaning', 'Not'],
      rows: [
        ['map', 'What the visitor sees and uses', 'map experience, map solution'],
        ['style (map style)', 'The JSON document that says how the map looks', 'theme, skin, template'],
        ['base map', 'The background map under your data', 'basemap layer, background tiles'],
        ['tiles (vector, raster)', 'The pieces of map data the style draws from', 'map chunks'],
        ['layer', 'One drawing step in a style (fill, line, symbol…)', 'overlay (for style layers)'],
        ['source', 'Where a layer’s data comes from', 'feed, provider (for sources)'],
        ['marker, popup', 'A pin on a place, and the box that opens from it', 'pin, tooltip (for popups)'],
        ['location puck', 'The visitor’s position on the map', 'blue dot, user marker'],
        ['plugin', 'An add-on for GL JS or Native from the ecosystem', 'extension, addon'],
        [
          'contributor, maintainer',
          'Someone who has contributed; someone who reviews and releases',
          'community member (when you mean either)',
        ],
      ],
    },
  },
  {
    id: 'imagery',
    title: 'Imagery',
    summary: 'Prefer live maps, then screenshots of real maps, then simple diagrams.',
    rules: [
      {
        level: 'must',
        text: 'Give informative images alt text that says what they show; mark decorative ones with alt="" or aria-hidden.',
      },
      {
        level: 'should',
        text: 'Use the map frames captured from the live site (as in the slide templates) for print and slides.',
      },
      {
        level: 'must',
        text: 'Map imagery takes the tone of its section: Positron or Liberty on light, the OpenFreeMap Dark style on dark (public/brand/ml-map-dark.jpg). Never a tinted, blue-washed or 3D render to mean “dark”.',
      },
      { level: 'avoid', text: 'Stock photography, AI-generated illustrations and third-party logos used without permission.' },
    ],
  },
  {
    id: 'accessibility',
    title: 'Accessibility',
    summary: 'The site targets WCAG 2.2 AA.',
    rules: [
      { level: 'must', text: 'Everything works with a keyboard, with a visible focus ring (--ml-focus).' },
      {
        level: 'must',
        text: 'Tabs follow the WAI-ARIA tabs pattern (arrow keys, Home and End); use the helpers in src/lib/tabs.ts.',
      },
      {
        level: 'must',
        text: 'Announce only changes the visitor caused; auto-advancing content uses aria-live="off" while it plays.',
      },
      {
        level: 'must',
        text: 'Text and controls meet the contrast in Colour (4.5:1 text, 3:1 large text, icons and focus rings), in all four modes.',
      },
      {
        level: 'must',
        text: 'Focus is never hidden behind the sticky top menu or section bar: the page sets scroll-padding-top, and anchors set scroll-margin-top (WCAG 2.4.11).',
      },
      {
        level: 'must',
        text: 'Every page has lang="en", a “Skip to content” link as the first focusable element, one H1 and headings in order without skipped levels.',
      },
      {
        level: 'must',
        text: 'Content reflows at 320 CSS px (400 % zoom) without horizontal scrolling, except tables, code and maps, which scroll inside their frame.',
      },
      {
        level: 'must',
        text: 'Targets are at least 24 × 24 px (WCAG 2.5.8); buttons are 44 × 44 px, and map controls grow to 44 px on touch screens.',
      },
      {
        level: 'should',
        text: 'Tooltips and popovers stay open while hovered and close on Escape; content that appears on hover also appears on focus.',
      },
    ],
  },
];
