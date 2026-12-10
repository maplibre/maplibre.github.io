'use client';

/*
 * The site header: a sticky bar with mega-menu panels on wide screens and a full-screen menu on
 * phones. Its colours follow the section under the bar (sections set data-nav-theme; the choice is
 * made in src/lib/navTheme.ts). The menu content comes from nav-data.ts. Item, FeatureArt and
 * Feature are the panel's building blocks; Panel (one group's menu) and Nav are the exports.
 */

import { themeUnderBar } from '@/lib/navTheme';
import Link from '@/components/ui/Link';
import { usePathname } from '@/lib/navigation';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { SmartLink } from '@/components/ui';
import { Logo } from './Logo';
import { ArrowRight, ArrowUpRight, Chevron, Heart } from './Icons';
import { navGroups, type FeatureKind, type NavGroup, type NavLink } from './nav-data';
import { newsPostHref } from '@/content/links';

interface NavLatest {
  slug: string;
  title: string;
  date: string;
  kind: string;
}

function Item({
  item,
  className,
  onNavigate,
  showDesc = true,
}: {
  item: NavLink;
  className: string;
  onNavigate: () => void;
  showDesc?: boolean;
}) {
  const body = (
    <>
      <span className={`${className}-label`}>
        {item.label}
        {item.external && <ArrowUpRight size={11} />}
      </span>
      {showDesc && item.desc && <span className={`${className}-desc`}>{item.desc}</span>}
    </>
  );
  return (
    <SmartLink href={item.href} className={className} onClick={onNavigate}>
      {body}
    </SmartLink>
  );
}

/** Animated vector art for each menu's feature card (pure CSS/SVG micro-animations). */
function FeatureArt({ kind }: { kind: FeatureKind }) {
  if (kind === 'explore')
    return (
      <span className="ml-mfeat__art ml-mfeat__art--layers" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} style={{ ['--i' as string]: i }} />
        ))}
      </span>
    );
  if (kind === 'developers')
    return (
      <span className="ml-mfeat__art ml-mfeat__art--code" aria-hidden>
        {[62, 88, 46, 74, 30].map((w, i) => (
          <span key={i} style={{ ['--w' as string]: `${w}%`, ['--i' as string]: i, marginLeft: i === 1 || i === 2 ? 14 : 0 }} />
        ))}
        <i />
      </span>
    );
  if (kind === 'community')
    return (
      <svg className="ml-mfeat__art ml-mfeat__art--network" viewBox="0 0 120 100" aria-hidden>
        {[
          [20, 30, 60, 18],
          [60, 18, 98, 40],
          [20, 30, 44, 70],
          [44, 70, 86, 78],
          [98, 40, 86, 78],
          [60, 18, 64, 52],
          [64, 52, 44, 70],
          [64, 52, 98, 40],
        ].map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} style={{ ['--i' as string]: i }} />
        ))}
        {[
          [20, 30],
          [60, 18],
          [98, 40],
          [64, 52],
          [44, 70],
          [86, 78],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i === 3 ? 6 : 4.5} style={{ ['--i' as string]: i }} />
        ))}
      </svg>
    );
  return (
    <span className="ml-mfeat__art ml-mfeat__art--rings" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ ['--i' as string]: i }} />
      ))}
      <Heart size={22} />
    </span>
  );
}

/** The feature card in each mega menu. The layout is shared; only the art and copy change. */
function Feature({
  kind,
  latest,
  onNavigate,
  compact,
}: {
  kind: FeatureKind;
  latest?: NavLatest;
  onNavigate: () => void;
  compact?: boolean;
}) {
  const content: Record<FeatureKind, { href: string; k: string; t: string; cta: string }> = {
    explore: { href: '/#exploded', k: 'Inside a map', t: 'See how a map is built, layer by layer.', cta: 'Explore' },
    developers: {
      href: '/developers/quickstart/',
      k: 'Quickstart Studio',
      t: 'Design your first map, then copy the code for web, iOS, Android and more.',
      cta: 'Start building',
    },
    community: latest
      ? { href: newsPostHref(latest.slug), k: `Latest · ${latest.kind}`, t: latest.title, cta: 'Read' }
      : { href: '/community/', k: 'Community', t: 'Built in the open, by people everywhere.', cta: 'Join in' },
    about: {
      href: '/sponsors/',
      k: 'Sponsorship',
      t: 'Sponsorship pays the people who maintain MapLibre.',
      cta: 'Become a sponsor',
    },
  };
  const c = content[kind];
  return (
    <Link href={c.href} className={`ml-mfeat ml-mfeat--${kind} ${compact ? 'ml-mfeat--compact' : ''}`} onClick={onNavigate}>
      <FeatureArt kind={kind} />
      <span className="ml-mfeat__k">{c.k}</span>
      <span className="ml-mfeat__t">{c.t}</span>
      <span className="ml-mfeat__cta">
        {c.cta} <ArrowRight size={13} />
      </span>
    </Link>
  );
}

export function Panel({ g, latest, onNavigate }: { g: NavGroup; latest?: NavLatest; onNavigate: () => void }) {
  return (
    <div className="ml-mpanel__inner ml-container ml-container--wide">
      <div className="ml-mpanel__col">
        <Link href={g.href} className="ml-mpanel__overview" onClick={onNavigate}>
          {g.overview ?? `${g.label} overview`} <ArrowRight size={13} />
        </Link>
        <ul className="ml-mpanel__primary">
          {g.primary.map((it, i) => (
            <li key={it.label} style={{ ['--i' as string]: i }}>
              <Item item={it} className="ml-mpanel__big" onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </div>
      {g.secondary.map((c) => (
        <div key={c.title} className="ml-mpanel__col">
          <p className="ml-mpanel__heading">{c.title}</p>
          <ul className="ml-mpanel__secondary">
            {c.items.map((it, i) => (
              <li key={it.label} style={{ ['--i' as string]: i + 2 }}>
                <Item item={it} className="ml-mpanel__small" onNavigate={onNavigate} showDesc={false} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="ml-mpanel__col ml-mpanel__col--feature">
        <Feature kind={g.feature} latest={latest} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

/**
 * Sticky, minimal navigation with Apple-style mega menus. Its bar and items follow the section
 * beneath it (sections declare data-nav-theme="dark|light"): white items on dark, ink on light.
 */
export function Nav({ latest }: { latest?: NavLatest }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  /** False until the first theme check: colours snap into place instead of fading on load. */
  const [booted, setBooted] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const timer = useRef<number>(0);
  const focusFirst = useRef(false);

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    setOpen(null);
    setMobile(false);
  }, []);

  useEffect(close, [pathname, close]);
  // New page: take its colours as soon as it is drawn, and again once late content has settled.
  useEffect(() => {
    const now = requestAnimationFrame(() => setTheme(themeUnderBar()));
    const later = window.setTimeout(() => setTheme(themeUnderBar()), 400);
    return () => {
      cancelAnimationFrame(now);
      window.clearTimeout(later);
    };
  }, [pathname]);

  // Theme follows the section under the bar.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
      setTheme(themeUnderBar());
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const boot = requestAnimationFrame(() => setBooted(true));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // A section can change its theme without any scrolling (the hero tour going from night to day),
    // and a client-side navigation swaps the whole page without a scroll event: re-check on both.
    const mo = new MutationObserver(onScroll);
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-nav-theme'] });
    const main = document.getElementById('main');
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(boot);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const wasOpen = open;
      close();
      if (wasOpen) navRef.current?.querySelector<HTMLButtonElement>(`[data-trigger="${wasOpen}"]`)?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  useEffect(() => {
    document.documentElement.style.overflow = mobile ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [mobile]);

  // Move focus into the panel when it was opened from the keyboard.
  useEffect(() => {
    if (open && focusFirst.current) {
      focusFirst.current = false;
      navRef.current?.querySelector<HTMLElement>('.ml-mpanel a')?.focus();
    }
  }, [open]);

  // Hover intent: open after a short pause, switch instantly between menus, close with grace.
  const hoverOpen = (label: string) => {
    window.clearTimeout(timer.current);
    if (open) setOpen(label);
    else timer.current = window.setTimeout(() => setOpen(label), 90);
  };
  const hoverClose = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(null), 200);
  };
  const keepOpen = () => window.clearTimeout(timer.current);

  const onTriggerKey = (e: ReactKeyboardEvent, label: string) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusFirst.current = true;
      setOpen(label);
    }
  };

  const group = navGroups.find((g) => g.label === open);
  // The burger menu takes the theme of the section under the bar, like the desktop panels
  const effectiveTheme = theme;
  const onSponsors = pathname.startsWith('/sponsors') || pathname.startsWith('/sponsor/');
  // The Sponsor button owns /sponsors/, so no menu group is highlighted there.
  const isActive = (g: NavGroup) =>
    !onSponsors &&
    (pathname.startsWith(g.href) ||
      g.primary.some((p) => !p.external && p.href.split('#')[0] !== '/' && pathname.startsWith(p.href.split('#')[0])));

  return (
    <>
      <header
        ref={navRef}
        className="ml-nav"
        // The inline script in the layout may already have set the theme before hydration.
        suppressHydrationWarning
        data-theme={effectiveTheme}
        data-booted={booted || undefined}
        // Server HTML starts with the menu unseen; the layout's inline script reveals it in the right colours.
        data-pending={booted ? undefined : ''}
        data-scrolled={scrolled || !!open}
        data-open={!!open}
        data-mobile-open={mobile || undefined}
        onMouseLeave={hoverClose}
        onMouseEnter={keepOpen}
      >
        <div className="ml-nav__bar ml-container ml-container--wide">
          <Link href="/" className="ml-nav__logo" aria-label="MapLibre home">
            <Logo variant={effectiveTheme === 'dark' ? 'dark' : 'light'} height={22} />
          </Link>

          <nav className="ml-nav__primary" aria-label="Primary">
            <ul>
              {navGroups.map((g) => (
                <li key={g.label} onMouseEnter={() => hoverOpen(g.label)}>
                  {/* Hover (or ↓ on the keyboard) opens the menu; a click goes to the overview page. */}
                  <Link
                    href={g.href}
                    className="ml-nav__trigger"
                    data-trigger={g.label}
                    aria-expanded={open === g.label}
                    aria-haspopup="true"
                    aria-controls="nav-panel"
                    aria-current={pathname === g.href ? 'page' : undefined}
                    data-active={isActive(g)}
                    onClick={() => {
                      window.clearTimeout(timer.current);
                      setOpen(null);
                      // Already on this overview: the click takes you back to its top.
                      if (pathname === g.href) {
                        const smooth = !prefersReducedMotion();
                        window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
                      }
                    }}
                    onKeyDown={(e) => onTriggerKey(e, g.label)}
                  >
                    {g.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-nav__actions">
            <Link href="/sponsors/" className="ml-nav__sponsor" aria-current={onSponsors ? 'page' : undefined}>
              <Heart size={14} /> Sponsor
            </Link>
            <button
              type="button"
              className="ml-nav__burger"
              aria-label={mobile ? 'Close menu' : 'Open menu'}
              aria-expanded={mobile}
              aria-controls="mobile-menu"
              onClick={() => setMobile((m) => !m)}
            >
              <span className="ml-nav__burger-lines" data-open={mobile} aria-hidden>
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>

        <div id="nav-panel" className="ml-mpanel" data-open={!!group} aria-hidden={!group} onMouseEnter={keepOpen}>
          {group && <Panel key={group.label} g={group} latest={latest} onNavigate={close} />}
        </div>

        <div id="mobile-menu" className="ml-mnav" data-open={mobile} aria-hidden={!mobile} inert={!mobile ? true : undefined}>
          <div className="ml-container">
            <ul className="ml-mnav__groups">
              {navGroups.map((g, gi) => (
                <li key={g.label} style={{ ['--i' as string]: gi }}>
                  {/* One group open at a time: name= makes the details exclusive; onToggle covers older browsers */}
                  <details
                    className="ml-mnav__group"
                    name="ml-mnav"
                    onToggle={(e) => {
                      const d = e.currentTarget;
                      if (!d.open) return;
                      for (const o of d
                        .closest('.ml-mnav')
                        ?.querySelectorAll<HTMLDetailsElement>('details.ml-mnav__group[open]') ?? [])
                        if (o !== d) o.open = false;
                    }}
                  >
                    <summary>
                      {g.label}
                      <Chevron size={16} />
                    </summary>
                    <div className="ml-mnav__body">
                      <Link href={g.href} className="ml-mnav__overview" onClick={close}>
                        {g.overview ?? `${g.label} overview`} <ArrowRight size={14} />
                      </Link>
                      {g.primary.map((it) => (
                        <Item key={it.label} item={it} className="ml-mnav__link" onNavigate={close} />
                      ))}
                      {/* Each second-column list keeps its heading, as in the desktop panel */}
                      {g.secondary.map((c) => (
                        <div key={c.title} className="ml-mnav__section">
                          <p className="ml-mnav__heading">{c.title}</p>
                          {c.items.map((it) => (
                            <Item key={it.label} item={it} className="ml-mnav__sublink" onNavigate={close} showDesc={false} />
                          ))}
                        </div>
                      ))}
                      <Feature kind={g.feature} latest={latest} onNavigate={close} compact />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>
      <div className="ml-nav__scrim" data-open={!!group} onClick={close} onMouseEnter={hoverClose} aria-hidden />
    </>
  );
}
