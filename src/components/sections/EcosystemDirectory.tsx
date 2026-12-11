'use client';

import { useState } from 'react';
import { ecosystem, maintainerLabel } from '@/content/projects';
import { Tag, ArrowLink, Card } from '@/components/ui';
import { ArrowUpRight } from '@/components/site/Icons';
import { ChipCount } from '@/components/ui/Chip';

const ORDER = ['Mobile', 'Web', 'Desktop', 'Tools', 'Directory', 'Research'];
const CATEGORIES = ['All', ...ORDER.filter((c) => ecosystem.some((e) => e.category === c))];

/**
 * Everything built on MapLibre as filterable cards: in full on Plugins & tools, and as a short
 * preview on Products (`limit`, with a link to the rest). Filtering is client-side; with JavaScript
 * off every card shows (the "All" state is the server render).
 */
export function EcosystemDirectory({ limit, more }: { limit?: number; more?: { href: string; label: string } }) {
  const [cat, setCat] = useState('All');
  const all = ecosystem
    .filter((e) => cat === 'All' || e.category === cat)
    .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
  const items = limit ? all.slice(0, limit) : all;
  return (
    <div className="ml-ecodir">
      <div className="ml-ecodir__tabs" role="group" aria-label="Filter by platform">
        {CATEGORIES.map((c) => {
          const n = c === 'All' ? ecosystem.length : ecosystem.filter((e) => e.category === c).length;
          return (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c} <ChipCount>{n}</ChipCount>
            </button>
          );
        })}
      </div>
      <ul className="ml-ecodir__grid" aria-live="polite">
        {items.map((e) => (
          <li key={e.name}>
            <Card href={e.href} className="ml-ecodir__card" spotlight>
              <span className="ml-ecodir__cat">{e.category}</span>
              <strong className="ml-ecodir__name">
                {e.name} <ArrowUpRight size={13} />
              </strong>
              <span className="ml-ecodir__desc">{e.description}</span>
              <Tag kind={e.kind}>{maintainerLabel[e.kind]}</Tag>
            </Card>
          </li>
        ))}
      </ul>
      {more && limit && all.length > limit && (
        <p className="ml-ecodir__more">
          <ArrowLink href={more.href}>{more.label.replace('{n}', String(all.length))}</ArrowLink>
        </p>
      )}
    </div>
  );
}
