import type { ChangeSpec, DailyData } from '../types';
import { buildDesign, designOptionsFor, type Design } from './design';
import { ols, RankError, type OlsFit } from './linalg';
import { tQuantile } from './tdist';

export interface Estimate {
  beta: number;
  se: number;
  t: number;
  df: number;
  /** 100 * (exp(beta) - 1). */
  effectPct: number;
  lo90Pct: number;
  hi90Pct: number;
  nObs: number;
  fit: OlsFit;
  /** The design actually fitted (columns dropped for rank deficiency are gone). */
  design: Design;
}

/** Newey-West lag for the daily model, in rows (open days). */
export const DAILY_LAGS = 7;

/**
 * Fit the design by OLS and read off the change coefficient with a Newey-West
 * standard error and a 90% range on n - k degrees of freedom.
 * A rank-deficient column other than the change column is dropped and the fit
 * repeated; a rank-deficient change column throws the RankError.
 */
export function estimateFromDesign(d: Design, maxLags: number): Estimate {
  let cur = d;
  let fit: OlsFit;
  for (;;) {
    try {
      fit = ols(cur.X, cur.y);
      break;
    } catch (e) {
      if (!(e instanceof RankError) || e.column === cur.changeCol) throw e;
      cur = dropColumn(cur, e.column);
    }
  }

  const c = cur.changeCol;
  const beta = fit.beta[c];
  const se = Math.sqrt(neweyWestVariance(cur.X, fit.resid, fit.xtxInv[c], maxLags));
  const crit = tQuantile(0.95, fit.df);
  const pct = (b: number) => 100 * (Math.exp(b) - 1);
  return {
    beta,
    se,
    t: beta / se,
    df: fit.df,
    effectPct: pct(beta),
    lo90Pct: pct(beta - crit * se),
    hi90Pct: pct(beta + crit * se),
    nObs: cur.X.length,
    fit,
    design: cur,
  };
}

/** The main daily model: log sales on open days, before-vs-during unless includePostEnd. */
export function estimateChange(data: DailyData, change: ChangeSpec, includePostEnd = false): Estimate {
  const d = buildDesign(data.days, change, change.otherEvents, designOptionsFor(data), includePostEnd);
  return estimateFromDesign(d, DAILY_LAGS);
}

function dropColumn(d: Design, j: number): Design {
  return {
    X: d.X.map((row) => row.filter((_, i) => i !== j)),
    y: d.y,
    dates: d.dates,
    cols: d.cols.filter((_, i) => i !== j),
    changeCol: j < d.changeCol ? d.changeCol - 1 : d.changeCol,
  };
}

/**
 * One diagonal entry of the Newey-West covariance B S B (see neweyWestCov in
 * linalg.ts), computed as b' S b with b the matching row of (X'X)^-1. With
 * z_t = (b . x_t) e_t this is sum z_t^2 + 2 sum_l w_l sum_t z_t z_{t-l}, which
 * costs O(n k) instead of O(n k^2 L). The placebo check calls it hundreds of times.
 */
function neweyWestVariance(X: number[][], resid: number[], b: number[], maxLags: number): number {
  const n = X.length;
  const z = new Float64Array(n);
  for (let t = 0; t < n; t++) {
    const row = X[t];
    let s = 0;
    for (let j = 0; j < b.length; j++) s += b[j] * row[j];
    z[t] = s * resid[t];
  }
  let v = 0;
  for (let t = 0; t < n; t++) v += z[t] * z[t];
  const L = Math.min(maxLags, n - 1);
  for (let l = 1; l <= L; l++) {
    let g = 0;
    for (let t = l; t < n; t++) g += z[t] * z[t - l];
    v += 2 * (1 - l / (maxLags + 1)) * g;
  }
  return v;
}
