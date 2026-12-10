import type { ReactNode } from 'react';
import { SmartLink, isExternal } from './SmartLink';
import { ArrowRight, ArrowUpRight } from '@/components/site/Icons';

interface LinkRow {
  href: string;
  title: ReactNode;
  /** Secondary text: description, date… */
  body?: ReactNode;
  /** Right-hand content (tag, label). An arrow is always appended. */
  meta?: ReactNode;
  key?: string;
}

/**
 * Hairline-separated rows of links. `stacked` puts the body under the title
 * (descriptions); otherwise body/title/meta sit in columns (dates, listings).
 */
export function LinkRows({ items, stacked, leading }: { items: LinkRow[]; stacked?: boolean; leading?: 'body' }) {
  return (
    <ul className="ml-list-rows">
      {items.map((it, i) => (
        <li key={it.key ?? (typeof it.title === 'string' ? it.title : i)}>
          <SmartLink href={it.href} className={`ml-list-row ${stacked ? 'ml-list-row--stack' : ''}`.trim()}>
            {leading === 'body' && it.body !== undefined && <span className="ml-muted ml-small">{it.body}</span>}
            <span className="ml-list-row__title">{it.title}</span>
            {leading !== 'body' &&
              (it.body !== undefined ? <span className="ml-muted ml-small">{it.body}</span> : !stacked && <span />)}
            <span className="ml-list-row__meta">
              {it.meta}
              {isExternal(it.href) ? <ArrowUpRight size={14} /> : <ArrowRight size={14} />}
            </span>
          </SmartLink>
        </li>
      ))}
    </ul>
  );
}
