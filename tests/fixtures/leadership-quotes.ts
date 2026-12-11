/**
 * The source passages each leadership bio sentence rests on (src/content/leadership.ts), keyed by
 * person and source id. tests/leadership-profiles.test.tsx checks every quote word for word:
 * maplibre.org quotes against the imported content (a news post's date counts as its text,
 * "published 4 October 2024"; the leadership page is each person's name and title), GitHub quotes
 * against github-profiles.json and candidacy quotes against candidacy-statements.json (both read
 * from GitHub on 2026-12-10), and a person's own statement to the site against
 * personal-statements.json (keyed by person and date). AUTHOR marks a post the person is listed
 * as an author of; the test checks the post's authors.
 */
export const AUTHOR = '@author';

export const QUOTES: Record<string, Record<string, string[]>> = {
  'devesh-kumar': {
    'results-2026': ['Five members have been elected to serve on the 2026 MapLibre Governing Board', 'Devesh Kumar (new)'],
    profile: [
      'I’m head of engineering for the AWS Geospatial org at Amazon, lead Amazon Location Service, and own Amazon’s contributions to MapLibre',
      'Through Amazon’s sponsorship, I’ve put engineers behind the code, from Metal rendering for iOS and Vulkan for Android to MapLibre Tile format generation and ingestion',
      'I grew Amazon’s MapLibre fund to USD 500K',
      'along with the unglamorous fixes that keep the project stable for newcomers',
      'put engineers on the problems this community voted most important',
      'Amazon runs MapLibre in production every day, from its delivery fleet to Amazon Location Service.',
      'Beyond Amazon, I work with other industry leaders at Esri, HERE, Precisely, Stamen, SparkGeo, Grab and more.',
      'I’m an Amazon employee and this MapLibre work is part of my job. Amazon is a MapLibre sponsor. Where Amazon’s interests and the community’s could diverge, I’ll step out of the decision.',
      'I’m convinced MapLibre can become the renderer the world reaches for first',
      'The Plugin API will extend Native without forking, the graphics modernization and WebGPU work will strengthen both SDKs, and the MapLibre Tile Format, with its Rust codec and tooling, will set a new standard for map tiles.',
    ],
    candidacy: [
      'I’m head of engineering for the AWS Geospatial org at Amazon, lead Amazon Location Service, and own Amazon’s contributions to MapLibre',
      'I’m an Amazon employee and this MapLibre work is part of my job. Amazon is a MapLibre sponsor.',
      'Through Amazon’s sponsorship, I’ve put engineers behind the code, from Metal rendering for iOS and Vulkan for Android to MapLibre Tile format generation and ingestion',
      'Amazon runs MapLibre in production every day, from its delivery fleet to Amazon Location Service.',
      'I grew Amazon’s MapLibre fund to USD 500K',
      'along with the unglamorous fixes that keep the project stable for newcomers',
      'put engineers on the problems this community voted most important',
      'Beyond Amazon, I work with other industry leaders at Esri, HERE, Precisely, Stamen, SparkGeo, Grab and more.',
    ],
    // His own statement to the site, 2026-12-11, given as annotations on /about/devesh-kumar/: his
    // second correction (these two sentences, verbatim, statement b) supersedes his first (a, "leads
    // Geospatial AI"); statement c removed his disclosure from this bio
    statement: [
      'He is Head of Engineering for AWS Geospatial at AWS, where he leads the teams behind Geospatial AI and Amazon Location Service. He also owns Amazon’s contributions to MapLibre.',
    ],
  },
  'sargun-vohra': {
    'results-2026': ['Five members have been elected to serve on the 2026 MapLibre Governing Board', 'Sargun Vohra (new)'],
    github: [
      '[MapLibre Compose](https://github.com/maplibre/maplibre-compose): Interactive vector maps for Compose Multiplatform',
      '[Spatial-K](https://github.com/maplibre/spatial-k)',
    ],
    profile: [
      'I started in 2024 with MapLibre Compose , which was onboarded onto the organization in 2025',
      'I built MapLibre Native FFI , an experimental C API and suite of language bindings',
      'recently porting the core to OpenHarmony and HarmonyOS',
      'I’m co-maintainer of Spatial-K',
      'Headway has nothing to do with my work on MapLibre; I contribute in my spare time. I have never been paid for work on MapLibre, though there is a small portion of a StreetComplete grant allocated to some work I’m doing.',
      'Broaden MapLibre’s reach.',
      'developers on every device with a GPU',
      'We should invest in a shared foundation and an ecosystem of SDKs so that MapLibre is the easiest and best map to integrate into any app or UI framework',
      'We should establish a presence on a community-run software forge',
    ],
    candidacy: ['I have never been paid for work on MapLibre, though there is a small portion of a StreetComplete grant'],
  },
  'yuri-astrakhan': {
    profile: [
      'After the license change, I proposed community to get together under MapLibre name, co-founded our organization, set up OpenCollective and its finances',
      'Grew MapLibre’s Martin project to become the fastest tile server in the world',
      'Continue to lead the new tile format efforts (MLT)',
      'Built Rust integration for MapLibre native',
      'From the time of inception, MapLibre has always been my volunteer project, without any financial benefits',
      'I do not accept any financial compensation from MapLibre apart from the conference travel reimbursements',
    ],
    'candidacy-2024': [
      'I believe MapLibre should offer a complete mapping software stack -- "from bits to pixels"',
      'convert it into tiles, serve tiles to the world, visualize them',
      'I believe MapLibre must have three fundamental goals: Grow developer community Maintain and improve existing code Research next-generation stack with latest technology',
    ],
    candidacy: [
      'I successfully advocated for MapLibre adaption at Rivian and Volkswagen Group Technologies, my current employer',
    ],
    github: ['Principal engineer at RivianVW-Tech building EV cars', 'Rivian'],
    'results-2022': [
      'On Thursday, Aug 25th, 2022, the MapLibre Voting Members elected for the first time a Governing Board',
      'Yuri Astrakhan',
    ],
    'results-2023': ['all existing Board members have been reelected', 'Yuri Astrakhan'],
    'results-2024': ['Governing Board Election 2024', 'Yuri Astrakhan (incumbent, Rivian)'],
    'results-2025': ['Yuri Astrakhan (incumbent)'],
    'results-2026': ['Yuri Astrakhan (incumbent)'],
  },
  'minh-nguyen': {
    profile: [
      'I’m Minh Nguyễn, a self-employed developer from San José, California.',
      'I’m serving on the MapLibre Governing Board',
      'I’ve been contributing to OpenStreetMap as a volunteer since 2008. I served on the OpenStreetMap U.S. Board of Directors from 2019 to 2023, most of that time as president.',
      'I’ve been co-leading OpenHistoricalMap and also facilitating OSM core software development (on contract with the OpenStreetMap Foundation',
      'From 2015 to 2023, I was the tech lead for Mapbox’s iOS map and navigation SDK teams.',
      'My involvement in MapLibre would be on a volunteer basis. This engagement would fall outside the scope of my current contract with the OSMF.',
      'I hold a small number of heavily diluted options in Mapbox',
      'I would responsibly recuse myself from decisions that would pose a potential conflict of interest.',
      'deepen our ties to the user community and sustain our impact as the environment for digital maps continues to evolve',
      'redirect resources from underused functionality to areas of more active development',
      'I would support efforts to take a hard look at where we could redirect resources',
      'improving developer experience. Long-term, that is what will set MapLibre apart',
    ],
    candidacy: ['I would responsibly recuse myself from decisions that would pose a potential conflict of interest.'],
    'results-2026': ['Five members have been elected to serve on the 2026 MapLibre Governing Board', 'Minh Nguyễn (new)'],
  },
  'stefan-karschti': {
    github: ['Geospatial Software Architect | Graphics Engineer', 'Romania'],
    'results-2026': [
      'Five members have been elected to serve on the 2026 MapLibre Governing Board',
      'Stefan Karschti (incumbent)',
    ],
    profile: [
      'worked in mapping for over a decade, starting at Skobbler where I co-architected core native components, the rendering engine, and an efficient vector tile format',
      'After Skobbler’s acquisition by Telenav , I focused on automotive navigation and map making, bringing OSM-based maps to embedded in-car systems.',
      'In MapLibre Native , I have contributed:',
      'Renderer rearchitecture and Metal backend – implementation work as part of the Amazon-sponsored team',
      'implemented font fallback ( font-faces ) support in styles',
      'Disclosure: Self-employed, contracting for Grab. MapLibre work has been volunteer-based except for Amazon- and Grab-sponsored contributions.',
      'Modularity and maintainability through the Plugin API implementation: minimal Core + plugins architecture that would turn layer types, style parser, tile loaders (and more) into dynamically loadable plugins',
      'achieve GL JS to Native feature parity',
      'support a wider range of devices, including lower-end mobile phones',
      'Drive greater MapLibre adoption across industries and applications, including automotive and offline use cases',
    ],
    candidacy: ['MapLibre work has been volunteer-based except for Amazon- and Grab-sponsored contributions.'],
  },
  'bart-louwers': {
    leadership: ['Bart Louwers MapLibre Native Maintainer'],
    github: ['Germany, Europe', 'Maintainer @Maplibre Native'],
    announcement: [
      'published 3 January 2023',
      'Today, Bart Louwers is starting to work with MapLibre in the Maintainer Native role.',
      'Having a first paid maintainer is a big step for the MapLibre Organization',
      'making sure that the MapLibre Native repository is in good shape, that contributors get answers to issues and pull requests in a timely manner, and that it becomes easier for new people to get started with the codebase',
    ],
    profile: [
      'So far my work as Maintainer Native has been challenging, yet rewarding.',
      'There is a lot of potential to make the project more mature and easier to contribute to.',
      'Something I am passionate about is democratizing urban design and urban mobility.',
      'Feel free to reach out to me on Slack in case you have any feedback or suggestions, or if you want to contribute to MapLibre Native',
      'highly customizable vector tile based maps',
      'can be free',
      'can a community of like-minded individuals not only sustain a project like that, but continue to innovate it?',
      'have demonstrated that it is true',
      'I am looking forward to the redesign of some of the internals, and to deepen my knowledge of the code base further',
    ],
  },
  'harel-mazor': {
    leadership: ['Harel Mazor MapLibre GL JS Maintainer'],
    announcement: [
      'published 16 January 2023',
      'we were able to contract Harel Mazor, the long-time lead-maintainer of MapLibre GL JS, for the Maintainer Web role',
      'contributing the addProtocol() function',
      'in 2021, and made a huge overhaul of the library by migrating it to TypeScript',
      'Being a member of the MapLibre Governing Board, Harel has a clear conflict of interest.',
      'agreed that Harel would abstain from all discussions and decisions related to the Maintainer Web hiring',
      'Harel was involved in the discussion and approved the final budget.',
      'budget allocation for the Coordinator, Maintainer Web, and Maintainer Native roles',
    ],
    profile: [
      'helped with the 3D terrain and globe effort',
      'Israel Hiking Map (co-founder) which is a small navigation app that uses Capacitor and thus maplibre-gl-js to allow outdoor activities in Israel',
      'I believe we have a true chance for greatness with MapLibre.',
      'Moving this project forward to new technologies and new markets will be my main focus, making sure we harness the power of the community by constantly updating our technology stack and encouraging the community to contribute to the codebase.',
    ],
    github: ['Mapeak co-founder'],
    'results-2022': [
      'On Thursday, Aug 25th, 2022, the MapLibre Voting Members elected for the first time a Governing Board',
      'Harel Mazor',
    ],
    'results-2024': [
      'Harel Mazor served on the MapLibre Governing Board during the first two years of its existence.',
      'published 30 August 2024',
    ],
  },
  'ramya-ragupathy': {
    leadership: ['Ramya Ragupathy Head of Product & Operations'],
    'team-2024': [
      'published 4 October 2024',
      'Ramya Ragupathy will be Head of Product & Operations. She will coordinate work with maintainers, the community, and contributors, while also managing internal processes such as meeting coordination, financial oversight, and hiring. She will focus on aligning roadmaps and gathering feedback from the community',
    ],
    'farewell-oliver': [
      'Oliver Wipfli leaving the MapLibre Team',
      'Ramya Ragupathy will take over the responsibilities of Oliver',
    ],
    'newsletter-first': [AUTHOR, 'MapLibre Newsletter September 2024'],
    'newsletter-latest': [AUTHOR, 'MapLibre Newsletter September 2026'],
    'sponsor-maptiler': [AUTHOR, 'MapTiler becomes a MapLibre Silver Sponsor'],
    'sponsor-caltopo': [AUTHOR, 'CalTopo joins the MapLibre Sponsorship program'],
    'sponsor-yellowmap': [AUTHOR, 'Welcoming YellowMap as a Silver Sponsor'],
    'results-2026': [AUTHOR, 'Results of the 2026 MapLibre Governing Board Election'],
    'mlt-release': [AUTHOR, 'Announcing MapLibre Tile: a modern and efficient vector tile format'],
  },
  'birk-skyum': {
    leadership: ['Birk Skyum Graphics Engineer'],
    github: [
      '@maplibre Co-founder and 3D Graphics Engineer',
      '@TanStack Start/Router Maintainer',
      '@solidjs Maintainer',
      'Zürich, Switzerland',
    ],
    profile: [
      'I’m a co-founder of MapLibre',
      'Added projection expression syntax to the style spec for adaptive projection transitions',
      'Enabled terrain features for globe mode in MapLibre GL JS',
      'Modernized tests by moving from Jest to Vitest',
      'Make with MapLibre',
      'I started this showcase to highlight great projects',
      'I led the migration to MapLibre GL JS as the default for plotly.js v3',
    ],
    candidacy: [
      'Globe support',
      'I led the migration to MapLibre GL JS as the default for plotly.js v3',
      'make MapLibre the highest-quality, most widely adopted map rendering stack in the world',
      'Push GL JS forward with Luma.gl for WebGL2 and WebGPU support',
      'Help Native strengthen Vulkan/Metal support',
      'See the MapLibre Tile format adopted in real-world cases',
    ],
    'results-2022': [
      'On Thursday, Aug 25th, 2022, the MapLibre Voting Members elected for the first time a Governing Board',
      'Birk Skyum',
    ],
    'results-2023': ['all existing Board members have been reelected', 'Birk Skyum'],
    'results-2024': ['Birk Skyum (incumbent, independent)'],
    'results-2025': ['Birk Skyum (incumbent)'],
    'results-2026': ['Results of the 2026 MapLibre Governing Board Election', 'Birk Skyum for their time on the outgoing board'],
  },
};
