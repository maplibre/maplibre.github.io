import { HERO_END_SCRIPT } from '@/lib/heroEnd';

/**
 * Put right after a page hero whose next section is `.ml-snap-join`: the inline script runs as soon
 * as the hero is parsed, before the section after it is painted (src/lib/heroEnd.ts).
 */
export function HeroEndScript() {
  return <script dangerouslySetInnerHTML={{ __html: HERO_END_SCRIPT }} />;
}
