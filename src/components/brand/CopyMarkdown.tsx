'use client';

import { useState } from 'react';
import { Copy } from '@/components/site/Icons';

/** Copies the guidelines as Markdown, ready to paste into an AI tool or an issue. */
export function CopyMarkdown({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="ml-btn ml-btn--ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: the download button still works */
        }
      }}
    >
      <Copy size={15} /> {copied ? 'Copied' : 'Copy for AI'}
      <span className="ml-sr-only" aria-live="polite">
        {copied ? 'Guidelines copied as Markdown' : ''}
      </span>
    </button>
  );
}
