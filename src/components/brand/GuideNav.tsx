'use client';

import Link from '@/components/ui/Link';
import { useEffect, useState } from 'react';

interface NavGroup {
  title: string;
  slug: string;
  ids: string[];
  key: string[];
}

const hrefOf = (slug: string) => `/design-guidelines/${slug ? `${slug}/` : ''}`;

/**
 * The guideline's navigation: a sticky bar of the five parts, one page each (this page's part
 * highlighted), and a short contents on the left with only this part's sections, its key sections
 * starred first. The section on screen is tracked as you scroll. A link to a section of another
 * part (an old /design-guidelines/#id link) is forwarded to that part's page.
 */
export function GuideNav({ groups, current, titles }: { groups: NavGroup[]; current: string; titles: Record<string, string> }) {
  const group = groups.find((g) => g.slug === current) ?? groups[0];
  const [active, setActive] = useState(group.ids[0]);

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const home = id && !group.ids.includes(id) ? groups.find((g) => g.ids.includes(id)) : undefined;
    if (home) window.location.replace(`${hrefOf(home.slug)}#${id}`);
  }, [groups, group]);

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('.ml-grules__section')];
    // The section crossing the upper third of the screen is the one being read
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-30% 0px -65% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <nav className="ml-gnav" aria-label="Parts of the guidelines">
        {groups.map((g) => (
          <Link key={g.title} href={hrefOf(g.slug)} aria-current={g === group ? 'page' : undefined}>
            {g.title}
          </Link>
        ))}
      </nav>
      <nav className="ml-grules__toc" aria-label={`${group.title}: sections`}>
        <div className="ml-grules__tocgroup">
          <p>{group.title}</p>
          {group.ids.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={id === active ? 'true' : undefined}
              data-key={group.key.includes(id) || undefined}
            >
              {group.key.includes(id) && (
                <span className="ml-grules__star" aria-label="Key section">
                  ★
                </span>
              )}
              {titles[id]}
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}
