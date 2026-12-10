/**
 * How far the visitor has scrolled through the exploded-view section, turned into the 3D scene's
 * state. Plain module (no 'use client'): it is bundled with the ExplodedSection island.
 */
import { mapLayers } from '@/content/layers';
import type { SceneState } from './ExplodedScene';

/** The number of map layers the scene stacks. */
export const N = mapLayers.length;

/**
 * Scroll progress → scene state. 0–5% blank canvas · 5–66% layers arrive (eased in, so the first
 * ones take their time) · 66–82% assemble · 88%+ live map.
 */
export function fromProgress(p: number): SceneState & { reveal: boolean } {
  const x = Math.min(1, Math.max(0, (p - 0.05) / 0.61));
  const a = N * x ** 1.2;
  const e = 1 - Math.min(1, Math.max(0, (p - 0.66) / 0.16));
  return { assembly: a, explode: e, reveal: p > 0.88 };
}
