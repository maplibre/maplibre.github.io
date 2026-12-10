import type { CSSProperties, ReactNode } from 'react';
import { SmartLink } from './SmartLink';

/**
 * A card: the shared shape, padding and hover lift (.ml-card in base.css). With `href` the whole
 * card is a link. `className` names the kind of card, which sets its surface and contents.
 */
export function Card({
  href,
  as: Tag = 'div',
  className = '',
  style,
  spotlight,
  children,
}: {
  href?: string;
  as?: 'div' | 'article' | 'li';
  className?: string;
  style?: CSSProperties;
  /** the pointer-following highlight (components/site/Spotlight) */
  spotlight?: boolean;
  children: ReactNode;
}) {
  const extra = spotlight ? { 'data-spotlight': true } : {};
  if (href)
    return (
      <SmartLink href={href} className={`ml-card ml-card--link ${className}`.trim()} style={style} {...extra}>
        {children}
      </SmartLink>
    );
  return (
    <Tag className={`ml-card ${className}`.trim()} style={style} {...extra}>
      {children}
    </Tag>
  );
}
