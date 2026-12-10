/**
 * Canonical external URLs. The existing maplibre.org remains the source of truth for
 * documentation, governance, reports and news, so the redesign links out to it.
 * All URLs below were verified against maplibre.org on 2026-11-04. Pages imported from
 * maplibre.org (news, roadmap, team, jobs, reports, brand assets, sponsors) are internal routes.
 */
const ORG = 'https://maplibre.org';
export const GH = 'https://github.com/maplibre';

export const links = {
  github: GH,
  repos: 'https://github.com/orgs/maplibre/repositories',
  discussions: 'https://github.com/maplibre/maplibre-gl-js/discussions',
  goodFirstIssues: 'https://github.com/search?q=org%3Amaplibre+label%3A%22good+first+issue%22+state%3Aopen&type=issues',
  slack: 'https://slack.openstreetmap.us',
  /** The public MapLibre community calendar (TSC and other meetings) */
  calendarId: 'c_44d25dfc97d421edb67e69fd7cbbbaed4560d865ba8affad3bee1a755c41f482@group.calendar.google.com',
  bluesky: 'https://bsky.app/profile/maplibre.org',
  mastodon: 'https://mastodon.social/@maplibre',
  twitter: 'https://twitter.com/maplibre',
  linkedin: 'https://www.linkedin.com/company/maplibre',
  rss: '/news/index.xml', // built by src/pages/news/index.xml.ts

  news: '/about/news/',
  roadmap: '/about/roadmap/',
  jobs: '/about/jobs/',
  reports: '/about/reports/',
  brandAssets: '/brand-assets/',
  designGuidelines: '/design-guidelines/',
  sponsorsPage: '/sponsors/',
  aboutPage: '/about/governance/',
  communityPage: '/community/',
  /** Contributors add themselves to the community map with a pull request to this file. */
  communityMembers: 'https://github.com/maplibre/maplibre.github.io/blob/main/src/content/community.json',
  charter: 'https://github.com/maplibre/maplibre/blob/main/CHARTER.md',
  strategy2023: 'https://drive.google.com/file/d/1AIwWuNw4BbN0qCUIw_WDk9VTMwChzmgg/view?usp=drive_link',
  boardElection2026: '/about/news/2026-09-10-board-elections-2026/',

  openCollective: 'https://opencollective.com/maplibre',
  sponsorshipPdf: `${ORG}/sponsors/MapLibre-Sponsorship-Program.pdf`,
  sponsorshipDeck: `${ORG}/sponsors/Slide-Deck-MapLibre-Sponsorship-Program.pdf`,
  openCollectiveTx: 'https://opencollective.com/maplibre/transactions',
  githubSponsors: 'https://github.com/sponsors/maplibre/',
  sponsorEmail: 'mailto:sponsor@maplibre.org',
  teamEmail: 'mailto:team@maplibre.org',

  awesome: 'https://github.com/maplibre/awesome-maplibre',
  makeWith: 'https://makewithmaplibre.com/',
  maputnik: `${ORG}/maputnik`,
  maputnikRepo: `${GH}/maputnik`,

  gljsDocs: `${ORG}/maplibre-gl-js/docs/`,
  gljsApi: `${ORG}/maplibre-gl-js/docs/API/`,
  gljsExamples: `${ORG}/maplibre-gl-js/docs/examples/`,
  gljsPlugins: `${ORG}/maplibre-gl-js/docs/plugins/`,
  styleSpec: `${ORG}/maplibre-style-spec/`,
  nativeBook: `${ORG}/maplibre-native/docs/book/`,
  nativeIos: `${ORG}/maplibre-native/ios/latest/documentation/maplibre`,
  nativeAndroidApi: `${ORG}/maplibre-native/android/api/`,
  nativeAndroidExamples: `${ORG}/maplibre-native/android/examples/`,
  nativeCpp: `${ORG}/maplibre-native/cpp/api/`,
  martinBook: `${ORG}/martin/`,
  martinDemo: 'https://martin.maplibre.org/',
  tileSpec: `${ORG}/maplibre-tile-spec/specification/`,
  tileSpecStatus: `${ORG}/maplibre-tile-spec/implementation-status/`,
  tileSpecPaper: 'https://doi.org/10.1145/3748636.3763208',
} as const;

/** A GL JS example page by slug (absolute URLs, e.g. plugin demos, pass through). */
export const example = (slug: string) => (/^https?:/.test(slug) ? slug : `${links.gljsExamples}${slug}/`);
export const styleSpecPage = (path: string) => `${links.styleSpec}${path}`;
export const apiClass = (name: string) => `${links.gljsApi}classes/${name}/`;
export const newsPostHref = (slug: string) => `${links.news}${slug}/`;
export const newsCategoryHref = (slug: string) => `${links.news}categories/${slug}/`;
