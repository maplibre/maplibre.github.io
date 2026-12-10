import Link from '@/components/ui/Link';
import type { CSSProperties } from 'react';
import { milestones } from '@/content/about';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Aug 2022" → months since Jan 2020. */
const monthIndex = (d: string) => {
  const [m, y] = d.split(' ');
  return (Number(y) - 2020) * 12 + MONTHS.indexOf(m);
};

/** The axis runs from the founding month to a little past the latest milestone. */
const START = monthIndex(milestones[0].date);
const END = monthIndex(milestones[milestones.length - 1].date) + 6;
/** Position along the line (%), inset so the end labels stay inside the stage. */
const at = (month: number) => 6 + ((month - START) / (END - START)) * 88;
/** Label positions, cycling above and below the line at two heights so clustered stations never collide. */
const LEVELS = [-1, 1, -2, 2];
/** Year ticks for every January on the axis. */
const YEARS = Array.from({ length: Math.floor(END / 12) }, (_, i) => 2021 + i).map((year) => ({
  year,
  x: at((year - 2020) * 12),
}));

/**
 * About hero: "Built in the open, since 2020" as a transit line — milestones placed to scale along
 * a 2020→today axis, each a station with its label on a stem above or below. All milestones come
 * from content/about.ts and link to their news post. The line draws itself and the stations appear
 * in turn (CSS; static under reduced motion). On narrow screens it becomes a vertical line.
 */
export function JourneyRoute() {
  return (
    <div className="ml-journey">
      <div className="ml-journey__line" aria-hidden>
        <span className="ml-journey__now" />
      </div>
      <ul className="ml-journey__years" aria-hidden>
        {YEARS.map((t) => (
          <li key={t.year} style={{ ['--x' as string]: `${t.x}%` } as CSSProperties}>
            {t.year}
          </li>
        ))}
      </ul>
      <ol className="ml-journey__stops">
        {milestones.map((m, i) => {
          const level = LEVELS[i % LEVELS.length];
          const body = (
            <>
              <span className="ml-journey__date">{m.date}</span>
              <span className="ml-journey__title">{m.title}</span>
            </>
          );
          return (
            <li
              key={m.title}
              className="ml-journey__stop"
              data-side={level < 0 ? 'up' : 'down'}
              data-far={Math.abs(level) === 2 || undefined}
              style={
                {
                  ['--x' as string]: `${at(monthIndex(m.date))}%`,
                  ['--xn' as string]: at(monthIndex(m.date)),
                  ['--i' as string]: i,
                } as CSSProperties
              }
            >
              <span className="ml-journey__station" aria-hidden />
              <span className="ml-journey__stem" aria-hidden />
              {'href' in m ? (
                <Link href={m.href} className="ml-journey__card">
                  {body}
                </Link>
              ) : (
                <span className="ml-journey__card">{body}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
