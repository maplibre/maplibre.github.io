'use client';

import { useShuffled } from '@/lib/hooks';

interface Sponsor {
  href: string;
  logo: string;
  name: string;
}

function Tier({ name, sponsors, featured }: { name: string; sponsors: Sponsor[]; featured?: boolean }) {
  // Random order within each tier, as on maplibre.org, so no sponsor is permanently first.
  const { items, ready } = useShuffled(sponsors);
  return (
    <div className={`ml-swall__tier ml-swall__tier--${name.toLowerCase()} ${featured ? 'ml-swall__tier--featured' : ''}`}>
      <h3 className="ml-swall__label">
        {/* Gold and silver lead with a struck-metal coin */}
        {/^(gold|silver)$/i.test(name) && <span className="ml-swall__coin" aria-hidden />}
        <span className="ml-swall__metal">{name} sponsors</span>
      </h3>
      <ul className="ml-swall__grid" data-ready={ready}>
        {items.map((s) => (
          <li key={s.name}>
            {/* eslint-disable-next-line no-restricted-syntax -- raw anchor on purpose: sponsor links carry rel="sponsored" */}
            <a href={s.href} target="_blank" rel="noopener sponsored" className="ml-swall__cell">
              <img src={s.logo} alt={s.name} loading="lazy" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SponsorWall({ gold, silver }: { gold: Sponsor[]; silver: Sponsor[] }) {
  return (
    <div className="ml-swall">
      {gold.length > 0 && <Tier name="Gold" sponsors={gold} featured />}
      {silver.length > 0 && <Tier name="Silver" sponsors={silver} />}
    </div>
  );
}
