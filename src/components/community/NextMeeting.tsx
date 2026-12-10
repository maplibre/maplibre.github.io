'use client';

import { useEffect, useState } from 'react';
import { links, newsCategoryHref } from '@/content/links';
import { ButtonLink, Card } from '@/components/ui';

/** The second Wednesday of the given month (UTC dates; the meeting is in the European evening). */
function secondWednesday(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (3 - first.getUTCDay() + 7) % 7; // days to the first Wednesday
  return new Date(Date.UTC(year, month, 1 + offset + 7));
}

/** The next usual meeting date, worked out in the browser so a static page never shows a past one. */
export function nextMeeting(now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let d = secondWednesday(now.getUTCFullYear(), now.getUTCMonth());
  if (d.getTime() < today) d = secondWednesday(now.getUTCFullYear(), now.getUTCMonth() + 1);
  return d;
}

export function NextMeeting() {
  const [d, setD] = useState<Date | null>(null);
  useEffect(() => setD(nextMeeting()), []);
  const fmt = (o: Intl.DateTimeFormatOptions) => d?.toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
  return (
    <Card className="ml-meeting">
      <div className="ml-meeting__cal" aria-hidden>
        <span className="ml-meeting__mon">{fmt({ month: 'short' }) ?? 'Monthly'}</span>
        <span className="ml-meeting__day">{fmt({ day: 'numeric' }) ?? '2nd'}</span>
        <span className="ml-meeting__wd">{fmt({ weekday: 'short' }) ?? 'Wed'}</span>
      </div>
      <div className="ml-meeting__main">
        <p className="ml-meeting__label">Next meeting, usually</p>
        <p className="ml-meeting__date">
          {fmt({ weekday: 'long', day: 'numeric', month: 'long' }) ?? 'The second Wednesday of the month'}
        </p>
        <dl className="ml-meeting__facts">
          <div>
            <dt>When</dt>
            <dd>Second Wednesday, every month</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>Evening, Europe time</dd>
          </div>
          <div>
            <dt>Where</dt>
            <dd>Zoom, open to everyone</dd>
          </div>
          <div>
            <dt>Link</dt>
            <dd>Posted in Slack about a week ahead</dd>
          </div>
        </dl>
        <div className="ml-btn-row ml-meeting__cta">
          <ButtonLink href={links.slack}>Join Slack for the link</ButtonLink>
          <ButtonLink href={newsCategoryHref('steering-committee')} variant="ghost">
            Meeting notes archive
          </ButtonLink>
        </div>
      </div>
    </Card>
  );
}
