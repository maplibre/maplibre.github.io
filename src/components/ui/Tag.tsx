/**
 * A small label; `kind` styles it as a maintainer tag (official project, MapLibre organization, community).
 */
import type { ReactNode } from 'react';
import type { Maintainer } from '@/content/projects';

export function Tag({ children, kind }: { children: ReactNode; kind?: Maintainer }) {
  return <span className={`ml-tag ${kind ? `ml-tag--${kind}` : ''}`.trim()}>{children}</span>;
}
