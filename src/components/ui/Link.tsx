import type { AnchorHTMLAttributes } from 'react';

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

/**
 * An internal link. It was next/link; with Astro every page is its own HTML file, so a plain
 * anchor gives the same markup and a normal page load.
 */
export default function Link({ href, ...rest }: LinkProps) {
  return <a href={href} {...rest} />;
}
