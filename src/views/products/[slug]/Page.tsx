import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { notFound } from '@/lib/navigation';
import { projectBySlug, projects, slackChannels } from '@/content/projects';
import { links } from '@/content/links';
import type { FootnoteKey } from '@/content/footnotes';
import { productContent } from '@/components/product/content';
import { ProductHero } from '@/components/product/ProductHero';
import { Highlights } from '@/components/product/Highlights';
import { StickyStory } from '@/components/product/StickyStory';
import { ProductTileGrid } from '@/components/product/ProductTileGrid';
import { PRODUCT_TILE_VARIANT } from '@/components/product/tileThemes';
import { ProjectDemo } from '@/components/demos/ProjectDemo';
import { ArrowRight, Github } from '@/components/site/Icons';
import { ButtonLink, ButtonRow, ArrowLink, Card, RepoLine } from '@/components/ui';
import { FootnoteScope, Footnotes } from '@/components/footnotes';
import { SnapPage } from '@/components/site/SnapPage';

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const { slug } = params;
  const p = projectBySlug(slug);
  const c = p && productContent[p.slug];
  return p && c
    ? { title: p.name, description: c.tagline, openGraph: { title: `${p.name} — ${c.headline}`, description: c.tagline } }
    : {};
}

/** Tile Spec's page has no live map, so it carries no map-data attribution. */
const notesFor = (slug: string): FootnoteKey[] => (slug === 'tile-spec' ? ['github-live'] : ['github-live', 'map-data']);

export default function ProjectPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const isSpec = slug === 'style-spec' || slug === 'tile-spec';
  const p = projectBySlug(slug);
  if (!p) notFound();
  const c = productContent[p.slug];
  const others = projects.filter((o) => o.slug !== p.slug);
  const NOTES = notesFor(p.slug);

  return (
    <FootnoteScope keys={NOTES}>
      <SectionBar section="products" tone="dark" />
      <div className="ml-product" data-nav-theme="dark" style={{ ['--accent-c' as string]: p.accent }}>
        <ProductHero
          eyebrow={c.eyebrow}
          title={c.headline}
          tagline={c.tagline}
          tone={c.heroTone}
          visual={c.heroVisual}
          actions={
            <>
              <ButtonLink href="#get-started">Get started</ButtonLink>
              <ButtonLink href={p.repo} variant="glass">
                <Github size={16} /> GitHub
              </ButtonLink>
            </>
          }
        />

        <Highlights id="overview" heading={c.highlightsHeading} items={c.highlights} />

        <StickyStory heading={c.storyHeading} steps={c.steps} visual={c.storyVisual} />

        <ProductTileGrid
          id="features"
          heading={c.bentoHeading}
          lead={c.bentoLead}
          items={c.bento}
          variant={PRODUCT_TILE_VARIANT[p.slug]}
          layout={c.bentoLayout}
        />

        <ProjectDemo slug={p.slug} />

        <section id="specs" className="ml-section ml-pspecs ml-fill-stack" data-nav-theme="light">
          <div className="ml-container ml-container--wide">
            <h2 className="ml-display ml-pspecs__title">Fact sheet</h2>
            <div className="ml-pspecs__cols">
              <dl className="ml-pspecs__list">
                <div className="ml-pspecs__row">
                  <dt>Project</dt>
                  <dd>
                    <p className="ml-pspecs__big">{p.name}</p>
                    <span className="ml-tag ml-tag--official">Official MapLibre project</span>
                  </dd>
                </div>
                <div className="ml-pspecs__row">
                  <dt>Technology</dt>
                  <dd>
                    <p className="ml-pspecs__big">{p.language}</p>
                  </dd>
                </div>
                <div className="ml-pspecs__row">
                  <dt>Releases</dt>
                  <dd>
                    <RepoLine
                      repo={p.repo}
                      repoLink={false}
                      links={[{ label: 'Release notes', href: `${p.repo}/releases` }]}
                      // a specification with several implementations has no single release to show
                      stats={p.releasePrefix ? ['release'] : []}
                      releasePrefix={p.releasePrefix}
                      note={false}
                    />
                  </dd>
                </div>
                <div className="ml-pspecs__row">
                  <dt>Repository</dt>
                  <dd>
                    <RepoLine repo={p.repo} stats={['stars', 'forks', 'license']} license={p.license} />
                  </dd>
                </div>
                {(
                  [
                    ['Documentation', undefined],
                    ['Demos', 'demo'],
                    ['Tools', 'tool'],
                  ] as const
                ).map(([title, group]) => {
                  const items = p.docs.filter((d) => d.group === group);
                  return (
                    items.length > 0 && (
                      <div key={title} className="ml-pspecs__row">
                        <dt>{title}</dt>
                        <dd>
                          <ul className="ml-pspecs__links">
                            {items.map((d) => (
                              <li key={d.href}>
                                <ArrowLink href={d.href}>{d.label}</ArrowLink>
                              </li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    )
                  );
                })}
                <div className="ml-pspecs__row">
                  <dt>Support</dt>
                  <dd>
                    <ul className="ml-pspecs__links">
                      <li>
                        <ArrowLink href={`${p.repo}/issues`}>Issues</ArrowLink>
                      </li>
                      <li>
                        <ArrowLink href={`${p.repo}/discussions`}>Discussions</ArrowLink>
                      </li>
                      <li>
                        <ArrowLink href={links.slack}>Slack · {slackChannels[p.slug] ?? '#maplibre'}</ArrowLink>
                      </li>
                      <li>
                        <ArrowLink href={`${p.repo}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`}>
                          Good first issues
                        </ArrowLink>
                      </li>
                    </ul>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section id="get-started" className="ml-section ml-pcta" data-theme="dark" data-nav-theme="dark">
          <div className="ml-container ml-pcta__inner">
            <p className="ml-eyebrow">{p.name}</p>
            <h2 className="ml-display">{isSpec ? 'Start with the specification' : 'Start building'}</h2>
            <p className="ml-lead">
              {isSpec
                ? 'Free and open. Read the specification, try it in your own maps and say hello to the community.'
                : 'Free and open source. Read the docs, get the code and say hello to the community.'}
            </p>

            <ButtonRow center>
              <ButtonLink href={p.docs[0].href} arrow>
                {isSpec ? 'Read the specification' : 'Read the docs'}
              </ButtonLink>
              <ButtonLink href={p.repo} variant="glass">
                <Github size={16} /> Star on GitHub
              </ButtonLink>
              <ButtonLink href="/sponsors/" variant="glass">
                Sponsor the project
              </ButtonLink>
            </ButtonRow>
          </div>
          <div className="ml-container ml-container--wide">
            <ul className="ml-pothers">
              {others.map((o) => (
                <li key={o.slug}>
                  <Card href={`/products/${o.slug}/`} className="ml-pother" style={{ ['--accent-c' as string]: o.accent }}>
                    <span className="ml-pother__dot" aria-hidden />
                    <span className="ml-pother__name">{o.name.replace('MapLibre ', '')}</span>
                    <span className="ml-pother__role">{o.blurb}</span>
                    {/* An arrow at the foot of the card; on hover or focus it reads "Learn more" */}
                    <span className="ml-pother__more">
                      <span className="ml-pother__more-label">Learn more</span>
                      <ArrowRight size={14} />
                    </span>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      <SnapPage selector=".ml-product > *" />
      <Footnotes keys={NOTES} />
    </FootnoteScope>
  );
}
