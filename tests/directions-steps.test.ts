import { describe, expect, it } from 'vitest';
import { describeStep, formatDistance, stepArrow, type OsrmStep } from '@/components/demos/gallery/directionsSteps';

const step = (type: string, extra: Partial<OsrmStep['maneuver']> = {}, name = 'Unter den Linden'): OsrmStep => ({
  name,
  distance: 420,
  maneuver: { type, location: [13.38, 52.51], ...extra },
});

describe('describeStep', () => {
  it('words the common OSRM manoeuvres', () => {
    expect(describeStep(step('depart', { bearing_after: 92 }))).toBe('Head east on Unter den Linden');
    expect(describeStep(step('turn', { modifier: 'left' }))).toBe('Turn left onto Unter den Linden');
    expect(describeStep(step('turn', { modifier: 'slight right' }))).toBe('Turn slightly right onto Unter den Linden');
    expect(describeStep(step('turn', { modifier: 'uturn' }))).toBe('Make a U-turn onto Unter den Linden');
    expect(describeStep(step('roundabout', { exit: 2 }))).toBe('At the roundabout, take the 2nd exit onto Unter den Linden');
    expect(describeStep(step('new name', { modifier: 'straight' }))).toBe('Continue on Unter den Linden');
    expect(describeStep(step('fork', { modifier: 'left' }))).toBe('Keep left at the fork onto Unter den Linden');
  });
  it('tells a stop from the destination', () => {
    expect(describeStep(step('arrive'), false)).toBe('Arrive at your stop');
    expect(describeStep(step('arrive'), true)).toBe('Arrive at your destination');
  });
  it('copes with unnamed roads and unknown types', () => {
    expect(describeStep(step('turn', { modifier: 'right' }, ''))).toBe('Turn right');
    expect(describeStep(step('something new'))).toBe('Continue straight onto Unter den Linden');
  });
});

describe('formatDistance and stepArrow', () => {
  it('rounds distances for reading', () => {
    expect(formatDistance(3)).toBe('10 m');
    expect(formatDistance(447)).toBe('450 m');
    expect(formatDistance(1234)).toBe('1.2 km');
    expect(formatDistance(23456)).toBe('23 km');
  });
  it('picks an arrow', () => {
    expect(stepArrow(step('turn', { modifier: 'left' }))).toBe('←');
    expect(stepArrow(step('turn', { modifier: 'slight right' }))).toBe('↗');
    expect(stepArrow(step('arrive'))).toBe('⚑');
  });
});
