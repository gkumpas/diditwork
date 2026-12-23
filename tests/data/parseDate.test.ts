import { expect, test } from 'vitest';
import { addDays, daysBetween, parseDate, weekday } from '../../src/data/parseDate';

test.each([
  ['2025-03-08', '2025-03-08'], ['3/8/2025', '2025-03-08'], ['03/08/25', '2025-03-08'],
  ['2025-03-08 14:22:01', '2025-03-08'], ['2025-03-08T14:22:01Z', '2025-03-08'],
  [45359, '2024-03-08'], ['Mar 8, 2025', '2025-03-08'], ['8 mar 2025', '2025-03-08'],
  ['8 ene 2025', '2025-01-08'], ['March 8, 2025', '2025-03-08'], ['8 de marzo de 2025', '2025-03-08'],
  ['8 enero 2025', '2025-01-08'], ['Sept 3, 2025', '2025-09-03'], ['3 septiembre 2025', '2025-09-03'],
  ['Total 8, 2025', null], ['Marx 8, 2025', null], ['13/45/2025', null], ['', null], ['Total', null],
  [5, null], [90000, null], ['2025-02-30', null],
  // Shapes POS exports use: weekday names in front, a time after the date, D-Mon-YYYY.
  ['Dec 23, 2026 2:15 PM', '2026-12-23'], ['Tue, Dec 23, 2026', '2026-12-23'],
  ['Tuesday, December 23, 2026 14:15', '2026-12-23'], ['23-Dec-2026 02:15 PM PST', '2026-12-23'],
  ['23-dic-2026', '2026-12-23'], ['martes, 23 de diciembre de 2026', '2026-12-23'],
  ['12/23/26 2:15 PM', '2026-12-23'], ['mar 23 dic 2026', '2026-12-23'],
  ['Dec 2026', null], ['Tue', null], ['Tue, Total', null],
])('parseDate(%s)', (raw, want) => expect(parseDate(raw as string | number)).toBe(want));

test('weekday', () => expect(weekday('2025-03-08')).toBe(6));
test('addDays and daysBetween cross month and leap day', () => {
  expect(addDays('2024-02-28', 2)).toBe('2024-03-01');
  expect(addDays('2025-01-01', -1)).toBe('2024-12-31');
  expect(daysBetween('2025-03-01', '2025-03-08')).toBe(7);
});
