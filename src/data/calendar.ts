import type { HolidayKey, ISODate } from '../types';
import { addDays, weekday } from './parseDate';

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number): ISODate => `${y}-${pad(m)}-${pad(d)}`;

/** nth (1-based) given weekday (0 = Sunday) of a month. */
function nth(y: number, m: number, wd: number, n: number): ISODate {
  const first = iso(y, m, 1);
  return addDays(first, ((wd - weekday(first) + 7) % 7) + 7 * (n - 1));
}

/** Last given weekday (0 = Sunday) of a month, from the month's real last day. */
export function lastWeekday(y: number, m: number, wd: number): ISODate {
  const end = iso(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());
  return addDays(end, -((weekday(end) - wd + 7) % 7));
}

export const HOLIDAY_KEYS = [
  'newYear', 'mlk', 'presidents', 'memorial', 'juneteenth', 'july4',
  'labor', 'columbus', 'veterans', 'thanksgiving', 'christmas',
  'blackFriday', 'christmasEve', 'valentines', 'mothersDay',
] as const satisfies readonly HolidayKey[];

/** US holidays on their actual dates (not observed weekdays). */
export function usHolidays(year: number): Map<ISODate, HolidayKey> {
  const thanksgiving = nth(year, 11, 4, 4);
  const entries: [ISODate, HolidayKey][] = [
    [iso(year, 1, 1), 'newYear'],
    [nth(year, 1, 1, 3), 'mlk'],
    [nth(year, 2, 1, 3), 'presidents'],
    [lastWeekday(year, 5, 1), 'memorial'],
    [iso(year, 6, 19), 'juneteenth'],
    [iso(year, 7, 4), 'july4'],
    [nth(year, 9, 1, 1), 'labor'],
    [nth(year, 10, 1, 2), 'columbus'],
    [iso(year, 11, 11), 'veterans'],
    [thanksgiving, 'thanksgiving'],
    [iso(year, 12, 25), 'christmas'],
    [addDays(thanksgiving, 1), 'blackFriday'],
    [iso(year, 12, 24), 'christmasEve'],
    [iso(year, 2, 14), 'valentines'],
    [nth(year, 5, 0, 2), 'mothersDay'],
  ];
  return new Map(entries);
}
