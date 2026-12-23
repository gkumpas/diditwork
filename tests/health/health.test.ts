import { describe, expect, test } from 'vitest';
import type { DailyData, DayRow, ISODate } from '../../src/types';
import { addDays, daysBetween, weekday } from '../../src/data/parseDate';
import { cashCushion, recentWeeklyMedian } from '../../src/health/cashCushion';
import { typicalWeek } from '../../src/health/typicalWeek';
import { yoyGrowth } from '../../src/health/growth';
import { slowSeason } from '../../src/health/slowSeason';
import { fitBaseline, seasonEffect } from '../../src/health/baseline';
import { fullWeeks } from '../../src/health/weeks';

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

const WEEKDAY_SALES = [300, 0, 150, 160, 170, 250, 400]; // Sunday first; Monday closed

/** Daily data from first to last, sales = f(date); days with f <= 0 are closed. */
function makeData(first: ISODate, last: ISODate, f: (d: ISODate) => number): DailyData {
  const days: DayRow[] = [];
  const closed: ISODate[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const s = f(d);
    if (s > 0) days.push({ date: d, sales: s });
    else closed.push(d);
  }
  return { days, closed, nonPositive: [], gaps: [], first, last };
}

/** 0-based day of year over 365.25, as the season terms use it. */
const angle = (d: ISODate) => (2 * Math.PI * daysBetween(`${d.slice(0, 4)}-01-01`, d)) / 365.25;

describe('cashCushion', () => {
  test('cushion weeks', () => expect(cashCushion({ cash: 5000, monthlyFixed: 52000 / 12, grossMarginPct: 25 }, 3000)).toEqual({ kind: 'weeks', weeks: expect.closeTo(20, 6) }));
  test('cushion covered', () => expect(cashCushion({ cash: 5000, monthlyFixed: 52000 / 12, grossMarginPct: 40 }, 3000)).toEqual({ kind: 'covered' }));
  test('cushion fixed only', () => expect(cashCushion({ cash: 5000, monthlyFixed: 52000 / 12 }, 3000)).toEqual({ kind: 'fixedOnly', weeks: expect.closeTo(5, 6) }));
  test('a shortfall of exactly zero counts as covered', () =>
    expect(cashCushion({ cash: 5000, monthlyFixed: 52000 / 12, grossMarginPct: 100 / 3 }, 3000)).toEqual({ kind: 'covered' }));
  test('weeks are returned unrounded: cash equal to one week of fixed costs is exactly 1 week', () =>
    expect(cashCushion({ cash: 1000, monthlyFixed: 52000 / 12 }, 0)).toEqual({ kind: 'fixedOnly', weeks: expect.closeTo(1, 6) }));
});

describe('fullWeeks', () => {
  test('leaves out every week that overlaps a gap', () => {
    // 2025-03-03 is a Monday. Gap from Thursday 2025-03-13 to Monday 2025-03-31.
    const gap = { start: '2025-03-13', end: '2025-03-31' };
    const base = makeData('2025-03-03', '2025-04-20', (d) => (d >= gap.start && d <= gap.end ? 0 : 100));
    const data = { ...base, gaps: [gap] };
    const mondays = fullWeeks(data).map((w) => w.monday);
    expect(mondays).toEqual(['2025-03-03', '2025-04-07', '2025-04-14']);
    expect(fullWeeks(base).map((w) => w.monday)).toEqual([
      '2025-03-03', '2025-03-10', '2025-03-17', '2025-03-24', '2025-03-31', '2025-04-07', '2025-04-14',
    ]);
  });
});

describe('recentWeeklyMedian', () => {
  test('median of the last 12 full Monday-to-Sunday weeks, closed days counting 0', () => {
    // Week k (counting back from the last full week) has every open day at 10 * k.
    const last: ISODate = '2025-06-11'; // Wednesday; last full week ends Sunday 2025-06-08
    const data = makeData('2025-01-01', last, (d) => {
      if (weekday(d) === 1) return 0; // closed Mondays
      const k = Math.floor(daysBetween(d, '2025-06-08') / 7) + 1;
      return d > '2025-06-08' ? 9999 : 10 * k;
    });
    // Weekly totals are 60 * k for k = 1..12; median of 60..720 step 60 is (360 + 420) / 2.
    expect(recentWeeklyMedian(data)).toBeCloseTo(390, 9);
  });
});

describe('typicalWeek', () => {
  test('constant-by-weekday data gives those constants with q25 = q75; closed weekdays are absent', () => {
    const data = makeData('2025-01-01', '2025-08-31', (d) => WEEKDAY_SALES[weekday(d)]);
    const tw = typicalWeek(data);
    expect(tw.map((r) => r.weekday)).toEqual([0, 2, 3, 4, 5, 6]);
    for (const r of tw) {
      expect(r.median).toBeCloseTo(WEEKDAY_SALES[r.weekday], 9);
      expect(r.q25).toBeCloseTo(r.median, 9);
      expect(r.q75).toBeCloseTo(r.median, 9);
    }
  });

  test('uses only the last 84 calendar days, with type 7 quartiles', () => {
    const last: ISODate = '2025-08-31';
    const windowStart = addDays(last, -83);
    // Inside the window, Saturdays run 100, 200, ..., 1200 (12 of them); before it, huge values.
    const data = makeData('2025-01-01', last, (d) => {
      if (d < windowStart) return 1e6;
      if (weekday(d) !== 6) return 50;
      return 100 * (Math.floor(daysBetween(windowStart, d) / 7) + 1);
    });
    const sat = typicalWeek(data).find((r) => r.weekday === 6)!;
    expect(sat.median).toBeCloseTo(650, 9);
    expect(sat.q25).toBeCloseTo(375, 9); // h = 0.25 * 11 = 2.75: 300 + 0.75 * 100
    expect(sat.q75).toBeCloseTo(925, 9);
  });

  test('with 13+ months, sales are divided by exp(season term minus its mean)', () => {
    // 18 months gives the sine/cosine season; the data follow that curve exactly.
    const season = (d: ISODate) => 0.3 * Math.sin(angle(d));
    const data = makeData('2024-01-01', '2025-07-31', (d) => WEEKDAY_SALES[weekday(d)] * Math.exp(season(d)));
    const base = fitBaseline(data)!;
    expect(base).not.toBeNull();
    const meanSeason = data.days.reduce((s, r) => s + seasonEffect(base, r.date), 0) / data.days.length;
    // The fitted season matches the true curve, so adjusted sales are flat within each weekday.
    for (const r of typicalWeek(data)) {
      const expected = WEEKDAY_SALES[r.weekday] * Math.exp(meanSeason);
      expect(r.median).toBeCloseTo(expected, 6);
      expect(r.q25).toBeCloseTo(expected, 6);
      expect(r.q75).toBeCloseTo(expected, 6);
    }
  });
});

describe('yoyGrowth', () => {
  test('five Saturdays vs four with identical per-weekday sales gives 0%', () => {
    // March 2025 has five Saturdays, Sundays and Mondays; March 2024 has five Fridays, Saturdays and Sundays.
    const data = makeData('2024-03-01', '2025-03-31', (d) => [500, 100, 110, 120, 130, 200, 900][weekday(d)]);
    const g = yoyGrowth(data);
    expect(g).toHaveLength(1);
    expect(g[0].month).toBe('2025-03');
    expect(g[0].pct).toBeCloseTo(0, 9);
  });

  test('a 10% rise on every day gives +10%; months under 20 open days are skipped', () => {
    const data = makeData('2024-01-01', '2025-04-10', (d) => (d >= '2025-01-01' ? 110 : 100));
    const g = yoyGrowth(data);
    expect(g.map((r) => r.month)).toEqual(['2025-01', '2025-02', '2025-03']); // April 2025 has 10 days
    for (const r of g) expect(r.pct).toBeCloseTo(10, 9);
  });
});

describe('yoyGrowth weighting', () => {
  test('weights each weekday by the average of the two months\' counts; a weekday open in only one month is skipped', () => {
    // June 2025 starts on a Sunday (five Sundays and Mondays, four Saturdays);
    // June 2024 starts on a Saturday (five Saturdays and Sundays).
    // 2025: Saturdays +50%, other days flat, Wednesdays closed. 2024: Wednesdays 300, others 100.
    const data = makeData('2024-06-01', '2025-06-30', (d) => {
      const w = weekday(d);
      if (d >= '2025-01-01') return w === 3 ? 0 : w === 6 ? 150 : 100;
      return w === 3 ? 300 : 100;
    });
    const g = yoyGrowth(data);
    expect(g.map((r) => r.month)).toEqual(['2025-06']);
    // Shared weekdays Sun..Tue, Thu..Sat with c = 5, 4.5, 4, 4, 4, 4.5 (sum 26); Saturday weight 4.5.
    // cur = 21.5 * 100 + 4.5 * 150 = 2825; prev = 2600. Current-only weights give 7.69%, equal weights 8.33%.
    expect(g[0].pct).toBeCloseTo(100 * (2825 / 2600 - 1), 9);
  });
});

describe('slowSeason', () => {
  // Peak in winter, low in summer; small seeded noise; closed Mondays.
  const seasonal = (seed: number) => {
    const u = mulberry32(seed);
    return (d: ISODate) =>
      weekday(d) === 1 ? 0 : WEEKDAY_SALES[weekday(d)] * Math.exp(0.3 * Math.cos(angle(d)) + 0.02 * (u() - 0.5));
  };

  test('null under 13 months', () => {
    expect(slowSeason(makeData('2025-01-01', '2025-12-31', seasonal(1)))).toBeNull();
  });

  test('two years of a sine season list the low months; deepened is null at 24 months', () => {
    const data = makeData('2023-01-01', '2025-01-05', seasonal(2)); // 735 days = 24 months
    const s = slowSeason(data)!;
    expect(s.months).toEqual([4, 5, 6, 7, 8, 9]);
    expect(s.depthPct).toBeLessThan(-15);
    expect(s.depthPct).toBeGreaterThan(-35);
    expect(s.deepened).toBeNull();
    // Full weeks in slow months have lower totals than the average full week.
    const allWeekly = (data.days.reduce((t, r) => t + r.sales, 0) / daysBetween(data.first, data.last)) * 7;
    expect(s.slowWeeklySales).toBeGreaterThan(0);
    expect(s.slowWeeklySales).toBeLessThan(allWeekly);
  });

  test('slowWeeklySales averages full Monday-to-Sunday weeks whose Thursday is in a slow month', () => {
    const f = seasonal(4);
    const data = makeData('2023-01-01', '2025-01-05', f);
    const s = slowSeason(data)!;
    const slow = new Set(s.months);
    const weeksBy = (pick: (mon: ISODate) => ISODate) => {
      const totals: number[] = [];
      // 2023-01-02 is the first Monday; the last full week ends Sunday 2025-01-05.
      for (let mon: ISODate = '2023-01-02'; addDays(mon, 6) <= data.last; mon = addDays(mon, 7)) {
        if (!slow.has(Number(pick(mon).slice(5, 7)))) continue;
        let t = 0;
        for (let i = 0; i < 7; i++) t += data.days.find((r) => r.date === addDays(mon, i))?.sales ?? 0;
        totals.push(t);
      }
      return totals.reduce((a, b) => a + b, 0) / totals.length;
    };
    const thursdayBased = weeksBy((mon) => addDays(mon, 3));
    const mondayBased = weeksBy((mon) => mon);
    expect(Math.abs(thursdayBased - mondayBased)).toBeGreaterThan(1); // the data tell the two rules apart
    expect(s.slowWeeklySales).toBeCloseTo(thursdayBased, 6);
  });

  test('deepened is present at 25+ months and reads a weekday-adjusted change', () => {
    // Same season, but the summer of 2024 runs 20% below the summer of 2023.
    const base = seasonal(3);
    const f = (d: ISODate) => base(d) * (d >= '2024-04-01' && d <= '2024-09-30' ? 0.8 : 1);
    const s = slowSeason(makeData('2023-01-01', '2025-02-05', f))!; // 766 days = 25 months
    expect(s.deepened).not.toBeNull();
    expect(s.deepened!.map((r) => r.month)).toEqual(s.months);
    for (const r of s.deepened!) {
      expect(r.pct).toBeGreaterThan(-22);
      expect(r.pct).toBeLessThan(-18);
    }
  });

  test('deepened omits a slow month whose year-earlier month is short, instead of pairing two years apart', () => {
    // Three years; July 2023 is closed for its first 20 days, so July 2024 has no usable year-earlier month.
    const base = seasonal(5);
    const f = (d: ISODate) => (d >= '2023-07-01' && d <= '2023-07-20' ? 0 : base(d));
    const s = slowSeason(makeData('2022-01-01', '2025-02-05', f))!;
    expect(s.months).toContain(7);
    expect(s.deepened).not.toBeNull();
    expect(s.deepened!.map((r) => r.month)).toEqual(s.months.filter((m) => m !== 7));
  });
});
