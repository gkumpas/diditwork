import type { DailyData, ISODate } from '../types';
import { buildDesign, designOptionsFor, seasonColumnValue, type Design } from '../stats/design';
import { fitDroppingRedundant } from '../stats/estimate';
import type { OlsFit } from '../stats/linalg';

export interface Baseline { fit: OlsFit; design: Design }

/**
 * The no-change model on all open days: weekday, season, trend and holiday
 * terms, no change column. Null under 13 months, where there is no season term.
 */
export function fitBaseline(data: DailyData): Baseline | null {
  const opts = designOptionsFor(data);
  if (opts.seasonMode === 'none') return null;
  const full = buildDesign(data.days, { start: data.last, end: data.last, weekdays: Array(7).fill(false) }, [], opts, true);
  const drop = full.changeCol;
  const design: Design = {
    X: full.X.map((row) => row.filter((_, j) => j !== drop)),
    y: full.y,
    dates: full.dates,
    cols: full.cols.filter((_, j) => j !== drop),
    changeCol: -1,
  };
  return fitDroppingRedundant(design);
}

/** The fitted season term (log scale) on a date: sum of beta times column value over season columns. */
export function seasonEffect(base: Baseline, date: ISODate): number {
  let s = 0;
  base.design.cols.forEach((c, j) => {
    if (c.component === 'season') s += base.fit.beta[j] * seasonColumnValue(c.name, date);
  });
  return s;
}
