/**
 * Hand-maintained profile copy for the Governing Board and Team (people.board and people.team).
 * scripts/import-content.py regenerates generated/people.json from maplibre.org and must not
 * overwrite this, so the curated bios and election links live here instead.
 *
 * Bios: a professional third-person bio per person, every one BIO_WORDS words long (a word: a run
 * of non-space characters holding a letter or digit). Every sentence cites the public sources it
 * rests on (keys of `sources`): the person's maplibre.org profile, the leadership page, their
 * Governing Board candidacy statement, their GitHub profile, maplibre.org posts, and a statement
 * the person gave the site themselves (`statement:<slug>/<date>`). Nothing goes in that no cited
 * source says; a disclosure the person made in their own statement stays in, unless the person
 * asks the site to remove it (Devesh Kumar did, 2026-12-11: his statement c). A third paragraph,
 * when present, is the person's own vision for MapLibre, VISION_WORDS long.
 * LinkedIn is not a source: it cannot be read without signing in.
 *
 * To change a bio: check every claim against its cited sources, record the supporting quote in
 * tests/fixtures/leadership-quotes.ts, keep BIO_WORDS, then re-pin its hash in REVIEWED in
 * tests/leadership-profiles.test.tsx. The tests check length, citations, quotes against the
 * recorded sources, that the names and numbers in each sentence are in its quotes, and the
 * disclosures; the check of the claims themselves is the review.
 *
 * Election posts: the person's own Governing Board candidacy statement, linked from the election
 * results post on maplibre.org that names them (or, where it names no statements, the candidacy
 * discussion comment the person wrote themselves).
 */
export interface Sentence {
  text: string;
  /** Keys of the person's `sources` that support this sentence. */
  cite: string[];
}

export interface LeaderCopy {
  /**
   * First 12 hex digits of the sha256 of the person's imported profile HTML (generated/people.json)
   * this copy was checked against. When a re-import changes that text, the test fails until the
   * bio is checked against the new text and this is updated.
   */
  source: string;
  /**
   * Paragraphs of sentences, rendered as plain text. The first is the lead, set larger; the first
   * two are the BIO_WORDS body; a third, when present, is the person's own vision for MapLibre
   * (VISION_WORDS).
   */
  bio: Sentence[][];
  /** Where each cited source lives. */
  sources: Record<string, string>;
  /** The person's latest candidacy statement for the Governing Board. */
  electionPost?: { href: string };
}

export const BIO_WORDS = 100;
export const VISION_WORDS = 40;

/** A bio's paragraphs as text. */
export const bioParagraphs = (copy: LeaderCopy) => copy.bio.map((p) => p.map((s) => s.text).join(' '));

const s = (text: string, ...cite: string[]): Sentence => ({ text, cite });
const ORG = 'https://maplibre.org';
const GH = 'https://github.com';
const discussion = (n: number, comment: number) => `${GH}/maplibre/maplibre/discussions/${n}#discussioncomment-${comment}`;
/** A comment in a "Governing Board Candidates <year>" discussion: #299 2023, #375 2024, #445 2025, #507 2026. */
const candidacy = (n: number, comment: number) => ({ href: discussion(n, comment) });
const LEADERSHIP = `${ORG}/about/leadership/`;
const RESULTS = {
  'results-2022': `${ORG}/news/2022-09-02-election/`,
  'results-2023': `${ORG}/news/2023-08-30-results-governing-board-election/`,
  'results-2024': `${ORG}/news/2024-08-30-governing-board-election-2024/`,
  'results-2025': `${ORG}/news/2025-09-22-board-elections-2025/`,
  'results-2026': `${ORG}/news/2026-09-10-board-elections-2026/`,
};

export const LEADER_COPY: Record<string, LeaderCopy> = {
  'devesh-kumar': {
    source: 'fb59e127b0ec',
    bio: [
      [
        s('Devesh Kumar is a member of the MapLibre Governing Board, elected in 2026.', 'results-2026'),
        s(
          'He is Head of Engineering for AWS Geospatial at AWS, where he leads the teams behind Geospatial AI and Amazon Location Service.',
          'statement',
        ),
        s('He also owns Amazon’s contributions to MapLibre.', 'statement', 'profile', 'candidacy'),
      ],
      [
        s(
          'Through Amazon’s sponsorship he put engineers on MapLibre’s code, from Metal rendering for iOS and Vulkan for Android to MapLibre Tile format generation and ingestion, along with the unglamorous fixes that keep the project stable for newcomers.',
          'profile',
          'candidacy',
        ),
        s(
          'He reports growing Amazon’s MapLibre fund to USD 500K and putting engineers on the problems the MapLibre community voted most important.',
          'profile',
          'candidacy',
        ),
      ],
      [
        s('Devesh believes MapLibre can become the renderer the world reaches for first.', 'profile', 'candidacy'),
        s(
          'He wants the Plugin API to extend Native without forking, graphics modernization and WebGPU to strengthen both SDKs, and the MapLibre Tile format to set a new standard.',
          'profile',
          'candidacy',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/devesh-kumar/`,
      candidacy: discussion(507, 17915909),
      'results-2026': RESULTS['results-2026'],
      // His own corrections to this page, 2026-12-11 (tests/fixtures/personal-statements.json): a, his
      // first role wording; b, the role sentences used here; c, removing his disclosure
      statement: 'statement:devesh-kumar/2026-12-11b',
    },
    electionPost: candidacy(507, 17915909),
  },
  'sargun-vohra': {
    source: '4f97a193c68c',
    bio: [
      [
        s('Sargun Vohra is a member of the MapLibre Governing Board, elected in 2026.', 'results-2026'),
        s(
          'He maintains MapLibre Compose, interactive vector maps for Compose Multiplatform, and co-maintains Spatial-K.',
          'github',
          'profile',
        ),
      ],
      [
        s('His MapLibre work began in 2024 with MapLibre Compose, which joined the organization in 2025.', 'profile'),
        s(
          'He built MapLibre Native FFI, an experimental C API and language bindings, and has been porting the native core to OpenHarmony and HarmonyOS.',
          'profile',
        ),
        s(
          'Disclosure: his employer, Headway, is not involved in his MapLibre work, done in his spare time; he has never been paid for it, though a small portion of a StreetComplete grant funds some of his work.',
          'profile',
          'candidacy',
        ),
      ],
      [
        s(
          'Sargun wants to broaden MapLibre’s reach to every device with a GPU, to build a shared foundation that makes MapLibre the easiest and best map to integrate into any app, and to establish a presence on a community-run software forge.',
          'profile',
          'candidacy',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/sargun-vohra/`,
      candidacy: discussion(507, 17984233),
      github: `${GH}/sargunv`,
      'results-2026': RESULTS['results-2026'],
    },
    electionPost: candidacy(507, 17984233),
  },
  'yuri-astrakhan': {
    source: '2fca8111495e',
    bio: [
      [
        s(
          'Yuri Astrakhan co-founded MapLibre and has been elected to its Governing Board every year since 2022.',
          'profile',
          'results-2022',
          'results-2023',
          'results-2024',
          'results-2025',
          'results-2026',
        ),
        s('He is a principal engineer at Rivian and Volkswagen Group Technologies (RivianVW-Tech).', 'github', 'candidacy'),
      ],
      [
        s(
          'After the license change he proposed that the community regroup under the MapLibre name, and he set up OpenCollective and its finances.',
          'profile',
          'candidacy',
        ),
        s(
          'He grew Martin into what he calls the fastest tile server in the world, leads the MapLibre Tile (MLT) format effort, and built MapLibre Native’s Rust integration.',
          'profile',
          'candidacy',
        ),
        s(
          'Disclosure: MapLibre is a volunteer project for him, with no compensation beyond conference travel reimbursements, and he advocated MapLibre adoption at his employer.',
          'profile',
          'candidacy',
        ),
      ],
      [
        s(
          'Yuri’s 2024 candidacy said MapLibre should offer a complete mapping stack, “from bits to pixels”, from making tiles to serving and visualizing them.',
          'candidacy-2024',
          'results-2024',
        ),
        s(
          'He named three goals: grow the developer community, maintain and improve existing code, and research next-generation technology.',
          'candidacy-2024',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/yuri-astrakhan/`,
      'candidacy-2024': discussion(375, 10119547),
      candidacy: discussion(507, 17677957),
      github: `${GH}/nyurik`,
      ...RESULTS,
    },
    electionPost: candidacy(507, 17677957),
  },
  'minh-nguyen': {
    source: 'c83599a3d9f9',
    bio: [
      [
        s(
          'Minh Nguyễn is a self-employed developer from San José and a MapLibre Governing Board member, elected in 2026.',
          'profile',
          'results-2026',
        ),
        s(
          'He has contributed to OpenStreetMap since 2008 and served on the OpenStreetMap U.S. board from 2019 to 2023, mostly as president.',
          'profile',
        ),
      ],
      [
        s(
          'He co-leads OpenHistoricalMap and facilitates OpenStreetMap core software development under an OpenStreetMap Foundation contract; from 2015 to 2023 he was tech lead for Mapbox’s iOS SDK teams.',
          'profile',
        ),
        s(
          'Disclosure: his MapLibre work is voluntary and outside his Foundation contract; he holds a small number of heavily diluted Mapbox options and will recuse himself from decisions that pose a potential conflict of interest.',
          'profile',
          'candidacy',
        ),
      ],
      [
        s('Minh wants to deepen MapLibre’s ties to users and sustain its impact.', 'profile'),
        s(
          'He would support a hard look at shifting resources from underused functionality to active development, and would support improving developer experience, which he believes will set MapLibre apart.',
          'profile',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/minh-nguyen/`,
      candidacy: discussion(507, 18023397),
      'results-2026': RESULTS['results-2026'],
    },
    electionPost: candidacy(507, 18023397),
  },
  'stefan-karschti': {
    source: 'd586200b623b',
    bio: [
      [
        s(
          'Stefan Karschti is a geospatial software architect and graphics engineer in Romania, and a member of the MapLibre Governing Board, elected in 2026.',
          'github',
          'results-2026',
        ),
        s('He has worked in mapping for over a decade.', 'profile', 'candidacy'),
      ],
      [
        s(
          'At Skobbler he co-architected core native components, the rendering engine and a vector tile format; after Telenav acquired Skobbler he brought OSM-based maps to in-car navigation systems.',
          'profile',
          'candidacy',
        ),
        s(
          'In MapLibre Native he worked on the renderer rearchitecture and Metal backend with the Amazon-sponsored team, and on font fallback support.',
          'profile',
          'candidacy',
        ),
        s(
          'Disclosure: Stefan is self-employed and contracting for Grab; his MapLibre work has been volunteer-based except for Amazon- and Grab-sponsored contributions.',
          'profile',
          'candidacy',
        ),
      ],
      [
        s(
          'Stefan wants a minimal MapLibre Native core whose layer types, style parser and tile loaders become dynamically loadable plugins through the Plugin API, GL JS to Native feature parity, better performance on lower-end phones, and wider automotive and offline adoption.',
          'profile',
          'candidacy',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/stefan-karschti/`,
      candidacy: discussion(507, 18012804),
      github: `${GH}/stefankarschti`,
      'results-2026': RESULTS['results-2026'],
    },
    electionPost: candidacy(507, 18012804),
  },
  'bart-louwers': {
    source: '11780ebb17b0',
    bio: [
      [
        s('Bart Louwers is MapLibre’s Native maintainer, based in Germany.', 'leadership', 'github'),
        s('He took up the Maintainer Native role in January 2023 as the organization’s first paid maintainer.', 'announcement'),
      ],
      [
        s(
          'The role centers on keeping the MapLibre Native repository in good shape, making sure contributors get timely answers to issues and pull requests, and making the codebase easier for newcomers.',
          'announcement',
        ),
        s(
          'He has described the work as challenging yet rewarding, and sees a lot of potential to make the project more mature and easier to contribute to.',
          'profile',
        ),
        s(
          'He is also passionate about democratizing urban design and urban mobility, and invites feedback and new contributors on Slack.',
          'profile',
        ),
      ],
      [
        s(
          'Bart credits the community with showing people can not only sustain highly customizable vector maps but continue to innovate them.',
          'profile',
        ),
        s(
          'He looks forward to the redesign of some of MapLibre Native’s internals and to deepening his knowledge of the codebase.',
          'profile',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/bart-louwers/`,
      leadership: LEADERSHIP,
      announcement: `${ORG}/news/2023-01-03-announcement-bart/`,
      github: `${GH}/louwers`,
    },
  },
  'harel-mazor': {
    source: 'b8a3979b02f0',
    bio: [
      [
        s('Harel Mazor is a maintainer of MapLibre GL JS.', 'leadership'),
        s(
          'When contracted for the Maintainer Web role in January 2023, he was the library’s long-time lead maintainer.',
          'announcement',
        ),
      ],
      [
        s(
          'His first contribution was the addProtocol() function in 2021; he later migrated GL JS to TypeScript and helped with 3D terrain and globe work.',
          'announcement',
          'profile',
        ),
        s(
          'He co-founded Mapeak and Israel Hiking Map, an outdoor navigation app built on MapLibre GL JS.',
          'github',
          'profile',
          'leadership',
        ),
        s(
          'He served on the Governing Board from 2022 to 2024; it was agreed early on that he would abstain from the Maintainer Web hiring, and he approved the final budget for the team roles.',
          'results-2022',
          'results-2024',
          'announcement',
        ),
      ],
      [
        s('Harel believes MapLibre has a true chance for greatness.', 'profile'),
        s(
          'He has said his main focus would be moving the project to new technologies and markets, harnessing the community by constantly updating the technology stack and encouraging contributions to the codebase.',
          'profile',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/harel-mazor/`,
      leadership: LEADERSHIP,
      announcement: `${ORG}/news/2023-01-16-announcement-harel/`,
      github: `${GH}/HarelM`,
      'results-2022': RESULTS['results-2022'],
      'results-2024': RESULTS['results-2024'],
    },
    // The 2023 results post links no statements: this is the self-nomination Harel posted (as
    // HarelM) in the 2023 candidates discussion, "my name is Harel Mazor and I would like to
    // nominate myself for the governing board of MapLibre"
    electionPost: candidacy(299, 6461680),
  },
  'ramya-ragupathy': {
    source: 'e3b0c44298fc',
    bio: [
      [
        s(
          'Ramya Ragupathy is MapLibre’s Head of Product & Operations, a role she took up in October 2024, when she also took over Oliver Wipfli’s responsibilities.',
          'leadership',
          'team-2024',
          'farewell-oliver',
        ),
      ],
      [
        s(
          'Her role was defined as coordinating work with maintainers, the community and contributors, and managing internal processes such as meeting coordination, financial oversight and hiring, with a focus on aligning roadmaps and gathering community feedback.',
          'team-2024',
        ),
        s(
          'She has co-authored nearly every monthly newsletter since September 2024 and announced sponsors such as MapTiler, CalTopo and YellowMap.',
          'newsletter-first',
          'newsletter-latest',
          'sponsor-maptiler',
          'sponsor-caltopo',
          'sponsor-yellowmap',
        ),
        s(
          'She also announced the results of the 2026 Governing Board election and co-wrote the announcement of MapLibre Tile, a vector tile format.',
          'results-2026',
          'mlt-release',
        ),
      ],
    ],
    sources: {
      leadership: LEADERSHIP,
      'team-2024': `${ORG}/news/2024-10-04-new-team-members/`,
      'farewell-oliver': `${ORG}/news/2024-10-11-farewell-oliver/`,
      'newsletter-first': `${ORG}/news/2024-09-30-maplibre-newsletter-september-2024/`,
      'newsletter-latest': `${ORG}/news/2026-10-01-maplibre-newsletter-september-2026/`,
      'sponsor-maptiler': `${ORG}/news/2025-03-31-maptiler-announcement/`,
      'sponsor-caltopo': `${ORG}/news/2026-02-16-caltopo-announcement/`,
      'sponsor-yellowmap': `${ORG}/news/2026-05-15-yellowmap-announcement/`,
      'results-2026': RESULTS['results-2026'],
      'mlt-release': `${ORG}/news/2026-01-23-mlt-release/`,
    },
  },
  'birk-skyum': {
    source: '00e00e8f546d',
    bio: [
      [
        s(
          'Birk Skyum is a co-founder of MapLibre and a graphics engineer on its team, based in Zürich.',
          'github',
          'profile',
          'leadership',
        ),
        s(
          'He served on the Governing Board from its first election in 2022 until 2026.',
          'results-2022',
          'results-2023',
          'results-2024',
          'results-2025',
          'results-2026',
        ),
      ],
      [
        s(
          'For globe support he added projection expression syntax to the style specification for adaptive projection transitions and enabled terrain in globe mode in MapLibre GL JS, and he moved GL JS tests from Jest to Vitest.',
          'profile',
          'candidacy',
        ),
        s(
          'He started the Make with MapLibre showcase and led the migration to MapLibre GL JS as the default for plotly.js v3.',
          'profile',
          'candidacy',
        ),
        s('He also maintains TanStack Start and Router and is a SolidJS maintainer.', 'github'),
      ],
      [
        s(
          'Birk’s goal is to make MapLibre the highest-quality, most widely adopted map rendering stack in the world.',
          'candidacy',
        ),
        s(
          'He wants GL JS moved to luma.gl for WebGL2 and WebGPU, Native to strengthen Vulkan and Metal, and MapLibre Tile adopted in practice.',
          'candidacy',
        ),
      ],
    ],
    sources: {
      profile: `${ORG}/about/birk-skyum/`,
      leadership: LEADERSHIP,
      candidacy: discussion(445, 13754385),
      github: `${GH}/birkskyum`,
      ...RESULTS,
    },
    electionPost: candidacy(445, 13754385),
  },
};
