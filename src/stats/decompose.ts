import type { ChangeSpec, DailyData, ISODate } from '../types';
import { addDays, daysBetween, weekday } from '../data/parseDate';
import type { Estimate } from './estimate';

/** Model components the raw-vs-adjusted gap is split into, in the fixed order they are switched off. */
export const PIECE_KEYS = ['weekday', 'season', 'trend', 'events'] as const;
export type PieceKey = (typeof PIECE_KEYS)[number];

export interface Breakdown {
  /**
   * 100 * (mean sales on the treated days / mean sales over the before window - 1).
   * The treated days are the open days in the change window on the ticked
   * weekdays; the before window is the same number of calendar days just
   * before the start, widened backwards (to the data start at most) until it
   * holds as many open days as the treated set. Null when either set has
   * fewer than 7 open days; pieces and bullets are then empty.
   */
  rawPct: number | null;
  /** One entry per PIECE_KEYS, in that order, in percentage points. */
  pieces: { key: PieceKey; pp: number }[];
  /** rawPct - effectPct - sum of pieces; null when rawPct is. */
  otherPp: number | null;
  /** Pieces larger than 3 points, in the fixed order. */
  bullets: PieceKey[];
  /** Raw change between the same two windows 364 days earlier; null unless each holds 7+ open days. */
  lastYear: { pct: number } | null;
}

const BULLET_PP = 3;
const LAST_YEAR_MIN_DAYS = 7;
const RAW_MIN_DAYS = 7;
const YEAR_BACK = 364; // whole weeks, so weekdays line up

/**
 * Split the gap between the raw before/after change and the model's effect.
 * The raw change and the predictions use the same two sets of days: the
 * treated days, and every open day in the (possibly widened) before window,
 * so the weekday piece carries the weekday mix of a weekday-subset change.
 * Predictions are mean exp(x'beta) with the change term at 0. Components are
 * switched off one by one (weekday, season, trend, events) by setting their
 * columns to their mean over the two windows; each piece is the drop in the
 * predicted during/before ratio, in points.
 */
export function decompose(data: DailyData, change: ChangeSpec, est: Estimate): Breakdown {
  const end = change.end ?? data.last;
  const length = daysBetween(change.start, end) + 1;
  const beforeEnd = addDays(change.start, -1);

  const isTreated = (date: ISODate) => date >= change.start && date <= end && change.weekdays[weekday(date)];
  const treated = data.days.filter((r) => isTreated(r.date));
  const beforeStart = widenedBeforeStart(data, change.start, length, treated.length);
  const inBefore = (date: ISODate) => date >= beforeStart && date <= beforeEnd;
  const beforeDays = data.days.filter((r) => inBefore(r.date));

  const lastYear = lastYearChange(data, addDays(change.start, -length), beforeEnd, change.start, end);
  if (treated.length < RAW_MIN_DAYS || beforeDays.length < RAW_MIN_DAYS) {
    return { rawPct: null, pieces: [], otherPp: null, bullets: [], lastYear };
  }
  const rawPct = 100 * (mean(treated.map((r) => r.sales)) / mean(beforeDays.map((r) => r.sales)) - 1);

  const d = est.design;
  const beta = est.fit.beta;
  const during: number[][] = [];
  const before: number[][] = [];
  d.dates.forEach((date, i) => {
    if (isTreated(date)) during.push(d.X[i]);
    else if (inBefore(date)) before.push(d.X[i]);
  });
  if (!during.length || !before.length) return { rawPct: null, pieces: [], otherPp: null, bullets: [], lastYear };

  const k = d.cols.length;
  const both = [...during, ...before];
  const colMean = Array.from({ length: k }, (_, j) => both.reduce((s, r) => s + r[j], 0) / both.length);

  const predMean = (rows: number[][], on: Set<string>) => {
    let s = 0;
    for (const r of rows) {
      let xb = 0;
      for (let j = 0; j < k; j++) {
        const comp = d.cols[j].component;
        if (comp === 'change') continue;
        const x = comp === 'intercept' || on.has(comp) ? r[j] : colMean[j];
        xb += x * beta[j];
      }
      s += Math.exp(xb);
    }
    return s / rows.length;
  };
  const ratio = (on: Set<string>) => predMean(during, on) / predMean(before, on);

  const present = new Set(d.cols.map((c) => c.component));
  const pieces: Breakdown['pieces'] = [];
  const on = new Set<string>(PIECE_KEYS);
  let prev = ratio(on);
  for (const key of PIECE_KEYS) {
    if (!present.has(key)) {
      pieces.push({ key, pp: 0 });
      continue;
    }
    on.delete(key);
    const next = ratio(on);
    pieces.push({ key, pp: 100 * (prev - next) });
    prev = next;
  }

  const otherPp = rawPct - est.effectPct - pieces.reduce((s, p) => s + p.pp, 0);
  const bullets = pieces.filter((p) => Math.abs(p.pp) > BULLET_PP).map((p) => p.key);

  return { rawPct, pieces, otherPp, bullets, lastYear };
}

/**
 * Start of the raw before window: the same number of calendar days as the
 * change, moved earlier one day at a time while it holds fewer open days than
 * the treated set, never before the first day of data.
 */
function widenedBeforeStart(data: DailyData, start: ISODate, length: number, need: number): ISODate {
  let from = addDays(start, -length);
  let open = data.days.filter((r) => r.date >= from && r.date < start).length;
  const isOpen = new Set(data.days.map((r) => r.date));
  while (open < need && from > data.first) {
    from = addDays(from, -1);
    if (isOpen.has(from)) open++;
  }
  return from;
}

/** Raw change between the same two calendar windows 364 days earlier, or null with under 7 open days in either. */
function lastYearChange(data: DailyData, b0: ISODate, b1: ISODate, d0: ISODate, d1: ISODate): Breakdown['lastYear'] {
  const lyBefore = salesIn(data, addDays(b0, -YEAR_BACK), addDays(b1, -YEAR_BACK));
  const lyDuring = salesIn(data, addDays(d0, -YEAR_BACK), addDays(d1, -YEAR_BACK));
  return lyBefore.length >= LAST_YEAR_MIN_DAYS && lyDuring.length >= LAST_YEAR_MIN_DAYS
    ? { pct: 100 * (mean(lyDuring) / mean(lyBefore) - 1) }
    : null;
}

function salesIn(data: DailyData, a: ISODate, b: ISODate): number[] {
  return data.days.filter((r) => r.date >= a && r.date <= b).map((r) => r.sales);
}

function mean(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}
