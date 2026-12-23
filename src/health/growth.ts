import type { DailyData, DayRow } from '../types';
import { weekday } from '../data/parseDate';

/** Months need this many open days to enter a comparison. */
export const MIN_OPEN_DAYS = 20;

/** Open days grouped by month key "YYYY-MM". */
export function daysByMonth(data: DailyData): Map<string, DayRow[]> {
  const m = new Map<string, DayRow[]>();
  for (const r of data.days) {
    const k = r.date.slice(0, 7);
    let list = m.get(k);
    if (!list) m.set(k, (list = []));
    list.push(r);
  }
  return m;
}

/**
 * Percent change from prev to cur, adjusted for the weekday mix: per weekday
 * present in both, mean sales in each month, weighted by the average of the
 * two months' open-day counts for that weekday. Null when no weekday is shared.
 */
export function weekdayAdjustedChange(cur: DayRow[], prev: DayRow[]): number | null {
  const tally = (rows: DayRow[]) => {
    const sum = Array(7).fill(0);
    const n = Array(7).fill(0);
    for (const r of rows) {
      const w = weekday(r.date);
      sum[w] += r.sales;
      n[w]++;
    }
    return { sum, n };
  };
  const a = tally(cur);
  const b = tally(prev);
  let curW = 0;
  let prevW = 0;
  let weight = 0;
  for (let w = 0; w < 7; w++) {
    if (!a.n[w] || !b.n[w]) continue;
    const c = (a.n[w] + b.n[w]) / 2;
    curW += c * (a.sum[w] / a.n[w]);
    prevW += c * (b.sum[w] / b.n[w]);
    weight += c;
  }
  if (!weight) return null;
  return 100 * (curW / prevW - 1);
}

/** Previous year's key for "YYYY-MM". */
export function yearEarlier(key: string): string {
  return `${String(Number(key.slice(0, 4)) - 1).padStart(4, '0')}${key.slice(4)}`;
}

/** Same-month year-over-year change, weekday-adjusted, for months with 20+ open days in both years. */
export function yoyGrowth(data: DailyData): { month: string; pct: number }[] {
  const months = daysByMonth(data);
  const out: { month: string; pct: number }[] = [];
  for (const [key, cur] of months) {
    const prev = months.get(yearEarlier(key));
    if (!prev || cur.length < MIN_OPEN_DAYS || prev.length < MIN_OPEN_DAYS) continue;
    const pct = weekdayAdjustedChange(cur, prev);
    if (pct !== null) out.push({ month: key, pct });
  }
  return out.sort((x, y) => (x.month < y.month ? -1 : x.month > y.month ? 1 : 0));
}
