import { ChipCount, ChipLink, Chips } from '@/components/ui/Chip';
import { PostBrowser } from './PostBrowser';
import { categories, formatDate, type NewsPost } from '@/content/site';
import { newsCategoryHref, newsPostHref } from '@/content/links';

/** The news list (server side): slim rows for the browser, which filters by year and search. */
export function PostList({ posts }: { posts: NewsPost[] }) {
  return (
    <PostBrowser
      posts={posts.map((p) => ({
        slug: p.slug,
        href: newsPostHref(p.slug),
        title: p.title,
        date: p.date,
        dateLabel: formatDate(p.date),
        summary: p.summary ?? '',
        category: p.categories[0]?.name,
      }))}
    />
  );
}

export function CategoryNav({ active }: { active?: string }) {
  return (
    <Chips as="nav" className="ml-catnav" label="News categories">
      <ChipLink href="/about/news/" current={!active}>
        All
      </ChipLink>
      {categories.map((c) => (
        <ChipLink key={c.slug} href={newsCategoryHref(c.slug)} current={active === c.slug}>
          {c.name} <ChipCount>{c.count}</ChipCount>
        </ChipLink>
      ))}
    </Chips>
  );
}
