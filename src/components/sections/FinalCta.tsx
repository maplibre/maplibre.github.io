'use client';

import type { ReactNode } from 'react';
import { LiveMap } from '@/components/maps/LiveMap';
import { ButtonLink, ButtonRow } from '@/components/ui';
import { STYLE } from '@/lib/mapStyles';
import { links } from '@/content/links';

interface Action {
  href: string;
  label: string;
  icon?: ReactNode;
}

/** Closing section over the spinning globe; home uses the defaults, overview pages pass their own copy. */
export function FinalCta({
  id = 'final-title',
  title = 'Make your next map with MapLibre.',
  lead,
  // Home ends where the hero began: the same two buttons, plus a way into the community.
  primary = { href: '/developers/quickstart/', label: 'Start building' },
  secondary = { href: '/#ecosystem', label: 'See what’s included' },
  tertiary = { href: links.slack, label: 'Join Slack' },
}: {
  id?: string;
  title?: string;
  lead?: string;
  primary?: Action;
  secondary?: Action;
  /** Optional third, quieter action (a text link). */
  tertiary?: Action | null;
}) {
  return (
    <section className="ml-final" data-theme="dark" data-nav-theme="dark" aria-labelledby={id}>
      <LiveMap
        className="ml-final__map"
        label="Rotating globe rendered with MapLibre GL JS"
        style={STYLE.dark}
        camera={{ center: [100, 18], zoom: 1.9 }}
        globe
        sky="night"
        motion="spin"
      />
      <div className="ml-final__fade" aria-hidden />
      <div className="ml-final__content ml-container">
        <h2 id={id} className="ml-final__title">
          {title}
        </h2>
        {lead && <p className="ml-final__lead">{lead}</p>}
        <ButtonRow center>
          <ButtonLink href={primary.href} arrow>
            {primary.label}
          </ButtonLink>
          <ButtonLink href={secondary.href} variant="glass" icon={secondary.icon}>
            {secondary.label}
          </ButtonLink>
          {tertiary && (
            <ButtonLink href={tertiary.href} variant="ghost" icon={tertiary.icon}>
              {tertiary.label}
            </ButtonLink>
          )}
        </ButtonRow>
      </div>
    </section>
  );
}
