import { describe, expect, test } from 'vitest';
import type { ChangeSpec, DailyData, DayRow, ISODate } from '../../src/types';
import { addDays, weekday } from '../../src/data/parseDate';
import { estimateChange } from '../../src/stats/estimate';
import { decompose, PIECE_KEYS } from '../../src/stats/decompose';

/** Seeded standard normal draws (mulberry32 + Box-Muller). */
function normals(seed: number): () => number {
  let a = seed >>> 0;
  const u = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u());
}

interface Sim {
  seed: number;
  first: ISODate;
  nDays: number;
  /** Log effect by weekday, Sunday first. */
  weekdayEffect: number[];
  /** Log growth per year. */
  growth?: number;
  sd?: number;
}

function simulate(o: Sim): DailyData {
  const z = normals(o.seed);
  const days: DayRow[] = [];
  for (let i = 0; i < o.nDays; i++) {
    const d = addDays(o.first, i);
    const ls = Math.log(1000) + o.weekdayEffect[weekday(d)] + ((o.growth ?? 0) * i) / 365.25 + (o.sd ?? 0.05) * z();
    days.push({ date: d, sales: Math.exp(ls) });
  }
  return { days, closed: [], nonPositive: [], gaps: [], first: o.first, last: addDays(o.first, o.nDays - 1) };
}

const ticked = (...wd: number[]) => [0, 1, 2, 3, 4, 5, 6].map((k) => wd.includes(k));
const spec = (start: ISODate, end: ISODate | null, weekdays: boolean[]): ChangeSpec => ({
  label: 'test',
  start,
  end,
  weekdays,
  changesOpenDays: false,
  otherEvents: [],
});

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const dateRange = (a: ISODate, b: ISODate) => {
  const out: ISODate[] = [];
  for (let d = a; d <= b; d = addDays(d, 1)) out.push(d);
  return out;
};
/** Expected weekday-mix piece in points: mean weekday multiplier on the treated dates over the before dates. */
const mixPct = (effect: number[], during: ISODate[], before: ISODate[]) => {
  const m = (ds: ISODate[]) => mean(ds.map((d) => Math.exp(effect[weekday(d)])));
  return 100 * (m(during) / m(before) - 1);
};
const salesIn = (data: DailyData, a: ISODate, b: ISODate) =>
  data.days.filter((r) => r.date >= a && r.date <= b).map((r) => r.sales);

const WEEKEND = Math.log(1.22);
const weekendPremium = [WEEKEND, 0, 0, 0, 0, 0, WEEKEND];

describe('decompose', () => {
  // 2024-01-01 is a Monday.
  const varied = simulate({ seed: 3, first: '2024-01-01', nDays: 400, weekdayEffect: [0.3, -0.2, -0.1, 0, 0.05, 0.25, 0.4], growth: 0.2 });
  const change = spec('2024-10-01', '2024-10-20', ticked(1, 2, 3, 4, 5));

  test('rawPct is the treated-day mean over every open day in the same-length window just before', () => {
    const b = decompose(varied, change, estimateChange(varied, change));
    const isWeekday = (d: ISODate) => weekday(d) >= 1 && weekday(d) <= 5;
    const during = mean(
      varied.days.filter((r) => r.date >= '2024-10-01' && r.date <= '2024-10-20' && isWeekday(r.date)).map((r) => r.sales),
    );
    const before = mean(salesIn(varied, '2024-09-11', '2024-09-30'));
    expect(b.rawPct).toBeCloseTo(100 * (during / before - 1), 10);
  });

  test('raw = effect + pieces + other to 1e-9; pieces in fixed order; bullets only above 3 points', () => {
    const est = estimateChange(varied, change);
    const b = decompose(varied, change, est);
    expect(b.pieces.map((p) => p.key)).toEqual([...PIECE_KEYS]);
    const sum = b.pieces.reduce((s, p) => s + p.pp, 0);
    expect(Math.abs(b.rawPct! - (est.effectPct + sum + b.otherPp!))).toBeLessThan(1e-9);
    expect(b.bullets).toEqual(b.pieces.filter((p) => Math.abs(p.pp) > 3).map((p) => p.key));
    // 400 days is 13 months: the season term is in and its piece is not 0.
    expect(b.pieces.find((p) => p.key === 'season')!.pp).not.toBe(0);
  });

  test('a component missing from the design gives a 0 piece', () => {
    // 300 days is under 13 months: no season term.
    const short = simulate({ seed: 4, first: '2024-01-01', nDays: 300, weekdayEffect: weekendPremium, growth: 0.2 });
    const c = spec('2024-09-01', '2024-09-20', ticked(1, 2, 3, 4, 5));
    const est = estimateChange(short, c);
    expect(est.design.cols.some((col) => col.component === 'season')).toBe(false);
    const b = decompose(short, c, est);
    expect(b.pieces.find((p) => p.key === 'season')!.pp).toBe(0);
    const sum = b.pieces.reduce((s, p) => s + p.pp, 0);
    expect(Math.abs(b.rawPct! - (est.effectPct + sum + b.otherPp!))).toBeLessThan(1e-9);
  });

  test('weekend-only change: weekday piece is the weekend days against the mixed week before', () => {
    const data = simulate({ seed: 5, first: '2024-01-01', nDays: 300, weekdayEffect: weekendPremium, sd: 0.03 });
    // Saturday 2024-09-07 to Sunday 2024-09-29, weekends ticked: 8 treated days against 23 mixed days.
    const c = spec('2024-09-07', '2024-09-29', ticked(0, 6));
    const b = decompose(data, c, estimateChange(data, c));
    const during = dateRange('2024-09-07', '2024-09-29').filter((d) => weekday(d) === 0 || weekday(d) === 6);
    const expected = mixPct(weekendPremium, during, dateRange('2024-08-15', '2024-09-06'));
    const wk = b.pieces.find((p) => p.key === 'weekday')!.pp;
    expect(expected).toBeGreaterThan(10);
    expect(Math.abs(wk - expected)).toBeLessThan(3);
    expect(b.bullets).toContain('weekday');
  });

  test('Friday to Sunday ticked: weekday piece follows the treated-day mix', () => {
    const data = simulate({ seed: 6, first: '2024-01-01', nDays: 300, weekdayEffect: weekendPremium, sd: 0.03 });
    // Friday 2024-09-06 to Sunday 2024-09-29, Fri/Sat/Sun ticked.
    const c = spec('2024-09-06', '2024-09-29', ticked(0, 5, 6));
    const b = decompose(data, c, estimateChange(data, c));
    const during = dateRange('2024-09-06', '2024-09-29').filter((d) => [0, 5, 6].includes(weekday(d)));
    const expected = mixPct(weekendPremium, during, dateRange('2024-08-13', '2024-09-05'));
    const wk = b.pieces.find((p) => p.key === 'weekday')!.pp;
    expect(Math.abs(wk - expected)).toBeLessThan(3);
  });

  test('Tuesday-only +30% change: raw counts Tuesdays only, the weekday piece is the Tuesday mix, parts add up', () => {
    const effect = [0.3, -0.2, -0.25, 0, 0.05, 0.25, 0.4];
    const base = simulate({ seed: 9, first: '2024-01-01', nDays: 400, weekdayEffect: effect, sd: 0.03 });
    // 2024-10-01 is a Tuesday; 8 Tuesdays to 2024-11-19.
    const c = spec('2024-10-01', '2024-11-25', ticked(2));
    const lift = (d: ISODate) => d >= c.start && d <= c.end! && weekday(d) === 2;
    const data = { ...base, days: base.days.map((r) => (lift(r.date) ? { ...r, sales: r.sales * 1.3 } : r)) };
    const est = estimateChange(data, c);
    const b = decompose(data, c, est);
    const tuesdays = dateRange(c.start, c.end!).filter((d) => weekday(d) === 2);
    const beforeDates = dateRange(addDays(c.start, -56), addDays(c.start, -1));
    const rawExpected =
      100 *
      (mean(data.days.filter((r) => tuesdays.includes(r.date)).map((r) => r.sales)) /
        mean(data.days.filter((r) => beforeDates.includes(r.date)).map((r) => r.sales)) -
        1);
    expect(b.rawPct).toBeCloseTo(rawExpected, 10);
    const mix = mixPct(effect, tuesdays, beforeDates);
    expect(mix).toBeLessThan(-10);
    // Raw is about the 30% lift times the Tuesday mix.
    expect(Math.abs(b.rawPct! - 100 * (1.3 * (1 + mix / 100) - 1))).toBeLessThan(4);
    const wk = b.pieces.find((p) => p.key === 'weekday')!.pp;
    expect(Math.abs(wk - mix)).toBeLessThan(3);
    expect(b.bullets).toContain('weekday');
    const sum = b.pieces.reduce((s, p) => s + p.pp, 0);
    expect(Math.abs(b.rawPct! - (est.effectPct + sum + b.otherPp!))).toBeLessThan(1e-9);
  });

  test('a before window with closed days is widened back until it holds as many open days as the treated set', () => {
    const base = simulate({ seed: 10, first: '2024-01-01', nDays: 300, weekdayEffect: weekendPremium });
    // Closed 2024-08-01 to 08-14, the change runs 08-15 to 08-28.
    const data = { ...base, days: base.days.filter((r) => r.date < '2024-08-01' || r.date > '2024-08-14') };
    const c = spec('2024-08-15', '2024-08-28', ticked(0, 1, 2, 3, 4, 5, 6));
    const b = decompose(data, c, estimateChange(data, c));
    const during = mean(salesIn(data, '2024-08-15', '2024-08-28'));
    // 14 open days are needed; the closed fortnight holds none, so the window reaches back to 07-18.
    const before = mean(salesIn(data, '2024-07-18', '2024-07-31'));
    expect(b.rawPct).not.toBeNull();
    expect(b.rawPct).toBeCloseTo(100 * (during / before - 1), 10);
    expect(Number.isFinite(b.otherPp)).toBe(true);
  });

  test('fewer than 7 treated days gives no raw number and no pieces', () => {
    const data = simulate({ seed: 11, first: '2024-01-01', nDays: 300, weekdayEffect: weekendPremium });
    // Five Tuesdays only.
    const c = spec('2024-09-03', '2024-10-01', ticked(2));
    const b = decompose(data, c, estimateChange(data, c));
    expect(b.rawPct).toBeNull();
    expect(b.otherPp).toBeNull();
    expect(b.pieces).toEqual([]);
    expect(b.bullets).toEqual([]);
  });

  test('a before window with fewer than 7 open days back to the data start gives no raw number', () => {
    const data = simulate({ seed: 12, first: '2024-01-01', nDays: 200, weekdayEffect: weekendPremium });
    // Only 5 open days before the change.
    const c = spec('2024-01-06', '2024-03-31', ticked(0, 1, 2, 3, 4, 5, 6));
    const b = decompose(data, c, estimateChange(data, c));
    expect(b.rawPct).toBeNull();
    expect(b.pieces).toEqual([]);
  });

  test('lastYear compares the same two windows 364 days earlier', () => {
    const data = simulate({ seed: 7, first: '2023-01-01', nDays: 700, weekdayEffect: weekendPremium, growth: 0.1 });
    const c = spec('2024-06-01', '2024-06-21', ticked(0, 1, 2, 3, 4, 5, 6));
    const b = decompose(data, c, estimateChange(data, c));
    const during = mean(salesIn(data, addDays('2024-06-01', -364), addDays('2024-06-21', -364)));
    const before = mean(salesIn(data, addDays('2024-05-11', -364), addDays('2024-05-31', -364)));
    expect(b.lastYear).not.toBeNull();
    expect(b.lastYear!.pct).toBeCloseTo(100 * (during / before - 1), 10);
  });

  test('lastYear is null unless both windows a year earlier hold 7 open days', () => {
    const b = decompose(varied, change, estimateChange(varied, change));
    expect(b.lastYear).toBeNull();
    const c = spec('2024-10-01', '2024-10-20', ticked(1, 2, 3, 4, 5));
    // Data starts so the shifted before window holds 6 open days, then 7.
    const shiftedBeforeEnd = addDays('2024-09-30', -364);
    const six = simulate({ seed: 8, first: addDays(shiftedBeforeEnd, -5), nDays: 420, weekdayEffect: weekendPremium });
    expect(decompose(six, c, estimateChange(six, c)).lastYear).toBeNull();
    const seven = simulate({ seed: 8, first: addDays(shiftedBeforeEnd, -6), nDays: 420, weekdayEffect: weekendPremium });
    expect(decompose(seven, c, estimateChange(seven, c)).lastYear).not.toBeNull();
  });
});
