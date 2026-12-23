import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { ChangeSpec, DailyData, DayRow, ISODate } from '../../src/types';
import { addDays, weekday } from '../../src/data/parseDate';
import * as design from '../../src/stats/design';
import { estimateChange, estimateFromDesign } from '../../src/stats/estimate';
import { neweyWestCov, RankError, TooFewRowsError } from '../../src/stats/linalg';
import { tQuantile } from '../../src/stats/tdist';
import { placeboShare } from '../../src/stats/placebo';

// Wrap buildDesign so tests can see every design the placebo check builds.
vi.mock('../../src/stats/design', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/stats/design')>();
  return { ...mod, buildDesign: vi.fn(mod.buildDesign) };
});

/** Seeded uniform generator (mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal draws by Box-Muller. */
function normals(seed: number): () => number {
  const u = mulberry32(seed);
  return () => {
    const u1 = Math.max(u(), 1e-12);
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u());
  };
}

const START: ISODate = '2024-01-01';
const WEEKDAY_EFFECT = [0.3, -0.2, -0.1, 0, 0.05, 0.25, 0.4]; // Sunday first

interface SimOptions {
  seed: number;
  nDays: number;
  change: ChangeSpec;
  /** True multiplicative effect on changed days, e.g. 0.1 for +10%. */
  effect: number;
  closedWeekdays?: number[];
  /** AR(1) coefficient of the noise; 0 (default) gives independent noise. */
  rho?: number;
}

/**
 * log sales = log(1000) + weekday effect + noise (+ log(1 + effect) on changed days).
 * Noise is N(0, 0.1), or a stationary AR(1) with that SD when rho is set.
 */
function simulate(o: SimOptions): DailyData {
  const z = normals(o.seed);
  const days: DayRow[] = [];
  const last = addDays(START, o.nDays - 1);
  const changeEnd = o.change.end ?? last;
  const rho = o.rho ?? 0;
  let ar = z();
  for (let i = 0; i < o.nDays; i++) {
    const d = addDays(START, i);
    const wd = weekday(d);
    if (i > 0) ar = rho * ar + Math.sqrt(1 - rho * rho) * z();
    const noise = ar;
    if (o.closedWeekdays?.includes(wd)) continue;
    const on = d >= o.change.start && d <= changeEnd && o.change.weekdays[wd];
    const logSales = Math.log(1000) + WEEKDAY_EFFECT[wd] + 0.1 * noise + (on ? Math.log(1 + o.effect) : 0);
    days.push({ date: d, sales: Math.exp(logSales) });
  }
  return { days, closed: [], nonPositive: [], gaps: [], first: START, last };
}

/** Ticked weekdays from a list of weekday numbers (0 = Sunday). */
const ticked = (...wd: number[]) => [0, 1, 2, 3, 4, 5, 6].map((k) => wd.includes(k));

function spec(startDay: number, endDay: number | null, weekdays: boolean[]): ChangeSpec {
  return {
    label: 'test change',
    start: addDays(START, startDay),
    end: endDay === null ? null : addDays(START, endDay),
    weekdays,
    changesOpenDays: false,
    otherEvents: [],
  };
}

describe('estimateChange', () => {
  test('a true +10% change on the ticked days is recovered within 3 points, range covers 10', () => {
    const change = spec(250, 349, ticked(2, 3, 4, 5, 6));
    const est = estimateChange(simulate({ seed: 11, nDays: 400, change, effect: 0.1 }), change);
    expect(Math.abs(est.effectPct - 10)).toBeLessThan(3);
    expect(est.lo90Pct).toBeLessThan(10);
    expect(est.hi90Pct).toBeGreaterThan(10);
    // Days after the end are left out by default.
    expect(est.nObs).toBe(350);
    expect(est.design.dates.at(-1)).toBe(change.end);
    expect(est.t).toBeCloseTo(est.beta / est.se, 12);
    expect(est.effectPct).toBeCloseTo(100 * (Math.exp(est.beta) - 1), 12);
  });

  test('includePostEnd keeps the days after an ended change', () => {
    const change = spec(250, 349, ticked(2, 3, 4, 5, 6));
    const est = estimateChange(simulate({ seed: 11, nDays: 400, change, effect: 0.1 }), change, true);
    expect(est.nObs).toBe(400);
  });

  // Over 1000 seeds this setup covers 0 89.4% of the time; seeds 1..100 give 90.
  test('with no true change the 90% range covers 0 in at least 85 of 100 seeds', () => {
    const change = spec(150, 180, ticked(1, 3, 5));
    let covered = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const est = estimateChange(simulate({ seed, nDays: 200, change, effect: 0 }), change);
      if (est.lo90Pct <= 0 && est.hi90Pct >= 0) covered++;
    }
    expect(covered).toBeGreaterThanOrEqual(85);
  });
});

describe('seKind', () => {
  const change = spec(150, 180, ticked(1, 3, 5));
  test('independent noise: the classical standard error wins for a checked seed', () => {
    expect(estimateChange(simulate({ seed: 1, nDays: 200, change, effect: 0 }), change).seKind).toBe('classical');
  });
  test('AR(1) noise with rho 0.7: the Newey-West standard error wins', () => {
    // Every weekday ticked, so the change term is persistent and the serial correlation matters.
    const everyDay = spec(150, 180, ticked(0, 1, 2, 3, 4, 5, 6));
    const data = simulate({ seed: 1, nDays: 200, change: everyDay, effect: 0, rho: 0.7 });
    expect(estimateChange(data, everyDay).seKind).toBe('hac');
  });
});

describe('estimateFromDesign', () => {
  const change = spec(250, 349, ticked(2, 3, 4, 5, 6));
  const data = simulate({ seed: 11, nDays: 400, change, effect: 0.1 });
  const d = design.buildDesign(data.days, change, [], design.designOptionsFor(data), false);

  test('se is the larger of classical OLS and Newey-West times sqrt(n / (n - k)); range uses t(0.95, n - k)', () => {
    const est = estimateFromDesign(d, 7);
    const n = d.X.length;
    const k = d.cols.length;
    const c = d.changeCol;
    const cov = neweyWestCov(d.X, est.fit.resid, est.fit.xtxInv, 7);
    const hac = Math.sqrt((cov[c][c] * n) / (n - k));
    const s2 = est.fit.resid.reduce((a, r) => a + r * r, 0) / (n - k);
    const classical = Math.sqrt(s2 * est.fit.xtxInv[c][c]);
    expect(est.se).toBeCloseTo(Math.max(hac, classical), 12);
    expect(est.seKind).toBe(hac >= classical ? 'hac' : 'classical');
    expect(est.df).toBe(n - k);
    const crit = tQuantile(0.95, est.df);
    expect(est.lo90Pct).toBeCloseTo(100 * (Math.exp(est.beta - crit * est.se) - 1), 10);
    expect(est.hi90Pct).toBeCloseTo(100 * (Math.exp(est.beta + crit * est.se) - 1), 10);
  });

  test('a redundant non-change column is dropped and the fit repeated', () => {
    const j = d.cols.findIndex((c) => c.name === 'trend');
    const dup = {
      ...d,
      X: d.X.map((r) => [...r.slice(0, j + 1), r[j], ...r.slice(j + 1)]),
      cols: [...d.cols.slice(0, j + 1), { name: 'trendCopy', component: 'trend' as const }, ...d.cols.slice(j + 1)],
      changeCol: d.changeCol + 1,
    };
    const est = estimateFromDesign(dup, 7);
    expect(est.beta).toBeCloseTo(estimateFromDesign(d, 7).beta, 10);
    expect(est.design.cols.length).toBe(d.cols.length);
    expect(est.design.cols[est.design.changeCol].name).toBe('change');
  });

  test('a change column that is not identified throws', () => {
    const zero = { ...d, X: d.X.map((r) => r.map((v, i) => (i === d.changeCol ? 0 : v))) };
    expect(() => estimateFromDesign(zero, 7)).toThrow(RankError);
  });
});

describe('placeboShare', () => {
  const buildDesign = vi.mocked(design.buildDesign);
  beforeEach(() => {
    buildDesign.mockClear();
  });

  test('with no true change the share is well above 5% for a checked seed', () => {
    const change = spec(300, 329, ticked(5, 6));
    const data = simulate({ seed: 7, nDays: 400, change, effect: 0 });
    const real = estimateChange(data, change);
    const res = placeboShare(data, change, real.t);
    expect(res).not.toBeNull();
    expect(res!.share).toBeGreaterThan(0.05);
    expect(res!.nWindows).toBeLessThanOrEqual(400);
    expect(res!.nWindows).toBe(271); // every start from day 0 to day 270
  });

  test('more than 400 candidate starts are thinned to 400 windows', () => {
    const change = spec(550, 563, ticked(5, 6));
    const data = simulate({ seed: 3, nDays: 600, change, effect: 0 });
    const res = placeboShare(data, change, 1);
    expect(res!.nWindows).toBe(400);
  });

  test('with a true +25% change no fake window is as extreme', () => {
    const change = spec(300, 329, ticked(5, 6));
    const data = simulate({ seed: 7, nDays: 400, change, effect: 0.25 });
    const real = estimateChange(data, change);
    expect(placeboShare(data, change, real.t)!.share).toBe(0);
  });

  test('fewer than 20 windows gives null; exactly 20 does not', () => {
    // 25 open days before a 7-day change: fake starts on days 0..18, 19 windows.
    const short = spec(25, 31, ticked(0, 1, 2, 3, 4, 5, 6));
    expect(placeboShare(simulate({ seed: 5, nDays: 32, change: short, effect: 0 }), short, 1)).toBeNull();
    // 30 open days before a 14-day change: fake starts on days 0..16, 17 windows.
    const longer = spec(30, 43, ticked(0, 1, 2, 3, 4, 5, 6));
    expect(placeboShare(simulate({ seed: 5, nDays: 44, change: longer, effect: 0 }), longer, 1)).toBeNull();
    // 26 open days before a 7-day change: 20 windows.
    const enough = spec(26, 32, ticked(0, 1, 2, 3, 4, 5, 6));
    expect(placeboShare(simulate({ seed: 5, nDays: 33, change: enough, effect: 0 }), enough, 1)!.nWindows).toBe(20);
  });

  test('fake windows copy the ticked weekdays and stay before the real start', () => {
    const change = spec(300, 329, ticked(5, 6));
    const data = simulate({ seed: 7, nDays: 400, change, effect: 0 });
    const res = placeboShare(data, change, 1)!;
    expect(buildDesign.mock.calls.length).toBe(res.nWindows);
    const mainOpts = design.designOptionsFor(data);
    buildDesign.mock.results.forEach((r, i) => {
      const [, fake, , opts] = buildDesign.mock.calls[i];
      expect(opts).toEqual(mainOpts);
      expect(fake.end! < change.start).toBe(true);
      const d = r.value as design.Design;
      expect(d.dates.every((x) => x < change.start)).toBe(true);
      const on = d.X.map((row, t) => ({ v: row[d.changeCol], date: d.dates[t] })).filter((x) => x.v !== 0);
      expect(on.length).toBeGreaterThan(0);
      for (const x of on) expect([5, 6]).toContain(weekday(x.date));
    });
  });

  test('windows with no treated open day are skipped', () => {
    // Shop closed Saturdays; a one-day change on a Sunday with Saturday and Sunday ticked.
    // A one-day fake window has a treated open day only when it falls on a Sunday.
    const change = spec(300, 300, ticked(0, 6));
    expect(weekday(change.start)).toBe(0);
    const data = simulate({ seed: 9, nDays: 320, change, effect: 0, closedWeekdays: [6] });
    const res = placeboShare(data, change, 1)!;
    const sundays = Array.from({ length: 300 }, (_, i) => addDays(START, i)).filter((d) => weekday(d) === 0).length;
    // Mother's Day (Sunday 2024-05-12) is also skipped: its holiday flag makes that fake window unidentified.
    expect(res.nWindows).toBe(sundays - 1);
  });
});

test('a design with no residual degrees of freedom throws TooFewRowsError, not a t-quantile error', () => {
  const d = {
    X: [[1, 0, 0], [1, 1, 0], [1, 0, 1]],
    y: [1, 2, 3],
    dates: ['2024-01-01', '2024-01-02', '2024-01-03'],
    cols: [
      { name: 'intercept', component: 'intercept' as const },
      { name: 'trend', component: 'trend' as const },
      { name: 'change', component: 'change' as const },
    ],
    changeCol: 2,
  };
  expect(() => estimateFromDesign(d, 7)).toThrow(TooFewRowsError);
});
