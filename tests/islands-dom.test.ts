import { describe, expect, it } from 'vitest';
import { islandSelector } from '@/lib/islands/dom';

describe('islandSelector', () => {
  it('also matches sections rendered inside an island wrapper (the home page chapters)', () => {
    expect(islandSelector('main > section, main > .estory')).toBe(
      'main > section, main > ml-island > section, main > .estory, main > ml-island > .estory',
    );
  });
});
