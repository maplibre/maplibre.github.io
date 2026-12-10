// @vitest-environment jsdom
// The Products page's "How it fits together" diagram: what lights up for each block, and the
// connectors it draws between the blocks it names.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { EDGES, ProductStack, REL } from '@/components/sections/ProductStack';
import { projectBySlug } from '@/content/projects';

afterEach(cleanup);

const states = (root: HTMLElement) =>
  Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-item]')].map((n) => [n.dataset.item, n.dataset.state]));

describe('ProductStack', () => {
  it('starts with nothing selected: no block is dimmed or lit', () => {
    const { container } = render(<ProductStack />);
    expect(Object.values(states(container)).every((s) => s === undefined)).toBe(true);
    expect(container.querySelector('.ml-pfit__legend')?.textContent).toContain('Not used directly');
  });

  it('the relations follow what the product pages say', () => {
    const says = (slug: Parameters<typeof projectBySlug>[0], text: string) => projectBySlug(slug)!.capabilities.includes(text);
    // Native: "Renders the same MapLibre Style Specification as GL JS", so every native platform draws a style
    expect(says('native', 'Renders the same MapLibre Style Specification as GL JS')).toBe(true);
    (['ios', 'android', 'desktop', 'embedded'] as const).forEach((p) => expect(REL[p].need).toEqual(['native', 'style-spec']));
    expect(REL.web.need).toEqual(['gl-js', 'style-spec']);
    // Style Spec: "Used by both MapLibre GL JS and MapLibre Native"
    expect(says('style-spec', 'Used by both MapLibre GL JS and MapLibre Native')).toBe(true);
    expect(REL['style-spec'].need).toEqual(['gl-js', 'native']);
    // Tile Spec: "Supported in MapLibre GL JS, MapLibre Native and Martin"
    expect(says('tile-spec', 'Supported in MapLibre GL JS, MapLibre Native and Martin')).toBe(true);
    expect(REL['tile-spec'].opt).toEqual(expect.arrayContaining(['gl-js', 'native', 'martin']));
    // Style Spec "Sources: vector, ..." and Martin "Serves PMTiles ... and MBTiles files": the tiles a style can name
    expect(projectBySlug('style-spec')!.capabilities.some((c) => c.startsWith('Sources: vector'))).toBe(true);
    expect(says('martin', 'Serves PMTiles (local or over HTTP) and MBTiles files')).toBe(true);
    expect(REL.martin.opt).toEqual(expect.arrayContaining(['pmtiles', 'mbtiles', 'postgis', 'style-spec']));
  });

  it('every connector is a declared relation', () => {
    EDGES.forEach(({ a, b }) =>
      expect(REL[a].need.includes(b) || REL[a].opt.includes(b) || REL[b].need.includes(a) || REL[b].opt.includes(a)).toBe(true),
    );
  });

  it("the panel lists the hovered item's own relations; Escape or tabbing away goes back to the start", () => {
    const { container } = render(<ProductStack />);
    fireEvent.mouseEnter(container.querySelector('[data-item="style-spec"]')!);
    expect([...container.querySelectorAll('.ml-pfit__rels li')].map((l) => l.firstChild!.textContent!.trim())).toEqual([
      'MapLibre GL JS',
      'MapLibre Native',
    ]);
    // the mouse leaving keeps the last block, so the pointer can go round the diagram to the panel's links
    fireEvent.mouseLeave(container.querySelector('.ml-pfit-wrap')!);
    expect(states(container)['style-spec']).toBe('self');
    fireEvent.focus(container.querySelector('[data-item="ios"]')!);
    fireEvent.keyDown(container.querySelector('[data-item="ios"]')!, { key: 'Escape' });
    expect(states(container).ios).toBeUndefined();
    // Escape on a panel link keeps the panel, so the focused link is not removed
    fireEvent.focus(container.querySelector('[data-item="pmtiles"]')!);
    const link = container.querySelector<HTMLElement>('.ml-pfit__plinks a')!;
    link.focus();
    fireEvent.keyDown(link, { key: 'Escape' });
    expect(link.isConnected).toBe(true);
    expect(document.activeElement).toBe(link);
    expect(states(container).pmtiles).toBe('self');
    // focus moving out of the diagram resets it; a click on the panel's own text (no new focus) keeps it
    const outside = document.body.appendChild(document.createElement('button'));
    try {
      fireEvent.focus(container.querySelector('[data-item="ios"]')!);
      fireEvent.blur(container.querySelector('[data-item="ios"]')!, { relatedTarget: null });
      expect(states(container).ios).toBe('self');
      fireEvent.blur(container.querySelector('[data-item="ios"]')!, { relatedTarget: outside });
      expect(states(container).ios).toBeUndefined();
    } finally {
      outside.remove();
    }
  });

  it.each(['ios', 'android', 'desktop', 'embedded'])(
    'a native platform (%s) uses Native and the Style Spec, with Tile Spec and Martin optional',
    (platform) => {
      const { container } = render(<ProductStack />);
      fireEvent.focus(container.querySelector(`[data-item="${platform}"]`)!);
      const s = states(container);
      expect(s[platform]).toBe('self');
      expect(s.native).toBe('need');
      // content/projects.ts, Native: "Renders the same MapLibre Style Specification as GL JS"
      expect(s['style-spec']).toBe('need');
      // content/projects.ts, Tile Spec: "Supported in MapLibre GL JS, MapLibre Native and Martin"
      expect(s['tile-spec']).toBe('opt');
      expect(s.martin).toBe('opt');
      expect(s['gl-js']).toBe('off');
      expect(s.web).toBe('off');
      expect(container.querySelector('.ml-pfit__rels')?.textContent).toContain('Style Specification');
    },
  );

  it('web browsers use GL JS and the Style Spec; tiles and PMTiles are optional', () => {
    const { container } = render(<ProductStack />);
    fireEvent.mouseEnter(container.querySelector('[data-item="web"]')!);
    const s = states(container);
    expect([s['gl-js'], s['style-spec']]).toEqual(['need', 'need']);
    expect([s['tile-spec'], s.martin, s.pmtiles]).toEqual(['opt', 'opt', 'opt']);
    expect([s.native, s.ios, s.postgis]).toEqual(['off', 'off', 'off']);
  });

  it('style, tiles and data light the platforms that draw them (relations hold both ways)', () => {
    const { container } = render(<ProductStack />);
    fireEvent.focus(container.querySelector('[data-item="style-spec"]')!);
    const s = states(container);
    expect([s['gl-js'], s.native]).toEqual(['need', 'need']);
    expect([s.web, s.ios, s.android, s.desktop, s.embedded]).toEqual(['opt', 'opt', 'opt', 'opt', 'opt']);
    fireEvent.focus(container.querySelector('[data-item="martin"]')!);
    expect(states(container)['style-spec']).toBe('opt');
    expect(states(container).ios).toBe('opt');
  });

  describe('connectors', () => {
    // jsdom does no layout: give every block a box so the connectors can be measured
    const boxes: Record<string, [number, number, number, number]> = {
      web: [0, 0, 100, 40],
      ios: [110, 0, 100, 40],
      android: [220, 0, 100, 40],
      desktop: [330, 0, 100, 40],
      embedded: [440, 0, 100, 40],
      'gl-js': [0, 70, 100, 90],
      native: [110, 70, 430, 90],
      'style-spec': [0, 190, 540, 80],
      'tile-spec': [0, 300, 254, 90],
      martin: [286, 300, 254, 90],
      postgis: [286, 420, 80, 40],
      mbtiles: [374, 420, 80, 40],
      pmtiles: [462, 420, 78, 40],
    };
    const phone: typeof boxes = {
      ...boxes,
      postgis: [314, 420, 226, 40],
      mbtiles: [314, 466, 226, 40],
      pmtiles: [314, 512, 226, 40],
    };
    let layout = boxes;
    let hidden: string[] = [];
    const keys = ['offsetLeft', 'offsetTop', 'offsetWidth', 'offsetHeight'] as const;
    const saved = [...keys, 'offsetParent' as const].map(
      (k) => [k, Object.getOwnPropertyDescriptor(HTMLElement.prototype, k)!] as const,
    );
    beforeEach(() => {
      hidden = [];
      layout = boxes;
      keys.forEach((k, i) =>
        Object.defineProperty(HTMLElement.prototype, k, {
          configurable: true,
          get(this: HTMLElement) {
            const id = this.dataset?.item;
            if (id && hidden.includes(id)) return 0;
            const b = id ? layout[id] : undefined;
            return b ? b[i] : k === 'offsetWidth' || k === 'offsetHeight' ? 600 : 0;
          },
        }),
      );
      Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
        configurable: true,
        get(this: HTMLElement) {
          return this.classList.contains('ml-pfit') ? null : this.closest('.ml-pfit');
        },
      });
    });
    afterEach(() => saved.forEach(([k, d]) => Object.defineProperty(HTMLElement.prototype, k, d)));

    const paths = (root: HTMLElement) => [...root.querySelectorAll<SVGPathElement>('.ml-pfit__lines path')];
    const litIds = (root: HTMLElement) =>
      paths(root)
        .filter((p) => ['need', 'opt'].includes(p.dataset.state!))
        .map((p) => `${p.dataset.edge}:${p.dataset.state}`)
        .sort();

    it('draws one line per relation, from under the upper block to the top of the lower one', () => {
      const { container } = render(<ProductStack />);
      expect(paths(container)).toHaveLength(14);
      expect(paths(container).every((p) => p.dataset.state === undefined)).toBe(true);
      const d = (edge: string) =>
        paths(container)
          .find((p) => p.dataset.edge === edge)!
          .getAttribute('d')!;
      // from 3px inside the bottom of iOS (x 110..210, mid 160) to 3px inside the top of Native (y 70)
      // Native's four top ends spread across its middle (289, 313, 337, 361), ordered like the platforms
      expect(d('ios>native')).toBe('M160 37 C160 55 289 55 289 73');
      expect(d('embedded>native')).toBe('M490 37 C490 55 361 55 361 73');
      // Tile Spec and Martin: a straight line across the gap between them, at mid height
      expect(d('tile-spec>martin')).toBe('M251 345 L289 345');
      // the style's line to PMTiles runs outside the right edge (x 552) and comes in to PMTiles' right side
      expect(d('style-spec>pmtiles')).toMatch(/^M516 267 C.* L552 430 Q552 440 542 440 L537 440$/);
    });

    it('lights the path from iOS: Native and the style always, the tiles through the style', () => {
      const { container } = render(<ProductStack />);
      fireEvent.focus(container.querySelector('[data-item="ios"]')!);
      expect(litIds(container)).toEqual(
        [
          'ios>native:need',
          'native>style-spec:need',
          'style-spec>martin:opt',
          'style-spec>tile-spec:opt',
          'tile-spec>martin:opt',
        ].sort(),
      );
    });

    it('lights PMTiles straight to the style (GL JS reads it without Martin) and to Martin', () => {
      const { container } = render(<ProductStack />);
      fireEvent.focus(container.querySelector('[data-item="pmtiles"]')!);
      expect(litIds(container)).toEqual([
        'gl-js>style-spec:opt',
        'martin>pmtiles:opt',
        'style-spec>martin:opt',
        'style-spec>pmtiles:opt',
        'web>gl-js:opt',
      ]);
      fireEvent.focus(container.querySelector('[data-item="web"]')!);
      expect(litIds(container)).toEqual(expect.arrayContaining(['style-spec>pmtiles:opt', 'martin>pmtiles:opt']));
    });

    it('on phones, Martin reaches its stacked data blocks down a spine, in from the left', () => {
      layout = phone;
      const { container } = render(<ProductStack />);
      const d = paths(container)
        .find((p) => p.dataset.edge === 'martin>mbtiles')!
        .getAttribute('d')!;
      expect(d).toBe('M300 387 L300 478 Q300 486 308 486 L317 486');
    });

    it('Martin active: the line for reading PMTiles without Martin stays quiet', () => {
      const { container } = render(<ProductStack />);
      fireEvent.focus(container.querySelector('[data-item="martin"]')!);
      expect(litIds(container)).toContain('martin>pmtiles:opt');
      expect(paths(container).find((p) => p.dataset.edge === 'style-spec>pmtiles')!.dataset.state).toBe('off');
    });

    it('lights Tile Spec to Martin across the side link', () => {
      const { container } = render(<ProductStack />);
      fireEvent.focus(container.querySelector('[data-item="tile-spec"]')!);
      expect(litIds(container)).toContain('tile-spec>martin:opt');
    });

    it('a wrapped data row (not a stacked column) keeps plain lines from Martin', () => {
      layout = { ...boxes, pmtiles: [286, 466, 80, 40] }; // PMTiles alone on a second line, under PostGIS
      const { container } = render(<ProductStack />);
      const d = paths(container)
        .find((p) => p.dataset.edge === 'martin>pmtiles')!
        .getAttribute('d')!;
      expect(d).toMatch(/^M\S+ 387 C/);
    });

    const layouts = {
      desktop: () => {},
      phone: () => (layout = phone),
      narrow: () => (hidden = ['web', 'ios', 'android', 'desktop', 'embedded']),
    };
    it.each(
      Object.keys(layouts).flatMap((l) =>
        [
          'web',
          'ios',
          'android',
          'desktop',
          'embedded',
          'gl-js',
          'native',
          'style-spec',
          'tile-spec',
          'martin',
          'postgis',
          'pmtiles',
          'mbtiles',
        ].map((i) => [l, i]),
      ),
    )('%s layout, %s: every lit block is reached by a lit line, and no lit line touches a block that is not lit', (l, item) => {
      layouts[l as keyof typeof layouts]();
      const { container } = render(<ProductStack />);
      fireEvent.focus(container.querySelector(`[data-item="${item}"]`)!);
      const s = states(container);
      const lit = paths(container).filter((p) => ['need', 'opt'].includes(p.dataset.state!));
      const ends = lit.flatMap((p) => p.dataset.edge!.split('>'));
      ends.forEach((e) => expect(s[e], `${item}: line end ${e} is off`).not.toBe('off'));
      Object.entries(s)
        .filter(([id, st]) => id !== item && st !== 'off' && !hidden.includes(id) && !hidden.includes(item))
        .forEach(([id]) => expect(ends, `${item}: ${id} is lit but no lit line reaches it`).toContain(id));
    });

    it('leaves out lines to blocks that are hidden (the platforms row on narrow screens)', () => {
      hidden = ['web', 'ios', 'android', 'desktop', 'embedded'];
      const { container } = render(<ProductStack />);
      expect(paths(container)).toHaveLength(9);
      expect(paths(container).some((p) => p.dataset.edge!.endsWith('>native') || p.dataset.edge === 'web>gl-js')).toBe(false);
    });
  });
});
