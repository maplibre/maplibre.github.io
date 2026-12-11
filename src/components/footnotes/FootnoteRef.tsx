'use client';

import { useContext, type ReactNode } from 'react';
import type { FootnoteKey } from '@/content/footnotes';

import { FootnoteKeysContext } from './context';

const Scope = FootnoteKeysContext;

/** Declares which footnotes a page uses, in order; numbering follows this list. */
export function FootnoteScope({ keys, children }: { keys: readonly FootnoteKey[]; children: ReactNode }) {
  return <Scope.Provider value={keys}>{children}</Scope.Provider>;
}

/** Small superscript number linking to the note at the bottom of the page. Renders nothing outside a scope. */
export function FootnoteRef({ k, label }: { k: FootnoteKey; label?: string }) {
  const keys = useContext(Scope);
  const i = keys.indexOf(k);
  if (i === -1) return null;
  const n = i + 1;
  return (
    <sup className="ml-fnref">
      <a href={`#fn-${k}`} aria-label={label ? `Note ${n}: ${label}` : `Note ${n}: sources and details`}>
        {n}
      </a>
    </sup>
  );
}
