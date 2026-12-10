/**
 * The official MapLibre brand, as published on /brand-assets/. Brand assets and the design
 * guidelines both read the colours and the typeface from here, so names and values can never disagree.
 * Below them is the data only the brand-assets page uses (logos, backgrounds, names, typefaces, icons,
 * slide decks and its table of contents).
 */

interface BrandColor {
  hex: string;
  name: string;
  /** Where it is used. */
  use: string;
}

export const BRAND_COLORS: BrandColor[] = [
  { hex: '#285DAA', name: 'Primary', use: 'The logo pin and base, accent buttons and links on light backgrounds.' },
  { hex: '#95BEFA', name: 'Accent', use: 'The "Libre" of the wordmark, highlights and accents on dark backgrounds.' },
  {
    hex: '#FFFFFF',
    name: 'White',
    use: 'Light backgrounds, and the logo on dark or blue backgrounds. Called “Background or Primary” on the original brand page.',
  },
  { hex: '#111725', name: 'Background (dark)', use: 'Dark backgrounds behind the logo and in dark sections.' },
];

export const BRAND_TYPEFACE = {
  name: 'Alata',
  license: 'SIL Open Font License',
  specimen: 'https://fonts.google.com/specimen/Alata',
  download: 'https://github.com/google/fonts/raw/main/ofl/alata/Alata-Regular.ttf',
  use: 'The MapLibre wordmark, slide headings and other brand moments such as event banners.',
};

/* ---------- The brand-assets page (src/views/brand-assets/Page.tsx) ---------- */

/** Where the logo files live (PNG previews and SVGs). */
export const LOGO_DIR = '/m/img/maplibre-logos/';

/** One logo variant: its preview (and PNG) and the matching SVG. */
interface Logo {
  /** Colour scheme, then whether the logo carries its background (solid) or not (transparent). */
  scheme: 'Dark' | 'Light' | 'Blue';
  kind: 'Solid' | 'Transparent';
  png: string;
  svg: string;
}

/**
 * Five variants per format: dark, dark transparent, light, light transparent and blue. "Dark" is the
 * logo on the dark background; its transparent twin is the same light-coloured mark without it.
 */
const logoSet = (prefix: string, png: { dark: string; light: string; blue: string }): Logo[] => [
  { scheme: 'Dark', kind: 'Solid', png: png.dark, svg: `${prefix}for-dark-bg.svg` },
  { scheme: 'Dark', kind: 'Transparent', png: `${prefix}light-transparent-bg.png`, svg: `${prefix}for-dark-bg.svg` },
  { scheme: 'Light', kind: 'Solid', png: png.light, svg: `${prefix}for-light-bg.svg` },
  { scheme: 'Light', kind: 'Transparent', png: `${prefix}dark-transparent-bg.png`, svg: `${prefix}for-light-bg.svg` },
  { scheme: 'Blue', kind: 'Solid', png: png.blue, svg: `${prefix}for-dark-bg.svg` },
];

/** The two logo formats, five variants each. */
export const LOGOS = [
  {
    title: 'Landscape logos',
    logos: logoSet('maplibre-logo-', {
      dark: 'maplibre-logo-dark-blue-bg.png',
      light: 'maplibre-logo-white-bg.png',
      blue: 'maplibre-logo-light-blue-bg.png',
    }),
  },
  {
    title: 'Square logos',
    logos: logoSet('maplibre-logo-square-', {
      dark: 'maplibre-logo-square-dark-blue-bg.png',
      light: 'maplibre-logo-square-white-bg.png',
      blue: 'maplibre-logo-square-light-blue-bg.png',
    }),
  },
];

/** Slide decks built by scripts/make-slides.py (previews by scripts/slide-previews.mjs). */
export const DECKS = (['wide', 'standard'] as const).flatMap((size) =>
  (['dark', 'light'] as const).map((theme) => ({
    size,
    theme,
    label: size === 'wide' ? 'Widescreen' : 'Standard',
    ratio: size === 'wide' ? '16:9' : '4:3',
  })),
);

/** The way to write the name and the products, and the forms to avoid. */
export const NAMES: [string, string][] = [
  ['MapLibre', 'Maplibre, Map Libre, MAPLIBRE, maplibre (except in code and URLs)'],
  ['MapLibre GL JS, then GL JS', 'MapLibreGL, Maplibre GL, MapLibre JS'],
  ['MapLibre Native, then Native', 'MapLibre GL Native, Maplibre Native SDK'],
  ['MapLibre Style Spec', 'MapLibre style specification, Mapbox style spec'],
  ['MapLibre Tile (MLT)', 'MapLibre tiles, MapLibre vector tile format'],
  ['Martin', 'MapLibre Martin, martin-server'],
];

/** Which logo on which background: the official files only, never recoloured. */
export const BACKGROUNDS = [
  { name: 'White', bg: '#FFFFFF', logo: 'maplibre-logo-for-light-bg.svg', ok: true, note: 'The logo for light backgrounds' },
  { name: 'Paper', bg: '#F5F6F8', logo: 'maplibre-logo-for-light-bg.svg', ok: true, note: 'The logo for light backgrounds' },
  { name: 'Brand dark', bg: '#111725', logo: 'maplibre-logo-for-dark-bg.svg', ok: true, note: 'The logo for dark backgrounds' },
  { name: 'Primary', bg: '#285DAA', logo: 'maplibre-logo-for-dark-bg.svg', ok: true, note: 'The logo for dark backgrounds' },
  {
    name: 'Accent, on a plate',
    bg: '#95BEFA',
    logo: 'maplibre-logo-for-light-bg.svg',
    ok: true,
    plate: true,
    note: '“Libre” is Accent: set the logo on a white plate',
  },
  {
    name: 'Accent, directly',
    bg: '#95BEFA',
    logo: 'maplibre-logo-for-light-bg.svg',
    ok: false,
    note: 'Never: “Libre” disappears',
  },
] as const;

/** The brand typeface and the website's text and code faces, with a sample line each and where to get them. */
export const FACES = [
  {
    name: BRAND_TYPEFACE.name,
    role: 'Brand · display headings, wordmark, slides',
    className: 'ml-bx-face--alata',
    sample: 'Maps for everyone.',
    links: [
      { label: `Download ${BRAND_TYPEFACE.name} (TTF)`, href: BRAND_TYPEFACE.download, download: true },
      { label: 'Google Fonts', href: BRAND_TYPEFACE.specimen },
    ],
  },
  {
    name: 'Inter',
    role: 'Text · everything people read and click',
    className: 'ml-bx-face--inter',
    sample: 'Render vector maps in the browser with WebGL.',
    links: [{ label: 'Google Fonts', href: 'https://fonts.google.com/specimen/Inter' }],
  },
  {
    name: 'JetBrains Mono',
    role: 'Code · commands, tokens, coordinates',
    className: 'ml-bx-face--mono',
    sample: 'npm install maplibre-gl',
    links: [{ label: 'Google Fonts', href: 'https://fonts.google.com/specimen/JetBrains+Mono' }],
  },
];

/** The app icon PNG sizes and what each is for. */
export const ICONS = [
  { size: 16, use: 'Browser tab' },
  { size: 32, use: 'Browser tab, high density' },
  { size: 180, use: 'iPhone and iPad home screen (square: iOS rounds it)' },
  { size: 512, use: 'Android, app stores, social avatars' },
];

/** The page's table of contents: section anchor and label, in page order. */
export const TOC: [string, string][] = [
  ['name', 'The name'],
  ['logos', 'Logos'],
  ['usage', 'Logo usage'],
  ['colours', 'Colours'],
  ['typefaces', 'Typefaces'],
  ['icons', 'App icons'],
  ['templates', 'Slide templates'],
  ['cobranding', 'Co-branding'],
  ['using', 'Using the brand'],
  ['questions', 'Questions'],
];
