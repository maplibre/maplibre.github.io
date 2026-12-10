import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { ContentPage } from '@/components/content/ContentPage';
import { sitePages } from '@/content/site';
import { JobSheet } from '@/components/about/AboutHeroes';
import { links } from '@/content/links';
import { ButtonLink, ArrowLink, Card } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Jobs',
  description: 'Work with MapLibre and how sustained contributions are recognized.',
};

/** The imported page opens with a heading that repeats the page title; the hero already says it. */
const html = sitePages.jobs.html.replace(/^\s*<h3>Work with MapLibre<\/h3>\s*/, '');

export default function JobsPage() {
  return (
    <>
      <SectionBar section="about" tone="light" />
      <ContentPage
        eyebrow="Jobs"
        title="Work with MapLibre."
        lead="A small core team works alongside contributors around the world. Sustained, high-quality contributions are recognized."
        html={html}
        compact={false}
        visual={<JobSheet caption="No open roles right now" />}
        aside={
          <div className="ml-aside-stack">
            <dl className="ml-facts">
              <div>
                <dt>Open roles</dt>
                <dd>None right now</dd>
              </div>
              <div>
                <dt>Ask about future roles</dt>
                <dd>
                  <a href="mailto:jobs@maplibre.org">jobs@maplibre.org</a>
                </dd>
              </div>
            </dl>
            <Card className="ml-stack ml-aside-card">
              <p className="ml-eyebrow">Get started</p>
              <ArrowLink href={links.goodFirstIssues}>Good first issues</ArrowLink>
              <ArrowLink href="/community/contribute/">Ways to contribute</ArrowLink>
              <ArrowLink href="/about/roadmap/">Roadmap</ArrowLink>
            </Card>
          </div>
        }
      >
        <div className="ml-btn-row">
          <ButtonLink href="mailto:jobs@maplibre.org">Email jobs@maplibre.org</ButtonLink>
          <ButtonLink href="/community/contribute/" variant="ghost" arrow>
            Start contributing
          </ButtonLink>
        </div>
      </ContentPage>
    </>
  );
}
