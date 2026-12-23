"""Reference values for tests/stats/linalg.test.ts.

Fits OLS with Newey-West (HAC, Bartlett, maxlags 7, no small-sample
correction) in statsmodels, plus one dataset with maxlags 4 (the weekly
model's lag) under "datasets_lag4", and writes the inputs and results, unrounded,
to tests/fixtures/ols_nw.json. Run with:
    /opt/miniconda3/bin/python tools/make_fixtures.py
"""
import json
from pathlib import Path

import numpy as np
import scipy.stats
import statsmodels.api as sm

rng = np.random.default_rng(7)


def make_dataset(n: int, k: int, maxlags: int = 7) -> dict:
    # Column 0 is the intercept, then a trend, then continuous columns,
    # then 0/1 dummy columns (about half of the remaining columns).
    n_dummy = (k - 2) // 2
    n_cont = k - 2 - n_dummy
    cols = [np.ones(n), np.arange(n) / n]
    for _ in range(n_cont):
        cols.append(rng.normal(size=n))
    for j in range(n_dummy):
        d = np.zeros(n)
        d[j % 7 :: 7] = 1.0  # weekday-like dummies
        d[rng.random(n) < 0.1] = 1.0
        cols.append(d)
    X = np.column_stack(cols)
    beta = rng.normal(scale=2.0, size=k)
    # AR(1) errors so the Newey-West correction matters.
    e = np.empty(n)
    e[0] = rng.normal()
    for t in range(1, n):
        e[t] = 0.5 * e[t - 1] + rng.normal()
    y = X @ beta + e
    res = sm.OLS(y, X).fit(cov_type="HAC", cov_kwds={"maxlags": maxlags}, use_t=True)
    return {
        "n": n,
        "k": k,
        "X": X.tolist(),
        "y": y.tolist(),
        "params": res.params.tolist(),
        "bse": res.bse.tolist(),
        "df_resid": float(res.df_resid),
    }


def main() -> None:
    datasets = [make_dataset(n, k) for n, k in [(40, 3), (120, 8), (700, 30)]]
    # Drawn after the lag-7 datasets so their values stay the same.
    datasets_lag4 = [make_dataset(104, 10, maxlags=4)]
    t95 = [{"df": df, "q": float(scipy.stats.t.ppf(0.95, df))} for df in [5, 10, 30, 56, 1000]]
    out = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "ols_nw.json"
    out.write_text(json.dumps({"datasets": datasets, "t95": t95, "datasets_lag4": datasets_lag4}) + "\n")
    print(f"wrote {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
