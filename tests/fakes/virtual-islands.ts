// Stand-in for the build's virtual:ml-islands module (lib/islands/plugin.ts) in tests: client
// module path -> lazy import. Tests add the modules they hydrate.
import type { ComponentType } from 'react';

export const islands: Record<string, () => Promise<Record<string, ComponentType<Record<string, unknown>>>>> = {};
export const heavy = new Set<string>();
