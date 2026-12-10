import Link from '@/components/ui/Link';
import type { AnchorHTMLAttributes, ReactNode } from 'react';

export const isExternal = (href: string) => /^(https?:)?\/\//.test(href) || href.startsWith('mailto:');

type SmartLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string;
  children: ReactNode;
};

/**
 * The one link component for the whole site: internal routes use ui/Link (a plain anchor, a
 * normal page load); external URLs open in a new tab with safe rel attributes.
 */
export function SmartLink({ href, children, ...rest }: SmartLinkProps) {
  if (isExternal(href)) {
    const newTab = !href.startsWith('mailto:');
    return (
      <a href={href} {...(newTab ? { target: '_blank', rel: 'noopener' } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
