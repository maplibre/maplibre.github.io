import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { OverviewHero } from '@/components/site/OverviewHero';
import { CodeToMap } from '@/components/heroes/LiveHeroes';
import { Platforms } from '@/components/sections/Platforms';
import { ArrowLink, ButtonLink, RepoLine, Section, SectionHeader, Card } from '@/components/ui';
import { FinalCta } from '@/components/sections/FinalCta';
import { projects } from '@/content/projects';
import { devTasks } from '@/content/devTasks';
import { links } from '@/content/links';
import { SectionCards } from '@/components/site/SectionCards';
import { FeatureIcon } from '@/components/developers/FeatureIcon';
import { FootnoteScope, Footnotes } from '@/components/footnotes';

export const metadata: Metadata = {
  title: 'Developers',
  description:
    'Build with MapLibre: GL JS for the web, MapLibre Native for iOS, Android and embedded, open specifications and Martin. Quickstart, documentation and resources.',
};

const NOTES = ['github-live', 'platform-preview', 'map-data'] as const;

/** What's new: the latest release of each SDK, fetched live from GitHub. */
const RELEASES = [
  { name: 'MapLibre GL JS', repo: 'https://github.com/maplibre/maplibre-gl-js' },
  { name: 'MapLibre Native · iOS', repo: 'https://github.com/maplibre/maplibre-native', prefix: 'ios-v' },
  { name: 'MapLibre Native · Android', repo: 'https://github.com/maplibre/maplibre-native', prefix: 'android-v' },
  { name: 'Martin', repo: 'https://github.com/maplibre/martin', prefix: 'martin-v' },
];

export default function DevelopersPage() {
  return (
    <FootnoteScope keys={NOTES}>
      <SectionBar section="developers" tone="dark" />
      <OverviewHero
        eyebrow="Developers"
        title="Build maps that are entirely yours."
        lead="Open-source renderers for the web, mobile and embedded devices, open specifications for styles and tiles, and a tile server. MapLibre itself needs no sign-up and no API key."
        actions={
          <>
            <ButtonLink href="/developers/quickstart/" arrow>
              Open the Quickstart
            </ButtonLink>
            <ButtonLink href="/developers/documentation/" variant="glass">
              Documentation
            </ButtonLink>
          </>
        }
        stage={<CodeToMap />}
      />

      <Section id="start" width="wide">
        <SectionHeader eyebrow="In this section" title="Everything you need to build." />
        <SectionCards
          group="Developers"
          layout="wide-narrow"
          // Every tile a tint of its accent: the grey third tile read as a different kind of card
          tone="tint"
          extra={[
            {
              href: links.makeWith,
              label: 'Make with MapLibre',
              title: 'See what others have built.',
              body: 'Apps, maps and products built with MapLibre, gathered in one directory.',
              cta: 'Make with MapLibre',
              icon: 'palette',
            },
          ]}
        />
      </Section>

      <Section id="platforms" theme="paper">
        <SectionHeader
          eyebrow="Platforms"
          title="Install for your platform."
          lead="Pick where your map runs. Each tab shows the install command and links to its docs."
        />
        <Platforms compact />
      </Section>

      <Section id="tasks">
        <SectionHeader
          eyebrow="Popular tasks"
          title="What will you build first?"
          lead="Every task opens the official MapLibre GL JS example, with code you can copy."
        />
        <ul className="ml-devtasks">
          {devTasks.map((t, i) => (
            <li key={t.href} data-reveal={i % 4}>
              <Card href={t.href} className="ml-devtask" spotlight>
                <span className="ml-devtask__icon" aria-hidden>
                  <FeatureIcon name={t.icon} />
                </span>
                <span className="ml-devtask__t">{t.title}</span>
                <span className="ml-devtask__b">{t.body}</span>
              </Card>
            </li>
          ))}
        </ul>
        <p className="ml-block-after">
          <ArrowLink href={links.gljsExamples}>All GL JS examples</ArrowLink>
        </p>
      </Section>

      <Section id="products" theme="paper">
        <SectionHeader
          eyebrow="Products"
          title="Docs for every project."
          lead="Where to start reading for each of the five products."
        />
        <ul className="ml-devdocs">
          {projects.map((p) => (
            <li key={p.slug} style={{ ['--accent-c' as string]: p.accent }}>
              <div>
                <p className="ml-devdocs__role">{p.role}</p>
                <h3 className="ml-devdocs__name">{p.name}</h3>
              </div>
              <div className="ml-devdocs__links">
                {p.docs.slice(0, 2).map((d) => (
                  <ArrowLink key={d.href} href={d.href}>
                    {d.label}
                  </ArrowLink>
                ))}
                <ArrowLink href={`/products/${p.slug}/`}>About {p.short}</ArrowLink>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="whats-new">
        <SectionHeader
          eyebrow="What’s new"
          title="The latest releases."
          lead="Each project releases on its own schedule. These are the current versions, fetched from GitHub."
        />
        <ul className="ml-devnew">
          {RELEASES.map((r) => (
            <li key={r.name}>
              <strong>{r.name}</strong>
              <RepoLine
                repo={r.repo}
                repoLink={false}
                stats={['release']}
                releasePrefix={r.prefix}
                links={[{ label: 'Release notes', href: `${r.repo}/releases` }]}
              />
            </li>
          ))}
        </ul>
        <p className="ml-block-after">
          <ArrowLink href={links.news}>Read the latest news</ArrowLink>
        </p>
      </Section>

      <FinalCta
        id="extend-title"
        title="Build on top of MapLibre."
        lead="Plugins for GL JS, integrations for React Native, Flutter, SwiftUI and more, plus open tools to design styles and serve tiles."
        primary={{ href: '/developers/plugins-and-tools/', label: 'Explore plugins & tools' }}
        secondary={{ href: '/developers/documentation/', label: 'Browse documentation' }}
      />
      <Footnotes keys={NOTES} />
    </FootnoteScope>
  );
}
