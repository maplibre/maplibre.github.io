import { describe, expect, it } from 'vitest';
import { summarize } from '@/lib/summarize';

describe('summarize', () => {
  it('keeps link text that the imported summaries dropped', () => {
    expect(summarize('<p>The PR of Max from <a href="x">Toursprung</a> was merged into main today, hooray!</p>')).toBe(
      'The PR of Max from Toursprung was merged into main today, hooray!',
    );
  });

  it('skips headings and short openers to find the first real paragraph', () => {
    const html = '<h2 id="a">General</h2><p>Hi.</p><p>This longer paragraph is the one a reader should see first of all.</p>';
    expect(summarize(html)).toMatch(/^This longer paragraph/);
  });

  it('decodes entities and collapses whitespace', () => {
    expect(summarize('<p>Fish &amp; chips are &quot;great&quot; &mdash;\n   really great, you should try them one day</p>')).toBe(
      'Fish & chips are "great" &mdash; really great, you should try them one day',
    );
  });

  it('cuts at a word boundary with an ellipsis', () => {
    const out = summarize(`<p>${'word '.repeat(100)}</p>`, 50);
    expect(out.length).toBeLessThanOrEqual(51);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toMatch(/wor…$/);
  });
});
