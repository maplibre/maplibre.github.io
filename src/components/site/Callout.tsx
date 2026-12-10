import type { ReactNode } from 'react';

type CalloutKind = 'note' | 'tip' | 'important' | 'warning' | 'error' | 'success';

/** Default label per kind; the first five match GitHub's Markdown alerts (NOTE … CAUTION). */
const CALLOUT_LABEL: Record<CalloutKind, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  error: 'Error',
  success: 'Done',
};

/** One shape per kind, so a callout reads without its colour: 24 px grid, 1.75 px stroke. */
const ICON: Record<CalloutKind, ReactNode> = {
  // i in a circle
  note: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </>
  ),
  // light bulb
  tip: (
    <>
      <path d="M9 17.5h6M10 20.5h4" />
      <path d="M8.6 14.6A5.8 5.8 0 1 1 15.4 14.6c-.6.5-.9 1.2-.9 2v.9h-5v-.9c0-.8-.3-1.5-.9-2z" />
    </>
  ),
  // speech bubble with an exclamation mark
  important: (
    <>
      <path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z" />
      <path d="M12 8v3.5M12 13.9v.1" />
    </>
  ),
  // triangle with an exclamation mark
  warning: (
    <>
      <path d="M10.6 4.3 2.9 17.6A1.6 1.6 0 0 0 4.3 20h15.4a1.6 1.6 0 0 0 1.4-2.4L13.4 4.3a1.6 1.6 0 0 0-2.8 0z" />
      <path d="M12 9.5v4M12 16.4v.1" />
    </>
  ),
  // octagon with a cross
  error: (
    <>
      <path d="M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3z" />
      <path d="m9.5 9.5 5 5M14.5 9.5l-5 5" />
    </>
  ),
  // circle with a check
  success: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.2 12.3 2.6 2.6 5-5.4" />
    </>
  ),
};

/**
 * A callout lifts one piece of information out of the flow. Every kind has its own icon, label and
 * colour, so it never depends on colour alone. Static callouts are role="note"; pass `live` for one
 * that appears after an action (errors become role="alert", the rest role="status").
 */
export function Callout({
  kind = 'note',
  title,
  live = false,
  children,
}: {
  kind?: CalloutKind;
  /** Replaces the default label, e.g. "Requires PostGIS 3". Keep it short. */
  title?: string;
  live?: boolean;
  children: ReactNode;
}) {
  const role = live ? (kind === 'error' ? 'alert' : 'status') : 'note';
  return (
    <div className="ml-callout" data-kind={kind} role={role}>
      <span className="ml-callout__chip" aria-hidden>
        <svg
          className="ml-callout__icon"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {ICON[kind]}
        </svg>
      </span>
      <div className="ml-callout__body">
        <strong className="ml-callout__label">{title ?? CALLOUT_LABEL[kind]}</strong>
        <div className="ml-callout__text">{children}</div>
      </div>
    </div>
  );
}
