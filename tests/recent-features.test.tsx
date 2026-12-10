// @vitest-environment jsdom
// Features added in the November 2026 review: the community calendar, release tags for repos that
// release several projects, live maps that wait when the visitor saves data, the news feed, the
// proper news category names, the snap-page marker and the shared section header options.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { CommunityCalendar } from '@/components/community/CommunityCalendar';
import { latestStable, type Release } from '@/components/ui/RepoLine';
import { MapFrame } from '@/components/maps/MapFrame';
import { SectionHeader } from '@/components/ui';
import { SnapPage } from '@/components/site/SnapPage';
import { links } from '@/content/links';
import { LiveMap } from '@/components/maps/LiveMap';
import { created } from './fakes/maplibre';
import { categories, posts } from '@/content/site';
import { GET as feed } from '@/pages/news/index.xml';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rel = (tag_name: string, prerelease = false): Release => ({
  tag_name,
  prerelease,
  published_at: '',
  html_url: `https://x/${tag_name}`,
});

describe('latestStable: the product’s own newest stable release', () => {
  it('skips other projects’ tags, prereleases and suffixed tags, and compares versions numerically', () => {
    const list = [
      rel('python-cog-tiles-v0.1.4'),
      rel('martin-v2.0.0-beta.7'),
      rel('martin-v1.9.0'),
      rel('martin-v1.16.1'),
      rel('ios-v2026.11.2-globe'),
      rel('martin-v1.17.0', true),
    ];
    expect(latestStable(list, 'martin-v')?.tag_name).toBe('martin-v1.16.1');
    expect(latestStable([rel('v6.19.0'), rel('v6.18.0'), rel('v5.24.1')], 'v')?.tag_name).toBe('v6.19.0');
    expect(latestStable([rel('android-v13.5.4'), rel('android-v13.7.1'), rel('ios-v7.0.0')], 'android-v')?.tag_name).toBe(
      'android-v13.7.1',
    );
    expect(latestStable(null, 'v')).toBeUndefined();
    expect(latestStable([rel('rust-mlt-wasm-v0.2.4')], 'v')).toBeUndefined();
  });
});

describe('CommunityCalendar', () => {
  it('embeds the public calendar in the visitor’s time zone, agenda first, with Schedule, Week and Month views (the embed has no day view), and switches to the month', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'Europe/Berlin',
    } as Intl.ResolvedDateTimeFormatOptions);
    const { container, getByRole } = render(createElement(CommunityCalendar));
    const src = () => container.querySelector('iframe')!.getAttribute('src')!;
    expect(src()).toContain(encodeURIComponent(links.calendarId));
    expect(src()).toContain('ctz=Europe%2FBerlin');
    expect(src()).toContain('mode=AGENDA');
    const input = container.querySelector('.ml-zone input') as HTMLInputElement;
    expect(input.value).toBe('Europe / Berlin');
    // type to search; the list shows matching zones with their offsets
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'asia tokyo' } });
    const options = [...container.querySelectorAll('.ml-zone [role="option"]')];
    expect(options.map((o) => o.textContent)).toEqual([expect.stringMatching(/^Asia \/ Tokyo.*GMT\+9$/)]);
    expect(src()).toContain('ctz=Europe%2FBerlin');
    // arrows and Enter choose, like a click
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(src()).toContain('ctz=Asia%2FTokyo');
    expect(input.value).toBe('Asia / Tokyo');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'zzzz' } });
    expect(container.querySelector('.ml-zone__none')?.textContent).toMatch(/No time zone matches/);
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(container.querySelector('.ml-zone__list')).toBeNull();
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.mouseDown(container.querySelector('.ml-zone [role="option"][data-active="true"]')!);
    expect(src()).not.toContain('ctz=Asia%2FTokyo');
    expect(src()).toContain('showTz=1');
    expect([...container.querySelectorAll('.ml-ccal button')].map((b) => b.textContent)).toEqual(['Schedule', 'Week', 'Month']);
    expect(container.querySelector('iframe')!.getAttribute('loading')).toBe('lazy');
    fireEvent.click(getByRole('button', { name: 'Month' }));
    expect(src()).toContain('mode=MONTH');
    expect(getByRole('button', { name: 'Month' }).getAttribute('aria-pressed')).toBe('true');
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs.some((h) => h?.startsWith('https://calendar.google.com/calendar/r?cid='))).toBe(true);
    expect(hrefs.some((h) => h?.endsWith('/public/basic.ics'))).toBe(true);
    expect(
      hrefs.some((h) => h?.startsWith('https://outlook.office.com/calendar/0/addfromweb?url=https%3A%2F%2Fcalendar.google.com')),
    ).toBe(true);
  });

  it('keeps the calendar’s own zone when the browser reports none', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: '',
    } as Intl.ResolvedDateTimeFormatOptions);
    const { container } = render(createElement(CommunityCalendar));
    expect(container.querySelector('iframe')!.getAttribute('src')).toContain('ctz=Asia%2FKolkata');
  });
});

describe('MapFrame while the visitor saves data', () => {
  it('offers a button that loads the map, and a decorative backdrop stays empty', () => {
    const load = vi.fn();
    const { getByRole, unmount } = render(createElement(MapFrame, { status: 'held', label: 'A map', load }));
    fireEvent.click(getByRole('button', { name: 'Load the live map' }));
    expect(load).toHaveBeenCalledOnce();
    unmount();
    const { container } = render(createElement(MapFrame, { status: 'held', label: 'A map', load, decorative: true }));
    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('.ml-map-frame__fallback-inner')).toBeNull();
  });

  it('shows the loader while loading and the fallback when WebGL is missing', () => {
    const { container, rerender } = render(createElement(MapFrame, { status: 'loading', label: 'A map' }));
    expect(container.querySelector('.ml-map-frame__status[data-hidden="false"]')).toBeTruthy();
    rerender(createElement(MapFrame, { status: 'unsupported', label: 'A map' }));
    expect(container.textContent).toMatch(/needs WebGL 2/);
    rerender(createElement(MapFrame, { status: 'error', label: 'A map' }));
    expect(container.textContent).toMatch(/could not be loaded/);
  });
});

describe('live maps while the visitor saves data', () => {
  it('download nothing until asked, then load', async () => {
    created.length = 0;
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { saveData: true, addEventListener() {}, removeEventListener() {} },
    });
    const { findByRole } = render(createElement(LiveMap, { label: 'Test map', camera: { center: [0, 0], zoom: 2 } }));
    const button = await findByRole('button', { name: 'Load the live map' });
    expect(created.length).toBe(0);
    fireEvent.click(button);
    await vi.waitFor(() => expect(created.length).toBe(1));
    Object.defineProperty(navigator, 'connection', { configurable: true, value: undefined });
  });
});

describe('the news feed and its categories', () => {
  it('builds an RSS 2.0 feed of the latest 50 posts at the old address', async () => {
    const res = feed();
    expect(res.headers.get('content-type')).toMatch(/application\/rss\+xml/);
    const xml = await res.text();
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="utf-8"\?>/);
    expect(xml).toContain('<atom:link href="https://maplibre.org/news/index.xml" rel="self"');
    expect((xml.match(/<item>/g) ?? []).length).toBe(Math.min(50, posts.length));
    expect(xml).toContain(`<link>https://maplibre.org/about/news/${posts[0].slug}/</link>`);
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
  });

  it('shows proper category names, never slug-style ones', () => {
    const names = categories.map((c) => c.name);
    expect(names).not.toContain('Maplibre-native');
    expect(names).not.toContain('Steering-committee');
    expect(names.every((n) => !/^[A-Z][a-z]+-[a-z]/.test(n))).toBe(true);
    if (categories.some((c) => c.slug === 'steering-committee')) expect(names).toContain('Steering Committee');
  });
});

describe('layout helpers', () => {
  it('SnapPage marks the page for full-screen sections', () => {
    const { container } = render(createElement(SnapPage));
    expect(container.querySelector('[data-snap][hidden]')).toBeTruthy();
  });

  it('SectionHeader: the lead beside the heading, an action on the right, a header tag', () => {
    const { container } = render(
      createElement(SectionHeader, {
        as: 'header',
        beside: true,
        title: 'T',
        lead: 'L',
        eyebrow: 'E',
        action: createElement('a', { href: '#' }, 'All'),
      }),
    );
    const head = container.querySelector('header')!;
    expect(head.className).toMatch(/ml-section-head--beside/);
    expect(head.className).toMatch(/ml-section-head--split/);
    expect(head.querySelector('h2')?.textContent).toBe('T');
    expect(head.lastElementChild?.tagName).toBe('A');
    act(() => undefined);
  });
});
