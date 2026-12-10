'use client';

import { useRef } from 'react';
import { useGitHub, useInView } from '@/lib/hooks';
import { StatStrip } from '@/components/ui';
import { latestStable, type Release } from '@/components/ui/RepoLine';
import { FootnoteRef } from '@/components/footnotes';

interface Repo {
  stargazers_count: number;
}

const compact = (n?: number) => (n === undefined ? '—' : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

/** Live GitHub figures shown under the "Built with MapLibre" logos; each shows a dash if the API is unavailable. */
export function ProofStats() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, rootMargin: '200px' });
  const gl = useGitHub<Repo>('repos/maplibre/maplibre-gl-js', on);
  const nat = useGitHub<Repo>('repos/maplibre/maplibre-native', on);
  const martin = useGitHub<Repo>('repos/maplibre/martin', on);
  const rel = useGitHub<Release[]>('repos/maplibre/maplibre-gl-js/releases?per_page=100', on);
  return (
    <div ref={ref} className="ml-proof ml-container ml-container--wide">
      <StatStrip
        theme="light"
        label="MapLibre by the numbers"
        items={[
          {
            k: compact(gl.data?.stargazers_count),
            l: 'GitHub stars · GL JS',
            note: <FootnoteRef k="github-live" />,
            href: 'https://github.com/maplibre/maplibre-gl-js',
          },
          {
            k: compact(nat.data?.stargazers_count),
            l: 'GitHub stars · Native',
            href: 'https://github.com/maplibre/maplibre-native',
          },
          { k: compact(martin.data?.stargazers_count), l: 'GitHub stars · Martin', href: 'https://github.com/maplibre/martin' },
          {
            k: latestStable(rel.data, 'v')?.tag_name ?? '—',
            l: 'Latest GL JS release',
            href: 'https://github.com/maplibre/maplibre-gl-js/releases',
          },
          {
            k: 'BSD',
            l: 'Licensed GL JS & Native · free for any use',
            href: 'https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt',
          },
        ]}
      />
    </div>
  );
}
