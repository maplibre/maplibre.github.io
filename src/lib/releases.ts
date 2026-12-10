/**
 * GitHub releases: picking a product's newest stable release (used live by components/ui/RepoLine),
 * and the Android SDK version quoted in install snippets. That version comes from the recorded GitHub
 * snapshot (scripts/github-snapshot.mjs), so it is fixed at build time.
 */
import snapshot from '@/content/generated/github-snapshot.json';

/** A GitHub release, as far as the site reads it. */
export interface Release {
  tag_name: string;
  prerelease?: boolean;
  published_at: string;
  html_url: string;
}

const compareVersions = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** The highest stable release whose tag is the prefix and a plain version (no -pre, -beta or -globe). */
export function latestStable(releases: Release[] | null | undefined, prefix: string) {
  const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\d+)\\.(\\d+)\\.(\\d+)$`);
  let best: { r: Release; v: number[] } | undefined;
  for (const r of releases ?? []) {
    const m = re.exec(r.tag_name);
    if (!m || r.prerelease) continue;
    const v = m.slice(1).map(Number);
    if (!best || compareVersions(v, best.v) > 0) best = { r, v };
  }
  return best?.r;
}

/** The newest stable MapLibre Native Android version in the recorded GitHub snapshot, e.g. "13.7.1". */
export const androidSdkVersion =
  latestStable(
    (snapshot as Record<string, unknown>)['repos/maplibre/maplibre-native/releases?per_page=100'] as Release[],
    'android-v',
  )?.tag_name.replace('android-v', '') ?? '13.7.1';
