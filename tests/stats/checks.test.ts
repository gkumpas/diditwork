import { describe, expect, test } from 'vitest';
import type { ChangeSpec, DailyData, DayRow, ISODate } from '../../src/types';
import { addDays, weekday } from '../../src/data/parseDate';
import { estimateChange, type Estimate } from '../../src/stats/estimate';
import { refusal, warnings, type Warning } from '../../src/stats/checks';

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

const WEEKDAY_EFFECT = [0.3, -0.2, -0.1, 0, 0.05, 0.25, 0.4];

function simulate(first: ISODate, last: ISODate, opts: { seed?: number; closed?: number[]; sd?: number; scale?: (d: ISODate) => number } = {}): DailyData {
  const z = normals(opts.seed ?? 1);
  const days: DayRow[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const noise = (opts.sd ?? 0.05) * z();
    if (opts.closed?.includes(weekday(d))) continue;
    const ls = Math.log(1000) + WEEKDAY_EFFECT[weekday(d)] + noise;
    days.push({ date: d, sales: Math.exp(ls) * (opts.scale ? opts.scale(d) : 1) });
  }
  return { days, closed: [], nonPositive: [], gaps: [], first, last };
}

const ALL = [true, true, true, true, true, true, true];
const ticked = (...wd: number[]) => [0, 1, 2, 3, 4, 5, 6].map((k) => wd.includes(k));
const spec = (start: ISODate, end: ISODate | null, weekdays = ALL, extra: Partial<ChangeSpec> = {}): ChangeSpec => ({
  label: 'test',
  start,
  end,
  weekdays,
  changesOpenDays: false,
  otherEvents: [],
  ...extra,
});
const byKey = <K extends Warning['key']>(ws: Warning[], key: K) =>
  ws.filter((w): w is Extract<Warning, { key: K }> => w.key === key);

describe('refusal', () => {
  const data = simulate('2024-01-01', '2024-06-30');

  test('27 open days before gives tooFewBefore 27 of 28', () => {
    expect(refusal(data, spec(addDays('2024-01-01', 27), '2024-03-01'))).toEqual({ reason: 'tooFewBefore', have: 27, need: 28 });
    expect(refusal(data, spec(addDays('2024-01-01', 28), '2024-03-01'))).toBeNull();
  });

  test('6 treated open days during gives tooFewDuring', () => {
    expect(refusal(data, spec('2024-03-01', '2024-03-06'))).toEqual({ reason: 'tooFewDuring', have: 6, need: 7 });
    expect(refusal(data, spec('2024-03-01', '2024-03-07'))).toBeNull();
    // Only ticked weekdays count: three Mondays and three Tuesdays in 21 days.
    expect(refusal(data, spec('2024-03-04', '2024-03-24', ticked(1, 2)))).toEqual({ reason: 'tooFewDuring', have: 6, need: 7 });
  });

  test('start after the data ends gives changeOutsideData; so does end before the data starts', () => {
    expect(refusal(data, spec('2024-07-01', null))).toEqual({ reason: 'changeOutsideData', have: 0, need: 0 });
    expect(refusal(data, spec('2023-11-01', '2023-12-31'))).toEqual({ reason: 'changeOutsideData', have: 0, need: 0 });
  });

  test('end before start gives endBeforeStart, checked first', () => {
    expect(refusal(data, spec('2024-03-10', '2024-03-01'))).toEqual({ reason: 'endBeforeStart', have: 0, need: 0 });
    expect(refusal(data, spec('2024-08-10', '2024-08-01'))).toEqual({ reason: 'endBeforeStart', have: 0, need: 0 });
  });

  test('only Mondays ticked when the shop never opens Monday gives noTreatedDays', () => {
    const noMondays = simulate('2024-01-01', '2024-06-30', { closed: [1] });
    expect(refusal(noMondays, spec('2024-03-01', '2024-04-30', ticked(1)))).toEqual({ reason: 'noTreatedDays', have: 0, need: 7 });
  });

  test('a change in open days skips the daily-model checks', () => {
    expect(refusal(data, spec('2024-01-05', '2024-01-06', ALL, { changesOpenDays: true }))).toBeNull();
    expect(refusal(data, spec('2024-07-05', null, ALL, { changesOpenDays: true }))).toEqual({ reason: 'changeOutsideData', have: 0, need: 0 });
  });

  test('a still-going change counts days through the last date', () => {
    expect(refusal(data, spec('2024-06-25', null))).toEqual({ reason: 'tooFewDuring', have: 6, need: 7 });
  });
});

describe('warnings', () => {
  // 2024-02-01 to 2024-12-05 is 308 days: 10 months.
  const tenMonths = simulate('2024-02-01', '2024-12-05');

  test('10 months of data gives seasonalCaveat with 3 months more; no cap away from the retail season', () => {
    const c = spec('2024-06-01', '2024-06-30');
    const ws = warnings(tenMonths, c, estimateChange(tenMonths, c));
    expect(byKey(ws, 'seasonalCaveat')).toEqual([{ key: 'seasonalCaveat', monthsMore: 3 }]);
    expect(byKey(ws, 'seasonalCap')).toEqual([]);
  });

  test('a change touching Dec 1 with 10 months adds seasonalCap', () => {
    const c = spec('2024-11-20', '2024-12-01');
    const ws = warnings(tenMonths, c, estimateChange(tenMonths, c));
    expect(byKey(ws, 'seasonalCap')).toEqual([{ key: 'seasonalCap', monthsMore: 3 }]);
  });

  test('a change ending Nov 14 is outside the retail season; one starting Jan 5 is inside', () => {
    const c1 = spec('2024-11-01', '2024-11-14');
    expect(byKey(warnings(tenMonths, c1, estimateChange(tenMonths, c1)), 'seasonalCap')).toEqual([]);
    const jan = simulate('2024-03-01', '2025-01-31');
    const c2 = spec('2025-01-05', '2025-01-20');
    expect(byKey(warnings(jan, c2, estimateChange(jan, c2)), 'seasonalCap')).toHaveLength(1);
  });

  test('13 months or more: no seasonal warnings', () => {
    const data = simulate('2023-01-01', '2024-03-31');
    const c = spec('2023-11-20', '2023-12-10');
    const ws = warnings(data, c, estimateChange(data, c));
    expect(ws.filter((w) => w.key === 'seasonalCaveat' || w.key === 'seasonalCap')).toEqual([]);
  });

  describe('bounce', () => {
    const start = '2024-11-01';
    const c = spec(start, '2024-11-30');
    const dipped = (pct: number) =>
      simulate('2024-01-01', '2025-01-31', {
        sd: 0.03,
        scale: (d) => (d >= addDays(start, -28) && d < start ? 1 - pct / 100 : 1),
      });

    test('28 days before running 15% below the model gives bounce with pctBelow about 15', () => {
      const data = dipped(15);
      const b = byKey(warnings(data, c, estimateChange(data, c)), 'bounce');
      expect(b).toHaveLength(1);
      expect(Math.abs(b[0].pctBelow - 15)).toBeLessThan(1.5);
    });

    test('8% below gives no warning', () => {
      const data = dipped(8);
      expect(byKey(warnings(data, c, estimateChange(data, c)), 'bounce')).toEqual([]);
    });

    test('a still-going change fits on the days before the dip only', () => {
      const data = dipped(15);
      const going = spec(start, null);
      const b = byKey(warnings(data, going, estimateChange(data, going)), 'bounce');
      expect(b).toHaveLength(1);
      expect(Math.abs(b[0].pctBelow - 15)).toBeLessThan(2);
    });
  });

  describe('overlap', () => {
    const data = simulate('2024-01-01', '2024-06-30');
    const withEvent = (evStart: ISODate, evEnd: ISODate) =>
      spec('2024-04-01', '2024-04-10', ALL, { otherEvents: [{ label: 'Street fair', start: evStart, end: evEnd }] });

    test('an event covering 6 of 10 change days gives overlap', () => {
      const c = withEvent('2024-04-05', '2024-04-20');
      expect(byKey(warnings(data, c, estimateChange(data, c)), 'overlap')).toEqual([{ key: 'overlap', event: 'Street fair' }]);
    });

    test('5 of 10 gives none', () => {
      const c = withEvent('2024-04-06', '2024-04-20');
      expect(byKey(warnings(data, c, estimateChange(data, c)), 'overlap')).toEqual([]);
    });
  });

  describe('outliers', () => {
    const base = simulate('2024-01-01', '2024-06-30', { seed: 4 });
    const c = spec('2024-04-01', '2024-04-21');

    /** Put one day at k robust SDs above its weekday median, measured on the other days of that weekday. */
    function withSpike(date: ISODate, k: number): DailyData {
      const wd = weekday(date);
      const logs = base.days.filter((r) => weekday(r.date) === wd && r.date !== date).map((r) => Math.log(r.sales));
      const med = median(logs);
      const rsd = 1.4826 * median(logs.map((x) => Math.abs(x - med)));
      return { ...base, days: base.days.map((r) => (r.date === date ? { ...r, sales: Math.exp(med + k * rsd) } : r)) };
    }

    test('a day at 5 robust SDs is listed; one at 3 is not', () => {
      const data = withSpike('2024-02-14', 5);
      const o = byKey(warnings(data, c, estimateChange(data, c)), 'outliers');
      expect(o).toHaveLength(1);
      expect(o[0].dates).toContain('2024-02-14');
      expect(o[0].changesHeadline).toBe(false);
      const mild = withSpike('2024-02-14', 3);
      const o3 = byKey(warnings(mild, c, estimateChange(mild, c)), 'outliers');
      expect(o3.flatMap((w) => w.dates)).not.toContain('2024-02-14');
    });

    test('changesHeadline is true when refitting without the outliers changes the headline key', () => {
      // A huge spike inside a short change window drives the estimate up.
      const short = spec('2024-04-01', '2024-04-07');
      const data = withSpike('2024-04-03', 40);
      const est = estimateChange(data, short);
      const headlineOf = (e: Estimate) => (e.effectPct > 5 ? 'up' : 'flat');
      expect(headlineOf(est)).toBe('up');
      const o = byKey(warnings(data, short, est, headlineOf), 'outliers');
      expect(o).toHaveLength(1);
      expect(o[0].changesHeadline).toBe(true);
      // Without headlineOf, it is always false.
      expect(byKey(warnings(data, short, est), 'outliers')[0].changesHeadline).toBe(false);
    });

    test('changesHeadline is true when the change cannot be refitted without the outliers', () => {
      // Every treated day is a spike, so dropping the outliers leaves the change with no days.
      const spike = (d: ISODate) => (d >= '2024-03-04' && d <= '2024-03-10' ? 8 : 1);
      const data = simulate('2024-01-01', '2024-06-30', { scale: spike });
      const c = spec('2024-03-04', '2024-03-10');
      const est = estimateChange(data, c);
      const o = byKey(warnings(data, c, est, () => 'same'), 'outliers');
      expect(o[0].dates).toEqual(
        expect.arrayContaining(['2024-03-04', '2024-03-05', '2024-03-06', '2024-03-07', '2024-03-08', '2024-03-09', '2024-03-10']),
      );
      expect(o[0].changesHeadline).toBe(true);
    });
  });

  test('each gap becomes a gap warning, first in the list', () => {
    const data = {
      ...simulate('2024-01-01', '2024-06-30'),
      gaps: [
        { start: '2024-02-01', end: '2024-02-20' },
        { start: '2024-05-01', end: '2024-05-15' },
      ],
    };
    const c = spec('2024-04-01', '2024-04-21');
    const ws = warnings(data, c, estimateChange(data, c));
    expect(ws.slice(0, 2)).toEqual([
      { key: 'gap', start: '2024-02-01', end: '2024-02-20' },
      { key: 'gap', start: '2024-05-01', end: '2024-05-15' },
    ]);
    expect(ws[2].key).toBe('seasonalCaveat');
  });
});

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
