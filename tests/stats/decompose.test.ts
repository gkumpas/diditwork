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
const salesIn = (data: DailyData, a: ISODate, b: ISODate) =>
  data.days.filter((r) => r.date >= a && r.date <= b).map((r) => r.sales);

const WEEKEND = Math.log(1.22);
const weekendPremium = [WEEKEND, 0, 0, 0, 0, 0, WEEKEND];

describe('decompose', () => {
  // 2024-01-01 is a Monday.
  const varied = simulate({ seed: 3, first: '2024-01-01', nDays: 400, weekdayEffect: [0.3, -0.2, -0.1, 0, 0.05, 0.25, 0.4], growth: 0.2 });
  const change = spec('2024-10-01', '2024-10-20', ticked(1, 2, 3, 4, 5));

  test('rawPct is the during mean over the same-length window just before', () => {
    const b = decompose(varied, change, estimateChange(varied, change));
    const during = mean(salesIn(varied, '2024-10-01', '2024-10-20'));
    const before = mean(salesIn(varied, '2024-09-11', '2024-09-30'));
    expect(b.rawPct).toBeCloseTo(100 * (during / before - 1), 10);
  });

  test('raw = effect + pieces + other to 1e-9; pieces in fixed order; bullets only above 3 points', () => {
    const est = estimateChange(varied, change);
    const b = decompose(varied, change, est);
    expect(b.pieces.map((p) => p.key)).toEqual([...PIECE_KEYS]);
    const sum = b.pieces.reduce((s, p) => s + p.pp, 0);
    expect(Math.abs(b.rawPct - (est.effectPct + sum + b.otherPp))).toBeLessThan(1e-9);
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
    expect(Math.abs(b.rawPct - (est.effectPct + sum + b.otherPp))).toBeLessThan(1e-9);
  });

  test('change window on weekends only: weekday piece is the 22% weekend premium', () => {
    const data = simulate({ seed: 5, first: '2024-01-01', nDays: 300, weekdayEffect: weekendPremium, sd: 0.03 });
    // 2024-09-07 is a Saturday; the window before is Thursday and Friday.
    const c = spec('2024-09-07', '2024-09-08', ticked(0, 6));
    const b = decompose(data, c, estimateChange(data, c));
    const wk = b.pieces.find((p) => p.key === 'weekday')!.pp;
    expect(Math.abs(wk - 1 * 22)).toBeLessThan(3);
    expect(b.bullets).toContain('weekday');
  });

  test('Friday to Sunday window: weekday piece is about two thirds of 22', () => {
    const data = simulate({ seed: 6, first: '2024-01-01', nDays: 300, weekdayEffect: weekendPremium, sd: 0.03 });
    // Friday 2024-09-06 to Sunday 2024-09-08; the window before is Tuesday to Thursday.
    const c = spec('2024-09-06', '2024-09-08', ticked(0, 5, 6));
    const b = decompose(data, c, estimateChange(data, c));
    const wk = b.pieces.find((p) => p.key === 'weekday')!.pp;
    expect(Math.abs(wk - (2 / 3) * 22)).toBeLessThan(3);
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
