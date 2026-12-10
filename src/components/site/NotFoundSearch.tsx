'use client';

import { Search } from '@/components/site/Icons';

/** Opens the site search (components/site/SiteSearch) from the 404 page. */
export function NotFoundSearch() {
  return (
    <button type="button" className="ml-btn" onClick={() => window.dispatchEvent(new Event('ml:open-search'))}>
      <Search size={16} /> Search the site
    </button>
  );
}
