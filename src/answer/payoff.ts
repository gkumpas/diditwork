import type { ChangeSpec, DailyData } from '../types';
import { addDays, daysBetween, weekday } from '../data/parseDate';

/** Weeks of sales before the change that set its weekly baseline. */
export const BASE_WEEKS = 8;

export interface Payoff {
  /** Weekly sales on the change's days before it started. */
  base: number;
  /** Money left a week after the cost of goods and the change's own cost, at the low, middle and high effect. */
  lo: number;
  mid: number;
  hi: number;
  verdict: 'pays' | 'doesNot' | 'cantTell';
}

/**
 * Did the change pay? The extra sales the answer found, at its low, middle and high end, times the
 * share of each sale that is left after the cost of goods, minus what the change costs each week.
 * Null when there were no sales on the change's days in the weeks before it.
 */
export function payoff(
  data: DailyData,
  change: Pick<ChangeSpec, 'start' | 'weekdays'>,
  effect: { lo90Pct: number; effectPct: number; hi90Pct: number },
  costPerWeek: number,
  keptPer100: number,
): Payoff | null {
  const from = data.first > addDays(change.start, -BASE_WEEKS * 7) ? data.first : addDays(change.start, -BASE_WEEKS * 7);
  const weeks = daysBetween(from, change.start) / 7;
  if (weeks <= 0) return null;
  let total = 0;
  for (const r of data.days) if (r.date >= from && r.date < change.start && change.weekdays[weekday(r.date)]) total += r.sales;
  if (total <= 0) return null;
  const base = total / weeks;
  const left = (pct: number) => (base * pct * keptPer100) / 10000 - costPerWeek;
  const lo = left(effect.lo90Pct);
  const hi = left(effect.hi90Pct);
  return { base, lo, mid: left(effect.effectPct), hi, verdict: lo > 0 ? 'pays' : hi < 0 ? 'doesNot' : 'cantTell' };
}
