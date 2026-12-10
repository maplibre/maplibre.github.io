'use client';

import { useState } from 'react';
import { hexToRgb } from '@/lib/colour';
import { Copy } from '@/components/site/Icons';

const rgb = (hex: string) => `RGB ${hexToRgb(hex).join(' ')}`;

/** A brand colour as a tile: the colour on top, its name and code below, with a copy button. */
export function ColorSwatch({ color, name }: { color: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(color);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the code is still there to select */
    }
  };
  return (
    <li className="ml-brand-asset ml-brand-swatch">
      <div className="ml-brand-asset__preview ml-brand-swatch__color" style={{ background: color }} />
      <p className="ml-brand-asset__name">{name}</p>
      <div className="ml-brand-swatch__meta">
        <code>
          {color}
          <br />
          {rgb(color)}
        </code>
        <button type="button" className="ml-brand-asset__btn" onClick={copy} aria-label={`Copy ${color}`}>
          <Copy size={13} /> {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <span className="ml-sr-only" aria-live="polite">
        {copied ? `${color} copied to clipboard` : ''}
      </span>
    </li>
  );
}
