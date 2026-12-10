/**
 * The data behind the design guidelines page (src/components/brand/DesignGuide.tsx): type scale,
 * spacing, radii, principles, palette hex values and ramps, location-puck and map-control icon
 * states, and each text role with the contrast it reaches. Plain module, no JSX.
 */
import type { CSSProperties } from 'react';
import { contrastRatio } from '@/lib/colour';

export const TYPE: { name: string; token: string; sample: string; style: CSSProperties }[] = [
  {
    name: 'Hero',
    token: '--ml-text-hero · Alata (shown smaller)',
    sample: 'Maps for everyone',
    style: {
      fontFamily: 'var(--ml-font-display)',
      fontSize: 'clamp(2rem, 4vw, 3.25rem)',
      lineHeight: 'var(--ml-leading-display)',
      letterSpacing: 'var(--ml-tracking-hero)',
      fontWeight: 'var(--ml-weight-semibold)',
    },
  },
  {
    name: 'Section heading',
    token: '--ml-text-h2 · Alata',
    sample: 'Five products, one stack',
    style: {
      fontFamily: 'var(--ml-font-display)',
      fontSize: 'var(--ml-text-feature)',
      lineHeight: 'var(--ml-leading-heading)',
      letterSpacing: 'var(--ml-tracking-display)',
      fontWeight: 'var(--ml-weight-semibold)',
    },
  },
  {
    name: 'Card title',
    token: '--ml-text-h4 · Inter',
    sample: 'Clusters and heatmaps',
    style: { fontSize: 'var(--ml-text-h4)', fontWeight: 'var(--ml-weight-semibold)', letterSpacing: 'var(--ml-tracking-tight)' },
  },
  {
    name: 'Lead',
    token: '--ml-text-lead · Inter',
    sample: 'Open-source renderers for the web, mobile and embedded devices.',
    style: { fontSize: 'var(--ml-text-lead)', color: 'var(--ml-fg-secondary)' },
  },
  {
    name: 'Body',
    token: '--ml-text-body · Inter',
    sample: 'Vector tiles are decoded on web workers and drawn with WebGL 2.',
    style: { fontSize: 'var(--ml-text-body)' },
  },
  {
    name: 'Label',
    token: '--ml-text-label · uppercase',
    sample: 'Getting started',
    style: {
      fontSize: 'var(--ml-text-label)',
      fontWeight: 'var(--ml-weight-semibold)',
      textTransform: 'uppercase',
      letterSpacing: 'var(--ml-tracking-caps)',
      color: 'var(--ml-accent)',
    },
  },
  {
    name: 'Code',
    token: '--ml-font-mono · JetBrains Mono',
    sample: "new maplibregl.Map({ container: 'map' })",
    style: { fontFamily: 'var(--ml-font-mono)', fontSize: 'var(--ml-text-small)' },
  },
];

export const SPACE = [
  '--ml-space-2',
  '--ml-space-3',
  '--ml-space-4',
  '--ml-space-5',
  '--ml-space-6',
  '--ml-space-7',
  '--ml-space-8',
];
export const RADII: [string, string][] = [
  ['--ml-radius-xs', 'Checkboxes, keys'],
  ['--ml-radius-sm', 'Code, small media'],
  ['--ml-radius-md', 'Inputs, tiles'],
  ['--ml-radius-lg', 'Cards'],
  ['--ml-radius-xl', 'Feature panels'],
  ['--ml-radius-pill', 'Buttons, chips'],
];

export const PRINCIPLES: [string, string][] = [
  [
    'The map leads',
    'Show a live map where a screenshot would do. Everything around it stays quiet: neutral surfaces, one accent colour.',
  ],
  ['Plain and specific', 'Say what the software does, for whom, and what it needs. No hype, no superlatives.'],
  ['Open by default', 'Credit data and imagery, link to the source, and prefer open fonts and formats.'],
];

/** The palette's hex values by token name (from tokens.css), for the swatches and their labels. */
export const HEXES: Record<string, string> = {
  'blue-100': '#E8F0FD',
  'blue-200': '#C9DCFB',
  'blue-300': '#95BEFA',
  'blue-400': '#5B8FD8',
  'blue-500': '#285DAA',
  'blue-600': '#1F4C8F',
  'blue-700': '#173A6E',
  'navy-600': '#3A4458',
  'navy-700': '#262F43',
  'navy-800': '#1A2233',
  'navy-900': '#111725',
  'navy-950': '#0A0E17',
  dark: '#06070B',
  'dark-subtle': '#0F1219',
  'gray-50': '#F5F6F8',
  'gray-100': '#ECEEF2',
  'gray-200': '#DDE1E7',
  'gray-300': '#C4C9D2',
  'gray-400': '#9AA2B0',
  'gray-500': '#626B7B',
  'gray-600': '#474F5E',
  'violet-300': '#B8A4FF',
  'violet-500': '#8E6CEF',
  'violet-700': '#5B3FC4',
  'green-300': '#6FE0AD',
  'green-500': '#2EB67D',
  'green-600': '#2B8A5C',
  'green-700': '#17704A',
  'amber-300': '#FFB86B',
  'amber-500': '#E9A23B',
  'amber-700': '#7F4B00',
  'red-300': '#FF8A8D',
  'red-500': '#E5484D',
  'red-600': '#C4383C',
  'pink-500': '#EA4AAA',
};

/** The location puck's states: label, which parts it shows, and the GL JS class. */
export const PUCKS: [string, string, string][] = [
  ['Live: your location, pulsing while tracking', 'dot', '.maplibregl-user-location-dot'],
  ['Live, with accuracy', 'dot accuracy', '.maplibregl-user-location-accuracy-circle'],
  ['Heading (optional): beam and arrow', 'dot heading', '.ml-puck__heading'],
  ['Stale: last known position', 'dot stale', '.maplibregl-user-location-dot-stale'],
];

type IconState = 'rest' | 'on' | 'waiting' | 'error' | 'disabled';
/**
 * The map-control icons (public/icons/map) by control, with every state MapLibre gives the button.
 * Like fullscreen, an icon shows what a press does. All greyscale: the outline alone shows the state, with no fill or colour, errors show "!", unavailable is slashed and faded.
 */
export const MAP_ICONS: { control: string; states: [file: string, label: string, state: IconState][] }[] = [
  {
    control: 'Zoom',
    states: [
      ['zoom-in', 'Zoom in', 'rest'],
      ['zoom-out', 'Zoom out', 'rest'],
    ],
  },
  { control: 'Compass', states: [['compass', 'Reset north; turns with the map', 'rest']] },
  {
    control: 'Fullscreen',
    states: [
      ['fullscreen', 'Enter fullscreen', 'rest'],
      ['shrink', 'Exit fullscreen', 'rest'],
    ],
  },
  {
    control: 'Geolocate',
    states: [
      ['geolocate', 'Off: outline ring, empty', 'rest'],
      ['geolocate-waiting', 'Waiting: broken ring (pulsing)', 'waiting'],
      ['geolocate-active', 'Tracking: solid ring, dot', 'rest'],
      ['geolocate-background', 'Paused: outline ring, dot', 'rest'],
      ['geolocate-active-error', 'Error, tracking: solid, !', 'rest'],
      ['geolocate-background-error', 'Error, paused: outline, !', 'rest'],
      ['geolocate-off', 'Unavailable: slashed', 'disabled'],
    ],
  },
  {
    control: 'Projection',
    states: [
      ['globe', 'Mercator: switch to globe', 'rest'],
      ['mercator', 'Globe on: switch to Mercator', 'rest'],
    ],
  },
  {
    control: 'Terrain',
    states: [
      ['terrain', 'Flat: outline mountain', 'rest'],
      ['terrain-on', 'Terrain on: filled mountain', 'rest'],
    ],
  },
  { control: 'Layers', states: [['layers', 'Choose a style or layers', 'rest']] },
  { control: 'Attribution', states: [['attribution', 'Show data credits', 'rest']] },
  {
    control: 'Drawing (plugins)',
    states: [
      ['draw-line', 'Draw a line', 'rest'],
      ['draw-polygon', 'Draw a polygon', 'rest'],
      ['draw-point', 'Place a point', 'rest'],
      ['trash', 'Delete selection', 'rest'],
      ['combine', 'Combine features', 'rest'],
      ['uncombine', 'Split features', 'disabled'],
    ],
  },
];

export const RAMPS: { name: string; steps: [string, string?][] }[] = [
  { name: 'blue', steps: [['100'], ['200'], ['300', 'Accent'], ['400'], ['500', 'Primary'], ['600'], ['700']] },
  { name: 'navy', steps: [['600'], ['700'], ['800'], ['900', 'Dark'], ['950']] },
  { name: 'gray', steps: [['50'], ['100'], ['200'], ['300'], ['400'], ['500'], ['600']] },
  // Extended hues: product accents (300) and status and data (500, 600)
  // (unlabelled: only the four brand colours carry a label; the Palette table says what each is for)
  { name: 'violet', steps: [['300'], ['500'], ['700']] },
  { name: 'green', steps: [['300'], ['500'], ['600'], ['700']] },
  { name: 'amber', steps: [['300'], ['500'], ['700']] },
  { name: 'red', steps: [['300'], ['500'], ['600']] },
  { name: 'pink', steps: [['500']] },
];

/** WCAG contrast ratio of two hex colours, as "6.5:1". */
function contrast(a: string, b: string) {
  return `${contrastRatio(a, b).toFixed(1)}:1`;
}

/** The label colour for a swatch: white or brand dark, whichever reads better on it. */
export const labelOn = (hex: string) =>
  parseFloat(contrast(hex, '#FFFFFF')) >= parseFloat(contrast(hex, '#111725')) ? 'var(--ml-white)' : 'var(--ml-navy-900)';

/** Each text role on its background, with the contrast it reaches (values from tokens.css). */
export const ROLE_SPECIMEN: Record<'light' | 'dark', { token: string; sample: string; style: CSSProperties; ratio: string }[]> = {
  light: [
    {
      token: '--ml-fg',
      sample: 'Heading and body text',
      style: { color: 'var(--ml-fg)', fontWeight: 'var(--ml-weight-semibold)' },
      ratio: contrast('#111725', '#ffffff'),
    },
    {
      token: '--ml-fg-secondary',
      sample: 'Leads and supporting text',
      style: { color: 'var(--ml-fg-secondary)' },
      ratio: contrast('#474f5e', '#ffffff'),
    },
    {
      token: '--ml-fg-muted',
      sample: 'Captions and metadata',
      style: { color: 'var(--ml-fg-muted)' },
      ratio: contrast('#626b7b', '#ffffff'),
    },
    {
      token: '--ml-accent',
      sample: 'Links and actions →',
      style: { color: 'var(--ml-accent)', fontWeight: 'var(--ml-weight-semibold)' },
      ratio: contrast('#285daa', '#ffffff'),
    },
    {
      token: '--ml-on-accent',
      sample: 'Button',
      style: { background: 'var(--ml-accent)', color: 'var(--ml-on-accent)' },
      ratio: contrast('#ffffff', '#285daa'),
    },
  ],
  dark: [
    {
      token: '--ml-fg',
      sample: 'Heading and body text',
      style: { color: 'var(--ml-fg)', fontWeight: 'var(--ml-weight-semibold)' },
      ratio: contrast('#f5f6f8', '#06070b'),
    },
    {
      token: '--ml-fg-secondary',
      sample: 'Leads and supporting text',
      style: { color: 'var(--ml-fg-secondary)' },
      ratio: contrast('#c4c9d2', '#06070b'),
    },
    {
      token: '--ml-fg-muted',
      sample: 'Captions and metadata',
      style: { color: 'var(--ml-fg-muted)' },
      ratio: contrast('#9aa2b0', '#06070b'),
    },
    {
      token: '--ml-accent',
      sample: 'Links and actions →',
      style: { color: 'var(--ml-accent)', fontWeight: 'var(--ml-weight-semibold)' },
      ratio: contrast('#95befa', '#06070b'),
    },
    {
      token: '--ml-on-accent',
      sample: 'Button',
      style: { background: 'var(--ml-accent)', color: 'var(--ml-on-accent)' },
      ratio: contrast('#111725', '#95befa'),
    },
  ],
};
