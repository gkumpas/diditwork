import type { ChangeSpec, DailyData } from '../types';
import { buildDesign, designOptionsFor, type Design } from './design';
import { ols, RankError, TooFewRowsError, type OlsFit } from './linalg';
import { tQuantile } from './tdist';

export interface Estimate {
  beta: number;
  se: number;
  /** Which standard error won: the corrected Newey-West one or the classical OLS one. */
  seKind: 'hac' | 'classical';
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
 * Fit the design by OLS and read off the change coefficient with a 90% range on
 * n - k degrees of freedom. The standard error is the larger of the classical
 * OLS one and the Newey-West one scaled by sqrt(n / (n - k)): plain Newey-West
 * runs narrow in short samples (a nominal 90% range covered about 84% to 87% in
 * simulation), and the range must not overstate how sure the answer is.
 * A rank-deficient column other than the change column is dropped and the fit
 * repeated; a rank-deficient change column throws the RankError. A fit with
 * no residual degrees of freedom (rows <= columns) throws TooFewRowsError.
 */
export function estimateFromDesign(d: Design, maxLags: number): Estimate {
  const { fit, design: cur } = fitDroppingRedundant(d);
  if (fit.df < 1) throw new TooFewRowsError(cur.X.length, cur.cols.length);

  const c = cur.changeCol;
  const beta = fit.beta[c];
  const n = cur.X.length;
  const k = cur.cols.length;
  const hacSe = Math.sqrt((neweyWestVariance(cur.X, fit.resid, fit.xtxInv[c], maxLags) * n) / (n - k));
  let ssr = 0;
  for (const r of fit.resid) ssr += r * r;
  const classicalSe = Math.sqrt((ssr / fit.df) * fit.xtxInv[c][c]);
  const seKind = hacSe >= classicalSe ? 'hac' : 'classical';
  const se = Math.max(hacSe, classicalSe);
  const crit = tQuantile(0.95, fit.df);
  const pct = (b: number) => 100 * (Math.exp(b) - 1);
  return {
    beta,
    se,
    seKind,
    t: beta / se,
    df: fit.df,
    effectPct: pct(beta),
    lo90Pct: pct(beta - crit * se),
    hi90Pct: pct(beta + crit * se),
    nObs: n,
    fit,
    design: cur,
  };
}

/** The main daily model: log sales on open days, before-vs-during unless includePostEnd. */
export function estimateChange(data: DailyData, change: ChangeSpec, includePostEnd = false): Estimate {
  const d = buildDesign(data.days, change, change.otherEvents, designOptionsFor(data), includePostEnd);
  return estimateFromDesign(d, DAILY_LAGS);
}

/**
 * OLS on the design, dropping each rank-deficient column other than the change
 * column and refitting until the fit succeeds. A rank-deficient change column
 * throws the RankError. A design with no change column has changeCol -1.
 */
export function fitDroppingRedundant(d: Design): { fit: OlsFit; design: Design } {
  let cur = d;
  for (;;) {
    try {
      return { fit: ols(cur.X, cur.y), design: cur };
    } catch (e) {
      if (!(e instanceof RankError) || e.column === cur.changeCol) throw e;
      cur = dropColumn(cur, e.column);
    }
  }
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
