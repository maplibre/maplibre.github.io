import { describe, expect, it } from 'vitest';
import { demos } from '@/components/demos/gallery/demos';
import { fullSource } from '@/components/demos/gallery/pages';

describe('gallery full source', () => {
  it.each(demos.map((d) => [d.id, d.title]))('%s has a complete, runnable page', (id, title) => {
    const f = fullSource(id, title);
    expect(f, `add a page for "${id}" in pages.ts`).not.toBeNull();
    if (!f) return;
    // Multi-file project: the HTML links the CSS and the module script.
    expect(f.html).toContain('<link rel="stylesheet" href="style.css" />');
    expect(f.html).toContain('<script type="module" src="main.js"></script>');
    expect(f.html).toContain('maplibre-gl.css');
    // Single-file download inlines both.
    expect(f.single).toContain('<style>');
    expect(f.single).toContain(f.js.trim().split('\n')[0]);
    // Every page creates its own map from the CDN build.
    expect(f.js).toMatch(/^import \* as maplibregl from 'https:\/\/unpkg\.com\/maplibre-gl@6\//);
    expect(f.js).toContain('new maplibregl.Map(');
    // Pages that use option buttons or a status line must have the matching markup.
    if (f.js.includes('addButtons(')) expect(f.html).toContain('class="controls"');
    if (f.js.includes('setStatus(')) expect(f.html).toContain('class="ml-status"');
  });
});
