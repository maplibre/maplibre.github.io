import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { SmartLink, isExternal } from './SmartLink';
import { ArrowRight, ArrowUpRight } from '@/components/site/Icons';

type ButtonVariant = 'primary' | 'accent' | 'ghost' | 'glass';

const cls = (variant: ButtonVariant, size?: 'sm', extra = '') =>
  ['ml-btn', variant !== 'primary' && `ml-btn--${variant}`, size && `ml-btn--${size}`, extra].filter(Boolean).join(' ');

/** A button-styled link. Pass `arrow` to append the right icon for internal vs external targets. */
export function ButtonLink({
  href,
  children,
  variant = 'primary',
  size,
  icon,
  arrow,
  className,
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className'> & {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: 'sm';
  icon?: ReactNode;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <SmartLink href={href} className={cls(variant, size, className)} {...rest}>
      {icon}
      {children}
      {arrow && (isExternal(href) ? <ArrowUpRight size={14} /> : <ArrowRight size={14} />)}
    </SmartLink>
  );
}

/** Text link with a trailing arrow (↗ for external, → for internal). */
export function ArrowLink({
  href,
  children,
  muted,
  className = '',
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className'> & {
  href: string;
  children: ReactNode;
  muted?: boolean;
  className?: string;
}) {
  return (
    <SmartLink href={href} className={`ml-link-arrow ${muted ? 'ml-link-arrow--muted' : ''} ${className}`.trim()} {...rest}>
      {children}
      {isExternal(href) ? <ArrowUpRight size={14} /> : <ArrowRight size={14} />}
    </SmartLink>
  );
}

export function ButtonRow({ children, center }: { children: ReactNode; center?: boolean }) {
  return <div className={center ? 'ml-btn-row ml-btn-row--center' : 'ml-btn-row'}>{children}</div>;
}
