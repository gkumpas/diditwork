import { expect, test } from 'vitest';
import { headline, label } from '../../src/answer/verdict';

test.each([
  [true, 0.04, 'fairlySure'], [false, 0.04, 'moderately'],
  [true, 0.05, 'moderately'], [true, 0.19, 'moderately'], [false, 0.10, 'cantTell'],
  [true, 0.20, 'cantTell'], [false, 0.50, 'cantTell'],
  [true, null, 'moderately'], [false, null, 'cantTell'],
] as const)('label(%s, %s)', (ex, p, want) => expect(label(ex, p, false)).toBe(want));

test('season cap', () => expect(label(true, 0.01, true)).toBe('moderately'));

test('season cap leaves lower labels alone', () => {
  expect(label(false, 0.01, true)).toBe('moderately');
  expect(label(false, 0.3, true)).toBe('cantTell');
});

test('cant tell hides the number', () =>
  expect(headline('cantTell', { effectPct: 4, lo90Pct: -9, hi90Pct: 15 })).toEqual({ key: 'cantTell', showNumber: false }));

test('tight null is an answer', () =>
  expect(headline('cantTell', { effectPct: 0.5, lo90Pct: -2, hi90Pct: 2.9 })).toEqual({ key: 'littleOrNone', showNumber: true }));

test('little or none includes the -3% and +3% edges', () => {
  expect(headline('moderately', { effectPct: 0, lo90Pct: -3, hi90Pct: 3 }).key).toBe('littleOrNone');
  expect(headline('moderately', { effectPct: 0, lo90Pct: -3.01, hi90Pct: 3 }).key).toBe('probablyUp');
});

test('signs', () => {
  expect(headline('fairlySure', { effectPct: 12, lo90Pct: 6, hi90Pct: 18 }).key).toBe('yesUp');
  expect(headline('fairlySure', { effectPct: -12, lo90Pct: -18, hi90Pct: -6 }).key).toBe('noDown');
  expect(headline('moderately', { effectPct: 6, lo90Pct: 1, hi90Pct: 11 }).key).toBe('probablyUp');
  expect(headline('moderately', { effectPct: -6, lo90Pct: -11, hi90Pct: -1 })).toEqual({ key: 'probablyDown', showNumber: true });
  expect(headline('fairlySure', { effectPct: 12, lo90Pct: 6, hi90Pct: 18 }).showNumber).toBe(true);
});
