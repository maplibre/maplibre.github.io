'use client';

import { useRef, type ReactNode } from 'react';
import { useGitHub, useInView } from '@/lib/hooks';
import { ArrowUpRight, Github } from '@/components/site/Icons';
import { FootnoteRef } from '@/components/footnotes';
import { SmartLink } from './SmartLink';
import { latestStable, type Release } from '@/lib/releases';

export { latestStable, type Release };

interface Repo {
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
}
type RepoStat = 'stars' | 'forks' | 'release' | 'issues' | 'license';

/** "martin-v1.16.1" shows as "v1.16.1", like "v6.19.0" on the other pages. */
const versionOf = (tag: string) => tag.replace(/^.*?(?=v\d)/, '');

const compact = (n?: number) => (n === undefined ? '—' : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

/**
 * One line: links first, then live GitHub figures — e.g.
 * "GL JS docs ↗ · Repository · ★ 12.0k · 1.3k forks · v6.16.0 · 303 open issues & PRs".
 * Figures are fetched in the browser when the line scrolls near (see the github-live footnote).
 */
export function RepoLine({
  repo,
  links = [],
  stats = ['stars', 'forks', 'release', 'issues'],
  repoLink = true,
  releasePrefix = 'v',
  license,
  note = true,
}: {
  /** https://github.com/owner/name */
  repo: string;
  links?: { label: ReactNode; href: string }[];
  stats?: RepoStat[];
  repoLink?: boolean;
  /**
   * The product's release tags start with this (e.g. "v", "android-v", "martin-v"): repos that release
   * several projects tag each one, and the newest tag is often another project's.
   */
  releasePrefix?: string;
  /** The product's licence as its licence file states it (GitHub's own detection is often wrong). */
  license?: string;
  /** Show the "live figures" footnote mark (once per page is enough). */
  note?: boolean;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const on = useInView(ref, { once: true, rootMargin: '200px' });
  const id = repo.replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '');
  const info = useGitHub<Repo>(`repos/${id}`, on);
  const rel = useGitHub<Release[]>(stats.includes('release') ? `repos/${id}/releases?per_page=100` : null, on);
  const latest = latestStable(rel.data, releasePrefix);

  const figures: { key: RepoStat; node: ReactNode }[] = [];
  for (const s of stats) {
    if (s === 'stars') figures.push({ key: s, node: <>★ {compact(info.data?.stargazers_count)}</> });
    if (s === 'forks') figures.push({ key: s, node: <>{compact(info.data?.forks_count)} forks</> });
    if (s === 'issues') figures.push({ key: s, node: <>{compact(info.data?.open_issues_count)} open issues</> });
    // The licence as stated by the project; GitHub's detection reports custom or dual licences wrongly
    if (s === 'license' && license) figures.push({ key: s, node: <>{license}</> });
    if (s === 'release')
      figures.push({
        key: s,
        node: latest ? (
          <SmartLink href={latest.html_url} className="ml-repoline__rel" title="Release notes">
            {versionOf(latest.tag_name)}
          </SmartLink>
        ) : (
          '—'
        ),
      });
  }

  return (
    <p ref={ref} className="ml-repoline">
      {links.map((l) => (
        <SmartLink key={l.href} href={l.href} className="ml-repoline__link">
          {l.label} <ArrowUpRight size={13} />
        </SmartLink>
      ))}
      {repoLink && (
        <SmartLink href={repo} className="ml-repoline__link ml-repoline__link--repo">
          <Github size={14} /> Repository
        </SmartLink>
      )}
      <span className="ml-repoline__stats" aria-label={`${id} on GitHub`}>
        {figures.map((f) => (
          <span key={f.key} className="ml-repoline__stat">
            {f.node}
          </span>
        ))}
        {note && <FootnoteRef k="github-live" />}
      </span>
    </p>
  );
}
