import type { ChangeSpec, DailyData } from '../types';
import { addDays, daysBetween, weekday } from '../data/parseDate';
import { buildDesign, designOptionsFor } from './design';
import { DAILY_LAGS, estimateFromDesign } from './estimate';
import { RankError, TooFewRowsError } from './linalg';

const MAX_WINDOWS = 400;
const MIN_WINDOWS = 20;

/**
 * Placebo check: move the change pattern (same length in calendar days, same
 * ticked weekdays) to earlier start dates in the pre-change data, refit the
 * main model on the pre-change open days for each, and report the share of
 * fake windows whose |t| is at least |realT|. Null when fewer than 20 windows.
 */
export function placeboShare(
  data: DailyData,
  change: ChangeSpec,
  realT: number,
): { share: number; nWindows: number } | null {
  const pre = data.days.filter((r) => r.date < change.start);
  const opts = designOptionsFor(data); // same options as the main model
  const length = daysBetween(change.start, change.end ?? data.last) + 1;

  // Every start from the first date to start - L, so each fake window ends before the real one.
  const lastStart = addDays(change.start, -length);
  const nCandidates = daysBetween(data.first, lastStart) + 1;
  if (nCandidates < MIN_WINDOWS) return null;
  const offsets =
    nCandidates <= MAX_WINDOWS
      ? Array.from({ length: nCandidates }, (_, i) => i)
      : Array.from({ length: MAX_WINDOWS }, (_, i) => Math.round((i * (nCandidates - 1)) / (MAX_WINDOWS - 1)));

  const absReal = Math.abs(realT);
  let nWindows = 0;
  let asExtreme = 0;
  for (const off of offsets) {
    const start = addDays(data.first, off);
    const end = addDays(start, length - 1);
    const treated = pre.some((r) => r.date >= start && r.date <= end && change.weekdays[weekday(r.date)]);
    if (!treated) continue;
    const fake = { start, end, weekdays: change.weekdays };
    let t: number;
    try {
      t = estimateFromDesign(buildDesign(pre, fake, change.otherEvents, opts, true), DAILY_LAGS).t;
    } catch (e) {
      if (e instanceof RankError || e instanceof TooFewRowsError) continue; // not identified in this window
      throw e;
    }
    nWindows++;
    if (Math.abs(t) >= absReal) asExtreme++;
  }

  if (nWindows < MIN_WINDOWS) return null;
  return { share: asExtreme / nWindows, nWindows };
}
