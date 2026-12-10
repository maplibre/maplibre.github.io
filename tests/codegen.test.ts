import { describe, expect, it } from 'vitest';
import { TARGETS, generate, notGenerated, omitted, type Target } from '@/components/studio/codegen';
import { base, everything } from './helpers/studio';

const targets = TARGETS.map((t) => t.id);
const statik = () => ({ ...everything(), interactive: false });

/** Rough structural sanity: delimiters balance (string/comment content can skew this, so only on defaults). */
const balanced = (code: string, open: string, close: string) => code.split(open).length === code.split(close).length;

describe('generate()', () => {
  it.each(targets)('%s: deterministic and artifact-free', (t) => {
    const a = generate(t, base());
    expect(a).toBe(generate(t, base()));
    for (const bad of ['undefined', 'NaN', '[object Object]', 'null,']) expect(a).not.toContain(bad);
    expect(a.endsWith('\n')).toBe(true);
  });

  it.each(targets)('%s: braces and parens balance on the default config', (t) => {
    const code = generate(t, base());
    expect(balanced(code, '{', '}')).toBe(true);
    expect(balanced(code, '(', ')')).toBe(true);
  });

  it('html/react include the chosen style, centre and zoom', () => {
    const c = everything();
    for (const t of ['html', 'react'] as Target[]) {
      const code = generate(t, c);
      expect(code).toContain(c.style);
      expect(code).toContain('center: [11.39, 47.27]');
      expect(code).toContain('zoom: 0.5'); // flyIn starts zoomed out…
      expect(code).toContain('map.flyTo({ center: [11.39, 47.27], zoom: 11.5'); // …then flies to the start point
    }
  });

  it('web: a static map sets interactive: false instead of per-gesture flags', () => {
    const code = generate('html', statik());
    expect(code).toContain('interactive: false');
    expect(code).not.toContain('dragPan: false');
  });

  it('web: popup text is HTML-escaped and quotes are JS-escaped', () => {
    const code = generate('html', everything());
    expect(code).toContain("It\\'s &lt;MapLibre&gt;");
    expect(code).toContain('Alps &amp; &quot;terrain&quot;');
    expect(code).not.toContain('<MapLibre>');
  });

  it('android: every numeric literal passed to Kotlin Double parameters has a decimal point', () => {
    for (const c of [base(), everything(), statik()]) {
      const code = generate('android', c);
      for (const m of code.matchAll(/(?:LatLng|\.zoom|\.tilt|\.bearing|ZoomPreference)\(([^)]*)\)/g)) {
        for (const arg of m[1].split(',')) {
          const v = arg.trim();
          if (/^-?\d+$/.test(v)) throw new Error(`bare Int "${v}" in: ${m[0]}`);
        }
      }
    }
  });

  it('ios: scale unit is always explicit (iOS otherwise follows the device locale)', () => {
    const metric = everything();
    metric.scale.unit = 'metric';
    expect(generate('ios', metric)).toContain('scaleBarUsesMetricSystem = true');
    expect(generate('ios', everything())).toContain('scaleBarUsesMetricSystem = false');
  });

  it('native targets: follow-user is generated when chosen', () => {
    const c = everything();
    expect(generate('ios', c)).toContain('.follow');
    expect(generate('android', c)).toContain('CameraMode.TRACKING');
    expect(generate('react-native', c)).toContain('trackUserLocation="default"');
    expect(generate('flutter', c)).toContain('MyLocationTrackingMode.tracking');
  });

  it('bounds are emitted on every target, in each SDK order', () => {
    const c = everything();
    expect(generate('html', c)).toContain('maxBounds: [[5, 44], [17, 50]]');
    expect(generate('react-native', c)).toContain('maxBounds={[5, 44, 17, 50]}');
    expect(generate('ios', c)).toContain('latitude: 44, longitude: 5');
    expect(generate('android', c)).toContain('LatLngBounds.from(50.0, 17.0, 44.0, 5.0)');
    expect(generate('flutter', c)).toContain('southwest: LatLng(44, 5)');
  });

  it('data layer: all six targets include the cities source and the layer kind', () => {
    for (const kind of ['circle', 'heatmap'] as const) {
      const c = everything();
      c.data.kind = kind;
      for (const t of targets) {
        const code = generate(t, c).toLowerCase();
        expect(code, `${t}/${kind}`).toContain('cities');
        expect(code, `${t}/${kind}`).toContain(kind);
      }
    }
  });

  it('defaults stay out of the code (no noise)', () => {
    const code = generate('html', base());
    for (const absent of ['minZoom', 'maxBounds', 'setTerrain', 'Marker', 'flyTo', 'console.log'])
      expect(code).not.toContain(absent);
  });
});

describe('omitted() / notGenerated()', () => {
  it('web targets never report gaps', () => {
    for (const t of ['html', 'react'] as Target[]) {
      expect(omitted(t, everything())).toEqual([]);
      expect(notGenerated(t, everything())).toEqual([]);
    }
  });

  it('web-only features are reported for native targets', () => {
    const miss = omitted('ios', everything()).join(' · ');
    for (const gap of ['Fullscreen', 'Globe', 'Terrain', 'Cooperative gestures', 'URL hash']) expect(miss).toContain(gap);
  });

  it('with defaults, native gaps are exactly the web-only defaults (zoom buttons, globe, atmosphere)', () => {
    expect(omitted('ios', base())).toEqual(['Zoom buttons', 'Globe', 'Atmosphere']);
  });

  it('a config with no web-only options reports no gaps anywhere', () => {
    const c = base();
    c.globe = false;
    c.sky = false;
    c.nav.showZoom = false;
    for (const t of targets) expect(omitted(t, c)).toEqual([]);
  });

  it('fly-in and click logging are "not generated", not "not available"', () => {
    const c = everything();
    expect(omitted('android', c).join()).not.toMatch(/Fly-in|Click/);
    expect(notGenerated('android', c)).toEqual(['Fly-in animation', 'Click logging']);
  });
});
