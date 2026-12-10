'use client';

import { useEffect } from 'react';
import { easeOutQuart } from '@/lib/ease';
import { prefersReducedMotion } from '@/lib/motion';
import { pageTarget, snapTarget, type Chapter } from '@/lib/snap';
import { islandSelector } from '@/lib/islands/dom';

const GLIDE_MS = 650;

/** True if the wheel event will scroll something inside the page (a code block, a list) instead. */
function scrollsInside(target: EventTarget | null, dy: number) {
  for (let el = target as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
  }
  return false;
}

/**
 * Chapter paging for the home page, in the spirit of fullPage.js but without trapping anyone:
 *
 *  - Wheel: one gesture glides a whole screen-height chapter (eased, ~0.85 s). Chapters taller than
 *    the screen — the pinned product story and the exploded map — scroll natively, and the gesture
 *    at their edge pages on. Ctrl/⌘-wheel (map zoom), horizontal wheels and scrollable panels inside
 *    the page are left alone; a trackpad's momentum after a glide is absorbed, not turned into more pages.
 *  - Touch, keyboard and scrollbar: native scrolling; once it stops with a chapter boundary across
 *    the screen, the page settles onto the chapter being scrolled into.
 *  - Reduced motion: nothing (plain scrolling).
 */
export function SectionSnap({ selector }: { selector: string }) {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    let gliding = false;
    let locked = false; // absorbing the rest of the swipe that started a glide
    let lockedAt = 0;
    let native = false; // this swipe has been scrolling a tall chapter natively
    // Trackpads send a stream of small wheel events, then a noisy, decaying momentum tail. A swipe
    // pages once it has moved INTENT_PX; the rest of it, tail included, is absorbed until it pauses
    // (QUIET_MS) or a new swipe clearly accelerates on top of it.
    let lastT = 0;
    let acc = 0;
    let timer = 0;
    let lastY = window.scrollY;
    let dir = 0;
    let touching = false;

    // Sections rendered by islands sit in an <ml-island> wrapper: look through it
    const chapterSelector = islandSelector(selector);
    const chapters = (): Chapter[] =>
      [...document.querySelectorAll<HTMLElement>(chapterSelector)]
        // an island wrapper (display: contents) has no box of its own: its section is the chapter
        .filter((el) => el.tagName !== 'ML-ISLAND' && getComputedStyle(el).display !== 'contents')
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            top: Math.round(r.top + window.scrollY),
            h: Math.round(r.height),
            leaveUp: el.dataset.pageUp === 'leave',
            join: el.classList.contains('ml-snap-join'),
          };
        })
        .filter((c) => c.h > 0)
        // a section that shares the first screen with a short hero (.ml-snap-join) is one chapter with it
        .reduce<Chapter[]>((list, { join, ...c }) => {
          const prev = list[list.length - 1];
          if (join && prev) prev.h = c.top + c.h - prev.top;
          else list.push(c);
          return list;
        }, []);

    const glide = (to: number) => {
      cancelAnimationFrame(raf);
      const from = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      to = Math.max(0, Math.min(max, to));
      if (Math.abs(to - from) < 2) return;
      gliding = true;
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / GLIDE_MS);
        // easeOutQuart starts at speed, so the page answers the swipe at once, then settles gently
        window.scrollTo({ top: from + (to - from) * easeOutQuart(p), behavior: 'instant' as ScrollBehavior });
        if (p < 1) raf = requestAnimationFrame(step);
        else {
          gliding = false;
          lastY = window.scrollY;
        }
      };
      raf = requestAnimationFrame(step);
    };

    const GAP_MS = 140; // events further apart than this are separate gestures
    const QUIET_MS = 200; // a pause this long ends a swipe's momentum
    const INTENT_PX = 12;
    // Recent wheel sizes: a momentum tail holds steady or shrinks (with some noise); a new swipe on
    // top of it accelerates. Comparing averages of the last few events with the few before tells
    // them apart without being fooled by one noisy event (the idea behind Lethargy.js).
    const recent: number[] = [];
    const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
    const accelerating = () => {
      // a swipe's own ramp-up accelerates too: only a gesture that starts well after the page
      // began can be a new one
      if (performance.now() - lockedAt < 500) return false;
      if (recent.length < 8) return false;
      const now4 = avg(recent.slice(-4));
      const before4 = avg(recent.slice(-8, -4));
      return now4 > 6 && now4 > before4 * 1.6;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) < Math.abs(e.deltaX) || e.deltaY === 0) return;
      // the event's own time (when the hardware sent it), so a busy main thread does not split a swipe
      const now = e.timeStamp || performance.now();
      // lines or pages (a classic mouse wheel) count as a full step
      const dy = e.deltaMode === 0 ? e.deltaY : e.deltaY * 40;
      const gap = now - lastT;
      lastT = now;
      if (gap > GAP_MS) {
        acc = 0;
        recent.length = 0;
      }
      if (gap >= QUIET_MS) native = false;
      recent.push(Math.abs(dy));
      if (recent.length > 12) recent.shift();
      if (gliding) {
        if (!locked) lockedAt = now;
        locked = true;
        return e.preventDefault();
      }
      if (locked) {
        // still the swipe that paged: absorb it until it pauses or a new swipe clearly starts
        if (gap < QUIET_MS && !accelerating()) return e.preventDefault();
        locked = false;
        recent.length = 0;
        recent.push(Math.abs(dy));
      }
      if (scrollsInside(e.target, e.deltaY)) return;
      const to = pageTarget(window.scrollY, window.innerHeight, chapters(), Math.sign(dy));
      if (to == null) {
        acc = 0;
        native = true;
        return; // native scrolling inside a tall chapter
      }
      e.preventDefault();
      // a swipe that scrolled a tall chapter to its edge stops there; the next swipe pages on
      if (native) {
        if (gap < QUIET_MS && !accelerating()) return;
        native = false;
      }
      // a small nudge (the first events of a swipe) waits until the swipe shows intent
      acc = Math.sign(acc) === Math.sign(dy) ? acc + dy : dy;
      if (Math.abs(acc) < INTENT_PX) return;
      acc = 0;
      locked = true;
      lockedAt = now;
      glide(to);
    };

    const settle = () => {
      if (gliding || touching) return;
      const active = document.activeElement as HTMLElement | null;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) return;
      const to = snapTarget(
        window.scrollY,
        window.innerHeight,
        chapters().map((c) => c.top),
        dir,
      );
      if (to != null) glide(to);
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 1) dir = Math.sign(y - lastY);
      lastY = y;
      window.clearTimeout(timer);
      if (!gliding) timer = window.setTimeout(settle, 280);
    };
    const stopGlide = () => {
      if (!gliding) return;
      cancelAnimationFrame(raf);
      gliding = false;
    };
    const onTouchStart = () => {
      touching = true;
      stopGlide();
    };
    const onTouchEnd = () => {
      touching = false;
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 280);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', stopGlide);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', stopGlide);
    };
  }, [selector]);
  return null;
}
