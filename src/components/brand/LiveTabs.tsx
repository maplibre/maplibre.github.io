'use client';

import { useState } from 'react';
import { onTabKeys, tabProps } from '@/lib/tabs';

const TABS = ['Web', 'iOS', 'Android', 'Desktop'];

/** A working tab set (WAI-ARIA pattern: arrow keys, Home and End), as used across the site. */
export function LiveTabs({ id }: { id: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="ml-ms-tabs">
      <div className="ml-segmented" role="tablist" aria-label="Platform">
        {TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            {...tabProps(`${id}-tab`, i, active, `${id}-panel`)}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onTabKeys(e, i, TABS.length, setActive, `${id}-tab`)}
          >
            {t}
          </button>
        ))}
      </div>
      <p id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} className="ml-ms-secondary">
        Showing the {TABS[active]} install steps.
      </p>
    </div>
  );
}
