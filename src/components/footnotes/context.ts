import { createContext } from 'react';
import type { FootnoteKey } from '@/content/footnotes';

/**
 * The footnote keys of the page, in order. In its own module so the island runtime
 * (src/lib/islands/shared.tsx) can share it without loading the footnote components.
 */
export const FootnoteKeysContext = createContext<readonly FootnoteKey[]>([]);
