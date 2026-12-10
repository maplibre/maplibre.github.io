import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Section } from '@/components/ui';
import { notFound } from '@/lib/navigation';
import { PageHero } from '@/components/site/PageHero';
import { NewsStack } from '@/components/heroes/StaticHeroes';
import { CategoryNav, PostList } from '@/components/content/PostList';
import { categories, postsInCategory } from '@/content/site';

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const { slug } = params;
  const c = categories.find((x) => x.slug === slug);
  return { title: c ? `${c.name} · News` : 'News' };
}

export default function CategoryPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const c = categories.find((x) => x.slug === slug);
  if (!c) notFound();
  return (
    <>
      <SectionBar section="about" tone="light" />
      <PageHero
        theme="light"
        eyebrow="News category"
        title={c.name}
        lead={`${c.count} posts`}
        compact
        visual={<NewsStack posts={postsInCategory(slug)} />}
      />
      <Section flushTop width="none">
        <div className="ml-container ml-container--wide">
          <CategoryNav active={slug} />
          <PostList posts={postsInCategory(slug)} />
        </div>
      </Section>
    </>
  );
}
