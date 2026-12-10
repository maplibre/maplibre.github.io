'use client';

import { formatDate } from '@/lib/dates';
import { useRef, useState } from 'react';
import Link from '@/components/ui/Link';
import { newsPostHref } from '@/content/links';
import { projectBySlug, projects, type ProjectSlug } from '@/content/projects';
import { useGitHub, useInView } from '@/lib/hooks';
import { SmartLink, StatStrip, ButtonLink, ArrowLink, SectionHeader } from '@/components/ui';
import { FootnoteRef } from '@/components/footnotes';

interface Repo {
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
}
interface Contributor {
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
  type: string;
}

/** Compact GitHub counts: 1234 → "1.2k". */
export const fmt = (n?: number) => (n === undefined ? '—' : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

interface Release {
  tag_name: string;
}

/**
 * Live GitHub figures and the contributor wall for one of the five core projects, picked from a
 * segmented control. Data is fetched (and cached for the session) only for the repository shown.
 */
export function RepoContributors({ count = 100 }: { count?: number }) {
  const [slug, setSlug] = useState<ProjectSlug>('gl-js');
  const p = projectBySlug(slug) ?? projects[0];
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, rootMargin: '200px' });
  const repo = useGitHub<Repo>(`repos/${p.repoId}`, on);
  // The release the project marks as latest (monorepos also tag side packages).
  const rel = useGitHub<Release>(`repos/${p.repoId}/releases/latest`, on);
  const stats = [
    { k: fmt(repo.data?.stargazers_count), l: 'Stars', href: p.repo },
    { k: fmt(repo.data?.forks_count), l: 'Forks', href: `${p.repo}/forks` },
    { k: fmt(repo.data?.open_issues_count), l: 'Open issues & pull requests', href: `${p.repo}/issues` },
    { k: rel.data?.tag_name ?? '—', l: 'Latest release', href: `${p.repo}/releases` },
  ];
  return (
    <div ref={ref} className="ml-repo-people">
      <div className="ml-segmented ml-repo-people__pick" role="group" aria-label="Project">
        {projects.map((x) => (
          <button key={x.slug} type="button" aria-pressed={x.slug === slug} onClick={() => setSlug(x.slug)}>
            {x.short}
          </button>
        ))}
      </div>
      <div className="ml-community-stats">
        <StatStrip theme="light" label={`${p.name} on GitHub, live`} items={stats} />
      </div>
      <Contributors key={p.repoId} count={count} repoId={p.repoId} name={p.name} />
    </div>
  );
}

function Contributors({
  count = 60,
  repoId = 'maplibre/maplibre-gl-js',
  name = 'MapLibre GL JS',
}: {
  count?: number;
  repoId?: string;
  name?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, rootMargin: '200px' });
  const { data, error } = useGitHub<Contributor[]>(`repos/${repoId}/contributors?per_page=${count}`, on);
  const people = (data ?? []).filter((c) => c.type === 'User');
  const graph = `https://github.com/${repoId}/graphs/contributors`;
  return (
    <div ref={ref} className="ml-faces">
      {error || (data && !people.length) ? (
        <ArrowLink href={graph}>See everyone who contributes on GitHub</ArrowLink>
      ) : (
        <ul className="ml-faces__grid ml-fx-rise" aria-label={`Contributors to ${name}`}>
          {(people.length ? people : Array.from({ length: Math.min(count, 48) })).map((c, i) =>
            c ? (
              <li key={(c as Contributor).login}>
                <SmartLink href={(c as Contributor).html_url} title={(c as Contributor).login}>
                  <img
                    src={`${(c as Contributor).avatar_url}&s=96`}
                    alt={(c as Contributor).login}
                    width={48}
                    height={48}
                    loading="lazy"
                  />
                </SmartLink>
              </li>
            ) : (
              <li key={i} className="ml-faces__ph" aria-hidden />
            ),
          )}
        </ul>
      )}
      <p className="ml-small ml-muted">
        Top contributors to {name}, live from GitHub.
        <FootnoteRef k="github-live" /> Many more contribute across the other MapLibre repositories.
      </p>
    </div>
  );
}

interface LatestPost {
  slug: string;
  title: string;
  date: string;
  kind: string;
}

export function CommunitySection() {
  return (
    <section
      id="community"
      className="ml-section"
      data-theme="paper"
      data-nav-theme="light"
      data-keep-space
      aria-labelledby="community-title"
    >
      <div className="ml-container ml-container--wide">
        <SectionHeader
          size="display"
          id="community-title"
          eyebrow="Built in the open"
          title="Run by its community, not a vendor."
          lead="MapLibre is developed in public by people and organizations around the world and governed under an open charter. Anyone can join a meeting, open an issue or contribute a feature."
        />

        <div className="ml-community__grid ml-community__grid--home">
          <div>
            <h3 className="ml-h3">The people behind the maps</h3>
            <Contributors count={48} />
          </div>
          <div className="ml-community__cta" data-reveal="1">
            <h3 className="ml-h3">Join in</h3>
            <p className="ml-muted">
              Open a pull request, answer a question, improve the docs or sit in on a Steering Committee meeting. All of it helps.
            </p>
            <div className="ml-btn-row">
              <ButtonLink href="/community/contribute/" variant="accent" arrow>
                Start contributing
              </ButtonLink>
              <ButtonLink href="/community/" variant="ghost">
                Community hub
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Maps a news category to the key that picks its colour. */
export const kindKey = (k: string) =>
  /newsletter/i.test(k)
    ? 'newsletter'
    : /announce/i.test(k)
      ? 'announcement'
      : /steering|governance/i.test(k)
        ? 'governance'
        : /rs|native|gl/i.test(k)
          ? 'project'
          : 'community';

/** "Latest from MapLibre": the newest posts, as their own section. */
export function LatestNews({ latest, theme = 'light' }: { latest: LatestPost[]; theme?: 'light' | 'paper' }) {
  return (
    <section id="news" className="ml-section" data-theme={theme} data-nav-theme="light" aria-labelledby="news-title">
      <div className="ml-container ml-container--wide">
        <SectionHeader
          size="display"
          id="news-title"
          eyebrow="News"
          title="Latest from MapLibre."
          lead="Releases, newsletters and stories from the project and its community."
          action={
            <ButtonLink href="/about/news/" variant="ghost" arrow>
              All news
            </ButtonLink>
          }
        />
        <ul className="ml-news-strip">
          {latest.map((n) => (
            <li key={n.slug}>
              <Link href={newsPostHref(n.slug)} data-kind={kindKey(n.kind)}>
                <span className="ml-news-strip__cover" aria-hidden>
                  <span className="ml-news-strip__badge">{n.kind}</span>
                </span>
                <span className="ml-news-strip__title">{n.title}</span>
                <time dateTime={n.date} className="ml-small ml-muted">
                  {formatDate(n.date)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
