import type { DailyData, ISODate } from '../types';
import type { RawTable } from './parseFile';
import { parseDate, addDays, daysBetween } from './parseDate';
import { isVoided, parseMoney, voidColumn } from './guessColumns';

export function toDaily(t: RawTable, cols: { date: number; sales: number }): DailyData {
  const totals = new Map<ISODate, number>();
  const voided = voidColumn(t.headers);
  for (const row of t.rows) {
    if (voided >= 0 && isVoided(row[voided])) continue;
    const d = row[cols.date];
    if (d == null) continue;
    const date = parseDate(d);
    if (!date) continue; // drops Total rows and junk
    const v = parseMoney(row[cols.sales] ?? null);
    if (v === null) continue;
    totals.set(date, (totals.get(date) ?? 0) + v);
  }
  const dates = [...totals.keys()].sort();
  if (!dates.length) return { days: [], closed: [], nonPositive: [], gaps: [], first: '', last: '' };
  const first = dates[0];
  const last = dates[dates.length - 1];

  const days: DailyData['days'] = [];
  const closed: ISODate[] = [];
  const nonPositive: ISODate[] = [];
  const n = daysBetween(first, last);
  for (let i = 0; i <= n; i++) {
    const d = addDays(first, i);
    const total = totals.get(d);
    // Cents-level rounding keeps float noise from hiding a true zero.
    const v = total === undefined ? 0 : Math.round(total * 100) / 100;
    if (v > 0) days.push({ date: d, sales: v });
    else if (v < 0) nonPositive.push(d);
    else closed.push(d);
  }

  const gaps: DailyData['gaps'] = [];
  let runStart = 0;
  for (let i = 1; i <= closed.length; i++) {
    const broken = i === closed.length || daysBetween(closed[i - 1], closed[i]) !== 1;
    if (broken) {
      if (i - runStart >= 14) gaps.push({ start: closed[runStart], end: closed[i - 1] });
      runStart = i;
    }
  }
  return { days, closed, nonPositive, gaps, first, last };
}
