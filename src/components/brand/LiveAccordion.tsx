'use client';

import { useId, useState } from 'react';
import { Chevron } from '@/components/site/Icons';

const ITEMS = [
  {
    title: 'Vector map',
    tag: 'Basic',
    body: 'A map from vector tiles and a style document, drawn with WebGL in the browser.',
  },
  {
    title: '3D terrain',
    tag: '3D',
    body: 'Real elevation from a raster DEM source, with hillshade and a pitched camera.',
  },
  {
    title: 'Place search',
    tag: 'Plugins',
    body: 'Search with suggestions as you type, nearest first, or click the map to look up an address.',
  },
];

/**
 * The accordion of the home page's Live examples, as a reusable pattern: a list of disclosure
 * buttons (aria-expanded, aria-controls), one panel open at a time, the open item's chevron turned.
 */
export function LiveAccordion() {
  const id = useId();
  const [open, setOpen] = useState(0);
  return (
    <ul className="ml-accordion">
      {ITEMS.map((it, i) => {
        const isOpen = open === i;
        return (
          <li key={it.title} className="ml-accordion__item" data-open={isOpen || undefined}>
            <button
              type="button"
              id={`${id}-b${i}`}
              className="ml-accordion__head"
              aria-expanded={isOpen}
              aria-controls={`${id}-p${i}`}
              onClick={() => setOpen(isOpen ? -1 : i)}
            >
              <span className="ml-accordion__num">{String(i + 1).padStart(2, '0')}</span>
              <span className="ml-accordion__title">{it.title}</span>
              <span className="ml-tag">{it.tag}</span>
              <Chevron size={14} className="ml-accordion__chev" />
            </button>
            <div
              id={`${id}-p${i}`}
              role="region"
              aria-labelledby={`${id}-b${i}`}
              className="ml-accordion__panel"
              hidden={!isOpen}
            >
              {it.body}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
