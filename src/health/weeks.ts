import type { DailyData, ISODate } from '../types';
import { addDays, weekday } from '../data/parseDate';

/**
 * Full Monday-to-Sunday weeks inside the data, oldest first, with sales totals
 * (closed days count 0). A week that overlaps a gap (a long stretch with no
 * sales) is left out, since it is missing data rather than a slow week.
 */
export function fullWeeks(data: DailyData): { monday: ISODate; total: number }[] {
  const sales = new Map(data.days.map((r) => [r.date, r.sales]));
  const weeks: { monday: ISODate; total: number }[] = [];
  for (let mon = addDays(data.first, (8 - weekday(data.first)) % 7); addDays(mon, 6) <= data.last; mon = addDays(mon, 7)) {
    const sun = addDays(mon, 6);
    if (data.gaps.some((g) => g.start <= sun && g.end >= mon)) continue;
    let total = 0;
    for (let i = 0; i < 7; i++) total += sales.get(addDays(mon, i)) ?? 0;
    weeks.push({ monday: mon, total });
  }
  return weeks;
}

/** Linear-interpolation quantile (type 7) of a sorted array. */
export function quantileSorted(sorted: number[], p: number): number {
  const h = (sorted.length - 1) * p;
  const lo = Math.floor(h);
  const hi = Math.min(lo + 1, sorted.length - 1);
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
}
