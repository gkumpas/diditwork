import type { ChangeSpec, DailyData } from '../types';
import { addDays, daysBetween, weekday } from '../data/parseDate';
import { estimateChange } from '../stats/estimate';
import { RankError, TooFewRowsError } from '../stats/linalg';

export const PLAN_SIZES = [5, 10, 15] as const;
export const PLAN_WEEKS = [4, 8, 12] as const;
export const PLAN_PATTERNS = ['every', 'alternate'] as const;
export type PlanPattern = (typeof PLAN_PATTERNS)[number];

/** Every day, or on alternating weekdays (Mon, Wed, Fri): the second is one the answer can measure. */
const WEEKDAYS: Record<PlanPattern, boolean[]> = {
  every: [true, true, true, true, true, true, true],
  alternate: [false, true, false, true, false, true, false],
};

const MAX_WINDOWS = 12;
const MIN_WINDOWS = 6;
/** Days of history a pretend test needs before it, like a real one. */
const MIN_BEFORE = 56;
/**
 * With a year or more of sales, a pretend test starts at least a year in: a real test runs after the
 * file ends, in months already seen once. In a month seen for the first time, the season term would
 * soak up the boost, and the plan would ask for longer runs than a real test needs.
 */
const SEEN_YEAR = 365;
/** Pretend tests start within the last year of the file, so each has nearly the history a real test will have. */
const LOOKBACK = 364;
/** "Would catch it" this share of the time or more. */
const POWER = 0.8;

export interface PlanRow {
  pattern: PlanPattern;
  sizePct: (typeof PLAN_SIZES)[number];
  /** Shortest run that catches the boost at least 8 times in 10, or null if 12 weeks is not enough. */
  weeks: (typeof PLAN_WEEKS)[number] | null;
}
export type PlanResult = { nWindows: number; rows: PlanRow[] } | { tooShort: true };

/** The file cut off at a pretend test's last day, with that test's boost added to its days. */
function pretend(data: DailyData, start: string, end: string, days: boolean[], boost: number): DailyData {
  const inTest = (d: string) => d >= start && d <= end && days[weekday(d)];
  return {
    days: data.days.filter((r) => r.date <= end).map((r) => (inTest(r.date) ? { date: r.date, sales: r.sales * boost } : r)),
    closed: data.closed.filter((d) => d <= end),
    nonPositive: data.nonPositive.filter((d) => d <= end),
    gaps: data.gaps.filter((g) => g.end <= end),
    first: data.first,
    last: end,
  };
}

/**
 * How long to run a change before the answer can tell. Past stretches of the owner's own sales
 * get a pretend +5%, +10% or +15%; the same estimate the answer uses runs on each, and a boost
 * counts as caught when the 90% range sits above zero.
 */
export function planTest(data: DailyData): PlanResult {
  const longest = PLAN_WEEKS[PLAN_WEEKS.length - 1] * 7;
  const latest = addDays(data.last, -(longest - 1));
  const yearIn = daysBetween(data.first, data.last) >= SEEN_YEAR + longest;
  const earliestByHistory = addDays(data.first, yearIn ? SEEN_YEAR : MIN_BEFORE);
  const earliest = daysBetween(earliestByHistory, addDays(latest, -LOOKBACK)) > 0 ? addDays(latest, -LOOKBACK) : earliestByHistory;
  const span = daysBetween(earliest, latest);
  if (span < 0) return { tooShort: true };
  const n = Math.min(MAX_WINDOWS, span + 1);
  if (n < MIN_WINDOWS) return { tooShort: true };
  const starts = Array.from({ length: n }, (_, i) => addDays(earliest, n === 1 ? 0 : Math.round((i * span) / (n - 1))));

  const rows: PlanRow[] = [];
  for (const pattern of PLAN_PATTERNS) {
    for (const sizePct of PLAN_SIZES) {
      let weeks: PlanRow['weeks'] = null;
      for (const w of PLAN_WEEKS) {
        let fits = 0;
        let caught = 0;
        for (const start of starts) {
          const end = addDays(start, w * 7 - 1);
          const change: ChangeSpec = { label: 'plan', start, end: null, weekdays: WEEKDAYS[pattern], changesOpenDays: false, otherEvents: [] };
          try {
            if (estimateChange(pretend(data, start, end, WEEKDAYS[pattern], 1 + sizePct / 100), change).lo90Pct > 0) caught++;
            fits++;
          } catch (e) {
            if (!(e instanceof RankError || e instanceof TooFewRowsError)) throw e;
          }
        }
        if (fits >= MIN_WINDOWS && caught / fits >= POWER) {
          weeks = w;
          break;
        }
      }
      rows.push({ pattern, sizePct, weeks });
    }
  }
  return { nWindows: n, rows };
}
