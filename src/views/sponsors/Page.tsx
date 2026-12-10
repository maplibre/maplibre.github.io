import { SectionBar } from '@/components/site/SectionNav';
import { SnapPage } from '@/components/site/SnapPage';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { ScrollStatement } from '@/components/site/ScrollStatement';
import { SponsorBand } from '@/components/sections/SponsorBand';
import {
  AdvisoryCouncil,
  CorporateSponsor,
  IndividualSponsor,
  WaysToSponsor,
  WhereMoneyGoes,
  WhySponsor,
} from '@/components/sections/Sponsorship';
import { FinalCta } from '@/components/sections/FinalCta';
import { links } from '@/content/links';
import { Heart } from '@/components/site/Icons';
import { ButtonLink, SmartLink } from '@/components/ui';
import { FootnoteScope, Footnotes } from '@/components/footnotes';

export const metadata: Metadata = {
  title: 'Sponsors',
  description:
    'Support the long-term maintenance and development of MapLibre through sponsorship, donations or in-kind contributions.',
};

const NOTES = ['sponsor-logos', 'fiscal-host', 'map-data'] as const;

export default function SponsorsPage() {
  return (
    <FootnoteScope keys={NOTES}>
      <SectionBar section="community" tone="dark" />
      <ScrollStatement
        id="sponsors-title"
        eyebrow="Sponsors"
        accent="#f58ac6"
        statement="People and organizations of every size *depend on MapLibre. Individual and corporate sponsorship *pays its *maintainers, keeps releases coming and funds new work, with every expense made *public."
      >
        <div className="ml-btn-row">
          <ButtonLink href="#individual">
            <Heart size={16} /> Sponsor as an individual
          </ButtonLink>
          <ButtonLink href="#tiers" variant="glass">
            Sponsor as an organization
          </ButtonLink>
        </div>
        <p className="ml-small ml-manifesto__contact">
          Questions? <SmartLink href={links.sponsorEmail}>sponsor@maplibre.org</SmartLink>
        </p>
      </ScrollStatement>
      <WhySponsor />
      <WaysToSponsor />
      <IndividualSponsor />
      <CorporateSponsor />
      <SponsorBand />
      <AdvisoryCouncil />
      <WhereMoneyGoes />
      <FinalCta
        id="next-title"
        title="Ready to sponsor MapLibre?"
        lead="Tell us about your organization and we’ll find the right tier, or give in any amount today."
        primary={{ href: links.sponsorEmail, label: 'Talk to us' }}
        secondary={{ href: links.openCollective, label: 'Give on Open Collective' }}
        tertiary={{ href: '/community/contribute/', label: 'Or contribute' }}
      />
      <Footnotes keys={NOTES} />
      <SnapPage />
    </FootnoteScope>
  );
}
