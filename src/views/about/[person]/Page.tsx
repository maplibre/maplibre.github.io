import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import Link from '@/components/ui/Link';
import { notFound } from '@/lib/navigation';
import { formatDate, people, personSlugs, postsByAuthor } from '@/content/site';
import { Prose } from '@/components/content/Prose';
import { PeopleGrid } from '@/components/content/PeopleGrid';
import { avatarSrc } from '@/lib/avatars';
import { ArrowRight, ArrowUpRight } from '@/components/site/Icons';
import { SmartLink, ArrowLink } from '@/components/ui';
import { newsPostHref } from '@/content/links';

export function generateStaticParams() {
  return personSlugs.map((person) => ({ person }));
}

function roleOf(slug: string) {
  const team = people.team.find((t) => t.slug === slug);
  if (team?.position) return { role: team.position };
  if (people.board.some((b) => b.slug === slug)) return { role: people.profiles[slug]?.position || 'Governing Board' };
  return { role: people.profiles[slug]?.position || 'Contributor' };
}

export function generateMetadata({ params }: { params: { person: string } }): Metadata {
  const { person } = params;
  const p = people.profiles[person];
  return p ? { title: p.name, description: `${p.name} — ${roleOf(person).role}, MapLibre` } : {};
}

export default function PersonPage({ params }: { params: { person: string } }) {
  const { person } = params;
  const p = people.profiles[person];
  if (!p) notFound();
  const isBoardAccount = person === 'maplibre-board';
  const { role } = isBoardAccount ? { role: 'Posts published by the Governing Board' } : roleOf(person);
  const articles = postsByAuthor(person);
  const bio = p.html.includes('<h2>Articles</h2>') ? '' : p.html;
  const others = [
    ...people.board.map((b) => ({ ...b, position: b.position || people.profiles[b.slug]?.position || 'Governing Board' })),
    ...people.team,
  ].filter((x, i, a) => x.slug !== person && a.findIndex((y) => y.slug === x.slug) === i);

  return (
    <>
      <SectionBar section="about" tone="light" />
      <section className="ml-bio-hero" data-nav-theme="light">
        <div className="ml-container ml-container--wide">
          <p className="ml-eyebrow ml-bio-hero__crumbs">Leadership</p>
          <div className="ml-bio-hero__grid">
            <div className="ml-bio-hero__portrait">
              {p.avatar ? (
                <img src={avatarSrc(p.avatar, 420)} alt={`Portrait of ${p.name}`} width={420} height={420} />
              ) : (
                <span className="ml-bio-hero__initials" aria-hidden>
                  {p.name
                    .split(/\s+/)
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')}
                </span>
              )}
            </div>
            <div className="ml-bio-hero__text">
              <h1 className="ml-bio-hero__name">{p.name}</h1>
              <p className="ml-bio-hero__role">{role}</p>
              {p.links.length > 0 && (
                <ul className="ml-bio-hero__links">
                  {p.links.map((l) => (
                    <li key={l.href}>
                      <SmartLink href={l.href}>
                        {l.label} <ArrowUpRight size={12} />
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {bio && (
        <section className="ml-section ml-bio-body" data-nav-theme="light">
          <div className="ml-container ml-container--text">
            <Prose html={bio} className="ml-prose-content--bio" />
          </div>
        </section>
      )}

      {articles.length > 0 && (
        <section className="ml-section" data-theme="paper" data-nav-theme="light">
          <div className="ml-container ml-container--text">
            <h2 className="ml-h3" style={{ marginBottom: 16 }}>
              Writing · {articles.length}
            </h2>
            <ul className="ml-list-rows">
              {articles.slice(0, 12).map((a) => (
                <li key={a.slug}>
                  <Link href={newsPostHref(a.slug)} className="ml-list-row">
                    <span className="ml-muted ml-small">{formatDate(a.date)}</span>
                    <span className="ml-list-row__title">{a.title}</span>
                    <span className="ml-list-row__meta">
                      <ArrowRight size={14} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {articles.length > 12 && (
              <details className="ml-more-rows">
                <summary>Show {articles.length - 12} more</summary>
                <ul className="ml-list-rows">
                  {articles.slice(12).map((a) => (
                    <li key={a.slug}>
                      <Link href={newsPostHref(a.slug)} className="ml-list-row">
                        <span className="ml-muted ml-small">{formatDate(a.date)}</span>
                        <span className="ml-list-row__title">{a.title}</span>
                        <span className="ml-list-row__meta">
                          <ArrowRight size={14} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </section>
      )}

      <section className="ml-section" data-nav-theme="light">
        <div className="ml-container ml-container--wide">
          <div className="ml-bio-more__head">
            <h2 className="ml-h3">Meet the team</h2>
            <ArrowLink href="/about/leadership/">All leadership</ArrowLink>
          </div>
          <PeopleGrid people={others} fallbackRole="MapLibre team" size="sm" />
        </div>
      </section>
    </>
  );
}
