import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Prose } from '@/components/content/Prose';
import { PageHero } from '@/components/site/PageHero';
import { sitePages } from '@/content/site';
import { links } from '@/content/links';
import { Download } from '@/components/site/Icons';
import { ReportsByYear } from '@/components/about/ReportsByYear';
import { LatestReport } from '@/components/about/AboutHeroes';
import { Section, ButtonLink } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Financial reports',
  description: 'Quarterly MapLibre financial reports and transparent accounting.',
};

const html = sitePages.reports.html.replace(/<h2[^>]*>Financial Reports<\/h2>/, '');
/** The introduction: everything before the first report heading. */
const intro = html.slice(0, html.search(/<h4/));
/** One row per published report, newest first, from the imported headings and their PDF links. */
const reports = [...html.matchAll(/<h4[^>]*>\s*([^<]+?)\s*<\/h4>\s*<ul>\s*<li><a href="([^"]+)"/g)].map((m) => ({
  period: m[1],
  year: m[1].match(/\d{4}/)?.[0] ?? '',
  href: m[2],
}));

export default function ReportsPage() {
  return (
    <>
      <SectionBar section="about" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Transparency"
        title="Financial reports."
        lead="MapLibre’s accounting is fully public. Quarterly reports break transactions down by category for the General account and the Development Fund."
        visual={<LatestReport count={reports.length} />}
      >
        <div className="ml-btn-row">
          {reports[0] && (
            <ButtonLink href={reports[0].href} download>
              <Download size={14} /> Latest report, {reports[0].period}
            </ButtonLink>
          )}
          <ButtonLink href={links.openCollectiveTx} variant="ghost" arrow>
            Live transactions on Open Collective
          </ButtonLink>
        </div>
      </PageHero>
      <Section flushTop width="none">
        <div className="ml-container ml-container--wide">
          <div className="ml-rpt__intro">
            <h2 className="ml-h3">How the accounts work</h2>
            <Prose html={intro} />
          </div>
          <ReportsByYear reports={reports} />
        </div>
      </Section>
    </>
  );
}
