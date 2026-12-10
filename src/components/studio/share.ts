import type { StudioConfig } from './codegen';
import { INITIAL } from './config';

/** Share links carry the whole config in ?studio=… (base64url JSON). */
export const encodeConfig = (c: StudioConfig) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(c))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
export function decodeConfig(v: string): StudioConfig | null {
  try {
    const json = JSON.parse(decodeURIComponent(escape(atob(v.replace(/-/g, '+').replace(/_/g, '/'))))) as Record<string, unknown>;
    if (!json || typeof json !== 'object') return null;
    // Merge over defaults so links from older versions still load.
    const out = { ...INITIAL } as Record<string, unknown>;
    for (const k of Object.keys(INITIAL) as (keyof StudioConfig)[]) {
      const d = INITIAL[k];
      const v2 = json[k];
      if (v2 === undefined) continue;
      if (d && typeof d === 'object' && !Array.isArray(d) && v2 && typeof v2 === 'object')
        out[k] = { ...(d as object), ...(v2 as object) };
      else if (d === null || typeof v2 === typeof d) out[k] = v2;
    }
    return out as unknown as StudioConfig;
  } catch {
    return null;
  }
}
