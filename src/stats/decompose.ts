import type { ChangeSpec, DailyData, ISODate } from '../types';
import { addDays, daysBetween } from '../data/parseDate';
import type { Estimate } from './estimate';

/** Model components the raw-vs-adjusted gap is split into, in the fixed order they are switched off. */
export const PIECE_KEYS = ['weekday', 'season', 'trend', 'events'] as const;
export type PieceKey = (typeof PIECE_KEYS)[number];

export interface Breakdown {
  /** 100 * (mean sales during / mean sales over the same number of calendar days just before - 1). */
  rawPct: number;
  /** One entry per PIECE_KEYS, in that order, in percentage points. */
  pieces: { key: PieceKey; pp: number }[];
  /** rawPct - effectPct - sum of pieces. */
  otherPp: number;
  /** Pieces larger than 3 points, in the fixed order. */
  bullets: PieceKey[];
  /** Raw change between the same two windows 364 days earlier; null unless each holds 7+ open days. */
  lastYear: { pct: number } | null;
}

const BULLET_PP = 3;
const LAST_YEAR_MIN_DAYS = 7;
const YEAR_BACK = 364; // whole weeks, so weekdays line up

/**
 * Split the gap between the raw before/after change and the model's effect.
 * Predictions are mean exp(x'beta) with the change term at 0. Components are
 * switched off one by one (weekday, season, trend, events) by setting their
 * columns to their mean over the two windows; each piece is the drop in the
 * predicted during/before ratio, in points.
 */
export function decompose(data: DailyData, change: ChangeSpec, est: Estimate): Breakdown {
  const end = change.end ?? data.last;
  const length = daysBetween(change.start, end) + 1;
  const beforeStart = addDays(change.start, -length);
  const beforeEnd = addDays(change.start, -1);

  const rawPct = rawChange(data, beforeStart, beforeEnd, change.start, end);

  const d = est.design;
  const beta = est.fit.beta;
  const during: number[][] = [];
  const before: number[][] = [];
  d.dates.forEach((date, i) => {
    if (date >= change.start && date <= end) during.push(d.X[i]);
    else if (date >= beforeStart && date <= beforeEnd) before.push(d.X[i]);
  });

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

  const lyBefore = salesIn(data, addDays(beforeStart, -YEAR_BACK), addDays(beforeEnd, -YEAR_BACK));
  const lyDuring = salesIn(data, addDays(change.start, -YEAR_BACK), addDays(end, -YEAR_BACK));
  const lastYear =
    lyBefore.length >= LAST_YEAR_MIN_DAYS && lyDuring.length >= LAST_YEAR_MIN_DAYS
      ? { pct: 100 * (mean(lyDuring) / mean(lyBefore) - 1) }
      : null;

  return { rawPct, pieces, otherPp, bullets, lastYear };
}

function rawChange(data: DailyData, b0: ISODate, b1: ISODate, d0: ISODate, d1: ISODate): number {
  return 100 * (mean(salesIn(data, d0, d1)) / mean(salesIn(data, b0, b1)) - 1);
}

function salesIn(data: DailyData, a: ISODate, b: ISODate): number[] {
  return data.days.filter((r) => r.date >= a && r.date <= b).map((r) => r.sales);
}

function mean(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}
