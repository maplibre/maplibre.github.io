import { SmartLink } from '@/components/ui';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { PageHero } from '@/components/site/PageHero';
import { BrandMark3D } from '@/components/heroes/LiveHeroes';
import { ColorSwatch } from '@/components/site/ColorSwatch';
import { Download } from '@/components/site/Icons';
import { hexToRgb } from '@/lib/colour';
import { BACKGROUNDS, BRAND_COLORS, BRAND_TYPEFACE, DECKS, FACES, ICONS, LOGO_DIR, LOGOS, NAMES, TOC } from '@/content/brand';
import { links } from '@/content/links';
import { LogoUsage } from '@/components/brand/LogoUsage';
import { BrandNext } from '@/components/brand/BrandNext';
import '@/styles/brand-guide.css';

export const metadata: Metadata = {
  title: 'Brand assets',
  description: 'The MapLibre name, logos, colours, typefaces, app icons and slide templates, with the rules for using them.',
};

/** sRGB → a simple CMYK conversion, for print proofs only (printers should match by eye). */
function cmyk(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return 'C0 M0 Y0 K100';
  const c = (v: number) => Math.round(((1 - v - k) / (1 - k)) * 100);
  return `C${c(r)} M${c(g)} Y${c(b)} K${Math.round(k * 100)}`;
}
const rgb = (hex: string) => hexToRgb(hex).join(' ');

export default function BrandPage() {
  return (
    <>
      <PageHero
        theme="light"
        eyebrow="Brand"
        title="Brand assets."
        lead="The MapLibre name, logo, colours and typefaces, with app icons and slide templates. Everything here is free to use when you write or present about MapLibre."
        visual={<BrandMark3D />}
        compact
      >
        <div className="ml-btn-row">
          <a className="ml-btn" href="/brand/maplibre-logos.zip" download>
            <Download size={15} /> Download all logos (ZIP)
          </a>
          <SmartLink className="ml-btn ml-btn--ghost" href="/design-guidelines/">
            Design guidelines
          </SmartLink>
        </div>
      </PageHero>
      <section className="ml-section" style={{ paddingTop: 0 }} data-nav-theme="light">
        <div className="ml-container ml-container--wide ml-brand-layout">
          <nav className="ml-brand-toc" aria-label="On this page">
            {TOC.map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
            <SmartLink href="/design-guidelines/">Design guidelines</SmartLink>
          </nav>

          <div className="ml-brand-section" id="name">
            <h2 className="ml-h3">The name</h2>
            <p className="ml-bx-lead">
              MapLibre is one word with a capital M and L. Write product names in full the first time on a page, then the short
              form.
            </p>
            <div className="ml-bx-tablewrap">
              <table className="ml-bx-table">
                <thead>
                  <tr>
                    <th scope="col">Write</th>
                    <th scope="col">Not</th>
                  </tr>
                </thead>
                <tbody>
                  {NAMES.map(([yes, no]) => (
                    <tr key={yes}>
                      <td>
                        <span className="ml-bx-yes" aria-hidden>
                          ✓
                        </span>{' '}
                        {yes}
                      </td>
                      <td className="ml-bx-no">{no}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {LOGOS.map((set) => (
            <div key={set.title} className="ml-brand-section" id={set.title.startsWith('Landscape') ? 'logos' : undefined}>
              <h2 className="ml-h3">{set.title}</h2>
              <ul className="ml-brand-assets ml-brand-assets--logos">
                {set.logos.map((l) => (
                  <li key={l.scheme + l.kind} className="ml-brand-asset">
                    <div className="ml-brand-asset__preview">
                      <img
                        src={LOGO_DIR + l.png}
                        alt={`MapLibre logo, ${l.scheme.toLowerCase()} ${l.kind.toLowerCase()}`}
                        loading="eager"
                      />
                    </div>
                    <p className="ml-brand-asset__name">{l.scheme}</p>
                    {/* Like the colour tiles: the detail on the left, the actions beside it */}
                    <div className="ml-brand-swatch__meta">
                      <span className="ml-brand-asset__kind">{l.kind}</span>
                      <span className="ml-brand-asset__acts">
                        <a className="ml-brand-asset__btn" href={LOGO_DIR + l.png} download>
                          <Download size={13} /> PNG
                        </a>
                        <a className="ml-brand-asset__btn" href={LOGO_DIR + l.svg} download>
                          <Download size={13} /> SVG
                        </a>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="ml-brand-section" id="usage">
            <h2 className="ml-h3">Logo usage</h2>
            <LogoUsage />
            <h3 className="ml-bx-sub">Backgrounds</h3>
            <ul className="ml-bx-bgs">
              {BACKGROUNDS.map((b) => (
                <li key={b.name} data-ok={b.ok || undefined}>
                  <span className="ml-bx-bgs__stage" style={{ background: b.bg }}>
                    <span className={'plate' in b && b.plate ? 'ml-bx-bgs__plate' : undefined}>
                      <img src={LOGO_DIR + b.logo} alt="" />
                    </span>
                  </span>
                  <strong>
                    <span aria-hidden>{b.ok ? '✓' : '✕'}</span> {b.name}
                  </strong>
                  <small>{b.note}</small>
                </li>
              ))}
            </ul>
            <p className="ml-brand-section__more">
              All logo rules: <SmartLink href="/design-guidelines/#brand">brand foundations in the design guidelines</SmartLink>.
            </p>
          </div>

          <div className="ml-brand-section" id="colours">
            <h2 className="ml-h3">Colours</h2>
            <ul className="ml-brand-assets ml-brand-assets--logos">
              {BRAND_COLORS.map((c) => (
                <ColorSwatch key={c.hex} color={c.hex} name={c.name} />
              ))}
            </ul>
            <h3 className="ml-bx-sub">In proportion</h3>
            <p className="ml-bx-lead">
              Mostly neutral, so maps carry the colour: white and the brand dark for surfaces, Primary for what people act on, and
              Accent as a highlight on dark.
            </p>
            <div
              className="ml-bx-prop"
              aria-label="A typical page: about 60 % white, 28 % brand dark, 9 % Primary and 3 % Accent"
            >
              <span style={{ flexGrow: 60, background: '#FFFFFF' }}>White</span>
              <span style={{ flexGrow: 28, background: '#111725', color: '#F5F6F8' }}>Brand dark</span>
              <span style={{ flexGrow: 9, background: '#285DAA', color: '#FFFFFF' }}>Primary</span>
              <span style={{ flexGrow: 3, background: '#95BEFA' }} title="Accent" />
            </div>
            <h3 className="ml-bx-sub">Values</h3>
            <div className="ml-bx-tablewrap">
              <table className="ml-bx-table">
                <thead>
                  <tr>
                    <th scope="col">Colour</th>
                    <th scope="col">HEX</th>
                    <th scope="col">RGB</th>
                    <th scope="col">CMYK (print proof)</th>
                  </tr>
                </thead>
                <tbody>
                  {BRAND_COLORS.map((c) => (
                    <tr key={c.hex}>
                      <td>
                        <span className="ml-bx-dot" style={{ background: c.hex }} aria-hidden /> {c.name}
                      </td>
                      <td>
                        <code>{c.hex}</code>
                      </td>
                      <td>
                        <code>{rgb(c.hex)}</code>
                      </td>
                      <td>
                        <code>{cmyk(c.hex)}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="ml-brand-section__more">
              CMYK is a straight conversion for proofs, not an official print colour: ask your printer to match the HEX by eye.
              The full palette built from these four, with contrast rules:{' '}
              <SmartLink href="/design-guidelines/#colour">colour in the design guidelines</SmartLink>.
            </p>
          </div>

          <div className="ml-brand-section" id="typefaces">
            <h2 className="ml-h3">Typefaces</h2>
            <ul className="ml-bx-faces">
              {FACES.map((f) => (
                <li key={f.name}>
                  <span className={`ml-bx-face ${f.className}`} aria-hidden>
                    {f.sample}
                  </span>
                  <strong>{f.name}</strong>
                  <small>{f.role}</small>
                  <span className="ml-brand-asset__dl">
                    {f.links.map((l) =>
                      'download' in l ? (
                        <a key={l.label} href={l.href} download>
                          <Download size={13} /> {l.label}
                        </a>
                      ) : (
                        <SmartLink key={l.label} href={l.href}>
                          {l.label}
                        </SmartLink>
                      ),
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <p className="ml-brand-section__more">
              All three are free under the {BRAND_TYPEFACE.license}. {BRAND_TYPEFACE.name} is the brand typeface; Inter and
              JetBrains Mono are the website’s choice for text and code. When to use which:{' '}
              <SmartLink href="/design-guidelines/#typeface">typefaces</SmartLink>; sizes and styles:{' '}
              <SmartLink href="/design-guidelines/#typography">typography in the design guidelines</SmartLink>.
            </p>
          </div>

          <div className="ml-brand-section" id="icons">
            <h2 className="ml-h3">App icons</h2>
            <p className="ml-bx-lead">The square mark on the brand dark, for browser tabs, home screens and avatars.</p>
            <div className="ml-bx-icons">
              <img
                className="ml-bx-icons__hero"
                src="/icons/app/ml-app-icon-512.png"
                alt="The MapLibre app icon"
                width={160}
                height={160}
              />
              <ul>
                {ICONS.map((i) => (
                  <li key={i.size}>
                    <img
                      src={`/icons/app/ml-app-icon-${i.size}.png`}
                      alt=""
                      width={Math.min(i.size, 48)}
                      height={Math.min(i.size, 48)}
                    />
                    <span>
                      <strong>
                        {i.size} × {i.size} px
                      </strong>
                      <small>{i.use}</small>
                    </span>
                    <a className="ml-brand-asset__btn" href={`/icons/app/ml-app-icon-${i.size}.png`} download>
                      <Download size={13} /> PNG
                    </a>
                  </li>
                ))}
                <li>
                  <img src="/icons/app/ml-app-icon.svg" alt="" width={48} height={48} />
                  <span>
                    <strong>Any size</strong>
                    <small>SVG, for everything else</small>
                  </span>
                  <a className="ml-brand-asset__btn" href="/icons/app/ml-app-icon.svg" download>
                    <Download size={13} /> SVG
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="ml-brand-section" id="templates">
            <h2 className="ml-h3">Slide templates</h2>
            <p className="ml-lead">
              Slide decks in the brand typeface and colours, with photos from the live homepage map and gentle animations built
              in. Each comes as an empty template and as a filled-in sample. Install Alata first for the headings.
            </p>
            <ul className="ml-brand-assets ml-brand-assets--logos ml-brand-assets--slides">
              {DECKS.map((d) => (
                <li key={d.size + d.theme} className="ml-brand-asset">
                  <div className="ml-brand-asset__preview ml-brand-asset__preview--slide" data-size={d.size}>
                    <img
                      src={`/brand/slides/preview-${d.size}-${d.theme}.jpg`}
                      alt={`${d.theme === 'dark' ? 'Dark' : 'Light'} ${d.label.toLowerCase()} slide template`}
                      loading="eager"
                    />
                  </div>
                  <p className="ml-brand-asset__name">
                    {d.label} · {d.theme === 'dark' ? 'Dark' : 'Light'}
                  </p>
                  <div className="ml-brand-swatch__meta">
                    <span className="ml-brand-asset__kind">{d.ratio}</span>
                    <span className="ml-brand-asset__acts">
                      <a
                        className="ml-brand-asset__btn"
                        href={`/brand/slides/maplibre-template-${d.size}-${d.theme}.pptx`}
                        download
                      >
                        <Download size={13} /> Template
                      </a>
                      <a
                        className="ml-brand-asset__btn"
                        href={`/brand/slides/maplibre-sample-${d.size}-${d.theme}.pptx`}
                        download
                      >
                        <Download size={13} /> Sample
                      </a>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="ml-brand-section" id="cobranding">
            <h2 className="ml-h3">Co-branding</h2>
            <div className="ml-bx-lockup" aria-label="Co-branding lockup: the MapLibre logo, a divider and a partner logo">
              <img src={`${LOGO_DIR}maplibre-logo-for-light-bg.svg`} alt="" />
              <span className="ml-bx-lockup__rule" aria-hidden />
              <span className="ml-bx-lockup__partner">Partner logo</span>
            </div>
            <ul className="ml-bx-list">
              <li>
                Place the logos side by side, at equal visual weight, with a 1 px divider and the same clear space on both sides.
              </li>
              <li>Neither logo changes: no merged marks, no shared colours, no new wordmark.</li>
              <li>Agree any co-branding with MapLibre in writing first; ask through governance.</li>
            </ul>
          </div>

          <div className="ml-brand-section" id="using">
            <h2 className="ml-h3">Using the brand</h2>
            <div className="ml-bx-dos">
              <div>
                <h3 className="ml-bx-sub">You may</h3>
                <ul className="ml-bx-list ml-bx-list--yes">
                  <li>Use the logo to link to MapLibre, or to say that your product uses it.</li>
                  <li>Use the logo and templates in talks, articles, tutorials and meetups about MapLibre.</li>
                  <li>Show the logo among other open-source projects you use or support.</li>
                </ul>
              </div>
              <div>
                <h3 className="ml-bx-sub">Do not</h3>
                <ul className="ml-bx-list ml-bx-list--no">
                  <li>Suggest that MapLibre endorses, sponsors or certifies you without a written agreement.</li>
                  <li>Use the name or logo in your own product, company or domain name.</li>
                  <li>Change, recolour or redraw the logo, or make merchandise from redrawn versions.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="ml-brand-section" id="questions">
            <h2 className="ml-h3">Questions</h2>
            <p className="ml-bx-lead">
              Ask in <SmartLink href={links.slack}>#maplibre on the OpenStreetMap US Slack</SmartLink> or in{' '}
              <SmartLink href={links.discussions}>GitHub Discussions</SmartLink>. For co-branding and anything legal, start from{' '}
              <SmartLink href="/about/governance/">governance</SmartLink>.
            </p>
          </div>
        </div>
      </section>
      <BrandNext current="brand" />
    </>
  );
}
