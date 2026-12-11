// @vitest-environment jsdom
// The Board and Team person pages (/about/<slug>/ for people.board and people.team): each bio is
// a professional third-person bio of the same length, every sentence citing the public sources it
// rests on, set in the site's body face in two sizes (a larger lead), and the person's own
// Governing Board candidacy statement is linked right after Slack. Every person page with more
// than five posts pages its Writing list five at a time, and without JavaScript every post is
// still in the page.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import PersonPage from '@/views/about/[person]/Page';
import { people, personSlugs, posts, postsByAuthor } from '@/content/site';
import { LEADER_COPY } from '@/content/leadership';
import { AUTHOR, QUOTES } from './fixtures/leadership-quotes';
import GITHUB from './fixtures/github-profiles.json';
import CANDIDACIES from './fixtures/candidacy-statements.json';
import STATEMENTS from './fixtures/personal-statements.json';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

/** Equal length, in words. Exact: no tolerance. The bio body (paragraphs 1-2) and the vision (paragraph 3). */
const WORDS = 100;
const VISION = 40;
/**
 * No vision of her own in her sources: her profile is empty and the posts she wrote speak for the
 * organization, so her bio has no third paragraph.
 */
const NO_VISION = new Set(['ramya-ragupathy']);
/** A word: a run of non-space characters holding a letter or digit (so an emoji is not one). */
const words = (s: string) => s.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t));
/** Text of imported HTML, whitespace collapsed (quotes are matched against it). */
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/g, '’')
    .replace(/\s+/g, ' ');
const fold = (s: string) => s.toLowerCase().replace(/[’']/g, '’');

const raw = JSON.parse(readFileSync(path.resolve(__dirname, '../src/content/generated/people.json'), 'utf8')) as {
  profiles: Record<string, { html: string }>;
};
const newsBySlug = new Map(posts.map((p) => [p.slug, p]));
const leaders = [...people.board, ...people.team];
const leaderSlugs = leaders.map((p) => p.slug);

/**
 * Each person's own candidacy statement, read from the maplibre.org election results posts (the
 * latest post that links the person's name to a candidates-discussion comment).
 */
const STATEMENT =
  /<a [^>]*href="(https:\/\/github\.com\/maplibre\/maplibre\/discussions\/\d+#discussioncomment-\d+)"[^>]*>([^<]+)<\/a>/g;
const fromResults = (name: string) => {
  for (const post of posts.filter((p) => /board-election/.test(p.slug)))
    for (const m of post.html.matchAll(STATEMENT)) if (m[2].trim() === name) return m[1];
  return null;
};
const ELECTION: Record<string, string | null> = Object.fromEntries(leaders.map((p) => [p.slug, fromResults(p.name)]));
// The 2023 results post links no statements; Harel's 2023 self-nomination in the candidates
// discussion (posted as HarelM) is the newest statement of his
ELECTION['harel-mazor'] = 'https://github.com/maplibre/maplibre/discussions/299#discussioncomment-6461680';

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * The recorded text of a source, so its quotes can be checked: the person's maplibre.org profile, a
 * maplibre.org news post (its date counts as its text), the leadership page (names and titles),
 * their GitHub profile or a candidacy comment (the snapshots in tests/fixtures).
 */
function sourceText(slug: string, url: string): { text: string; authors?: string[] } | null {
  if (url === `https://maplibre.org/about/${slug}/`) return { text: plain(raw.profiles[slug].html) };
  if (url === 'https://maplibre.org/about/leadership/')
    return {
      text: leaders.map((p) => `${p.name} ${p.position || people.profiles[p.slug]?.position || ''}`).join(' | '),
    };
  const news = /^https:\/\/maplibre\.org\/news\/([^/]+)\/$/.exec(url);
  if (news) {
    const post = newsBySlug.get(news[1]);
    if (!post) return null;
    return {
      text: plain(`${post.title} published ${longDate(post.date)} ${post.html}`),
      authors: post.authors.map((a) => a.slug),
    };
  }
  const comment = /^https:\/\/github\.com\/maplibre\/maplibre\/discussions\/(\d+)#discussioncomment-(\d+)$/.exec(url);
  if (comment) {
    const text = (CANDIDACIES as Record<string, string>)[`${comment[1]}#${comment[2]}`];
    return text ? { text: text.replace(/\s+/g, ' ') } : null;
  }
  // A statement the person gave the site themselves, recorded with its date
  const statement = /^statement:([a-z-]+\/\d{4}-\d{2}-\d{2}[a-z]?)$/.exec(url);
  if (statement) {
    if (!statement[1].startsWith(`${slug}/`)) return null;
    const text = (STATEMENTS as Record<string, string>)[statement[1]];
    return text ? { text } : null;
  }
  const gh = /^https:\/\/github\.com\/([^/]+)$/.exec(url);
  if (gh) {
    const profile = (GITHUB as Record<string, Record<string, string | null>>)[gh[1]];
    return profile ? { text: Object.values(profile).filter(Boolean).join(' | ').replace(/\s+/g, ' ') } : null;
  }
  return null;
}

/**
 * Words a sentence may use without a source: the person's own name, sentence-starters and the
 * Disclosure label. Every other capitalised word and every number must be a word of a cited quote.
 */
const FREE = new Set([
  'he',
  'she',
  'his',
  'her',
  'the',
  'a',
  'an',
  'at',
  'in',
  'for',
  'when',
  'through',
  'after',
  'as',
  'disclosure',
  'maplibre',
]);
const tokens = (text: string) =>
  text
    .split(/[\s/|]+/)
    .map((t) =>
      fold(t)
        .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+]+$/gu, '')
        .replace(/’s$/, ''),
    )
    .filter(Boolean);
const checked = (sentence: string) =>
  sentence
    .split(/\s+/)
    .filter((t) => /^[^\p{L}\p{N}]*(\p{Lu}|\d)/u.test(t) || /\d/.test(t))
    .flatMap(tokens);

/** What is wrong with a person's bio against their recorded sources (empty: nothing). */
function provenance(slug: string) {
  const copy = LEADER_COPY[slug];
  const quotes = QUOTES[slug] ?? {};
  const own = new Set(tokens(leaders.find((p) => p.slug === slug)!.name));
  const problems: string[] = [];
  for (const [id, url] of Object.entries(copy.sources)) {
    const recorded = quotes[id] ?? [];
    if (!recorded.some((q) => q !== AUTHOR)) problems.push(`source ${id} has no recorded quote`);
    const src = sourceText(slug, url);
    if (!src) {
      problems.push(`source ${id} has no recorded text: ${url}`);
      continue;
    }
    for (const q of recorded) {
      if (q === AUTHOR) {
        if (!src.authors?.includes(slug)) problems.push(`not an author of ${id}`);
      } else if (!fold(src.text).includes(fold(q.replace(/\s+/g, ' ')))) problems.push(`quote not in ${id}: ${q}`);
    }
  }
  for (const id of Object.keys(quotes)) if (!copy.sources[id]) problems.push(`quotes for an unknown source ${id}`);
  for (const s of copy.bio.flat()) {
    if (!s.cite.length) problems.push(`cites nothing: ${s.text}`);
    for (const id of s.cite) if (!copy.sources[id]) problems.push(`cites unknown source ${id}: ${s.text}`);
    const support = new Set(s.cite.flatMap((id) => quotes[id] ?? []).flatMap(tokens));
    for (const t of checked(s.text))
      if (!FREE.has(t) && !own.has(t) && !support.has(t)) problems.push(`"${t}" is in no cited quote: ${s.text}`);
  }
  return problems;
}

/**
 * The checks above catch a name, number or source the record does not back; they cannot judge a
 * claim. The guarantee is review: each bio was checked claim by claim against its sources in an
 * adversarial review and is pinned here by hash, so any change fails until it is reviewed again
 * (the procedure is in the header of src/content/leadership.ts).
 */
const REVIEWED: Record<string, string> = {
  'devesh-kumar': '26831bfc9bfc1b86',
  'sargun-vohra': 'd70c68eb4c7068d0',
  'yuri-astrakhan': '2a75f496fc5c94e4',
  'minh-nguyen': '974341d5860b7703',
  'stefan-karschti': '51363ed8c3aea81b',
  'bart-louwers': 'b7830628193e5f45',
  'harel-mazor': '40b4593430a7c2dc',
  'ramya-ragupathy': '15f8797c04e4746a',
  'birk-skyum': 'e94120fd47c5c8cf',
};
/** Disclosures from the person's own statement that the bio must keep (in its third-person words). */
const DISCLOSURES: Record<string, string[]> = {
  // devesh-kumar: none; he removed his disclosure from this bio himself (2026-12-11)
  'sargun-vohra': ['Headway, is not involved in his MapLibre work', 'never been paid', 'StreetComplete grant'],
  'yuri-astrakhan': [
    'volunteer project',
    'no compensation beyond conference travel reimbursements',
    'advocated MapLibre adoption at his employer',
  ],
  'minh-nguyen': ['voluntary', 'outside his Foundation contract', 'heavily diluted Mapbox options', 'recuse himself'],
  'stefan-karschti': [
    'self-employed and contracting for Grab',
    'volunteer-based except for Amazon- and Grab-sponsored contributions',
  ],
};

const page = (slug: string) => {
  const div = document.createElement('div');
  div.innerHTML = renderToStaticMarkup(<PersonPage params={{ person: slug }} />);
  return div;
};
/** Every rule's selector (with any enclosing @media or @supports) and declarations, nesting flattened. */
function cssRules(css: string) {
  const out: { selector: string; body: string }[] = [];
  const stack: string[] = [];
  let buf = '';
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') {
      stack.push(buf.trim());
      buf = '';
    } else if (ch === '}') {
      const selector = stack.pop() ?? '';
      if (!selector.startsWith('@') && buf.trim()) out.push({ selector: [...stack, selector].join(' '), body: buf });
      buf = '';
    } else buf += ch;
  }
  return out;
}
const bioHash = (slug: string) => createHash('sha256').update(JSON.stringify(LEADER_COPY[slug].bio)).digest('hex').slice(0, 16);

describe('leadership bios', () => {
  it('covers exactly the Board and Team', () => {
    expect(new Set(leaderSlugs)).toEqual(new Set(Object.keys(LEADER_COPY)));
    expect(ELECTION['bart-louwers']).toBeNull();
    expect(ELECTION['ramya-ragupathy']).toBeNull();
    expect(Object.values(ELECTION).filter(Boolean)).toHaveLength(7);
  });

  it.each(leaderSlugs)(`%s: bio is ${WORDS} words of plain text, lead first, then a ${VISION}-word vision`, (slug) => {
    const el = page(slug).querySelector('.ml-bio-writeup');
    expect(el).not.toBeNull();
    const paras = [...el!.querySelectorAll(':scope > p')];
    const count = (p: Element) => words(p.textContent ?? '').length;
    expect(paras.length).toBe(NO_VISION.has(slug) ? 2 : 3); // a lead, the rest, the vision
    expect(count(paras[0]) + count(paras[1])).toBe(WORDS);
    if (!NO_VISION.has(slug)) expect(count(paras[2])).toBe(VISION);
    for (const p of paras) expect(p.children.length).toBe(0); // text, no markup
  });

  it.each(leaderSlugs)('%s: bio is in the third person', (slug) => {
    const text = LEADER_COPY[slug].bio
      .flat()
      .map((s) => s.text)
      .join(' ');
    expect(text).not.toMatch(/(^|[^\p{L}’'])(i|i’m|i’ve|i’d|i’ll|me|my|mine|we|us|our|ours)(?=$|[^\p{L}’'])/iu);
  });

  it.each(leaderSlugs)('%s: every sentence traces to a recorded source', (slug) => {
    expect(provenance(slug)).toEqual([]);
  });

  it('rejects an author claim for a post the person did not write', () => {
    const saved = QUOTES['ramya-ragupathy']['team-2024'];
    try {
      QUOTES['ramya-ragupathy']['team-2024'] = [AUTHOR, ...saved];
      expect(provenance('ramya-ragupathy')).toContain('not an author of team-2024');
    } finally {
      QUOTES['ramya-ragupathy']['team-2024'] = saved;
    }
  });

  it('catches a name or number no cited source backs', () => {
    const copy = LEADER_COPY['bart-louwers'];
    const saved = copy.bio;
    try {
      copy.bio = [[{ text: 'He has maintained MapLibre Native since 2019 for Google.', cite: ['announcement'] }], []];
      expect(provenance('bart-louwers').join('\n')).toMatch(/"2019"[\s\S]*"google"/);
      // A partial word is not a match: "202" is not "2023"
      copy.bio = [[{ text: 'He joined in 202.', cite: ['announcement'] }], []];
      expect(provenance('bart-louwers').join('\n')).toMatch(/"202"/);
      copy.bio = [[{ text: 'He is based in Germany.', cite: [] }], []];
      expect(provenance('bart-louwers')).not.toEqual([]);
    } finally {
      copy.bio = saved;
    }
  });

  it('pins the statements people gave the site themselves', () => {
    // A new or changed statement fails here until it is reviewed and re-pinned
    const file = readFileSync(path.resolve(__dirname, 'fixtures/personal-statements.json'));
    expect(createHash('sha256').update(file).digest('hex').slice(0, 16)).toBe('cafbf3425814a0a8');
  });

  it.each(leaderSlugs)('%s: bio is the reviewed text', (slug) => {
    expect(bioHash(slug)).toBe(REVIEWED[slug]);
  });

  it.each(leaderSlugs)('%s: bio keeps the disclosures of their own statement', (slug) => {
    const text = LEADER_COPY[slug].bio
      .flat()
      .map((s) => s.text)
      .join(' ');
    for (const d of DISCLOSURES[slug] ?? []) expect(text).toContain(d);
  });

  it.each(leaderSlugs)('%s: bio was checked against the current imported profile', (slug) => {
    // A re-import that changes the person's maplibre.org text fails here until the bio is re-checked
    const hash = createHash('sha256').update(raw.profiles[slug].html).digest('hex').slice(0, 12);
    expect(LEADER_COPY[slug].source).toBe(hash);
  });

  it.each(leaderSlugs)('%s: election post sits right after Slack', (slug) => {
    const items = [...page(slug).querySelectorAll('.ml-bio-hero__links li')];
    const labels = items.map((li) => li.textContent?.trim());
    const election = items.findIndex((li) => li.textContent?.trim() === 'Election post');
    const expected = ELECTION[slug];
    if (!expected) {
      expect(election).toBe(-1);
      return;
    }
    expect(labels[election - 1]).toBe('Slack');
    const a = items[election].querySelector('a')!;
    expect(a.getAttribute('href')).toBe(expected);
    expect(a.getAttribute('rel')).toContain('noopener');
  });

  it('leaves other contributor profiles as imported', () => {
    for (const slug of personSlugs.filter((s) => !leaderSlugs.includes(s))) {
      const div = page(slug);
      expect(div.querySelector('.ml-bio-writeup')).toBeNull();
      expect(div.textContent).not.toContain('Election post');
      const html = people.profiles[slug].html;
      if (html.trim() && !html.includes('<h2>Articles</h2>')) expect(div.querySelector('.ml-prose-content--bio')).not.toBeNull();
    }
  });

  it('sets the bio in the body face, upright, in two sizes', () => {
    const dir = path.resolve(__dirname, '../src/styles');
    const all = readdirSync(dir)
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(path.join(dir, f), 'utf8'))
      .join('\n');
    // No face, style or font shorthand of its own anywhere: it inherits the body face (Inter),
    // upright (Inter ships no italic here)
    for (const { selector, body } of cssRules(all))
      if (/ml-bio-(writeup|body)/.test(selector)) expect(body, selector).not.toMatch(/(^|[;\s])font(-family|-style)?\s*:/);
    expect(all).not.toMatch(/--ml-font-writeup/);
    // Two sizes: the lead at h3, the rest at the body size, and h3 is larger than the body size at
    // every width (its smallest size is above the body size)
    const content = readFileSync(path.join(dir, 'content.css'), 'utf8');
    const rule = (sel: string) =>
      content.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\>]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    expect(rule('.ml-bio-writeup')).toMatch(/font-size:\s*var\(--ml-text-body\)/);
    expect(rule('.ml-bio-writeup > p:first-child')).toMatch(/font-size:\s*var\(--ml-text-h3\)/);
    const tokens = readFileSync(path.join(dir, 'tokens.css'), 'utf8');
    const rem = (name: string) => {
      const v = tokens.match(new RegExp(`--ml-text-${name}:\\s*([^;]+);`))![1];
      return Number((/clamp\(\s*([\d.]+)rem/.exec(v) ?? /^([\d.]+)rem/.exec(v.trim()))![1]);
    };
    expect(rem('h3')).toBeGreaterThan(rem('body'));
  });
});

describe('writing pagination', () => {
  const many = personSlugs.filter((s) => postsByAuthor(s).length > 5);
  const few = personSlugs.filter((s) => postsByAuthor(s).length > 0 && postsByAuthor(s).length <= 5);
  const rowsOf = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.ml-writing .ml-writing-list > li')];
  const visibleRows = (root: HTMLElement) => rowsOf(root).filter((li) => !li.hidden);

  it('has people on both sides of the threshold', () => {
    expect(many.length).toBeGreaterThan(0);
    expect(few.length).toBeGreaterThan(0);
  });

  it.each([...many, ...few])('%s: static HTML carries every post and no pager', (slug) => {
    const div = page(slug);
    expect(rowsOf(div).length).toBe(postsByAuthor(slug).length);
    expect(div.querySelectorAll('.ml-writing li[hidden]').length).toBe(0);
    expect(div.querySelector('.ml-pager, .ml-more-rows')).toBeNull();
  });

  it.each(many)('%s: five per page with a labelled pager', async (slug) => {
    const total = postsByAuthor(slug).length;
    const pages = Math.ceil(total / 5);
    const { container } = render(<PersonPage params={{ person: slug }} />);
    await act(async () => {});
    const nav = container.querySelector<HTMLElement>('.ml-writing nav.ml-pager')!;
    expect(nav).not.toBeNull();
    expect(nav.getAttribute('aria-label')).toBe(`Pages of writing by ${people.profiles[slug].name}`);
    expect(visibleRows(container).length).toBe(5);
    const status = nav.querySelector('[role="status"]')!;
    expect(status.textContent).toBe(''); // nothing announced until the visitor pages
    const nums = [...nav.querySelectorAll<HTMLButtonElement>('button[data-page]')];
    expect(nums.length).toBe(pages);
    expect(nums[0].getAttribute('aria-current')).toBe('page');
    const prev = nav.querySelector<HTMLButtonElement>('button[data-dir="prev"]')!;
    const next = nav.querySelector<HTMLButtonElement>('button[data-dir="next"]')!;
    expect(prev.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(prev);
    expect(nums[0].getAttribute('aria-current')).toBe('page');
    fireEvent.click(next);
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe('2');
    expect(window.location.hash).toBe('#writing-page-2');
    const second = visibleRows(container);
    expect(second.length).toBe(Math.min(5, total - 5));
    expect(second[0].textContent).toContain(postsByAuthor(slug)[5].title);
    fireEvent.click(nums[pages - 1]);
    expect(visibleRows(container).length).toBe(total - (pages - 1) * 5);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(status.textContent).toBe(`Page ${pages} of ${pages}`);
    fireEvent.click(nums[0]);
    expect(window.location.hash).toBe('');
  });

  it('returns to the page in the URL (Back from a post, reload)', async () => {
    const slug = many[0];
    window.history.replaceState(null, '', '/#writing-page-2');
    const { container } = render(<PersonPage params={{ person: slug }} />);
    await act(async () => {});
    expect(container.querySelector('.ml-pager [aria-current="page"]')?.textContent).toBe('2');
    expect(visibleRows(container)[0].textContent).toContain(postsByAuthor(slug)[5].title);
  });

  it('follows an edited or linked #writing-page-N and normalises one out of range', async () => {
    const slug = many[0];
    const pages = Math.ceil(postsByAuthor(slug).length / 5);
    window.history.replaceState(null, '', '/#writing-page-99');
    const { container } = render(<PersonPage params={{ person: slug }} />);
    await act(async () => {});
    expect(container.querySelector('.ml-pager [aria-current="page"]')?.textContent).toBe(String(pages));
    expect(window.location.hash).toBe(`#writing-page-${pages}`);
    await act(async () => {
      window.history.replaceState(null, '', '/#writing-page-3');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(container.querySelector('.ml-pager [aria-current="page"]')?.textContent).toBe('3');
  });

  it.each(few)('%s: five or fewer posts, no pager', async (slug) => {
    const { container } = render(<PersonPage params={{ person: slug }} />);
    await act(async () => {});
    expect(container.querySelector('.ml-pager')).toBeNull();
    expect(visibleRows(container).length).toBe(postsByAuthor(slug).length);
  });
});
