import Link from '@/components/ui/Link';

export interface Crumb {
  label: string;
  /** Omit on the last crumb when it is the current page; a trail may also end at the parent. */
  href?: string;
}

/**
 * Where this page sits: its parent sections, then the page itself. Used in place of the eyebrow on
 * every page two or more levels deep, so it costs no extra height.
 */
export function Breadcrumbs({ trail, className = '' }: { trail: Crumb[]; className?: string }) {
  return (
    <nav className={`ml-crumbs ${className}`.trim()} aria-label="Breadcrumb">
      <ol>
        {trail.map((c, i) => (
          <li key={c.label}>
            {c.href ? (
              <Link href={c.href}>{c.label}</Link>
            ) : (
              <span aria-current={i === trail.length - 1 ? 'page' : undefined}>{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
