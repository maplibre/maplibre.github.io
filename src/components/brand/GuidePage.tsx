import { PageHero } from '@/components/site/PageHero';
import { SmartLink } from '@/components/ui';
import { Download } from '@/components/site/Icons';
import { DesignSpecimen, GUIDE_VISUALS } from './DesignGuide';
import { MORE_VISUALS } from './GuideMore';
import { GuideRules } from './GuideRules';
import { MODE_SAMPLES } from './GuideSamples';
import { CopyMarkdown } from './CopyMarkdown';
import { GROUPS, guidelinesMarkdown } from '@/content/designGuidelines';
import { links } from '@/content/links';
import { BrandNext } from './BrandNext';

/** What each part covers, in one line under its title. */
const PART_LEAD: Record<string, string> = {
  '': 'The MapLibre design system, built from the brand: tokens, components and rules for anyone making pages for maplibre.org, by hand or with an AI tool.',
  components: 'The building blocks of every page, from heroes and buttons to tables, menus and the footer, each with its rules.',
  maps: 'Live maps on the site: loading, markers, popups, the location puck, controls and data visualisation.',
  content: 'How the site reads: writing, mechanics, imagery and accessibility.',
  process:
    'Getting pages right before they ship: performance, channels beyond the site, working with contributors and AI tools, and the checklist.',
};

/** One part of the design guidelines: the shared hero, that part's sections, and the next steps. */
export function GuidePage({ part }: { part: string }) {
  const group = GROUPS.find((g) => g.slug === part)!;
  return (
    <>
      <PageHero
        theme="light"
        eyebrow="Design"
        title={part ? `${group.title}.` : 'Design guidelines.'}
        lead={PART_LEAD[part]}
        visual={part ? undefined : <DesignSpecimen />}
        compact
      >
        <div className="ml-dguide__download">
          <a className="ml-btn" href="/design-guidelines.md" download>
            <Download size={15} /> Download as Markdown
          </a>
          <CopyMarkdown text={guidelinesMarkdown()} />
          <SmartLink className="ml-btn ml-btn--ghost" href={links.brandAssets}>
            Brand assets
          </SmartLink>
        </div>
      </PageHero>
      <section className="ml-section" style={{ paddingTop: 0 }} data-nav-theme="light">
        <div className="ml-container ml-container--wide">
          <GuideRules part={part} visuals={{ ...GUIDE_VISUALS, ...MORE_VISUALS }} modes={MODE_SAMPLES} />
        </div>
      </section>
      <BrandNext current="guidelines" />
    </>
  );
}
