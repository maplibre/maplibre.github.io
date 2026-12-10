import type { ReactNode } from 'react';

/**
 * Eyebrow + title + lead, the standard opening of every section.
 * `action` puts a link or button on the right of the heading (the split layout); `beside` puts the
 * lead beside the heading on wide screens, which saves height in a full-screen section.
 */
export function SectionHeader({
  eyebrow,
  title,
  lead,
  size = 'h2',
  align = 'start',
  id,
  action,
  beside,
  as: Tag = 'div',
  className = '',
  titleClassName = '',
  leadClassName = '',
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  size?: 'display' | 'h2';
  align?: 'start' | 'center';
  id?: string;
  action?: ReactNode;
  beside?: boolean;
  as?: 'div' | 'header';
  className?: string;
  titleClassName?: string;
  leadClassName?: string;
  children?: ReactNode;
}) {
  const copy = (
    <>
      {eyebrow && <p className="ml-eyebrow">{eyebrow}</p>}
      <h2 id={id} className={`ml-${size} ${titleClassName}`.trim()}>
        {title}
      </h2>
      {lead && <p className={`ml-lead ${leadClassName}`.trim()}>{lead}</p>}
      {children}
    </>
  );
  const cls = [
    'ml-section-head',
    align === 'center' && 'ml-section-head--center',
    action && 'ml-section-head--split',
    beside && 'ml-section-head--beside',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Tag className={cls}>
      {action ? (
        <>
          <div>{copy}</div>
          {action}
        </>
      ) : (
        copy
      )}
    </Tag>
  );
}
