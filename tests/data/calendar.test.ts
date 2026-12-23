import { expect, test } from 'vitest';
import { lastWeekday, usHolidays } from '../../src/data/calendar';

test('holidays 2025', () => {
  const h = usHolidays(2025);
  expect(h.get('2025-11-27')).toBe('thanksgiving');
  expect(h.get('2025-11-28')).toBe('blackFriday');
  expect(h.get('2025-05-11')).toBe('mothersDay');
  expect(h.get('2025-01-20')).toBe('mlk');
  expect(h.get('2025-05-26')).toBe('memorial');
  expect(h.get('2025-12-24')).toBe('christmasEve');
  expect(h.size).toBe(15);
});
test('holidays 2026 (month-end Memorial Day, Labor Day)', () => {
  const h = usHolidays(2026);
  expect(h.get('2026-05-25')).toBe('memorial');
  expect(h.get('2026-09-07')).toBe('labor');
  expect(h.get('2026-10-12')).toBe('columbus');
});

test('lastWeekday uses the real last day of each month, not day 31', () => {
  expect(lastWeekday(2025, 2, 5)).toBe('2025-02-28'); // Friday Feb 28, 2025
  expect(lastWeekday(2024, 2, 4)).toBe('2024-02-29'); // leap day, a Thursday
  expect(lastWeekday(2025, 4, 3)).toBe('2025-04-30'); // Wednesday Apr 30, 2025
  expect(lastWeekday(2025, 4, 4)).toBe('2025-04-24'); // Thursday before it
  expect(lastWeekday(2025, 5, 1)).toBe('2025-05-26'); // Memorial Day 2025
});
