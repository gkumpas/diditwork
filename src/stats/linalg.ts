// Least squares by Householder QR and Newey-West (Bartlett kernel) covariance.
// Matched to statsmodels OLS(...).fit(cov_type="HAC", cov_kwds={"maxlags": L}).

export interface OlsFit {
  beta: number[];
  resid: number[];
  /** (X'X)^-1, computed from the QR factors as R^-1 R^-T. */
  xtxInv: number[][];
  /** Residual degrees of freedom, n - k. */
  df: number;
}

/** Thrown when X is rank deficient. `column` is the first column that adds no new direction. */
export class RankError extends Error {
  constructor(public column: number) {
    super(`Column ${column} is a linear combination of earlier columns`);
    this.name = 'RankError';
  }
}

/** Thrown when the fit has no residual degrees of freedom: fewer rows than columns, or exactly as many. */
export class TooFewRowsError extends Error {
  constructor(public rows: number, public columns: number) {
    super(`Need more rows (${rows}) than columns (${columns})`);
    this.name = 'TooFewRowsError';
  }
}

const RANK_TOL = 1e-10;

/**
 * Ordinary least squares via Householder QR without pivoting.
 * Throws RankError if |R_ii| <= 1e-10 * max_j |R_jj| for some column i.
 */
export function ols(X: number[][], y: number[]): OlsFit {
  const n = X.length;
  const k = n > 0 ? X[0].length : 0;
  if (y.length !== n) throw new Error(`X has ${n} rows but y has ${y.length}`);
  if (k === 0) throw new Error('X has no columns');
  if (n < k) throw new TooFewRowsError(n, k);

  // Column-major working copy; it becomes R (upper part) as we go.
  const A: Float64Array[] = [];
  for (let j = 0; j < k; j++) {
    const col = new Float64Array(n);
    for (let i = 0; i < n; i++) col[i] = X[i][j];
    A.push(col);
  }
  const qty = Float64Array.from(y);
  const rDiag = new Float64Array(k);
  const v = new Float64Array(n);

  for (let j = 0; j < k; j++) {
    const a = A[j];
    let norm2 = 0;
    for (let i = j; i < n; i++) norm2 += a[i] * a[i];
    const norm = Math.sqrt(norm2);
    if (norm === 0) {
      rDiag[j] = 0;
      continue;
    }
    const alpha = a[j] >= 0 ? -norm : norm;
    // v = a[j..] - alpha e1; H = I - 2 v v' / (v'v)
    for (let i = j; i < n; i++) v[i] = a[i];
    v[j] -= alpha;
    let vv = 0;
    for (let i = j; i < n; i++) vv += v[i] * v[i];
    rDiag[j] = alpha;
    a[j] = alpha;
    for (let i = j + 1; i < n; i++) a[i] = 0;
    if (vv === 0) continue;
    for (let c = j + 1; c < k; c++) applyReflector(v, vv, j, n, A[c]);
    applyReflector(v, vv, j, n, qty);
  }

  let maxDiag = 0;
  for (let j = 0; j < k; j++) maxDiag = Math.max(maxDiag, Math.abs(rDiag[j]));
  for (let j = 0; j < k; j++) {
    if (Math.abs(rDiag[j]) <= RANK_TOL * maxDiag) throw new RankError(j);
  }

  // R[i][j] = A[j][i] for i <= j. Back-substitute R beta = (Q'y)[0..k).
  const beta = new Array<number>(k).fill(0);
  for (let i = k - 1; i >= 0; i--) {
    let s = qty[i];
    for (let j = i + 1; j < k; j++) s -= A[j][i] * beta[j];
    beta[i] = s / A[i][i];
  }

  const resid = new Array<number>(n);
  for (let t = 0; t < n; t++) {
    let fitted = 0;
    const row = X[t];
    for (let j = 0; j < k; j++) fitted += row[j] * beta[j];
    resid[t] = y[t] - fitted;
  }

  // Rinv (upper triangular), column by column: R Rinv[:, c] = e_c.
  const rInv: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let c = 0; c < k; c++) {
    for (let i = c; i >= 0; i--) {
      let s = i === c ? 1 : 0;
      for (let j = i + 1; j <= c; j++) s -= A[j][i] * rInv[j][c];
      rInv[i][c] = s / A[i][i];
    }
  }
  // xtxInv = Rinv Rinv'
  const xtxInv: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = i; j < k; j++) {
      let s = 0;
      for (let m = Math.max(i, j); m < k; m++) s += rInv[i][m] * rInv[j][m];
      xtxInv[i][j] = s;
      xtxInv[j][i] = s;
    }
  }

  return { beta, resid, xtxInv, df: n - k };
}

function applyReflector(v: Float64Array, vv: number, start: number, n: number, x: Float64Array): void {
  let dot = 0;
  for (let i = start; i < n; i++) dot += v[i] * x[i];
  const f = (2 * dot) / vv;
  if (f === 0) return;
  for (let i = start; i < n; i++) x[i] -= f * v[i];
}

/**
 * Newey-West covariance of the OLS coefficients: B S B with B = (X'X)^-1,
 * u_t = x_t e_t, S = sum_t u_t u_t' + sum_{l=1..L} (1 - l/(L+1)) (G_l + G_l'),
 * G_l = sum_{t>l} u_t u_{t-l}'. No n scaling and no small-sample correction.
 */
export function neweyWestCov(
  X: number[][],
  resid: number[],
  xtxInv: number[][],
  maxLags: number,
): number[][] {
  const n = X.length;
  const k = xtxInv.length;
  const u: Float64Array[] = [];
  for (let t = 0; t < n; t++) {
    const row = new Float64Array(k);
    for (let j = 0; j < k; j++) row[j] = X[t][j] * resid[t];
    u.push(row);
  }

  const S: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let t = 0; t < n; t++) {
    const ut = u[t];
    for (let i = 0; i < k; i++) {
      const a = ut[i];
      if (a === 0) continue;
      const Si = S[i];
      for (let j = 0; j < k; j++) Si[j] += a * ut[j];
    }
  }
  const L = Math.min(maxLags, n - 1);
  for (let l = 1; l <= L; l++) {
    const w = 1 - l / (maxLags + 1);
    for (let t = l; t < n; t++) {
      const ut = u[t];
      const us = u[t - l];
      for (let i = 0; i < k; i++) {
        const a = w * ut[i];
        const b = w * us[i];
        if (a === 0 && b === 0) continue;
        const Si = S[i];
        // G_l[i][j] = ut[i] us[j]; G_l'[i][j] = us[i] ut[j]
        for (let j = 0; j < k; j++) Si[j] += a * us[j] + b * ut[j];
      }
    }
  }

  const BS = matMul(xtxInv, S);
  const cov = matMul(BS, xtxInv);
  // Symmetrize away rounding noise.
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const m = (cov[i][j] + cov[j][i]) / 2;
      cov[i][j] = m;
      cov[j][i] = m;
    }
  }
  return cov;
}

function matMul(A: number[][], B: number[][]): number[][] {
  const n = A.length;
  const m = B[0].length;
  const p = B.length;
  const C: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
  for (let i = 0; i < n; i++) {
    const Ci = C[i];
    for (let r = 0; r < p; r++) {
      const a = A[i][r];
      if (a === 0) continue;
      const Br = B[r];
      for (let j = 0; j < m; j++) Ci[j] += a * Br[j];
    }
  }
  return C;
}
