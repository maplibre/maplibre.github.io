import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import Link from '@/components/ui/Link';
import { PageHero } from '@/components/site/PageHero';
import { CategoryNav, PostList } from '@/components/content/PostList';
import { posts } from '@/content/site';
import { links } from '@/content/links';
import { SmartLink, Section, ButtonLink } from '@/components/ui';
import { NewsStack } from '@/components/heroes/StaticHeroes';

export const metadata: Metadata = { title: 'News', description: 'Newsletters, releases and announcements from MapLibre.' };

export default function NewsPage() {
  // the three newest open the page in the hero; the list carries on from there
  const latest = posts.slice(0, 3);
  const rest = posts.slice(3);
  return (
    <>
      <SectionBar section="about" tone="light" />
      <PageHero
        theme="light"
        eyebrow="News"
        title="Newsroom."
        lead="Monthly newsletters, governance updates and stories from the MapLibre community."
        visual={<NewsStack posts={latest} />}
      >
        <div className="ml-btn-row">
          <ButtonLink href="/about/news/categories/newsletter/">Read the newsletter</ButtonLink>
          <ButtonLink href={links.rss} variant="ghost">
            RSS feed
          </ButtonLink>
        </div>
      </PageHero>
      <Section flushTop width="none">
        <div className="ml-container ml-container--wide">
          <aside className="ml-follow" aria-labelledby="follow-title">
            <div>
              <p id="follow-title" className="ml-follow__title">
                Follow the newsletter.
              </p>
              <p className="ml-muted ml-small">The newsletter is published here in the first week of every month.</p>
            </div>
            <div className="ml-follow__links">
              <SmartLink href={links.rss}>RSS</SmartLink>
              <SmartLink href={links.mastodon}>Mastodon</SmartLink>
              <SmartLink href={links.bluesky}>Bluesky</SmartLink>
              <SmartLink href={links.linkedin}>LinkedIn</SmartLink>
              <Link href="/about/news/categories/newsletter/">All newsletters</Link>
            </div>
          </aside>
          <CategoryNav />
          <PostList posts={rest} />
        </div>
      </Section>
    </>
  );
}
