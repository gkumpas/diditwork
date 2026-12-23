import { describe, expect, test } from 'vitest';
import type { ChangeSpec, DailyData, DayRow, ISODate } from '../../src/types';
import { addDays, weekday } from '../../src/data/parseDate';
import { estimateChange, estimateFromDesign, type Estimate } from '../../src/stats/estimate';
import type { Refusal } from '../../src/stats/checks';
import { buildWeeklyDesign, estimateWeekly, WEEKLY_LAGS } from '../../src/stats/weekly';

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

// Tuesday to Sunday shares of an average week's revenue (Sunday first, Monday closed).
const DAY_SHARE = [0.2, 0, 0.12, 0.13, 0.15, 0.18, 0.22];
const WEEK_REVENUE = 7000;
// SD of log daily noise. At 0.03 the +6% test passes for 100 of seeds 1..100 and the
// daily model is negative for 98; at 0.1 the weekly 90% range is about 12 points wide
// (the step at the change is close to collinear with the trend and season terms) and
// only about 40% of seeds pass, so the test would hang on a lucky seed.
const NOISE_SD = 0.03;

function spec(start: ISODate, end: ISODate | null = null, weekdays = [true, true, true, true, true, true, true]): ChangeSpec {
  return { label: 'open Mondays', start, end, weekdays, changesOpenDays: true, otherEvents: [] };
}

/**
 * A shop open Tuesday to Sunday. From changeStart on it also opens Mondays:
 * each Monday brings 8% of a week's revenue while the other days fall 2%,
 * so weekly revenue rises about 6% and sales per open day fall.
 */
function openingMondays(seed: number, first: ISODate, nDays: number, changeStart: ISODate): DailyData {
  const z = normals(seed);
  const days: DayRow[] = [];
  const closed: ISODate[] = [];
  const last = addDays(first, nDays - 1);
  for (let i = 0; i < nDays; i++) {
    const d = addDays(first, i);
    const wd = weekday(d);
    const after = d >= changeStart;
    const noise = Math.exp(NOISE_SD * z());
    let mean: number;
    if (wd === 1) {
      if (!after) {
        closed.push(d);
        continue;
      }
      mean = 0.08 * WEEK_REVENUE;
    } else {
      mean = DAY_SHARE[wd] * WEEK_REVENUE * (after ? 0.98 : 1);
    }
    days.push({ date: d, sales: mean * noise });
  }
  return { days, closed, nonPositive: [], gaps: [], first, last };
}

/** Flat data: every day open with the given sales, except listed closed dates. */
function flat(first: ISODate, last: ISODate, sales: (d: ISODate) => number): DailyData {
  const days: DayRow[] = [];
  const closed: ISODate[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const s = sales(d);
    if (s > 0) days.push({ date: d, sales: s });
    else closed.push(d);
  }
  return { days, closed, nonPositive: [], gaps: [], first, last };
}

const isEstimate = (r: Estimate | Refusal): r is Estimate => 'effectPct' in r;

describe('estimateWeekly: a shop that starts opening Mondays', () => {
  // 2024-01-01 is a Monday; 728 days = 104 full weeks; the change starts on week 52.
  const data = openingMondays(3, '2024-01-01', 728, '2024-12-30');
  const change = spec('2024-12-30');

  test('weekly revenue rises about 6% and the 90% range excludes 0', () => {
    const est = estimateWeekly(data, change);
    expect(isEstimate(est)).toBe(true);
    if (!isEstimate(est)) return;
    expect(Math.abs(est.effectPct - 6)).toBeLessThan(3);
    expect(est.lo90Pct).toBeGreaterThan(0);
    expect(est.nObs).toBe(104);
  });

  test('the per-open-day model on the same data gives a negative effect (why the weekly model exists)', () => {
    expect(estimateChange(data, change).effectPct).toBeLessThan(0);
  });
});

describe('estimateWeekly: refusal', () => {
  test('7 full weeks after the change gives tooFewWeeks with have 7, need 8', () => {
    // 20 weeks before, 7 full weeks during, then a partial week that is dropped.
    const first = '2024-01-01';
    const changeStart = addDays(first, 20 * 7);
    const data = openingMondays(5, first, 27 * 7 + 3, changeStart);
    const out = estimateWeekly(data, spec(changeStart));
    expect(out).toEqual({ reason: 'tooFewWeeks', have: 7, need: 8 });
  });

  test('7 weeks before the change also refuses', () => {
    const first = '2024-01-01';
    const changeStart = addDays(first, 7 * 7);
    const data = openingMondays(5, first, 30 * 7, changeStart);
    expect(estimateWeekly(data, spec(changeStart))).toEqual({ reason: 'tooFewWeeks', have: 7, need: 8 });
  });

  test('8 weeks on each side is enough', () => {
    const first = '2024-01-01';
    const changeStart = addDays(first, 8 * 7);
    const data = openingMondays(5, first, 16 * 7, changeStart);
    expect(isEstimate(estimateWeekly(data, spec(changeStart)))).toBe(true);
  });
});

describe('buildWeeklyDesign', () => {
  test('weeks run Monday to Sunday; partial first and last weeks are dropped; closed days count 0', () => {
    // 2024-01-03 is a Wednesday; 2024-03-06 is a Wednesday. Full weeks: Mondays 2024-01-08 .. 2024-02-26.
    const data = flat('2024-01-03', '2024-03-06', (d) => (weekday(d) === 1 ? 0 : 100));
    const d = buildWeeklyDesign(data, spec('2024-02-05'));
    expect(d.dates[0]).toBe('2024-01-08');
    expect(d.dates.at(-1)).toBe('2024-02-26');
    expect(d.dates).toHaveLength(8);
    for (const date of d.dates) expect(weekday(date)).toBe(1);
    for (const y of d.y) expect(y).toBeCloseTo(Math.log(600), 12);
  });

  test('a week with no sales at all is dropped', () => {
    const data = flat('2024-01-01', '2024-03-31', (d) => (d >= '2024-01-15' && d <= '2024-01-21' ? 0 : 100));
    const d = buildWeeklyDesign(data, spec('2024-02-05'));
    expect(d.dates).not.toContain('2024-01-15');
    expect(d.dates).toHaveLength(12);
  });

  test('the change column is the share of the week inside the window and comes last', () => {
    const data = flat('2024-01-01', '2024-03-31', () => 100);
    // Starts on a Thursday, ends on a Tuesday.
    const d = buildWeeklyDesign(data, spec('2024-02-08', '2024-03-12', [false, true, false, false, false, false, false]));
    expect(d.changeCol).toBe(d.cols.length - 1);
    expect(d.cols[d.changeCol]).toEqual({ name: 'change', component: 'change' });
    const share = (monday: ISODate) => d.X[d.dates.indexOf(monday)][d.changeCol];
    expect(share('2024-02-05')).toBeCloseTo(4 / 7, 12);
    expect(share('2024-02-12')).toBe(1);
    expect(share('2024-03-11')).toBeCloseTo(2 / 7, 12);
    expect(share('2024-01-29')).toBe(0);
    // Weeks starting after the end are left out.
    expect(d.dates.at(-1)).toBe('2024-03-11');
  });

  test('an open-ended change runs to the last date', () => {
    const data = flat('2024-01-01', '2024-03-31', () => 100);
    const d = buildWeeklyDesign(data, spec('2024-02-05'));
    expect(d.dates.at(-1)).toBe('2024-03-25');
    expect(d.X.at(-1)![d.changeCol]).toBe(1);
  });

  test('short data: intercept, trend, change only (no season, no quadratic, no holiday weeks in sample)', () => {
    const data = flat('2024-01-01', '2024-06-30', () => 100);
    const d = buildWeeklyDesign(data, spec('2024-04-01'));
    expect(d.cols.map((c) => c.name)).toEqual(['intercept', 'trend', 'change']);
    expect(d.X[0][1]).toBe(0);
    expect(d.X[1][1]).toBeCloseTo(7 / 365.25, 12);
  });

  test('13+ months: Fourier pair k = 1, 2 on the Thursday day of year; holiday weeks; 2+ years: quadratic trend', () => {
    const data = flat('2023-01-02', '2025-03-30', () => 100);
    const d = buildWeeklyDesign(data, spec('2024-06-03'));
    expect(d.cols).toEqual([
      { name: 'intercept', component: 'intercept' },
      { name: 'sin1', component: 'season' },
      { name: 'cos1', component: 'season' },
      { name: 'sin2', component: 'season' },
      { name: 'cos2', component: 'season' },
      { name: 'trend', component: 'trend' },
      { name: 'trend2', component: 'trend' },
      { name: 'hol:thanksgivingWeek', component: 'events' },
      { name: 'hol:christmasWeek', component: 'events' },
      { name: 'change', component: 'change' },
    ]);
    const row = (monday: ISODate) => d.X[d.dates.indexOf(monday)];
    // Week of 2023-01-02: Thursday 2023-01-05 is day 4 of the year.
    const a = (2 * Math.PI * 4) / 365.25;
    expect(row('2023-01-02')[1]).toBeCloseTo(Math.sin(a), 12);
    expect(row('2023-01-02')[4]).toBeCloseTo(Math.cos(2 * a), 12);
    // Thanksgiving 2023-11-23 and 2024-11-28; Christmas 2023-12-25 (a Monday) and 2024-12-25.
    const thanks = d.dates.filter((_, i) => d.X[i][7] === 1);
    const xmas = d.dates.filter((_, i) => d.X[i][8] === 1);
    expect(thanks).toEqual(['2023-11-20', '2024-11-25']);
    expect(xmas).toEqual(['2023-12-25', '2024-12-23']);
    const t = row('2024-01-01')[5];
    expect(t).toBeCloseTo(364 / 365.25, 12);
    expect(row('2024-01-01')[6]).toBeCloseTo(t * t, 12);
  });

  test('other events enter as the share of the week they cover', () => {
    const data = flat('2024-01-01', '2024-03-31', () => 100);
    const change = { ...spec('2024-02-05'), otherEvents: [{ label: 'road works', start: '2024-01-12', end: '2024-01-16' }] };
    const d = buildWeeklyDesign(data, change);
    const j = d.cols.findIndex((c) => c.name === 'ev:0');
    expect(d.cols[j].component).toBe('events');
    expect(d.X[d.dates.indexOf('2024-01-08')][j]).toBeCloseTo(3 / 7, 12);
    expect(d.X[d.dates.indexOf('2024-01-15')][j]).toBeCloseTo(2 / 7, 12);
    expect(d.X[d.dates.indexOf('2024-01-22')][j]).toBe(0);
  });
});

describe('estimateWeekly uses Newey-West lag 4 and the shared standard-error rule', () => {
  test('matches estimateFromDesign on the weekly design with lag 4', () => {
    const data = openingMondays(3, '2024-01-01', 728, '2024-12-30');
    const change = spec('2024-12-30');
    const est = estimateWeekly(data, change);
    expect(WEEKLY_LAGS).toBe(4);
    if (!isEstimate(est)) throw new Error('expected an estimate');
    const ref = estimateFromDesign(buildWeeklyDesign(data, change), 4);
    expect(est.se).toBe(ref.se);
    expect(est.seKind).toBe(ref.seKind);
    expect(est.lo90Pct).toBe(ref.lo90Pct);
  });
});
