'use client';

import type { ReactNode } from 'react';
import type { Target } from './codegen';
import type { Frame, Platform } from './config';

/* ---------- Device picker entries and the stage frames (browser, phones, tablets, in-dash) ---------- */

export const DEVICES: { id: Platform; label: string; icon: ReactNode; target?: Target; forms?: [string, string] }[] = [
  {
    id: 'browser',
    label: 'Browser',
    target: 'html',
    icon: (
      // Globe: the web
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.8 2.6 4 5.6 4 9s-1.2 6.4-4 9M12 3C9.2 5.6 8 8.6 8 12s1.2 6.4 4 9" />
      </svg>
    ),
  },
  {
    id: 'ios',
    label: 'iOS',
    target: 'ios',
    forms: ['iPhone', 'iPad'],
    icon: (
      // Apple (iOS)
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.6-1-2.6-3.9ZM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4Z" />
      </svg>
    ),
  },
  {
    id: 'android',
    label: 'Android',
    target: 'android',
    forms: ['Phone', 'Tablet'],
    icon: (
      // Android robot head
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M3 17.5a9 9 0 0 1 18 0Z" />
        <path d="m6.6 9.4-2-3.3M17.4 9.4l2-3.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="8.6" cy="13.8" r="1.1" fill="var(--studio-ibg, #1c1f26)" />
        <circle cx="15.4" cy="13.8" r="1.1" fill="var(--studio-ibg, #1c1f26)" />
      </svg>
    ),
  },
  {
    id: 'embedded',
    label: 'Embedded',
    target: 'android',
    icon: (
      // Microcontroller: embedded / automotive
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
        <path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5" />
      </svg>
    ),
  },
];
/* ---------- Device frame ---------- */

export function DeviceChrome({
  device,
  landscape,
  url,
  children,
}: {
  device: Frame;
  landscape: boolean;
  url: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`ml-sdev ml-sdev--${device}`} data-orient={landscape ? 'landscape' : 'portrait'}>
      {device === 'browser' && (
        <div className="ml-sdev__bar" aria-hidden>
          <span className="ml-sdev__lights">
            <i />
            <i />
            <i />
          </span>
          <span className="ml-sdev__url">{url}</span>
        </div>
      )}
      {device === 'embedded' && (
        <div className="ml-sdev__hud" aria-hidden>
          <strong>12:04</strong>
          <span>22°C</span>
        </div>
      )}
      <div className="ml-sdev__screen">
        {children}
        {device === 'iphone' && (
          <>
            <span className="ml-sdev__island" aria-hidden />
            <span className="ml-sdev__status ml-sdev__status--ios" aria-hidden>
              <b>9:41</b>
              <i className="ml-sdev__batt" />
            </span>
            <span className="ml-sdev__home" aria-hidden />
          </>
        )}
        {device === 'android' && (
          <>
            <span className="ml-sdev__punch" aria-hidden />
            <span className="ml-sdev__status ml-sdev__status--android" aria-hidden>
              <b>12:30</b>
              <i className="ml-sdev__batt" />
            </span>
            <span className="ml-sdev__navbar" aria-hidden>
              <i />
            </span>
          </>
        )}
        {device === 'ipad' && (
          <>
            <span className="ml-sdev__status ml-sdev__status--ios ml-sdev__status--tablet" aria-hidden>
              <b>9:41</b>
              <i className="ml-sdev__batt" />
            </span>
            <span className="ml-sdev__home ml-sdev__home--tablet" aria-hidden />
          </>
        )}
        {device === 'atablet' && (
          <>
            <span className="ml-sdev__status ml-sdev__status--android ml-sdev__status--tablet" aria-hidden>
              <b>12:30</b>
              <i className="ml-sdev__batt" />
            </span>
            <span className="ml-sdev__navbar" aria-hidden>
              <i />
            </span>
          </>
        )}
      </div>
    </div>
  );
}
