'use client';

import { useState } from 'react';

/** The design system's switch (role="switch", .ml-toggle), live, with its label. */
export function LiveSwitch({ label, initial = false, disabled }: { label: string; initial?: boolean; disabled?: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <label className="ml-dswitch">
      <button type="button" role="switch" aria-checked={on} className="ml-toggle" disabled={disabled} onClick={() => setOn(!on)}>
        <span aria-hidden />
      </button>
      <span>
        {label}
        <small>{disabled ? 'Unavailable' : on ? 'On' : 'Off'}</small>
      </span>
    </label>
  );
}
