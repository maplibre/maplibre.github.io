import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '@/components/studio/templates';
import { TARGETS, generate } from '@/components/studio/codegen';
import { STYLES } from '@/components/studio/config';
import { base } from './helpers/studio';

describe('templates', () => {
  it('ids are unique', () => {
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(TEMPLATES.map((t) => [t.id, t] as const))('%s produces valid code for all six targets', (_, tpl) => {
    const c = tpl.config(base());
    expect(STYLES.some((s) => s.url === c.style)).toBe(true); // only key-free styles
    expect(Math.abs(c.camera.center[0])).toBeLessThanOrEqual(180);
    expect(Math.abs(c.camera.center[1])).toBeLessThanOrEqual(85);
    for (const t of TARGETS) {
      const code = generate(t.id, c);
      expect(code.length).toBeGreaterThan(200);
      expect(code).not.toContain('undefined');
    }
  });
});
