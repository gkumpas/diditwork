import { expect, test } from 'vitest';
import { usHolidays } from '../../src/data/calendar';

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
