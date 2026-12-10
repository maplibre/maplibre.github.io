import { describe, expect, it } from 'vitest';
import { decodeConfig, encodeConfig } from '@/components/studio/share';
import { base, everything } from './helpers/studio';

describe('share links', () => {
  it('round-trips the full config', () => {
    const c = everything();
    expect(decodeConfig(encodeConfig(c))).toEqual(c);
  });

  it('produces URL-safe output', () => {
    expect(encodeConfig(everything())).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('rejects garbage without throwing', () => {
    for (const v of ['', '!!!', 'bm90IGpzb24', btoa('42'), btoa('"str"')]) expect(decodeConfig(v)).toBeNull();
  });

  it('ignores unknown keys and falls back to defaults for wrong types (old links keep working)', () => {
    const payload = btoa(JSON.stringify({ minZoom: 'high', nonsense: true, hash: true }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const out = decodeConfig(payload)!;
    expect(out.minZoom).toBe(base().minZoom);
    expect(out.hash).toBe(true);
    expect('nonsense' in out).toBe(false);
  });
});
