import type { GuideSection } from './types';

/** Channels and process: the sections of this part of the guidelines. */
export const SECTIONS: GuideSection[] = [
  {
    id: 'performance',
    title: 'Performance',
    summary:
      'A fast page is part of the design. The site is static, maps load only near the view, and every page meets the Core Web Vitals “good” thresholds.',
    rules: [
      {
        level: 'must',
        text: 'Meet the Core Web Vitals “good” thresholds on a mid-range phone: Largest Contentful Paint at most 2.5 s, Interaction to Next Paint at most 200 ms, Cumulative Layout Shift at most 0.1.',
      },
      {
        level: 'must',
        text: 'Give every image and map frame its size (width and height, or an aspect ratio) so nothing shifts as it loads; lazy-load everything below the first screen.',
      },
      {
        level: 'must',
        text: 'Load MapLibre GL JS and each map only when it comes near the view (useMapLibre), and park maps that scroll far away, so a page never holds more WebGL contexts than it shows.',
      },
      {
        level: 'should',
        text: 'Keep images under 200 KB (AVIF or WebP for photos, SVG for logos and icons), and the JavaScript shared by every page around today’s 103 kB; a new dependency needs a reason.',
      },
      {
        level: 'should',
        text: 'Load fonts only through src/styles/fonts.css and the preloads in BaseLayout, self-hosted from public/fonts: three families, the weights in Typefaces, swapped in without a flash of invisible text.',
      },
      {
        level: 'avoid',
        text: 'Autoplaying video, web fonts from other hosts, client-side rendering of static content, and maps that load on page load far below the fold.',
      },
    ],
  },
  {
    id: 'channels',
    title: 'Slides, social and other channels',
    summary: 'The same brand away from the website: talks, social posts, favicons, sponsor pages and print.',
    rules: [
      {
        level: 'must',
        text: 'Use the slide templates on Brand assets (16:9 and 4:3, light and dark). Headings in Alata, body in Inter (the templates fall back to Arial only where Inter is not installed, as in PowerPoint and Google Slides), one idea per slide, credits on the last slide.',
      },
      {
        level: 'must',
        text: 'Social and link-preview images are 1200 × 630 px: the brand dark background, the landscape logo top left, the title in Alata, and a live-map image when there is one.',
      },
      {
        level: 'must',
        text: 'The favicon and app icons use the square mark on the brand dark background, at 16, 32, 180 and 512 px.',
      },
      {
        level: 'must',
        text: 'When showing sponsor or user logos, use their official files in one neutral colour, at equal visual weight, with written permission for any logo wall.',
      },
      {
        level: 'should',
        text: 'For co-branding, place the MapLibre logo and the partner’s logo side by side, separated by a 1 px divider and equal clear space; neither logo is changed.',
      },
      {
        level: 'should',
        text: 'Name files lowercase with hyphens and their variant: maplibre-logo-for-dark-bg.svg, maplibre-template-wide-light.pptx.',
      },
      {
        level: 'avoid',
        text: 'Implying endorsement by MapLibre without written agreement, and recreating the logo for merchandise instead of using the files.',
      },
    ],
  },
  {
    id: 'contributors',
    title: 'For contributors and AI tools',
    summary:
      'How to build a page or component that fits the site without review rounds. Give this page, or /design-guidelines.md, to any person or AI tool working on maplibre.org.',
    rules: [
      {
        level: 'must',
        text: 'Read src/styles/tokens.css first and use its --ml- role tokens for every colour, size, weight, space, radius and duration.',
      },
      {
        level: 'must',
        text: 'Name everything the site defines with the ml- prefix: CSS classes as ml-block__element--modifier (BEM, e.g. ml-btn--ghost, ml-callout__label), icon files as ml-name.svg (public/icons/map/ml-zoom-in.svg), as every token is --ml-*. MapLibre’s own classes (maplibregl-*) and plugin classes (mapbox-gl-draw_*) keep their names.',
      },
      {
        level: 'must',
        text: 'Reuse components from src/components (Section, PageHero, SmartLink, CodeBlock, MapFrame, useMapLibre) before writing new ones.',
      },
      {
        level: 'must',
        text: 'Keep the site static (Astro output: static, built to dist/): no server code, no secrets, no tracking beyond the configured analytics.',
      },
      { level: 'must', text: 'Run npm run check (types, lint, tests, build, link check) before proposing a change.' },
      { level: 'should', text: 'Write comments that explain why, not what; one sentence of JSDoc on exported functions.' },
      { level: 'should', text: 'Put page copy in the page or in src/content, and keep it to the writing rules.' },
      {
        level: 'avoid',
        text: 'New fonts, new colours outside the palette, new UI libraries, and copying another product’s design.',
      },
      {
        level: 'must',
        text: 'Change these guidelines in the same pull request as the code they describe: src/content/designGuidelines.ts, src/styles/tokens.css and the changelog below. The maplibre.org website maintainers review and own them.',
      },
    ],
    table: {
      title: 'Changelog',
      head: ['Version', 'Date', 'Change'],
      rows: [
        [
          '1.4',
          '2026-12-11',
          'Chip counts: a 26 px badge at the chip’s rounded end, concentric with it (a pill for three or more digits), in 11 px digits (--ml-text-badge, the one size below 12 px).',
        ],
        [
          '1.3',
          '2026-11-12',
          'One page per part; breadcrumbs on every page two or more levels deep; a five-group footer with a licence line; 12 px as the smallest text; 32 px touch targets; metallic sponsor tiers.',
        ],
        [
          '1.2',
          '2026-11-12',
          'The essentials; Performance; map loading, markers, popups, puck and controls as separate sections; components the site uses (accordion, switches, breadcrumbs, stats, timeline, footnotes and more); outline-only geolocate states; dark map imagery from the Dark style; tooltip pointer.',
        ],
        [
          '1.1',
          '2026-11-11',
          'Four modes (default and glass, each light and dark); greyscale map-control states, seven geolocate states and a filled terrain-on icon; extended palette for product accents, status and data; --ml-tint and --ml-radius-xs; Alata by role; navigation current item; accessibility rules.',
        ],
        ['1.0', '2026-11-10', 'First edition: foundations, components, maps, content, channels.'],
      ],
    },
  },
  {
    id: 'checklist',
    title: 'Checklist before shipping',
    summary: 'A page is ready when all of these hold.',
    rules: [
      { level: 'must', text: 'Works from 360 px to 1920 px wide, in light and dark sections, with no horizontal scroll.' },
      { level: 'must', text: 'Keyboard-only use works and the focus ring is always visible.' },
      { level: 'must', text: 'With reduced motion on, nothing loops, flies or drifts.' },
      { level: 'must', text: 'Maps show attribution, do not trap scrolling and load only when near the view.' },
      { level: 'must', text: 'Copy follows the writing rules, and every claim has a source.' },
      { level: 'must', text: 'It meets the Performance budgets, and its classes and files use the ml- prefix.' },
      { level: 'must', text: 'npm run check passes.' },
    ],
  },
];
