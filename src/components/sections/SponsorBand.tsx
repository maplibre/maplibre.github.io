import { sitePages } from '@/content/site';
import { SponsorWall } from '@/components/content/SponsorWall';
import { Heart } from '@/components/site/Icons';
import { links } from '@/content/links';
import { ButtonLink } from '@/components/ui';
import { FootnoteRef } from '@/components/footnotes';

/** Logo wall of the current members of the MapLibre Sponsorship Program. */
export function SponsorBand({ compact = false }: { compact?: boolean }) {
  return (
    <section
      id="sponsors"
      className="ml-section ml-sband"
      data-theme="paper"
      data-nav-theme="light"
      aria-labelledby="sband-title"
    >
      <div className="ml-container ml-container--wide">
        <div className="ml-sband__head">
          <div>
            <p className="ml-eyebrow">Current sponsors</p>
            <h2 id="sband-title" className="ml-h2">
              Supported by the organizations that build on MapLibre.
              <FootnoteRef k="sponsor-logos" />
            </h2>
          </div>
          <div className="ml-btn-row">
            {compact ? (
              <ButtonLink href="/sponsors/" variant="ghost" arrow>
                Become a sponsor
              </ButtonLink>
            ) : (
              <ButtonLink href={links.openCollective} variant="accent">
                <Heart size={16} /> Become a sponsor
              </ButtonLink>
            )}
          </div>
        </div>
        <SponsorWall gold={sitePages.sponsors.gold} silver={sitePages.sponsors.silver} />
      </div>
    </section>
  );
}
