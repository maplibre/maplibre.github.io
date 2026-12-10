import type { ReactNode } from 'react';
import Link from './Link';

/**
 * Filter and tab chips, one style for every row of them (News categories and years, Roadmap tabs,
 * Docs filter): one height, fill, weight and active state. A row wraps; on phones it is one row that
 * scrolls sideways. A disabled chip is a dashed outline at full text colour, never faded.
 */
export function Chips({
  as: Tag = 'div',
  className = '',
  label,
  role,
  children,
}: {
  as?: 'div' | 'nav';
  className?: string;
  label: string;
  role?: 'group';
  children: ReactNode;
}) {
  return (
    <Tag className={`ml-chips ${className}`.trim()} aria-label={label} role={role}>
      {children}
    </Tag>
  );
}

/** A chip that goes to a page; `current` marks the page you are on. */
export function ChipLink({ href, current, children }: { href: string; current?: boolean; children: ReactNode }) {
  return (
    <Link href={href} className="ml-chip" aria-current={current ? 'page' : undefined}>
      {children}
    </Link>
  );
}

/** A chip that toggles a filter. */
export function ChipButton({
  pressed,
  disabled,
  onClick,
  children,
}: {
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="ml-chip" aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

/** The count after a chip's name. */
export function ChipCount({ children }: { children: ReactNode }) {
  return <span className="ml-chip__n">{children}</span>;
}
