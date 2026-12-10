import type { CSSProperties } from 'react';
import type { ProjectSlug } from '@/content/projects';

/**
 * Product tile shading: a two-tone gradient per product. Every tile is black (the site's dark) with a
 * glow of the product colour from one corner, so "black → blue" glows blue in the bottom-right and
 * "purple → black" starts purple in the top-left and fades to black. The accent colours the label
 * and the hover light. Adding a product means adding one entry here (and one line in
 * PRODUCT_TILE_VARIANT).
 */
export type TileVariant = 'maplibre' | 'tilespec' | 'stylespec' | 'martin';

type Corner = '0% 0%' | '100% 100%';
export const TILE_THEMES: Record<TileVariant, { base: string; glow: string; at: Corner; accent: string }> = {
  // black → blue (GL JS and Native)
  maplibre: { base: '#06070b', glow: '#95befa', at: '100% 100%', accent: '#95befa' },
  // black → green
  tilespec: { base: '#06070b', glow: '#6fe0ad', at: '100% 100%', accent: '#6fe0ad' },
  // purple → black
  stylespec: { base: '#06070b', glow: '#b8a4ff', at: '0% 0%', accent: '#b8a4ff' },
  // black → orange
  martin: { base: '#06070b', glow: '#ffb86b', at: '100% 100%', accent: '#ffb86b' },
};

export const PRODUCT_TILE_VARIANT: Record<ProjectSlug, TileVariant> = {
  'gl-js': 'maplibre',
  native: 'maplibre',
  'tile-spec': 'tilespec',
  'style-spec': 'stylespec',
  martin: 'martin',
};

/** The custom properties a tile reads its shading from. */
export function tileTheme(variant: TileVariant): CSSProperties {
  const t = TILE_THEMES[variant];
  return {
    ['--tile-base' as string]: t.base,
    ['--tile-glow' as string]: t.glow,
    ['--tile-at' as string]: t.at,
    ['--accent-c' as string]: t.accent,
  };
}
