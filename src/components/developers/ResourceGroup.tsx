import type { ReactNode } from 'react';
import { SmartLink, isExternal } from '@/components/ui';
import { ArrowRight, ArrowUpRight } from '@/components/site/Icons';

interface ResourceLink {
  label: string;
  href: string;
}

/** Resource group: title, one-line description and a list of links. */
export function ResourceGroup({
  title,
  description,
  links,
  children,
}: {
  title: string;
  description?: ReactNode;
  links?: ResourceLink[];
  children?: ReactNode;
}) {
  return (
    <section className="ml-rgroup">
      <div className="ml-rgroup__body">
        <h2 className="ml-rgroup__title">{title}</h2>
        {description && <p className="ml-rgroup__desc">{description}</p>}
        {links && (
          <ul className="ml-rgroup__links">
            {links.map((l) => (
              <li key={l.href + l.label}>
                <SmartLink href={l.href}>
                  {l.label} {isExternal(l.href) ? <ArrowUpRight size={12} /> : <ArrowRight size={12} />}
                </SmartLink>
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
    </section>
  );
}
