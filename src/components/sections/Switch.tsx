import { newsPostHref } from '@/content/links';
import { Section, SectionHeader } from '@/components/ui';
import { QuoteCarousel, type Quote } from '@/components/ui/QuoteCarousel';

const FACTS = [
  {
    title: 'An open licence that stays open',
    body: 'MapLibre GL JS and MapLibre Native are BSD-licensed and governed by the community, not by a single company.',
  },
  {
    title: 'No usage fees from MapLibre',
    body: 'The libraries carry no usage-based pricing. Use any tile provider you like, or serve your own tiles with Martin.',
  },
  {
    title: 'An API you may already know',
    body: 'GL JS began as a fork of Mapbox GL JS v1 and reads the same kind of style document, so Map, Marker and style concepts carry over.',
  },
];

/** Real quotes, verbatim, each linked to where it was said. */
export const QUOTES: Quote[] = [
  {
    text: 'It’s a fork of mapbox-gl-js from before they moved to a non-OSS license. It works great.',
    who: 'Kevin Schaul, The Washington Post',
    source: 'on replacing Mapbox with open source',
    href: 'https://www.kschaul.com/post/2023/02/16/how-the-post-is-replacing-mapbox-with-open-source-solutions/',
  },
  {
    text: 'Thanks to the cross-platform nature of MapLibre we have visually consistent results on all of our maps.',
    who: 'Daniel Gard, co-founder of komoot',
    source: 'komoot becomes a MapLibre sponsor',
    href: newsPostHref('2023-04-06-komoot-becomes-a-maplibre-silver-sponsor'),
  },
  {
    text: 'We chose to support the project and encourage our customers to migrate to MapLibre GL as the recommended library.',
    who: 'Jones Magloire, CTO of Jawg Maps',
    source: 'JawgMaps becomes a MapLibre sponsor',
    href: newsPostHref('2023-06-22-jawgmaps-becomes-a-maplibre-silver-sponsor'),
  },
  {
    text: 'Since we incorporated MapLibre into Radar Maps it was only natural to sponsor the project to support core development.',
    who: 'Tim Julien, CTO at Radar',
    source: 'Radar becomes a MapLibre sponsor',
    href: newsPostHref('2023-08-11-radar-becomes-a-maplibre-silver-sponsor'),
  },
  {
    text: 'It was super easy to get something done quickly using Svelte + MapLibre.',
    who: 'Óscar Hernández, Tech Lead at Codeando México',
    source: 'MapLibre newsletter, April 2025',
    href: newsPostHref('2025-05-04-maplibre-newsletter-april-2025'),
  },
];

export function SwitchSection() {
  return (
    <Section id="switch" theme="light" labelledBy="switch-title">
      <SectionHeader
        id="switch-title"
        eyebrow="Coming from a commercial map SDK?"
        title="Switching is less work than you might expect."
      />
      <div className="ml-switch">
        <ol className="ml-switch__facts">
          {FACTS.map((f, i) => (
            <li key={f.title}>
              <span className="ml-switch__num" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="ml-h3">{f.title}</h3>
              <p className="ml-muted">{f.body}</p>
            </li>
          ))}
        </ol>
        <div className="ml-switch__quotes">
          <QuoteCarousel quotes={QUOTES} label="What teams who switched say" />
        </div>
      </div>
    </Section>
  );
}
