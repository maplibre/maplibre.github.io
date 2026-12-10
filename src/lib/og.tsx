import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from '@vercel/og';

const OG_SIZE = { width: 1200, height: 630 };

/** The brand dark (Background (dark) on Brand assets) and the official landscape logo for dark backgrounds. */
const BRAND_DARK = '#111725';
const LOGO_RATIO = 1354.0095 / 317.16104;

// Read at build time: the official logo file, unchanged; Alata for the title and Inter for the small
// text (both SIL OFL, shipped with their licences in src/assets/fonts).
const logo = () =>
  `data:image/svg+xml;base64,${readFileSync(join(process.cwd(), 'public/m/img/maplibre-logos/maplibre-logo-for-dark-bg.svg')).toString('base64')}`;
const font = (file: string) => readFileSync(join(process.cwd(), 'src/assets/fonts', file));

/**
 * The social card, 1200 × 630, the brand dark, the
 * landscape logo top left, the title in Alata, and a soft globe arc in the page's accent.
 * Rendered at build time by each route's opengraph-image.tsx.
 */
export function ogImage(title: string, subtitle = 'Open-source mapping technology', accent = '#95befa') {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: BRAND_DARK,
        color: '#f5f6f8',
        fontFamily: 'Inter',
        position: 'relative',
      }}
    >
      {/* Globe arc, behind everything, never behind the text */}
      <div
        style={{
          position: 'absolute',
          right: -220,
          bottom: -320,
          width: 720,
          height: 720,
          borderRadius: 720,
          border: `2px solid ${accent}55`,
          background: `radial-gradient(circle at 35% 30%, ${accent}22, transparent 60%)`,
          display: 'flex',
        }}
      />
      <img src={logo()} width={Math.round(44 * LOGO_RATIO)} height={44} alt="MapLibre" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 940 }}>
        <div
          style={{
            fontFamily: 'Alata',
            fontSize: title.length > 28 ? 66 : 88,
            letterSpacing: -2,
            lineHeight: 1.05,
          }}
        >
          {title}
        </div>
        {subtitle && <div style={{ fontSize: 30, color: '#c4c9d2' }}>{subtitle}</div>}
      </div>
      <div style={{ fontSize: 24, color: '#9aa2b0', display: 'flex' }}>maplibre.org</div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Inter', data: font('Inter-Regular.ttf'), weight: 400, style: 'normal' },
        { name: 'Alata', data: font('Alata-Regular.ttf'), weight: 400, style: 'normal' },
      ],
    },
  );
}
