import { describe, expect, test } from 'vitest';
import fixture from '../fixtures/ols_nw.json';
import { neweyWestCov, ols, RankError, TooFewRowsError } from '../../src/stats/linalg';
import { tQuantile } from '../../src/stats/tdist';

interface Dataset {
  n: number;
  k: number;
  X: number[][];
  y: number[];
  params: number[];
  bse: number[];
  df_resid: number;
}

const datasets = fixture.datasets as Dataset[];

function expectRelClose(actual: number, expected: number, rel: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(rel * Math.abs(expected));
}

describe('ols with Newey-West errors matches statsmodels', () => {
  for (const d of datasets) {
    test(`n=${d.n}, k=${d.k}`, () => {
      const fit = ols(d.X, d.y);
      expect(fit.df).toBe(d.df_resid);
      expect(fit.beta).toHaveLength(d.k);
      expect(fit.resid).toHaveLength(d.n);
      d.params.forEach((p, j) => expectRelClose(fit.beta[j], p, 1e-4));
      const cov = neweyWestCov(d.X, fit.resid, fit.xtxInv, 7);
      d.bse.forEach((se, j) => expectRelClose(Math.sqrt(cov[j][j]), se, 1e-4));
    });
  }
});

describe('Newey-West with lag 4 (the weekly model) matches statsmodels', () => {
  for (const d of fixture.datasets_lag4 as Dataset[]) {
    test(`n=${d.n}, k=${d.k}`, () => {
      const fit = ols(d.X, d.y);
      d.params.forEach((p, j) => expectRelClose(fit.beta[j], p, 1e-4));
      const cov = neweyWestCov(d.X, fit.resid, fit.xtxInv, 4);
      d.bse.forEach((se, j) => expectRelClose(Math.sqrt(cov[j][j]), se, 1e-4));
    });
  }
});

describe('rank deficiency', () => {
  test('a duplicated column throws RankError naming the second copy', () => {
    const d = datasets[1];
    const X = d.X.map((row) => [...row.slice(0, 5), row[3], ...row.slice(5)]);
    let caught: unknown;
    try {
      ols(X, d.y);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(RankError);
    expect((caught as RankError).column).toBe(5);
  });

  test('an all-zero column throws RankError', () => {
    const d = datasets[0];
    const X = d.X.map((row) => [row[0], 0, row[1], row[2]]);
    expect(() => ols(X, d.y)).toThrow(RankError);
  });

  test('fewer rows than columns throws TooFewRowsError', () => {
    expect(() => ols([[1, 0, 2], [1, 1, 3]], [1, 2])).toThrow(TooFewRowsError);
  });
});

describe('tQuantile', () => {
  for (const { df, q } of fixture.t95) {
    test(`0.95 quantile, df=${df}`, () => {
      expect(Math.abs(tQuantile(0.95, df) - q)).toBeLessThanOrEqual(1e-6);
    });
  }

  test('median is zero and the quantiles are symmetric', () => {
    for (const df of [1, 5, 30, 1000]) {
      expect(Math.abs(tQuantile(0.5, df))).toBeLessThanOrEqual(1e-12);
      expect(Math.abs(tQuantile(0.05, df) + tQuantile(0.95, df))).toBeLessThanOrEqual(1e-10);
    }
  });

  test('df = 1 is the Cauchy distribution', () => {
    expect(Math.abs(tQuantile(0.95, 1) - Math.tan(Math.PI * 0.45))).toBeLessThanOrEqual(1e-8);
  });
});
