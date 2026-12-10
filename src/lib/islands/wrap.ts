import { createElement, type ComponentType } from 'react';
import { Boundary } from './server';
import type { IslandComponent } from './serialize';

type Props = Record<string, unknown>;

/**
 * Every client component by island id. Kept in this small module, which client modules import
 * (through the build plugin), so it exists before any of them runs; Boundary is only used at
 * render time, after every module has loaded.
 */
export const registry = new Map<string, ComponentType<Props>>();

/**
 * Wraps a component exported from a 'use client' module (the build plugin does this in the server
 * build only). Used from server code it renders an island; inside an island it is the component.
 */
export function islandWrap(id: string, impl: ComponentType<Props>): IslandComponent {
  registry.set(id, impl);
  const W = (props: Props) => createElement(Boundary, { id, impl, props });
  W.__islandId = id;
  W.displayName = `Island(${id.split('#')[1]})`;
  return W as IslandComponent;
}
