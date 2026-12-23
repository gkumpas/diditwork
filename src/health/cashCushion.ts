import type { DailyData } from '../types';
import { fullWeeks, quantileSorted } from './weeks';

export type Cushion = { kind: 'weeks'; weeks: number } | { kind: 'covered' } | { kind: 'fixedOnly'; weeks: number };

const round1 = (x: number) => Math.round(x * 10) / 10;

/**
 * How long cash lasts through the slow season, in weekly units. With a gross
 * margin: weeks = cash / (weekly fixed costs - slow-season weekly gross profit),
 * or 'covered' when that shortfall is zero or less. Without a margin: weeks of
 * fixed costs the cash covers, ignoring sales.
 */
export function cashCushion(i: { cash: number; monthlyFixed: number; grossMarginPct?: number }, slowWeeklySales: number): Cushion {
  const weeklyFixed = (i.monthlyFixed * 12) / 52;
  if (i.grossMarginPct === undefined) return { kind: 'fixedOnly', weeks: round1(i.cash / weeklyFixed) };
  const shortfall = weeklyFixed - (slowWeeklySales * i.grossMarginPct) / 100;
  // Treat a shortfall within rounding noise of zero as zero.
  if (shortfall <= 1e-9 * Math.max(1, weeklyFixed)) return { kind: 'covered' };
  return { kind: 'weeks', weeks: round1(i.cash / shortfall) };
}

/** Median of the last 12 full Monday-to-Sunday weekly totals: the cushion's fallback when there is no slow season. */
export function recentWeeklyMedian(data: DailyData): number {
  const totals = fullWeeks(data).slice(-12).map((w) => w.total).sort((a, b) => a - b);
  return totals.length ? quantileSorted(totals, 0.5) : 0;
}
