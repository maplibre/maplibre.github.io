'use client';

/**
 * A grid of portraits for imported people (board, team, members), shuffled on the client, each linking to its profile.
 */
import Link from '@/components/ui/Link';
import { useShuffled } from '@/lib/hooks';
import { avatarSrc } from '@/lib/avatars';

interface Person {
  slug: string;
  name: string;
  avatar: string;
  position: string;
}

function Portrait({ p, size }: { p: Person; size: number }) {
  return p.avatar ? (
    <img className="ml-leader__img" src={avatarSrc(p.avatar, size)} alt="" loading="lazy" width={size} height={size} />
  ) : (
    <span className="ml-leader__img ml-leader__img--initials" aria-hidden>
      {p.name
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')}
    </span>
  );
}

/**
 * Portrait grid. Order is randomised on every page load so no one is
 * permanently listed first; all cards share the same dimensions.
 */
export function PeopleGrid({
  people,
  fallbackRole,
  size = 'lg',
}: {
  people: Person[];
  fallbackRole: string;
  size?: 'lg' | 'sm';
}) {
  const { items, ready } = useShuffled(people);
  return (
    <ul className={`ml-leaders ml-leaders--${size}`} data-ready={ready}>
      {items.map((p) => (
        <li key={p.slug}>
          <Link href={`/about/${p.slug}/`} className="ml-leader">
            <span className="ml-leader__frame">
              <Portrait p={p} size={size === 'lg' ? 280 : 160} />
            </span>
            <span className="ml-leader__name">{p.name}</span>
            <span className="ml-leader__role">{p.position || fallbackRole}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
