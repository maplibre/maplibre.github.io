import { describe, expect, it } from 'vitest';
import { groundLight, nightfall, subsolarPoint, sunHeights, sunLight } from '@/lib/sun';

const RAD = Math.PI / 180;

describe('subsolarPoint', () => {
  it('puts the Sun over the Tropic of Cancer at the June solstice', () => {
    const [, lat] = subsolarPoint(new Date(Date.UTC(2026, 5, 21, 12)));
    expect(lat).toBeCloseTo(23.44, 0);
  });
  it('puts the Sun near Greenwich at 12:00 UTC on the March equinox', () => {
    const [lng, lat] = subsolarPoint(new Date(Date.UTC(2026, 2, 20, 12)));
    expect(Math.abs(lat)).toBeLessThan(1);
    expect(Math.abs(lng)).toBeLessThan(3); // the equation of time shifts solar noon by ~7 minutes
  });
  it('moves the Sun 15° west every hour', () => {
    const a = subsolarPoint(new Date(Date.UTC(2026, 2, 20, 12)))[0];
    const b = subsolarPoint(new Date(Date.UTC(2026, 2, 20, 13)))[0];
    expect(a - b).toBeCloseTo(15, 0);
  });
});

describe('groundLight and nightfall', () => {
  it('is full daylight with the Sun overhead and stays dim but not black at night', () => {
    expect(groundLight(1)).toBeCloseTo(1);
    expect(groundLight(Math.sin(-30 * RAD))).toBe(0);
    expect(groundLight(0)).toBeCloseTo(0.1);
  });
  it('never gets darker as the Sun rises', () => {
    let prev = -1;
    for (let deg = -20; deg <= 90; deg += 0.5) {
      const v = groundLight(Math.sin(deg * RAD));
      expect(v).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = v;
    }
  });
  it('switches city lights on between 2° and 9° below the horizon', () => {
    expect(nightfall(Math.sin(0))).toBe(0);
    expect(nightfall(Math.sin(-2 * RAD))).toBe(0);
    expect(nightfall(Math.sin(-9 * RAD))).toBe(1);
    const mid = nightfall(Math.sin(-5.5 * RAD));
    expect(mid).toBeGreaterThan(0.3);
    expect(mid).toBeLessThan(0.7);
  });
});

describe('sunHeights', () => {
  it('is 1 directly under the Sun and −1 on the far side of the Earth', () => {
    // z0 tile covers the world; the centre pixel is (0°, ~0°).
    const h = sunHeights(0, 0, 0, [0, 0], 64);
    const centre = h[32 * 64 + 32];
    expect(centre).toBeGreaterThan(0.99);
    expect(h[32 * 64 + 0]).toBeLessThan(-0.99); // the antimeridian
  });
  it('matches the spherical law of cosines at an arbitrary pixel', () => {
    const size = 16;
    const sun: [number, number] = [40, 10];
    const [z, x, y] = [3, 5, 3];
    const h = sunHeights(z, x, y, sun, size);
    const [row, col] = [7, 11];
    const lng = ((x + (col + 0.5) / size) / 2 ** z) * 360 - 180;
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (row + 0.5) / size)) / 2 ** z))) / RAD;
    const want =
      Math.sin(lat * RAD) * Math.sin(sun[1] * RAD) +
      Math.cos(lat * RAD) * Math.cos(sun[1] * RAD) * Math.cos((lng - sun[0]) * RAD);
    expect(h[row * size + col]).toBeCloseTo(want, 5);
  });
});

describe('sunLight', () => {
  it('is anchored to the map with a valid polar angle', () => {
    const l = sunLight([30, 15]);
    expect(l.anchor).toBe('map');
    const [r, , polar] = l.position as [number, number, number];
    expect(r).toBeGreaterThan(0);
    expect(polar).toBeGreaterThanOrEqual(0);
    expect(polar).toBeLessThanOrEqual(180);
  });
});
