'use client';

import { Panel } from '@/components/site/Nav';
import { navGroups } from '@/components/site/nav-data';

/** The site's real Products mega menu panel, rendered open for the navigation example. */
export function NavPanelSpecimen() {
  const products = navGroups.find((g) => g.label === 'Products') ?? navGroups[0];
  return (
    <div className="ml-mpanel ml-navspec__panel" data-open="true">
      <Panel g={products} onNavigate={() => {}} />
    </div>
  );
}
