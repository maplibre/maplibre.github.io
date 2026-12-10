'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

const StepContext = createContext(0);
/** Current step of the enclosing StickyStory (for live visuals that react to the story). */
export const useStoryStep = () => useContext(StepContext);

export interface Step {
  kicker: string;
  title: string;
  body: string;
}

/**
 * Scroll-telling: copy scrolls on one side while the visual stays pinned on the other.
 * `visual` can read the active step through useStoryStep().
 */
export function StickyStory({
  heading,
  steps,
  visual,
  tone = 'dark',
}: {
  heading: string;
  steps: Step[];
  visual: ReactNode;
  tone?: 'dark' | 'light';
}) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <StepContext.Provider value={active}>
      <section className="ml-pstory" data-scene data-theme={tone} data-nav-theme={tone} data-showcase>
        <div className="ml-container ml-container--wide">
          <h2 className="ml-pstory__heading">{heading}</h2>
          <div className="ml-pstory__grid">
            <ol className="ml-pstory__steps">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  ref={(el) => void (refs.current[i] = el)}
                  data-step={i}
                  data-active={i === active}
                  className="ml-pstory__step"
                >
                  <p className="ml-pstory__kicker">
                    <span>{String(i + 1).padStart(2, '0')}</span> {s.kicker}
                  </p>
                  <h3>{s.title}</h3>
                  <p className="ml-pstory__body">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="ml-pstory__visual">
              <div className="ml-pstory__frame">{visual}</div>
              <div className="ml-pstory__progress" aria-hidden>
                {steps.map((s, i) => (
                  <span key={s.title} data-active={i <= active} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </StepContext.Provider>
  );
}
