import type { DailyData } from '../types';
import { addDays } from '../data/parseDate';
import { monthsCovered } from '../stats/design';
import { fitBaseline, seasonEffect } from './baseline';
import { daysByMonth, MIN_OPEN_DAYS, weekdayAdjustedChange, yearEarlier } from './growth';
import { fullWeeks } from './weeks';

export interface SlowSeason {
  /** Slow months, 1 = January. */
  months: number[];
  /** How far below the average month the slow months run, in percent (negative). */
  depthPct: number;
  /** Change in each slow month vs its previous qualifying occurrence; null under 25 months. */
  deepened: { month: number; pct: number }[] | null;
  /** Mean weekly total over full weeks whose Thursday falls in a slow month. */
  slowWeeklySales: number;
}

/** A fixed non-leap year, so the 15th of each month has the same day of year every time. */
const REFERENCE_YEAR = 2001;

/** Months whose fitted season effect is below the average month. Null under 13 months. */
export function slowSeason(data: DailyData): SlowSeason | null {
  const base = fitBaseline(data);
  if (!base) return null;

  // In month-dummy mode this is the month's coefficient (January 0); in sine/cosine mode, the curve on the 15th.
  const effects = Array.from({ length: 12 }, (_, i) =>
    seasonEffect(base, `${REFERENCE_YEAR}-${String(i + 1).padStart(2, '0')}-15`),
  );
  const mean = effects.reduce((a, b) => a + b, 0) / 12;
  const tol = 1e-12;
  const months = effects.map((e, i) => (e < mean - tol ? i + 1 : 0)).filter((m) => m > 0);
  const slowMean = months.length ? months.reduce((s, m) => s + effects[m - 1], 0) / months.length : mean;
  const depthPct = 100 * (Math.exp(slowMean - mean) - 1);

  const slow = new Set(months);
  const weeks = fullWeeks(data).filter((w) => slow.has(Number(addDays(w.monday, 3).slice(5, 7))));
  const slowWeeklySales = weeks.length ? weeks.reduce((s, w) => s + w.total, 0) / weeks.length : 0;

  let deepened: SlowSeason['deepened'] = null;
  if (monthsCovered(data) >= 25) {
    const byMonth = daysByMonth(data);
    deepened = [];
    for (const m of months) {
      const suffix = `-${String(m).padStart(2, '0')}`;
      // Latest occurrence with enough open days, compared only with the same month one year earlier.
      const keys = [...byMonth.keys()]
        .filter((k) => k.endsWith(suffix) && byMonth.get(k)!.length >= MIN_OPEN_DAYS)
        .sort();
      if (!keys.length) continue;
      const latest = keys[keys.length - 1];
      const prev = byMonth.get(yearEarlier(latest));
      if (!prev || prev.length < MIN_OPEN_DAYS) continue;
      const pct = weekdayAdjustedChange(byMonth.get(latest)!, prev);
      if (pct !== null) deepened.push({ month: m, pct });
    }
  }

  return { months, depthPct, deepened, slowWeeklySales };
}
