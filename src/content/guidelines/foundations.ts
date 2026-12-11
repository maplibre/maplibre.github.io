import type { GuideSection } from './types';
import { BRAND_COLORS, BRAND_TYPEFACE } from '../brand';
import { TILE_LAYOUTS, tileBoxes } from '../tileGrid';

const brandRows = BRAND_COLORS.map((c) => [c.name, c.hex, c.use]);

/** The tile grid's layouts, as rows of the table: plan by letter, then each tile's size. */
const tileRows = Object.entries(TILE_LAYOUTS).map(([n, layout]) => [
  n,
  layout.join(' / '),
  tileBoxes(layout)
    .map((b) => `${b.area} ${b.cols}×${b.rows}`)
    .join(', '),
]);

/** Foundations: the sections of this part of the guidelines. */
export const SECTIONS: GuideSection[] = [
  {
    id: 'essentials',
    title: 'The essentials',
    summary:
      'If you read nothing else: the ten rules that decide whether a page looks and works like maplibre.org. Each names the section with the detail.',
    rules: [
      {
        level: 'must',
        text: 'Show the product: a live MapLibre map where it explains something, with attribution, that never traps scrolling (Map behaviour).',
      },
      {
        level: 'must',
        text: 'Use the tokens, never raw values: every colour, size, space, radius and duration is an --ml- token (Design tokens).',
      },
      { level: 'must', text: 'Keep surfaces neutral: one accent per view, so the map carries the colour (Colour).' },
      {
        level: 'must',
        text: 'Alata for page-level headings only, Inter for everything inside a section, JetBrains Mono for code (Typefaces).',
      },
      { level: 'must', text: 'One main action per view, buttons as verbs, links that say where they go (Buttons, Links).' },
      {
        level: 'must',
        text: 'Every state reads without colour: icons, labels and shapes carry it (Accessibility, Map controls).',
      },
      {
        level: 'must',
        text: 'Everything works with a keyboard, with a visible focus ring, and nothing moves under reduced motion (Accessibility, Motion).',
      },
      { level: 'must', text: 'Real people, real quotes, real figures: every claim has a source (Writing, Stats, Footnotes).' },
      { level: 'must', text: 'Use the official logo files and never change them (Brand foundations).' },
      {
        level: 'must',
        text: 'Reuse the site’s components and the ml- prefix before you build anything new (For contributors and AI tools).',
      },
    ],
  },
  {
    id: 'principles',
    title: 'Principles',
    summary:
      'maplibre.org presents open-source mapping software. Maps are the product, so they are also the main visual. Everything else is calm, neutral and precise.',
    rules: [
      { level: 'should', text: 'Show a live MapLibre map where it explains something better than words or a screenshot.' },
      {
        level: 'must',
        text: 'Say what the software does, for whom, and what it needs, and link every figure or claim to its source.',
      },
      { level: 'should', text: 'Use one accent colour per view and keep surfaces neutral, so the map carries the colour.' },
      { level: 'should', text: 'Credit data and imagery, and link to the source, the docs or the repository.' },
      { level: 'avoid', text: 'Decoration for its own sake: stock photos, gradients behind text, ornamental icons.' },
    ],
  },
  {
    id: 'brand',
    title: 'Brand foundations',
    summary: `Everything in these guidelines is built from four things defined on Brand assets: the logo, the four brand colours and the ${BRAND_TYPEFACE.name} typeface. The design system extends them; it never replaces or redefines them.`,
    rules: [
      {
        level: 'must',
        text: 'Use the official logo files from /brand-assets/: the dark logo on light backgrounds, the light logo on dark or Primary blue ones. Never place it directly on Accent (#95BEFA), where “Libre” disappears: put it on a white logo plate with clear space instead.',
      },
      {
        level: 'must',
        text: 'Keep clear space around the logo at least the height of the pin’s base, and never stretch, recolour, outline or rotate it.',
      },
      {
        level: 'must',
        text: 'Show the landscape logo at least 24 px tall on screen (8 mm in print) and the square mark at least 16 px.',
      },
      {
        level: 'must',
        text: `Set the wordmark only in ${BRAND_TYPEFACE.name}; never retype “MapLibre” in another font as a logo.`,
      },
      {
        level: 'should',
        text: 'Use the square mark where space is tight (favicons, avatars, slide footers) and the landscape logo elsewhere.',
      },
      { level: 'avoid', text: 'Placing the logo on busy map imagery without a solid or darkened area behind it.' },
    ],
    table: { head: ['Brand colour', 'Hex', 'Use'], rows: brandRows },
    tables: [
      {
        title: 'Logo files',
        head: ['Variant', 'Use on', 'Files'],
        rows: [
          [
            'Landscape, for light backgrounds',
            'White, Paper, light imagery',
            'maplibre-logo-for-light-bg.svg, maplibre-logo-white-bg.png, maplibre-logo-dark-transparent-bg.png',
          ],
          [
            'Landscape, for dark backgrounds',
            'Brand dark, Primary blue, dark imagery',
            'maplibre-logo-for-dark-bg.svg, maplibre-logo-dark-blue-bg.png, maplibre-logo-light-blue-bg.png, maplibre-logo-light-transparent-bg.png',
          ],
          [
            'Square mark',
            'Favicons, avatars, small spaces',
            'maplibre-logo-square-for-light-bg.svg, maplibre-logo-square-for-dark-bg.svg and PNGs',
          ],
          [
            'Typeface',
            'Wordmark, display headings, slides',
            `${BRAND_TYPEFACE.name} (${BRAND_TYPEFACE.license}): ${BRAND_TYPEFACE.specimen}`,
          ],
        ],
      },
    ],
  },
  {
    id: 'tokens',
    title: 'Design tokens',
    summary:
      'Every colour, size, space, radius and duration is a CSS custom property in src/styles/tokens.css. Tokens come in two layers: a palette built from the brand colours, and roles that say what a value is for. Each value exists once.',
    rules: [
      {
        level: 'must',
        text: 'Every global token starts with --ml- and follows --ml-{category}-{name}[-{step}], for example --ml-blue-500, --ml-text-body, --ml-space-4, --ml-radius-lg.',
      },
      {
        level: 'must',
        text: 'Components use role tokens (--ml-bg, --ml-fg, --ml-accent, --ml-border…), never palette steps or raw hex values, so dark and paper sections restyle them automatically.',
      },
      {
        level: 'must',
        text: 'Do not add a token that duplicates an existing value. If a new value is needed, add it to the palette or roles in tokens.css and to these guidelines in the same change.',
      },
      {
        level: 'should',
        text: 'Keep variables private to one component unprefixed and short (--a, --btn-bg), and set them from role tokens.',
      },
      {
        level: 'avoid',
        text: 'Hard-coded colours in components. The exceptions are map style layers, syntax highlighting and device mockups, which describe content rather than the interface.',
      },
    ],
    table: {
      head: ['Category', 'Tokens', 'Example'],
      rows: [
        ['Palette', '--ml-blue-*, --ml-navy-*, --ml-gray-*, --ml-white', '--ml-blue-500'],
        [
          'Colour roles',
          '--ml-bg, --ml-bg-subtle, --ml-fg, --ml-fg-secondary, --ml-fg-muted, --ml-border, --ml-accent, --ml-accent-hover, --ml-on-accent, --ml-focus, --ml-stage',
          '--ml-accent',
        ],
        ['Status', '--ml-success, --ml-danger, --ml-danger-strong, --ml-sponsor (set from the extended palette)', '--ml-danger'],
        [
          'Callouts',
          '--ml-callout-{note,tip,important,warning,error,success}, --ml-callout-base; set per mode',
          '--ml-callout-warning',
        ],
        ['Badges', '--ml-badge-bg, --ml-badge-fg, --ml-badge-{official,org,third}-{bg,fg}; set per mode', '--ml-badge-org-fg'],
        [
          'Surfaces and elevation',
          '--ml-surface-{solid,glass}-{light,dark}, --ml-glass-blur, --ml-shadow-{1,2,3}; set data-surface on the element',
          '--ml-surface-glass-dark',
        ],
        ['Fonts', '--ml-font-brand, --ml-font-display, --ml-font-text, --ml-font-mono', '--ml-font-display'],
        [
          'Type sizes',
          '--ml-text-{hero, display, title, h2, feature, h3, h4, h5, lead, body, ui, small, caption, micro, label}',
          '--ml-text-body',
        ],
        [
          'Weight, line height, tracking',
          '--ml-weight-{regular, medium, semibold}, --ml-leading-*, --ml-tracking-*',
          '--ml-weight-semibold',
        ],
        [
          'Space and layout',
          '--ml-space-1…10, --ml-space-section, --ml-gutter, --ml-container, --ml-measure, --ml-nav-height',
          '--ml-space-4',
        ],
        ['Shape', '--ml-radius-{sm, md, lg, xl, pill}', '--ml-radius-lg'],
        ['Motion', '--ml-ease-{out, in-out}, --ml-duration-{fast, medium, slow}', '--ml-duration-fast'],
      ],
    },
  },
  {
    id: 'colour',
    title: 'Colour',
    summary:
      'Colour comes from the four brand colours. Around them sits a small palette: a blue ramp through Primary and Accent, a navy ramp down from the brand dark, and a cool grey. Interfaces use colour roles, never palette steps, so every surface works in light and dark.',
    rules: [
      {
        level: 'must',
        text: 'Keep most of every view neutral. Primary (or Accent on dark) marks what is interactive or important; it is never a background for large areas.',
      },
      {
        level: 'must',
        text: 'Use the role tokens in the roles table; each one has a light and a dark value, and the dark value applies inside data-theme="dark".',
      },
      {
        level: 'must',
        text: 'Switch tone per section, not per component: set data-theme="dark | paper" on the section element and let the roles change. Components never test the theme; the site does not follow the operating system’s dark mode, because each section’s tone is part of its design.',
      },
      {
        level: 'must',
        text: 'Text meets 4.5:1 contrast against its background, large text (24 px and up) and focus rings 3:1. Every role pair below passes in both themes.',
      },
      {
        level: 'should',
        text: 'Three section backgrounds, and nothing else: dark (--ml-dark #06070B), White (#FFFFFF) and Paper (--ml-gray-50 #F5F6F8). Across the site they share the page at about 45 % dark, 30 % White and 25 % Paper (measured over the main pages, November 2026); the brand proportion in Brand assets (60 % White, 28 % dark) is for slides, posters and other brand material. Use dark for heroes, live maps, demos, stories and calls to action; White for reading, lists, news and the section tiles; Paper for the product feature grids, Highlights, logo walls, sponsors and the ecosystem lists. Section backgrounds are flat: no glow, gradient or shadow on a section, hero, bar or the footer. Navy (--ml-navy-900 #111725) is the text colour on light, never a background.',
      },
      {
        level: 'must',
        text: 'Pair text with its background as in the surfaces table: on White and Paper, navy headings and body, gray-600 leads, gray-500 captions, Primary links; on dark, gray-50 headings and body, gray-300 leads, gray-400 captions, Accent links. The footer and the section bar take the tone of the section they sit against (the bar frosted at 74 %).',
      },
      {
        level: 'should',
        text: 'Feature tiles on product pages are the one place a surface carries colour: a dark tile (#06070B) with a soft glow of the product colour from one corner (34 %, fading out by 64 %), on a Paper section. Their text stays gray-50, the kicker is the product colour, and the pictures are drawn in it. Section tiles (About, Community, Developers) are gray-50 cards with a pale tint of their own accent in one corner and navy text.',
      },
      {
        level: 'must',
        text: 'Keep the rhythm: never the same background (dark, White, Paper) more than twice in a row. Sections built around a live demo (the exploded map, the product and scroll stories, the demos) are dark to put the demo centre stage. check:ratio fails a page that breaks it.',
      },
      {
        level: 'should',
        text: 'Product pages may carry one product accent, always a 300 step of the palette: GL JS and Native --ml-blue-300, Style Spec --ml-violet-300, Tile Spec --ml-green-300, Martin --ml-amber-300. It is used like Accent, on dark, and only on that product’s page.',
      },
      {
        level: 'avoid',
        text: 'Gradients behind text, coloured text on coloured backgrounds, and more than one accent in a component.',
      },
    ],
    tables: [
      {
        title: 'Surfaces: background and text',
        head: ['Surface', 'Background', 'Headings and body', 'Lead', 'Caption', 'Link and accent', 'Used for'],
        rows: [
          [
            'White',
            '#FFFFFF',
            'navy-900 #111725 (17.9:1)',
            'gray-600 #474F5E (8.2:1)',
            'gray-500 #626B7B (5.4:1)',
            'blue-500 #285DAA (6.5:1)',
            'Reading pages, lists, news, section tiles',
          ],
          [
            'Paper',
            'gray-50 #F5F6F8',
            'navy-900 #111725 (16.6:1)',
            'gray-600 #474F5E (7.6:1)',
            'gray-500 #626B7B (5.0:1)',
            'blue-500 #285DAA (6.0:1)',
            'Product feature grids, Highlights, logo and sponsor walls, ecosystem',
          ],
          [
            'Dark',
            'dark #06070B',
            'gray-50 #F5F6F8 (18.6:1)',
            'gray-300 #C4C9D2 (12.1:1)',
            'gray-400 #9AA2B0 (7.8:1)',
            'blue-300 #95BEFA (10.6:1)',
            'Heroes, live maps and demos, stories, calls to action, footer',
          ],
          [
            'Product tile',
            'dark #06070B with a corner glow of the product colour',
            'gray-50 #F5F6F8',
            'gray-50 at 78 %',
            '—',
            'Product colour: blue-300, violet-300 (9.4:1), green-300 (12.4:1), amber-300 (11.8:1)',
            'Feature grids on product pages and the Products overview',
          ],
          [
            'Section bar',
            'The section’s colour at 74 %, blurred',
            'navy-900 or gray-50',
            '—',
            'gray-600 or gray-300',
            'Current page in the heading colour, semibold',
            'The bar under the top menu',
          ],
        ],
      },
      {
        title: 'Colour roles',
        head: ['Role token', 'Light', 'Dark', 'Use'],
        rows: [
          ['--ml-bg', 'White #FFFFFF', 'dark #06070B', 'Page and section background'],
          ['--ml-bg-subtle', 'gray-50 #F5F6F8', 'dark-subtle #0F1219', 'Cards, bands, inputs'],
          ['--ml-fg', 'navy-900 #111725', 'gray-50 #F5F6F8', 'Headings and body text'],
          ['--ml-fg-secondary', 'gray-600 #474F5E', 'gray-300 #C4C9D2', 'Leads and supporting text'],
          ['--ml-fg-muted', 'gray-500 #626B7B', 'gray-400 #9AA2B0', 'Captions, metadata, placeholders'],
          ['--ml-border', 'navy at 10%', 'white at 10%', 'Hairlines and outlines'],
          ['--ml-accent', 'blue-500 #285DAA', 'blue-300 #95BEFA', 'Links, primary actions, highlights'],
          ['--ml-accent-hover', 'blue-600 #1F4C8F', 'blue-200 #C9DCFB', 'Hover and pressed accent'],
          ['--ml-on-accent', 'White #FFFFFF', 'navy-900 #111725', 'Text on an accent fill'],
          ['--ml-focus', 'blue-400 #5B8FD8', 'blue-400 #5B8FD8', 'Keyboard focus ring'],
          ['--ml-stage', 'dark #06070B', 'dark #06070B', 'Behind live maps and devices'],
        ],
      },
      {
        title: 'Palette',
        web: false,
        head: ['Token', 'Value', 'Notes'],
        rows: [
          ['--ml-blue-100', '#E8F0FD', 'Tints, selected rows'],
          ['--ml-blue-200', '#C9DCFB', 'Accent hover on dark'],
          ['--ml-blue-300', '#95BEFA', 'Brand Accent'],
          ['--ml-blue-400', '#5B8FD8', 'Focus'],
          ['--ml-blue-500', '#285DAA', 'Brand Primary'],
          ['--ml-blue-600', '#1F4C8F', 'Accent hover on light'],
          ['--ml-blue-700', '#173A6E', 'Deep accent'],
          ['--ml-navy-600', '#3A4458', 'Controls on dark'],
          ['--ml-navy-700', '#262F43', 'Raised surfaces on dark'],
          ['--ml-dark', '#06070B', 'Dark surfaces: heroes, dark sections, footer, dark bars'],
          ['--ml-dark-subtle', '#0F1219', 'Wells and raised panels on dark'],
          ['--ml-navy-800', '#1A2233', 'Navy accent panels (sparingly)'],
          ['--ml-navy-900', '#111725', 'Text on light (--ml-fg), text on Accent; not a background'],
          ['--ml-navy-950', '#0A0E17', 'Stage'],
          ['--ml-white', '#FFFFFF', 'Brand White'],
          ['--ml-gray-50', '#F5F6F8', 'Paper'],
          ['--ml-gray-100', '#ECEEF2', 'Hover on light'],
          ['--ml-gray-200', '#DDE1E7', 'Dividers on paper'],
          ['--ml-gray-300', '#C4C9D2', 'Secondary text on dark'],
          ['--ml-gray-400', '#9AA2B0', 'Muted text on dark'],
          ['--ml-gray-500', '#626B7B', 'Muted text on light'],
          ['--ml-gray-600', '#474F5E', 'Secondary text on light'],
          ['--ml-violet-300', '#B8A4FF', 'Style Spec accent'],
          ['--ml-violet-500', '#8E6CEF', 'Data category 4'],
          ['--ml-violet-700', '#5B3FC4', 'Important callouts on light'],
          ['--ml-green-300', '#6FE0AD', 'Tile Spec accent'],
          ['--ml-green-500', '#2EB67D', 'Data category 2'],
          ['--ml-green-600', '#2B8A5C', 'Success'],
          ['--ml-green-700', '#17704A', 'MapLibre organisation badge text on light'],
          ['--ml-amber-300', '#FFB86B', 'Martin accent'],
          ['--ml-amber-500', '#E9A23B', 'Data category 3, diverging high end'],
          ['--ml-amber-700', '#7F4B00', 'Third-party badge text on light'],
          ['--ml-red-300', '#FF8A8D', 'Error callouts on dark'],
          ['--ml-red-500', '#E5484D', 'Danger'],
          ['--ml-red-600', '#C4383C', 'Danger text on light'],
          ['--ml-pink-500', '#EA4AAA', 'Sponsor, data category 5'],
        ],
      },
    ],
  },
  {
    id: 'surfaces',
    title: 'Surfaces',
    summary:
      'Everything that floats above the page or a map (popups, map controls, markers’ labels, menus, tooltips, toolbars) uses one of four modes: default light and default dark (solid), and glass light and glass dark (translucent). Glass is translucent (white at 58 %, navy-700 at 50 %, lighter than a dark map so it reads as frosted), blurs what is behind it and has a light top edge (--ml-glass-edge-light, --ml-glass-edge-dark), so a live map stays visible through it.',
    rules: [
      {
        level: 'must',
        text: 'Pick the surface with data-surface="default-light | default-dark | glass-light | glass-dark". It sets fill, text, muted text, border and blur together; never mix parts of two surfaces.',
      },
      {
        level: 'must',
        text: 'Match the tone of what is underneath: light surfaces on light pages and light maps, dark surfaces on dark pages and dark maps. The one exception is overlay glass, below.',
      },
      {
        level: 'must',
        text: 'Use glass only over imagery or live maps, where the blur has something to show. On flat page backgrounds use a default (solid) surface.',
      },
      {
        level: 'must',
        text: 'Text on glass keeps 4.5:1 contrast against the darkest (glass light) or lightest (glass dark) part of the map behind it; if it cannot, use the default surface of the same tone.',
      },
      {
        level: 'should',
        text: 'Use default surfaces for content people read (popups with text, menus, dialogs) and glass for light-touch chrome (map controls, toolbars, floating buttons, status pills).',
      },
      { level: 'should', text: 'Browsers without backdrop-filter fall back to the default surface of the same tone.' },
      {
        level: 'must',
        text: 'On a map, glass takes its tone from the map’s style, not from the author: glass-light on Positron, Liberty and Bright, glass-dark on Dark. In code, glassFor(style) in src/lib/mapStyles.ts returns it; choose “glass”, never a tone.',
      },
      {
        level: 'must',
        text: 'Chrome that stays while the map or imagery under it changes (a style switcher, a playback or status pill, a flip button) uses overlay glass (data-surface="glass-overlay"): navy at 72 % with white text, the same on every style, so it never flips tone under the visitor. It holds 7:1 over a white map; lighter dark glass does not.',
      },
      { level: 'avoid', text: 'Glass on glass, glass behind long text, and coloured glass.' },
    ],
    tables: [
      {
        title: 'Overlay glass',
        head: ['Surface', 'Fill', 'Text', 'Muted text', 'Border', 'Contrast over white', 'Use'],
        rows: [
          [
            'glass-overlay',
            'navy at 72%',
            'gray-50',
            'gray-300',
            'white at 14%',
            '7:1',
            'Chrome that stays while the map or imagery under it changes: style switchers, playback and status pills, flip buttons',
          ],
        ],
      },
      {
        title: 'The four modes',
        head: ['Surface', 'Fill', 'Text', 'Muted text', 'Border', 'Blur'],
        rows: [
          ['default-light', 'White #FFFFFF', 'navy-900', 'gray-500', 'navy at 10%', 'none'],
          ['default-dark', 'dark #06070B', 'gray-50', 'gray-400', 'white at 10%', 'none'],
          ['glass-light', 'White at 58%', 'navy-900', 'gray-600', 'white at 60%', '16 px, saturate 180%'],
          ['glass-dark', 'navy-700 at 50%', 'gray-50', 'gray-300', 'white at 14%', '16 px, saturate 180%'],
        ],
      },
      {
        title: 'Which surface each element uses',
        head: ['Element', 'Light page or map', 'Dark page or map', 'Over imagery (glass)'],
        rows: [
          ['Map popup', 'default-light', 'default-dark', 'glass-light / glass-dark for short labels (two lines at most)'],
          ['Map controls (zoom, compass, geolocate)', 'default-light', 'default-dark', 'glass-light / glass-dark'],
          ['Marker label', 'default-light', 'default-dark', 'glass-light / glass-dark'],
          ['Tooltip', 'default-dark', 'default-dark', 'default-dark'],
          ['Menu, popover, command palette', 'default-light', 'default-dark', 'glass of the same tone'],
          ['Top menu and section bar (when scrolled)', 'glass-light', 'glass-dark', 'glass-dark'],
          ['Dialog', 'default-light', 'default-dark', 'default of the same tone'],
          ['Floating button, status pill', 'default-light', 'default-dark', 'glass of the same tone'],
        ],
      },
    ],
  },
  {
    id: 'typeface',
    title: 'Typefaces',
    summary: `Three typefaces, each with one job. ${BRAND_TYPEFACE.name}, the brand typeface, is the display voice. Inter carries everything people read and click. JetBrains Mono is for code. All three are open-source fonts, so anyone can use them.`,
    rules: [
      {
        level: 'must',
        text: `${BRAND_TYPEFACE.name} is for page-level headings only: hero, display, page title (H1), section heading (H2), slide titles and banners. The role decides, not the size; these styles are all 28 px and up, and Alata is never set smaller. Regular (400) only; it has no other weight, so never fake a bold or an italic.`,
      },
      {
        level: 'must',
        text: 'Inter is for everything inside a section: H3 and below, feature and card titles, menu-panel links (even at 24–32 px), body, leads, buttons, navigation, labels and tables. A heading inside a card or panel is always Inter.',
      },
      {
        level: 'must',
        text: 'JetBrains Mono is for code, token names, file names, commands and coordinates, in Regular (400) only. If it has not loaded, the system monospace (ui-monospace) stands in.',
      },
      {
        level: 'must',
        text: 'Use three Inter weights only: Regular (400) for reading, Medium (500) for navigation and controls, Semibold (600) for headings 3–5, buttons and labels. No Light, no Bold.',
      },
      {
        level: 'should',
        text: 'Use upright type. Italic is for quotations, titles of works and code comments only; uppercase is for labels only, with --ml-tracking-caps.',
      },
      { level: 'avoid', text: 'Other fonts, Alata below 28 px or in running text, and Inter for the logo wordmark.' },
    ],
    tables: [
      {
        title: 'Why these three',
        head: ['Typeface', 'Status', 'Why'],
        rows: [
          [
            'Alata',
            'Required: the brand typeface',
            'It is the wordmark. Setting display headings in it ties every page to the logo.',
          ],
          [
            'Inter',
            'Chosen for the system',
            'Alata has one weight and is too wide for small sizes. Inter is built for screens, has the weights the UI needs, reads well from 12 px up, the smallest running text on the site (only the digits of a chip count go to 11 px), and is neutral beside Alata. System fonts would change the look on every platform.',
          ],
          [
            'JetBrains Mono',
            'Chosen for the system',
            'Code, commands and coordinates appear on almost every page and in the device mockups. A system monospace (SF Mono, Consolas, DejaVu Sans Mono) has a different width, x-height and look on each platform, so aligned terminals and code cards would shift. JetBrains Mono matches Inter’s x-height, separates 0/O and 1/l/I, and is loaded in one weight only (about 20 KB).',
          ],
        ],
      },
      {
        title: 'Typefaces',
        head: ['Typeface', 'Token', 'Weights', 'Fallback', 'Licence'],
        rows: [
          [BRAND_TYPEFACE.name, '--ml-font-display', 'Regular 400', 'Inter, system-ui', BRAND_TYPEFACE.license],
          [
            'Inter',
            '--ml-font-text',
            'Regular 400, Medium 500, Semibold 600',
            '-apple-system, Segoe UI, Roboto',
            'SIL Open Font License',
          ],
          ['JetBrains Mono', '--ml-font-mono', 'Regular 400', 'ui-monospace, SF Mono, Menlo, Consolas', 'SIL Open Font License'],
        ],
      },
    ],
  },
  {
    id: 'typography',
    title: 'Typography',
    summary:
      'How type is set: a fixed list of styles, each with its typeface, size, weight, line height and tracking. Pick a style; do not combine sizes and weights freely.',
    rules: [
      {
        level: 'must',
        text: 'Pick a type style from the table; do not combine sizes, weights and line heights freely. In CSS that means the --ml-text-*, --ml-weight-*, --ml-leading-* and --ml-tracking-* tokens.',
      },
      { level: 'must', text: 'Write headings in sentence case, with one H1 per page and no full stop on labels and buttons.' },
      { level: 'should', text: 'Keep paragraphs within --ml-measure (680 px) and break long headings with text-wrap: balance.' },
      {
        level: 'avoid',
        text: 'Underlines except on links in running text, letter-spacing on body text, and more than two weights in one component.',
      },
    ],
    tables: [
      {
        title: 'Type styles',
        head: ['Style', 'Font', 'Weight', 'Size token', 'Size', 'Line height', 'Tracking'],
        rows: [
          [
            'Hero',
            BRAND_TYPEFACE.name,
            'Regular 400',
            '--ml-text-hero',
            '44–96 px',
            '--ml-leading-display 1.02',
            '--ml-tracking-hero',
          ],
          [
            'Display',
            BRAND_TYPEFACE.name,
            'Regular 400',
            '--ml-text-display',
            '36–68 px',
            '--ml-leading-display 1.02',
            '--ml-tracking-display',
          ],
          [
            'Page title (H1)',
            BRAND_TYPEFACE.name,
            'Regular 400',
            '--ml-text-title',
            '36–56 px',
            '--ml-leading-title 1.05',
            '--ml-tracking-display',
          ],
          [
            'Section heading (H2)',
            BRAND_TYPEFACE.name,
            'Regular 400',
            '--ml-text-h2',
            '28–48 px',
            '--ml-leading-heading 1.1',
            '--ml-tracking-display',
          ],
          [
            'Feature heading',
            'Inter',
            'Semibold 600',
            '--ml-text-feature',
            '24–32 px',
            '--ml-leading-snug 1.25',
            '--ml-tracking-tight',
          ],
          ['Heading 3', 'Inter', 'Semibold 600', '--ml-text-h3', '20–26 px', '--ml-leading-snug 1.25', '--ml-tracking-tight'],
          [
            'Heading 4 / card title',
            'Inter',
            'Semibold 600',
            '--ml-text-h4',
            '20 px',
            '--ml-leading-snug 1.25',
            '--ml-tracking-tight',
          ],
          ['Heading 5', 'Inter', 'Semibold 600', '--ml-text-h5', '18 px', '--ml-leading-snug 1.25', '--ml-tracking-snug'],
          ['Lead', 'Inter', 'Regular 400', '--ml-text-lead', '17–22 px', '--ml-leading-lead 1.45', 'none'],
          ['Body', 'Inter', 'Regular 400', '--ml-text-body', '17 px', '--ml-leading-body 1.55', 'none'],
          ['UI (controls, section bar name)', 'Inter', 'Medium 500', '--ml-text-ui', '15 px', '1.2', '--ml-tracking-snug'],
          ['Navigation', 'Inter', 'Medium 500', '--ml-text-caption', '13 px', '1.2', '--ml-tracking-snug'],
          ['Button', 'Inter', 'Semibold 600', '--ml-text-ui', '15 px', '1', '--ml-tracking-snug'],
          [
            'Small / caption',
            'Inter',
            'Regular 400',
            '--ml-text-small, --ml-text-caption',
            '13–14 px',
            '--ml-leading-lead 1.45',
            'none',
          ],
          [
            'Micro (tags, tooltips, keys)',
            'Inter',
            'Regular 400 or Semibold 600 for tags',
            '--ml-text-micro',
            '12 px',
            '1.2',
            'none',
          ],
          ['Label (uppercase)', 'Inter', 'Semibold 600', '--ml-text-label', '12 px', '1.2', '--ml-tracking-caps'],
          ['Chip count (digits only)', 'Inter', 'Semibold 600, tabular', '--ml-text-badge', '11 px', '1', 'none'],
          ['Code', 'JetBrains Mono', 'Regular 400', '--ml-text-small', '13–14 px', '1.6', 'none'],
        ],
      },
    ],
  },
  {
    id: 'iconography',
    title: 'Iconography',
    summary:
      'Icons are simple line glyphs that support a label; they never replace one. One set, one stroke, one corner style, so icons look like they were drawn by one hand next to the logo’s rounded pin.',
    rules: [
      {
        level: 'must',
        text: 'Draw icons on a 24 px grid with a 1.75 px stroke (2 px at 16 px and below), round caps and round joins, no fills except where a fill is the state (the geolocate dot and solid ring, terrain on).',
      },
      {
        level: 'must',
        text: 'Icons inherit the text colour (currentColor) and sit on the text baseline, sized 14, 16, 18 or 20 px to match the text next to them.',
      },
      { level: 'must', text: 'Every icon-only control has an aria-label; decorative icons are aria-hidden.' },
      {
        level: 'should',
        text: 'Take interface icons from src/components/site/Icons.tsx and map-control icons from public/icons/map (SVG masks, because MapLibre controls are styled with CSS) before drawing a new one, and add new ones there in the same style.',
      },
      {
        level: 'should',
        text: 'Mark links that leave the site with the ↗ arrow, links within it with →, and downloads with the download arrow.',
      },
      {
        level: 'avoid',
        text: 'Emoji as icons, filled and outlined icons mixed in one view, coloured icons, and third-party logos used as icons.',
      },
    ],
    tables: [
      {
        title: 'Icon sizes',
        head: ['Size', 'Stroke', 'Used with'],
        rows: [
          ['14 px', '2 px', 'Captions, tags, small buttons'],
          ['16 px', '2 px', 'Buttons, navigation, body text'],
          ['18 px', '1.75 px', 'Large buttons, inputs'],
          ['20–24 px', '1.75 px', 'Feature cards, empty states'],
        ],
      },
    ],
  },
  {
    id: 'layout',
    title: 'Layout and spacing',
    summary:
      'Pages use a centred container up to 1240 px (--ml-container) with fluid gutters. Spacing follows an 8-point grid; sections are separated by padding, not lines.',
    rules: [
      {
        level: 'must',
        text: 'Use the spacing tokens --ml-space-1 (4 px) to --ml-space-10 (128 px), --ml-space-section for section padding and --ml-gutter for side margins.',
      },
      { level: 'must', text: 'Design from 360 px wide up. Layouts adapt at about 560, 760, 960 and 1100 px.' },
      {
        level: 'should',
        text: 'On the home page, each section fills one screen and the page moves a whole section per scroll step.',
      },
      { level: 'should', text: 'Align text left in content; centre only short headings above a centred grid.' },
      {
        level: 'should',
        text: 'Use logical properties (margin-inline, padding-inline-start, inset-inline-end) so layouts mirror for right-to-left text, and leave room for labels to grow by a third in translation.',
      },
      { level: 'avoid', text: 'Horizontal rules between sections, and nested cards (a card inside a card).' },
    ],
    tables: [
      {
        title: 'Breakpoints and grid',
        head: ['Width', 'Columns', 'Gutter', 'Typical change'],
        rows: [
          ['360–559 px', '4', '20 px', 'One column; tiles stack; menus collapse'],
          ['560–759 px', '6', '24 px', 'Two-up tiles'],
          ['760–899 px', '8', '32 px', 'Section bar shows its pages'],
          ['900–1099 px', '12', '40 px', 'Three-up tiles; side-by-side heroes'],
          ['1100 px and up', '12', '48 px', 'Sticky contents; five-up logo rows; container 1240 px'],
        ],
      },
    ],
  },
  {
    id: 'tile-grid',
    title: 'Tile grid',
    summary:
      'Tiles show a set of related things at a glance: the features of a product, or the pages of a section. They sit on one grid of three columns by three rows, nine cells, and each tile is a rectangle one to three columns wide and one to three rows high. The tiles always fill the nine cells exactly, so the set reads as one calm block that fits about one desktop screen.',
    rules: [
      {
        level: 'must',
        text: 'Lay tiles on the 3 × 3 grid (src/content/tileGrid.ts): three equal columns, three rows, 16–20 px gaps. A tile covers one to three columns and one to three rows, but one tile never fills the whole grid. Every cell is used: no holes, nothing overhangs, and the edges of the block are straight.',
      },
      {
        level: 'must',
        text: 'Use the layout in the table for the number of tiles, so the same count has the same shape on every page and visitors learn the grid. Use three to nine tiles. For two, put two cards side by side; for more than nine, split them into groups with their own headings, or use a list.',
      },
      {
        level: 'must',
        text: 'The first tile is the anchor: the largest tile (2 × 2, or 2 × 1 when there are seven or more), top left, holding the most important idea and the richest picture. No other tile is larger. Two exceptions: with five tiles the grid is a pinwheel (four tiles turning around a centre one), and a product page may set its own layout (ProductTileGrid layout) to put its community tile in the centre.',
      },
      {
        level: 'must',
        text: 'Order tiles by importance and read them left to right, top to bottom. The source order is the order on screen, so keyboard and screen reader users meet the tiles in the order everyone sees them.',
      },
      {
        level: 'should',
        text: 'Give each shape the content that fits it: the anchor a headline idea with a large picture or a live map; wide tiles (2 × 1, 3 × 1) text beside a picture; tall tiles (1 × 2, 1 × 3) something that reads downwards, such as a list, code, a phone screen or a timeline; small tiles (1 × 1) one idea, a title, one line and a small picture.',
      },
      {
        level: 'should',
        text: 'Balance the block: large tiles at the top, small ones below, and a full-width band (3 × 1) only on the bottom row, where it closes the set with a summary, a call to action or a link to everything. At most one band and two tall tiles per grid.',
      },
      {
        level: 'must',
        text: 'Give tiles a tone of their own: overview tiles take turns (dark, a tint of the tile’s accent, light) with one accent each; product feature tiles mix dark, white and a tint of the product colour. A dark tile or card may carry a soft glow of its product colour from a bottom corner; that is the only glow on the site (Components, Cards and tiles).',
      },
      {
        level: 'should',
        text: 'Keep tile copy short so tiles in a row line up: a label, a title of up to six words, one line of about 90 characters and at most one action. Rows are at least 180 px on overview pages; on product pages, from 960 px wide, the three rows share the window with the heading, and below that rows are at least 280 px. Text never scrolls inside a tile, and is never cut off with an ellipsis: shorten it instead.',
      },
      {
        level: 'should',
        text: 'Below 960 px the grid becomes two columns of one-row tiles: tiles two or three columns wide take both columns, and a one-column tile left alone on its row widens, so there are still no holes. Below 640 px tiles stack in one column in the same order.',
      },
      {
        level: 'avoid',
        text: 'Half-width (one and a half column) tiles, rows that do not line up, a second anchor, two bands, tiles that are only decoration, and tiles that change size on hover.',
      },
    ],
    tables: [
      {
        title: 'Layouts, by number of tiles (a is the first tile, b the second…)',
        head: ['Tiles', 'Plan, row by row', 'Tile sizes (columns × rows)'],
        rows: tileRows,
      },
      {
        title: 'Shapes and what goes in them',
        head: ['Shape', 'Use for', 'Text and picture'],
        rows: [
          ['2 × 2 anchor', 'The most important idea', 'Title and line at the top, a large picture, map or demo filling the rest'],
          ['2 × 1, 3 × 1 wide', 'A key feature; the closing band', 'Text on the left, picture on the right'],
          [
            '1 × 2, 1 × 3 tall',
            'Things that read downwards: lists, code, a phone, a timeline',
            'Text at the top, picture below it',
          ],
          ['1 × 1 small', 'One supporting idea', 'Small picture on top, then a title and one line'],
        ],
      },
      {
        title: 'How to organise a set of tiles',
        head: ['Step', 'Do'],
        rows: [
          ['1. List', 'Write down every item and drop the ones that are not worth a tile; keep three to nine.'],
          ['2. Rank', 'Order them by what matters most to the visitor, not by how the project is organised.'],
          ['3. Pick', 'Take the layout for that count from the table above.'],
          [
            '4. Place',
            'The first item goes in the anchor; an item that reads downwards in the tall tile; a summary or “see everything” in the band.',
          ],
          ['5. Fit', 'Write the copy for the shape, then check the block at 1440, 768 and 390 px wide.'],
        ],
      },
    ],
  },
  {
    id: 'shape',
    title: 'Shape and depth',
    summary:
      'Corners are round like the logo’s pin, larger for larger surfaces. Depth comes from hairlines and soft shadows, not borders.',
    rules: [
      {
        level: 'must',
        text: 'Use the radius tokens: --ml-radius-sm (8 px) code and small media, --ml-radius-md (14 px) inputs and tiles, --ml-radius-lg (22 px) cards, --ml-radius-xl (28 px) feature panels, --ml-radius-pill buttons and chips.',
      },
      { level: 'should', text: 'Outline surfaces with a 1 px inset hairline (--ml-border) rather than a border.' },
      { level: 'avoid', text: 'Heavy drop shadows, and mixing square and round corners in one component.' },
    ],
    tables: [
      {
        title: 'Elevation',
        head: ['Level', 'Use', 'Shadow'],
        rows: [
          ['0', 'Page, sections, flat cards', 'none, 1 px --ml-border hairline'],
          ['1', 'Raised cards, selected tab, hovered tile', '0 1px 3px rgba(17 23 37 / 12%)'],
          ['2', 'Menus, popovers, tooltips', '0 12px 32px -12px rgba(0 0 0 / 50%)'],
          ['3', 'Dialogs', '0 40px 80px -40px rgba(0 0 0 / 70%)'],
        ],
      },
    ],
  },
  {
    id: 'motion',
    title: 'Motion',
    summary:
      'Motion explains a change: a camera moving between places, layers separating, content arriving. It is never there just to impress.',
    rules: [
      {
        level: 'must',
        text: 'Respect prefers-reduced-motion everywhere: no infinite animations, no parallax, no camera flights.',
      },
      {
        level: 'must',
        text: 'Use the easing and duration tokens: --ml-ease-out for entrances, --ml-ease-in-out for loops; --ml-duration-fast (160 ms), --ml-duration-medium (320 ms), --ml-duration-slow (700 ms).',
      },
      { level: 'should', text: 'Reveal content once as it enters the view, and do not animate it out again on scroll back.' },
      {
        level: 'should',
        text: 'Keep continuous camera motion smooth: no stops between connected moves, and time-based rather than frame-based animation.',
      },
      { level: 'avoid', text: 'Animating layout properties (width, height, top) when transform or opacity would do.' },
    ],
  },
];
