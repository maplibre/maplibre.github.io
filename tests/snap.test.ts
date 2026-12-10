import { describe, expect, it } from 'vitest';
import { snapTarget } from '@/lib/snap';

// Chapters: hero 0–900, a tall one 900–3900, then 3900–4800, 4800–…
const tops = [0, 900, 3900, 4800];
const vh = 900;

describe('snapTarget', () => {
  it('stays put inside a long chapter (no boundary on screen)', () => {
    expect(snapTarget(1500, vh, tops, 1)).toBeNull();
    expect(snapTarget(3000, vh, tops, -1)).toBeNull();
  });
  it('carries on into the next chapter when scrolling down past a boundary', () => {
    expect(snapTarget(3300, vh, tops, 1)).toBe(3900);
  });
  it('undoes a tiny overshoot', () => {
    expect(snapTarget(3050, vh, tops, 1)).toBe(3000); // 50 px into the next chapter: back to the tall one's end
  });
  it('scrolling up settles on the previous chapter, showing its end (or its start if short)', () => {
    expect(snapTarget(3400, vh, tops, -1)).toBe(3000);
    expect(snapTarget(400, vh, tops, -1)).toBe(0);
  });
  it('without a direction, picks whichever chapter has more of the screen', () => {
    expect(snapTarget(4500, vh, tops, 0)).toBe(4800);
    expect(snapTarget(4100, vh, tops, 0)).toBe(3900);
  });
});

import { pageTarget } from '@/lib/snap';

describe('pageTarget (wheel paging)', () => {
  // hero 0–900 · tall pinned chapter 900–3900 · screen chapter 3900–4800 · screen chapter 4800–5700
  const ch = [
    { top: 0, h: 900 },
    { top: 900, h: 3000 },
    { top: 3900, h: 900 },
    { top: 4800, h: 900 },
  ];
  it('pages one screen chapter per gesture', () => {
    expect(pageTarget(0, 900, ch, 1)).toBe(900);
    expect(pageTarget(3900, 900, ch, 1)).toBe(4800);
    expect(pageTarget(4800, 900, ch, -1)).toBe(3900);
  });
  it('lets a tall chapter scroll natively until its end, then pages on', () => {
    expect(pageTarget(900, 900, ch, 1)).toBeNull();
    expect(pageTarget(2000, 900, ch, 1)).toBeNull();
    expect(pageTarget(3000, 900, ch, 1)).toBe(3900);
  });
  it('arriving upwards into a tall chapter shows its end, and scrolls back natively', () => {
    expect(pageTarget(3900, 900, ch, -1)).toBe(3000);
    expect(pageTarget(2500, 900, ch, -1)).toBeNull();
    expect(pageTarget(900, 900, ch, -1)).toBe(0);
  });
  it('lines up a half-shown chapter before paging further', () => {
    expect(pageTarget(3400, 900, ch, 1)).toBe(3900); // middle of screen is in chapter 3, not lined up
    expect(pageTarget(4100, 900, ch, -1)).toBe(3900);
  });
  it('leaves the footer below the last chapter to native scrolling', () => {
    expect(pageTarget(4800, 900, ch, 1)).toBeNull();
    expect(pageTarget(5600, 900, ch, 1)).toBeNull();
  });
});

describe('pageTarget with a forward-only scene', () => {
  const ch = [
    { top: 0, h: 900 },
    { top: 900, h: 3000, leaveUp: true },
    { top: 3900, h: 900 },
  ];
  it('leaves it upwards in one gesture from anywhere inside', () => {
    expect(pageTarget(2500, 900, ch, -1)).toBe(0);
    expect(pageTarget(3000, 900, ch, -1)).toBe(0);
  });
  it('still scrolls natively through it going down', () => {
    expect(pageTarget(2500, 900, ch, 1)).toBeNull();
  });
});
