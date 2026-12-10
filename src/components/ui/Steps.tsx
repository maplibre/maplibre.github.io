import type { ReactNode } from 'react';
import { ArrowLink } from './Button';

interface Step {
  title: string;
  body: ReactNode;
  link?: { href: string; label: string };
}

/** A short numbered how-to (1 → 4) in a row: the "details" block of Contribute and other how-to pages. */
export function Steps({ items, label }: { items: readonly Step[]; label: string }) {
  return (
    <ol className="ml-steps" aria-label={label}>
      {items.map((s, i) => (
        <li key={s.title} className="ml-steps__item" data-reveal={i}>
          <span className="ml-steps__num" aria-hidden>
            {i + 1}
          </span>
          <h3 className="ml-h4">{s.title}</h3>
          <p className="ml-muted">{s.body}</p>
          {s.link && <ArrowLink href={s.link.href}>{s.link.label}</ArrowLink>}
        </li>
      ))}
    </ol>
  );
}
