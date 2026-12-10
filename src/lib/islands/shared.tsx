import { createContext, createElement, useContext, type Context, type ReactNode } from 'react';
import { PathnameContext } from '@/lib/navigation';
import { FootnoteKeysContext } from '@/components/footnotes/context';

/** True inside an island: client components below it render directly, not as new islands. */
export const InIsland = createContext(false);

/**
 * Contexts that server components provide and client components read. Each island carries their
 * values from the server render, so a client component reads the same value after hydration.
 */
// A function, not a constant: client modules import this file and this file imports them, so the
// contexts are read only when a component renders, never while the modules are still loading.
const shared = (): { key: string; ctx: Context<unknown> }[] => [
  { key: 'pathname', ctx: PathnameContext as Context<unknown> },
  { key: 'footnotes', ctx: FootnoteKeysContext as Context<unknown> },
];

export type SharedValues = Record<string, unknown>;

export function useSharedValues(): SharedValues {
  // One call per shared context, in the order of shared(): keep the two lists in step.
  return { pathname: useContext(PathnameContext), footnotes: useContext(FootnoteKeysContext) };
}

/** Provides the shared values and marks the tree as an island, on the server and in the browser alike. */
export function IslandProviders({ values, children }: { values: SharedValues; children: ReactNode }) {
  let node: ReactNode = createElement(InIsland.Provider, { value: true }, children);
  for (const s of shared()) if (s.key in values) node = createElement(s.ctx.Provider, { value: values[s.key] }, node);
  return node;
}
