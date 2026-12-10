/** Data imported from Make with MapLibre by scripts/import-makewith.py (server-only). */
import data from './generated/makewith.json';

export interface TrustedCompany {
  name: string;
  product: string;
  logo: string;
  href: string;
}

export const makewith = data as {
  attribution: string;
  license: string;
  licenseUrl: string;
  counts: { products: number; libraries: number; basemaps: number; services: number; makers: number };
  categories: { slug: string; name: string; count: number }[];
  trusted: TrustedCompany[];
};
