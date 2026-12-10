'use client';

/**
 * Community hero: a drifting wall of GitHub avatars of the people who opted into the maplibre.org
 * community map. Decorative (the map on /community/contribute/ is the real, interactive list), so it
 * is hidden from assistive tech. Columns drift up and down at different speeds; reduced motion stops it.
 */
export function FaceMosaic({
  members,
  columns = 7,
  perColumn = 6,
}: {
  members: { github: string }[];
  columns?: number;
  perColumn?: number;
}) {
  const faces = members.slice(0, columns * perColumn);
  const cols = Array.from({ length: columns }, (_, c) => faces.filter((_, i) => i % columns === c));
  return (
    <div className="ml-faces-wall" aria-hidden style={{ ['--cols' as string]: columns }}>
      {cols.map((col, c) => (
        <div key={c} className="ml-faces-wall__col" style={{ ['--c' as string]: c }}>
          {/* Doubled so the drift loops without a visible seam */}
          {[...col, ...col].map((m, i) => (
            <img
              key={`${m.github}-${i}`}
              src={`https://github.com/${encodeURIComponent(m.github)}.png?size=96`}
              alt=""
              width={72}
              height={72}
              loading="lazy"
              decoding="async"
              // An account that was renamed or removed has no avatar: drop its tile instead of
              // showing a broken image.
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
