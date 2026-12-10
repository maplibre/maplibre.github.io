'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { links } from '@/content/links';
import { ArrowUpRight, Chevron, Globe } from '@/components/site/Icons';
import { SmartLink } from '@/components/ui';

type View = 'AGENDA' | 'WEEK' | 'MONTH';

const VIEWS: { id: View; label: string }[] = [
  { id: 'AGENDA', label: 'Schedule' },
  { id: 'WEEK', label: 'Week' },
  { id: 'MONTH', label: 'Month' },
];

const ID = encodeURIComponent(links.calendarId);
/** The calendar's public iCal feed, URL-encoded so it can be passed on to another calendar app. */
const ICS = encodeURIComponent(`https://calendar.google.com/calendar/ical/${ID}/public/basic.ics`);
/** Until the page knows the visitor's time zone, show the calendar's own. */
const DEFAULT_TZ = 'Asia/Kolkata';

/** Every IANA time zone the browser knows (all modern browsers); a short list where it cannot say. */
const zones = (): string[] => {
  const all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone');
  return all?.length
    ? all
    : [
        'UTC',
        'Europe/London',
        'Europe/Berlin',
        'America/New_York',
        'America/Los_Angeles',
        'Asia/Kolkata',
        'Asia/Tokyo',
        'Australia/Sydney',
      ];
};
const zoneLabel = (z: string) => z.replace(/_/g, ' ').replace('/', ' / ');

const embedUrl = (view: View, tz: string) =>
  `https://calendar.google.com/calendar/embed?src=${ID}&ctz=${encodeURIComponent(tz)}&mode=${view}` +
  '&showTitle=0&showPrint=0&showCalendars=0&showTabs=0&showTz=1&wkst=2&bgcolor=%23ffffff';

/** "GMT−8", "GMT+5:30": the zone's offset from GMT right now, as the browser words it. */
const offsetOf = (z: string) => {
  try {
    return (
      new Intl.DateTimeFormat('en', { timeZone: z, timeZoneName: 'shortOffset' })
        .formatToParts(new Date())
        .find((p) => p.type === 'timeZoneName')?.value ?? ''
    ).replace('-', '\u2212');
  } catch {
    return '';
  }
};

/**
 * A combo box for the time zone: type to search (any part of the city or region), arrow keys and
 * Enter or a click to choose, Escape to close. Each zone shows its offset from GMT.
 */
function ZoneSelect({ value, zones, onChange }: { value: string; zones: string[]; onChange: (z: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const offsets = useMemo(() => (open ? new Map(zones.map((z) => [z, offsetOf(z)])) : new Map<string, string>()), [open, zones]);
  const q = query
    .trim()
    .toLowerCase()
    .replace(/[\s/_]+/g, ' ');
  const shown = useMemo(
    () =>
      q
        ? zones.filter((z) =>
            zoneLabel(z)
              .toLowerCase()
              .replace(/[\s/_]+/g, ' ')
              .includes(q),
          )
        : zones,
    [q, zones],
  );
  const choose = (z: string) => {
    onChange(z);
    setOpen(false);
    setQuery('');
  };
  // keep the highlighted zone in view while arrowing through a long list
  useEffect(() => {
    if (open) list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, active, shown]);
  // opening starts on the chosen zone
  useEffect(() => {
    if (open) setActive(Math.max(0, shown.indexOf(value)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on opening: re-running on `shown` or `value` would move the highlight back while the visitor types
  }, [open]);

  return (
    <div className="ml-zone">
      <label className="ml-small ml-muted" htmlFor={`${id}-input`}>
        Time zone
      </label>
      <div className="ml-zone__field" data-open={open || undefined}>
        <Globe size={16} />
        <input
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && shown[active] ? `${id}-${active}` : undefined}
          value={open ? query : zoneLabel(value)}
          placeholder={open ? zoneLabel(value) : 'Search time zones'}
          spellCheck={false}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(Math.max(a + (e.key === 'ArrowDown' ? 1 : -1), 0), Math.max(shown.length - 1, 0)));
            } else if (e.key === 'Enter' && open && shown[active]) {
              e.preventDefault();
              choose(shown[active]);
            } else if (e.key === 'Escape') {
              setOpen(false);
              setQuery('');
            }
          }}
        />
        <Chevron size={12} />
        {open && (
          <ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label="Time zones"
            className="ml-zone__list"
            data-surface="default-light"
          >
            {shown.length === 0 && <li className="ml-zone__none">No time zone matches “{query}”.</li>}
            {shown.map((z, i) => (
              <li
                key={z}
                id={`${id}-${i}`}
                role="option"
                aria-selected={z === value}
                data-active={i === active}
                // mousedown keeps the focus in the input, so the choice lands before the list closes
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(z);
                }}
                onMouseMove={() => setActive(i)}
              >
                <span>{zoneLabel(z)}</span>
                <small>{offsets.get(z)}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * The public MapLibre community calendar (Google Calendar), embedded in the visitor's own time
 * zone (the browser's by default, any IANA zone to choose from; Google shows it under the frame):
 * upcoming meetings first (schedule), or a week or month view, with links to add it to any calendar app beside the time zone. The frame loads
 * only when it comes near the screen (loading="lazy").
 */
export function CommunityCalendar() {
  const [view, setView] = useState<View>('AGENDA');
  const [tz, setTz] = useState(DEFAULT_TZ);
  useEffect(() => {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (local) setTz(local);
  }, []);
  const [list, setList] = useState<string[]>([DEFAULT_TZ]);
  useEffect(() => {
    const z = zones();
    setList((cur) => [...new Set([...cur, ...z])].sort());
  }, []);
  // the browser's zone joins the list even if the browser does not list it itself
  const options = list.includes(tz) ? list : [...list, tz].sort();

  return (
    <div className="ml-ccal">
      <div className="ml-ccal__bar">
        <div className="ml-ccal__add">
          <SmartLink className="ml-btn ml-btn--sm" href={`https://calendar.google.com/calendar/r?cid=${ID}`}>
            Add to Google Calendar <ArrowUpRight size={13} />
          </SmartLink>
          <SmartLink
            className="ml-btn ml-btn--sm ml-btn--ghost"
            href={`https://outlook.office.com/calendar/0/addfromweb?url=${ICS}&name=${encodeURIComponent('MapLibre community calendar')}`}
            title="Opens Outlook on the web (Microsoft 365 and outlook.com) to subscribe"
          >
            Add to Outlook <ArrowUpRight size={13} />
          </SmartLink>
          <SmartLink
            className="ml-btn ml-btn--sm ml-btn--ghost"
            href={`https://calendar.google.com/calendar/ical/${ID}/public/basic.ics`}
            title="Works with Apple Calendar, Outlook and any app that reads iCal"
          >
            Subscribe (iCal) <ArrowUpRight size={13} />
          </SmartLink>
        </div>
        <ZoneSelect value={tz} zones={options} onChange={setTz} />
        <div className="ml-segmented ml-ccal__views" role="group" aria-label="Calendar view">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <div className="ml-ccal__frame">
        <iframe
          key={`${view}-${tz}`}
          src={embedUrl(view, tz)}
          title="MapLibre community calendar"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
}
