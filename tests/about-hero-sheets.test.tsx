// The About and Developers hero sheets are abstract animated drawings (placeholder shapes that rise,
// grow and tick in), shown at every width, phones included. They once got swapped for the page's
// real content in miniature and hidden on phones; this pins the drawings and their animations.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToString } from 'react-dom/server';
import {
  BallotSheet,
  DocSheet,
  JobSheet,
  LatestReport,
  OrgSheet,
  PluginSheet,
  RoadmapSheet,
} from '@/components/about/AboutHeroes';

const count = (html: string, cls: string) => (html.match(new RegExp(`class="${cls}"`, 'g')) ?? []).length;
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const styles = path.resolve(__dirname, '../src/styles');
const css = strip(readFileSync(path.join(styles, 'content.css'), 'utf8'));
// every stylesheet, print blocks left out (printing may hide what it likes)
const screenCss = readdirSync(styles)
  .filter((f) => f.endsWith('.css'))
  .map((f) => strip(readFileSync(path.join(styles, f), 'utf8')).replace(/@media print\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, ''))
  .join('\n');

describe('About hero sheets: abstract drawings', () => {
  it('Leadership: the board above the team as dots joined by a line, no faces or names', () => {
    const html = renderToString(<OrgSheet board={5} caption="5 on the Governing Board" />);
    expect(html).not.toContain('<img');
    expect(html).toContain('ml-org__row ml-org__row--board');
    expect((html.match(/class="ml-org__p"/g) ?? []).length).toBe(5 + 10);
    expect(count(html, 'ml-org__link')).toBe(1);
    expect((html.match(/<span class="ml-org__k"><\/span>/g) ?? []).length).toBe(2);
  });

  it('Roadmap: five abstract rows, two-tone bars, no project names', () => {
    const html = renderToString(<RoadmapSheet caption="x" />);
    expect(count(html, 'ml-rsheet__row')).toBe(5);
    expect(html).toContain('<span class="ml-rsheet__name"></span>');
    expect(html).not.toContain('ml-rsheet__n"');
  });

  it('Governance, Jobs, Docs, Plugins, Reports: placeholder lines and shapes', () => {
    expect(count(renderToString(<BallotSheet caption="x" />), 'ml-ballot__bar')).toBe(3);
    const job = renderToString(<JobSheet caption="x" />);
    expect(job).toContain('ml-jobsheet__apply');
    expect(job).not.toContain('ml-sheet__big');
    expect(renderToString(<DocSheet caption="x" />)).toContain('ml-docsheet__code');
    expect(count(renderToString(<PluginSheet caption="x" />), 'ml-plugsheet__card')).toBe(6);
    const rep = renderToString(<LatestReport count={12} />);
    expect(rep).toContain('ml-sheet__bars');
    expect(count(rep, 'ml-sheet__line')).toBe(4);
    for (const html of [job, rep]) expect(html).toContain('ml-sheet__period');
  });

  it('the Docs sheet code block is a light panel, not a black block with lines tinted for it', () => {
    const block = css.slice(css.indexOf('.ml-docsheet__code {'), css.indexOf('@media', css.indexOf('.ml-docsheet__code {')));
    expect(block).toMatch(/background: var\(--ml-bg\);/);
    expect(block).not.toMatch(/--ml-dark/);
    expect(block).toMatch(/color-mix\(in srgb, var\(--ml-accent\) \d+%, transparent\)/);
    expect(block).toMatch(/color-mix\(in srgb, var\(--ml-fg\) \d+%, transparent\)/);
  });

  it('keeps the drawing animations', () => {
    for (const k of ['rsheet-grow', 'sheet-line', 'sheet-bar', 'plug-in', 'ballot-tick', 'ahero-rise'])
      expect(css).toMatch(new RegExp(`@keyframes ${k}\\b`));
    expect(css).toMatch(/\.ml-rsheet__bar\s*\{\s*clip-path: inset\(0 100% 0 0\);\s*animation: rsheet-grow/);
    expect(css).toMatch(/\.ml-org__p,\s*\.ml-org__link\s*\{\s*animation: ahero-rise/);
    expect(css).toMatch(/\.ml-rsheet__row\s*\{[^}]*grid-template-columns: 28% 1fr;/);
  });

  it('shows the hero visuals on phones (no rule hides them)', () => {
    expect(screenCss).not.toMatch(
      /\.ml-page-hero__visual:has\([^{]*\.ml-(?:ahero|rbars|chat|cgrid)\b[^{]*\{[^}]*display:\s*none/,
    );
    expect(screenCss).not.toMatch(/\.ml-(?:ahero|sheet|rbars|chat|cgrid)\b[^{,]*\{[^}]*display:\s*none/);
  });
});
