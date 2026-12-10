import type { CSSProperties, ReactNode } from 'react';

type Theme = 'light' | 'paper' | 'dark';

/**
 * Page section with consistent spacing. `theme` sets colours; the nav adapts to it
 * automatically (paper counts as light).
 */
export function Section({
  id,
  theme = 'light',
  width = 'wide',
  className = '',
  style,
  label,
  labelledBy,
  flushTop,
  fill,
  children,
}: {
  id?: string;
  theme?: Theme;
  width?: 'wide' | 'default' | 'text' | 'none';
  className?: string;
  style?: CSSProperties;
  label?: string;
  labelledBy?: string;
  flushTop?: boolean;
  /** One browser window tall, content centred and clear of the top menu (and section bar). */
  fill?: boolean;
  children: ReactNode;
}) {
  const container =
    width === 'none'
      ? null
      : width === 'text'
        ? 'ml-container--text'
        : width === 'wide'
          ? 'ml-container ml-container--wide'
          : 'ml-container';
  return (
    <section
      id={id}
      className={['ml-section', fill && 'ml-fill', className].filter(Boolean).join(' ')}
      data-theme={theme === 'light' ? undefined : theme}
      data-nav-theme={theme === 'dark' ? 'dark' : 'light'}
      aria-label={label}
      aria-labelledby={labelledBy}
      style={flushTop ? { paddingTop: 0, ...style } : style}
    >
      {container ? <div className={container}>{children}</div> : children}
    </section>
  );
}
