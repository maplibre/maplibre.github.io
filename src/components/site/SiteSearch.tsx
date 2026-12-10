'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from '@/lib/navigation';
import { CommandPalette, type PaletteItem } from '@/components/studio/CommandPalette';
import { navGroups } from './nav-data';
import { projects } from '@/content/projects';
import { newsPostHref } from '@/content/links';

interface SearchPost {
  slug: string;
  title: string;
}

/**
 * Site-wide ⌘K: every page, product, doc link and recent post, one keystroke away.
 * The Quickstart Studio owns ⌘K on its own page (it opens its options palette there).
 */
export function SiteSearch({ posts }: { posts: SearchPost[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      if (window.location.pathname.startsWith('/developers/quickstart')) return; // the Studio's palette wins there
      e.preventDefault();
      setOpen((o) => !o);
    };
    // Other parts of the site (the 404 page) can open search with this event.
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('ml:open-search', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('ml:open-search', onOpen);
    };
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (href: string) => () => {
      if (href.startsWith('http')) window.open(href, '_blank', 'noopener');
      else router.push(href);
    };
    const all: PaletteItem[] = [
      {
        label: 'Start building — Quickstart Studio',
        group: 'Go',
        keywords: 'studio code quickstart',
        run: go('/developers/quickstart/'),
      },
      ...navGroups.flatMap((g) => [
        { label: `${g.label} overview`, group: 'Go', run: go(g.href) },
        ...g.primary.map((l) => ({ label: l.label, group: g.label, keywords: l.desc, run: go(l.href) })),
        ...g.secondary.flatMap((c) => c.items.map((l) => ({ label: l.label, group: g.label, run: go(l.href) }))),
      ]),
      ...projects.map((p) => ({ label: p.name, group: 'Products', keywords: p.role, run: go(`/products/${p.slug}/`) })),
      ...posts.map((p) => ({ label: p.title, group: 'News', run: go(newsPostHref(p.slug)) })),
      { label: 'Become a sponsor', group: 'Go', keywords: 'funding support', run: go('/sponsors/') },
    ];
    // Nav groups and the product list overlap; keep the first row per label.
    const seen = new Set<string>();
    return all.filter((i) => !seen.has(i.label) && seen.add(i.label));
  }, [router, posts]);

  return <CommandPalette open={open} onClose={() => setOpen(false)} items={items} />;
}
