'use client';

import { useEffect } from 'react';
import { settleOnto } from '@/lib/snap';

/** The fixed top menu and the sticky section bar: what covers the top of the window. */
const OVERLAY = '.ml-nav, .ml-devnav';
/** A scroll that starts this soon after a wheel, key, touch or click is the reader's. */
const INPUT_MS = 400;

/**
 * One-way settle onto one section (About's "In this section" tiles): a downward scroll out of the
 * hero that stops with the section's top edge in the last third of the window glides on until the
 * section meets the top of the window (settleOnto). Nothing else moves: upward scrolls, scrolls that
 * start inside that last third or at or past the section, and scrolls that stop further away stay
 * where the reader left them, so any distance can be scrolled either way and nothing is trapped
 * (CSS scroll-snap, even `proximity`, pulls small wheel steps back onto the section in Chrome).
 *
 * Only a scroll the reader made counts (one that starts within INPUT_MS of a wheel, key, touch or
 * click, or while a finger or button is down), never scroll restoration, find-in-page or a script;
 * never while a finger on a touch screen or a mouse button is still down (a trackpad gives no such
 * signal; without scrollend, a pause over 300 ms counts as a stop); never when it would push a keyboard-focused
 * control under the top menu and section bar. Reduced motion: off. The
 * section's scroll-margin-top (base.css) places /about/#who on the same spot.
 */
export function SettleOn({ id }: { id: string }) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let from = window.scrollY; // where the scroll now ending started
    let lastInput = -Infinity; // when the reader last wheeled, pressed a key, touched or clicked
    let byReader = false; // the scroll now ending was started by the reader
    let held = false; // a finger or a mouse button is down (a drag, a resting finger)
    let gliding = false;
    let timer = 0;

    // the scroll position that puts the section where an anchor link puts it
    const target = () => {
      const el = document.getElementById(id);
      if (!el) return null;
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      return Math.round(el.getBoundingClientRect().top + window.scrollY - pad - margin);
    };

    // true if moving the page up by `d` would push the keyboard-focused control (now on screen,
    // outside the section and the fixed bars) under the top menu and section bar; focus a click
    // left behind (not :focus-visible) is not the reader's place on the page
    const hidesFocus = (d: number) => {
      const active = document.activeElement;
      if (!(active instanceof HTMLElement) || active === document.body) return false;
      if (!active.matches(':focus-visible')) return false;
      if (document.getElementById(id)?.contains(active) || active.closest(OVERLAY)) return false;
      const cover = Math.max(0, ...[...document.querySelectorAll(OVERLAY)].map((e) => e.getBoundingClientRect().bottom));
      const r = active.getBoundingClientRect();
      if (r.bottom <= cover || r.top >= window.innerHeight) return false; // off screen: nothing to keep in view
      return r.top - d < cover;
    };

    // any reader input also ends it, so a glide that never scrolled cannot swallow their next stop
    const endGlide = () => {
      gliding = false;
    };

    const settle = () => {
      const y = window.scrollY;
      const start = from;
      from = y;
      const reader = byReader;
      byReader = false;
      if (gliding) return endGlide(); // the end of our own glide
      if (!reader || held || reduce.matches) return;
      const to = target();
      if (to == null || !settleOnto(start, y, to, window.innerHeight) || hidesFocus(to - y)) return;
      gliding = true;
      window.scrollTo({ top: to, behavior: 'smooth' });
    };

    const onInput = () => {
      lastInput = performance.now();
      if (gliding) endGlide(); // the reader took over: their own stop is judged as theirs
    };
    // typing in a field is not scrolling the page
    const onKey = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      onInput();
    };
    const onPress = (e: Event) => {
      // a finger is tracked by its touch events: browsers cancel its pointer once they pan
      if ((e as PointerEvent).pointerType !== 'touch') held = true;
      onInput();
    };
    const onTouchStart = () => {
      held = true;
      onInput();
    };
    const onPointerUp = (e: Event) => {
      if ((e as PointerEvent).pointerType !== 'touch') held = false;
    };
    const onTouchEnd = () => {
      held = false;
    };
    // a press whose release never arrives (a context menu, a navigation and back) must not stick
    const onReset = () => {
      held = false;
    };
    const hasScrollEnd = 'onscrollend' in window;
    const onScroll = () => {
      if (held || performance.now() - lastInput < INPUT_MS) byReader = true;
      if (hasScrollEnd) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 300);
    };
    const passive = { passive: true } as const;
    const listeners: [string, (e: Event) => void][] = [
      ['scroll', onScroll],
      ['wheel', onInput],
      ['keydown', onKey],
      ['blur', onReset],
      ['pageshow', onReset],
      ['touchstart', onTouchStart],
      ['touchend', onTouchEnd],
      ['touchcancel', onTouchEnd],
      ['pointerdown', onPress],
      ['pointerup', onPointerUp],
      ['pointercancel', onPointerUp],
    ];
    if (hasScrollEnd) listeners.push(['scrollend', settle]);
    for (const [t, f] of listeners) window.addEventListener(t, f, passive);
    return () => {
      window.clearTimeout(timer);
      for (const [t, f] of listeners) window.removeEventListener(t, f);
    };
  }, [id]);
  return null;
}
