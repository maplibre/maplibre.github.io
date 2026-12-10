/**
 * The ProductContent shape of a product page and the registry of all five, keyed by ProjectSlug so TypeScript flags a
 * project without a page. One module per product in ./content/.
 */
import type { ReactNode } from 'react';
import type { ProjectSlug } from '@/content/projects';
import type { Highlight } from './Highlights';
import type { ProductTile } from './ProductTileGrid';
import type { Step } from './StickyStory';
import { glJs } from './content/gl-js';
import { native } from './content/native';
import { styleSpec } from './content/style-spec';
import { tileSpec } from './content/tile-spec';
import { martin } from './content/martin';

export interface ProductContent {
  eyebrow: string;
  headline: string;
  tagline: string;
  heroTone: 'dark' | 'light';
  heroVisual: ReactNode;
  highlightsHeading: string;
  highlights: Highlight[];
  storyHeading: string;
  steps: Step[];
  storyVisual: ReactNode;
  bentoHeading: string;
  bentoLead: string;
  bento: ProductTile[];
  /** The tile grid's arrangement, if not the standard one for its tile count (src/content/tileGrid.ts). */
  bentoLayout?: readonly [string, string, string];
}

/** Each product page's copy and visuals; one module per product in ./content/. */
export const productContent: Record<ProjectSlug, ProductContent> = {
  'gl-js': glJs,
  native,
  'style-spec': styleSpec,
  'tile-spec': tileSpec,
  martin,
};
