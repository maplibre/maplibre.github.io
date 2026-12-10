import type { TrustedCompany } from '@/content/makewith';
import { makewith } from '@/content/makewith';
import { SmartLink, SectionHeader } from '@/components/ui';
import { ProofStats } from './ProofStats';
import { FootnoteRef } from '@/components/footnotes';

const base = import.meta.env.PUBLIC_BASE_PATH ?? '';

function Row({ items, reverse, duration }: { items: TrustedCompany[]; reverse?: boolean; duration: number }) {
  // The list is rendered twice so the CSS animation can loop seamlessly; the copy is hidden from AT.
  const set = (copy: boolean) =>
    items.map((c) => (
      <li key={`${copy ? 'b' : 'a'}-${c.name}`} aria-hidden={copy || undefined}>
        <SmartLink href={c.href} className="ml-trusted__logo" tabIndex={copy ? -1 : undefined} title={`${c.name} — ${c.product}`}>
          <img src={`${base}${c.logo}`} alt="" width={40} height={40} loading="lazy" />
          <span>{c.name}</span>
        </SmartLink>
      </li>
    ));
  return (
    <div className="ml-trusted__row" data-reverse={reverse || undefined} style={{ ['--dur' as string]: `${duration}s` }}>
      <ul className="ml-trusted__track">
        {set(false)}
        {set(true)}
      </ul>
    </div>
  );
}

/** "Built with MapLibre": three rows of logos drifting in alternating directions, grey until hovered. */
export function TrustedBy() {
  const list = makewith.trusted;
  const q = Math.ceil(list.length / 3);
  const rows = [0, 1, 2].map((i) => list.slice(i * q, (i + 1) * q)).filter((r) => r.length);
  return (
    <section className="ml-trusted" data-theme="paper" data-nav-theme="light" aria-labelledby="trusted-title">
      <div className="ml-container ml-container--wide">
        <SectionHeader
          size="display"
          id="trusted-title"
          eyebrow="Built with MapLibre"
          title="Teams around the world build on MapLibre."
          lead={
            <>
              Airlines, logistics, weather, travel and public-transport apps among them. The Make with MapLibre directory lists{' '}
              {makewith.counts.products} products.
              <FootnoteRef k="trusted" />
            </>
          }
        />
      </div>
      <div className="ml-trusted__rows">
        {rows.map((r, i) => (
          <Row key={i} items={r} duration={[70, 84, 76][i]} reverse={i % 2 === 1} />
        ))}
      </div>
      <ProofStats />
    </section>
  );
}
