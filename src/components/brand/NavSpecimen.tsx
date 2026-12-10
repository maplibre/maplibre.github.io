import Link from '@/components/ui/Link';
import { NavPanelSpecimen } from './NavPanelSpecimen';

/**
 * The site's real top menu and section bar, built from the same classes as components/site/Nav and
 * SectionNav, so the example always matches the live navigation. With `open`, the Products
 * dropdown panel (the real Panel component) shows under the top menu instead of the section bar.
 */
export function NavSpecimen({ tone, open = false }: { tone: 'light' | 'dark'; open?: boolean }) {
  return (
    <div className="ml-navspec" data-tone={tone}>
      <div className="ml-navspec__top">
        <img
          src={`/m/img/maplibre-logos/maplibre-logo-for-${tone === 'dark' ? 'dark' : 'light'}-bg.svg`}
          alt="MapLibre"
          height={20}
        />
        <ul>
          <li>
            <span className="ml-nav__trigger" data-active="true" aria-expanded={open || undefined}>
              Products
            </span>
          </li>
          <li>
            <span className="ml-nav__trigger">Developers</span>
          </li>
          <li>
            <span className="ml-nav__trigger">Community</span>
          </li>
          <li>
            <span className="ml-nav__trigger">About</span>
          </li>
        </ul>
        <span className="ml-nav__sponsor">Sponsor</span>
      </div>
      {open ? (
        <NavPanelSpecimen />
      ) : (
        <div className="ml-pbar ml-devnav ml-navspec__bar" data-tone={tone}>
          <div className="ml-pbar__inner">
            <span className="ml-pbar__name">Products</span>
            <div className="ml-pbar__links">
              <Link href="/products/">Overview</Link>
              <Link href="/products/gl-js/" aria-current="page">
                GL JS
              </Link>
              <Link href="/products/native/">Native</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
