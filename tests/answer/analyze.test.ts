import { describe, expect, test } from 'vitest';
import type { ChangeSpec, DailyData, DayRow, ISODate } from '../../src/types';
import { addDays, weekday } from '../../src/data/parseDate';
import { analyzeChange, stripAnswer, type Answer } from '../../src/answer/analyze';
import { REFUSAL_REASONS, type RefusalReason } from '../../src/stats/checks';
import { sampleBakery } from '../../src/sample/bakery';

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

function simulate(
  first: ISODate,
  last: ISODate,
  opts: { seed?: number; closed?: number[]; sd?: number; scale?: (d: ISODate) => number; skip?: (d: ISODate) => boolean } = {},
): DailyData {
  const z = normals(opts.seed ?? 1);
  const days: DayRow[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const noise = (opts.sd ?? 0.05) * z();
    if (opts.closed?.includes(weekday(d)) || opts.skip?.(d)) continue;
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

/** Every number reachable from v, with its path. */
function numbers(v: unknown, path = '$'): [string, number][] {
  if (typeof v === 'number') return [[path, v]];
  if (Array.isArray(v)) return v.flatMap((x, i) => numbers(x, `${path}[${i}]`));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => numbers(x, `${path}.${k}`));
  return [];
}
const nonFinite = (a: Answer) => numbers(stripAnswer(a)).filter(([, x]) => !Number.isFinite(x));

describe('refusals', () => {
  const data = simulate('2024-01-01', '2024-06-30');
  const cases: Record<RefusalReason, [DailyData, ChangeSpec]> = {
    tooFewBefore: [data, spec('2024-01-20', '2024-03-01')],
    tooFewDuring: [data, spec('2024-03-01', '2024-03-05')],
    tooFewWeeks: [data, spec('2024-02-01', '2024-03-01', ALL, { changesOpenDays: true })],
    changeOutsideData: [data, spec('2024-07-01', null)],
    endBeforeStart: [data, spec('2024-03-10', '2024-03-01')],
    noTreatedDays: [simulate('2024-01-01', '2024-06-30', { closed: [1] }), spec('2024-03-01', '2024-04-30', ticked(1))],
    cannotSeparate: [
      data,
      spec('2024-03-01', '2024-03-21', ALL, { otherEvents: [{ label: 'street fair', start: '2024-03-01', end: '2024-03-21' }] }),
    ],
  };

  test('every refusal reason has a case', () => expect(Object.keys(cases).sort()).toEqual([...REFUSAL_REASONS].sort()));

  test.each(Object.entries(cases))('%s comes back refused with no estimate and no NaN', (reason, [d, c]) => {
    const a = analyzeChange(d, c);
    expect(a.status).toBe('refused');
    expect(a.refusal?.reason).toBe(reason);
    expect(a.estimate).toBeUndefined();
    expect(a.label).toBeUndefined();
    expect(a.headline).toBeUndefined();
    expect(a.placebo).toBeNull();
    expect(a.warnings).toEqual([]);
    expect(a.suggestion).toBe(['tooFewBefore', 'tooFewDuring', 'tooFewWeeks'].includes(reason) ? 'moreData' : null);
    expect(a.outcome).toBe(c.changesOpenDays ? 'weekly' : 'daily');
    expect(nonFinite(a)).toEqual([]);
  });

  test('weekly route with more events than weeks gives cannotSeparate, not a crash', () => {
    // 18 Monday-to-Sunday weeks, open days changed from week 10; 17 one-week events on distinct weeks,
    // so intercept + trend + 17 events + change is 20 columns on 18 rows.
    const d = simulate('2024-01-01', addDays('2024-01-01', 18 * 7 - 1));
    const otherEvents = Array.from({ length: 17 }, (_, i) => {
      const start = addDays('2024-01-01', 7 * i);
      return { label: `event ${i}`, start, end: addDays(start, 6) };
    });
    const a = analyzeChange(d, spec(addDays('2024-01-01', 63), null, ALL, { changesOpenDays: true, otherEvents }));
    expect(a.status).toBe('refused');
    expect(a.refusal?.reason).toBe('cannotSeparate');
    expect(nonFinite(a)).toEqual([]);
  });

  test('daily route with more columns than open days gives cannotSeparate, not a crash', () => {
    // 35 open days: 28 before and 7 during, plus 30 one-day events before the change.
    const d = simulate('2024-02-01', '2024-03-06');
    const otherEvents = Array.from({ length: 30 }, (_, i) => {
      const day = addDays('2024-02-01', i);
      return { label: `event ${i}`, start: day, end: day };
    });
    const a = analyzeChange(d, spec('2024-02-29', '2024-03-06', ALL, { otherEvents }));
    expect(a.status).toBe('refused');
    expect(a.refusal?.reason).toBe('cannotSeparate');
  });

  test('a change exactly matching an event cannot be separated', () => {
    const [d, c] = cases.cannotSeparate;
    expect(analyzeChange(d, c).refusal).toEqual({ reason: 'cannotSeparate', have: 0, need: 0 });
  });
});

describe('ok answers', () => {
  // Two years, 20% lift during a 4-week change.
  const lifted = (start: ISODate, end: ISODate, lift: number) => (d: ISODate) => (d >= start && d <= end ? lift : 1);

  test('a clear lift is fairly sure, shows the number and still suggests a longer run', () => {
    const data = simulate('2023-01-01', '2024-12-31', { scale: lifted('2024-05-01', '2024-05-28', 1.2) });
    const a = analyzeChange(data, spec('2024-05-01', '2024-05-28'));
    expect(a.status).toBe('ok');
    expect(a.outcome).toBe('daily');
    expect(a.placebo).not.toBeNull();
    expect(a.label).toBe('fairlySure');
    expect(a.headline).toEqual({ key: 'yesUp', showNumber: true });
    expect(a.estimate!.effectPct).toBeGreaterThan(15);
    expect(a.breakdown).toBeDefined();
    expect(a.suggestion).toBe('longer');
    expect(nonFinite(a)).toEqual([]);
  });

  test('an ended change reports both the main estimate and the one counting post-end days', () => {
    const data = simulate('2023-01-01', '2024-12-31', { scale: lifted('2024-05-01', '2024-05-28', 1.2) });
    const a = analyzeChange(data, spec('2024-05-01', '2024-05-28'));
    expect(a.estimateWithPostEnd).toBeDefined();
    expect(a.estimateWithPostEnd!.nObs).toBeGreaterThan(a.estimate!.nObs);
    expect(a.estimate!.nObs).toBe(data.days.filter((r) => r.date <= '2024-05-28').length);
    const still = analyzeChange(data, spec('2024-05-01', null));
    expect(still.estimateWithPostEnd).toBeUndefined();
  });

  test('no effect with fewer than 7 weekdays ticked suggests an alternate-day test', () => {
    const data = simulate('2023-01-01', '2024-12-31', { sd: 0.3, seed: 3 });
    const a = analyzeChange(data, spec('2024-05-01', '2024-06-30', ticked(2, 4)));
    expect(a.status).toBe('ok');
    expect(a.label).not.toBe('fairlySure');
    expect(a.suggestion).toBe('alternate');
  });

  test('no effect with all 7 weekdays ticked suggests a longer run', () => {
    const data = simulate('2023-01-01', '2024-12-31', { sd: 0.3, seed: 5 });
    const a = analyzeChange(data, spec('2024-05-01', '2024-05-28'));
    expect(a.status).toBe('ok');
    expect(a.label).not.toBe('fairlySure');
    expect(a.suggestion).toBe('longer');
  });

  test('a short history and a holiday-season change is capped and asks for more data', () => {
    const data = simulate('2024-03-01', '2024-12-31', { scale: lifted('2024-11-20', '2024-12-20', 1.3) });
    const a = analyzeChange(data, spec('2024-11-20', '2024-12-20'));
    expect(a.status).toBe('ok');
    expect(a.warnings.some((w) => w.key === 'seasonalCap')).toBe(true);
    expect(a.label).toBe('moderately');
    expect(a.suggestion).toBe('moreData');
  });

  test('a 90-day gap still gives an answer and reports the gap', () => {
    const skip = (d: ISODate) => d >= '2023-06-01' && d <= '2023-08-29';
    const data = { ...simulate('2023-01-01', '2024-12-31', { skip }), gaps: [{ start: '2023-06-01', end: '2023-08-29' }] };
    const a = analyzeChange(data, spec('2024-05-01', '2024-05-28'));
    expect(a.status).toBe('ok');
    expect(a.warnings).toContainEqual({ key: 'gap', start: '2023-06-01', end: '2023-08-29' });
    expect(nonFinite(a)).toEqual([]);
  });

  test('flagged outliers give an estimate without them', () => {
    const spikes = new Set(['2023-03-05', '2023-09-17']);
    const data = simulate('2023-01-01', '2024-12-31', { scale: (d) => (spikes.has(d) ? 8 : 1) });
    const a = analyzeChange(data, spec('2024-05-01', '2024-05-28'));
    expect(a.warnings.find((w) => w.key === 'outliers')).toBeDefined();
    expect(a.estimateWithoutOutliers).toBeDefined();
    expect(a.estimateWithoutOutliers!.nObs).toBe(a.estimate!.nObs - 2);
  });
});

test('sample bakery closed May 1-14 2025 with a promo on reopening: a finite raw number, nothing NaN', () => {
  const full = sampleBakery();
  const shut = (d: ISODate) => d >= '2025-05-01' && d <= '2025-05-14';
  const data: DailyData = {
    ...full,
    days: full.days.filter((r) => !shut(r.date)),
    closed: [...full.closed, ...full.days.filter((r) => shut(r.date)).map((r) => r.date)].sort(),
  };
  const a = analyzeChange(data, spec('2025-05-15', '2025-05-28'));
  expect(a.status).toBe('ok');
  expect(a.breakdown!.rawPct).not.toBeNull();
  expect(Number.isFinite(a.breakdown!.rawPct)).toBe(true);
  expect(Number.isFinite(a.breakdown!.otherPp)).toBe(true);
  expect(a.breakdown!.pieces.every((p) => Number.isFinite(p.pp))).toBe(true);
  expect(nonFinite(a)).toEqual([]);
});

describe('weekly route', () => {
  test('changesOpenDays uses weekly revenue, no placebo, only calendar warnings', () => {
    // Open Sunday from 2024-06-02 on; before that, closed Sundays.
    const data = simulate('2023-06-01', '2024-12-31', { skip: (d) => d < '2024-06-02' && weekday(d) === 0 });
    const c = spec('2024-06-02', null, ALL, { changesOpenDays: true });
    const a = analyzeChange(data, c);
    expect(a.status).toBe('ok');
    expect(a.outcome).toBe('weekly');
    expect(a.placebo).toBeNull();
    expect(a.breakdown).toBeUndefined();
    expect(a.estimateWithPostEnd).toBeUndefined();
    expect(a.estimate!.effectPct).toBeGreaterThan(10);
    expect(a.warnings.every((w) => ['gap', 'seasonalCaveat', 'seasonalCap', 'overlap'].includes(w.key))).toBe(true);
    expect(a.label).not.toBe('fairlySure'); // no placebo share, so the range alone decides
    expect(nonFinite(a)).toEqual([]);
  });
});

test('stripAnswer drops fit and design from every estimate', () => {
  const data = simulate('2023-01-01', '2024-12-31');
  const a = analyzeChange(data, spec('2024-05-01', '2024-05-28'));
  expect(a.estimate!.fit).toBeDefined();
  const s = stripAnswer(a);
  for (const e of [s.estimate, s.estimateWithPostEnd]) {
    expect(e).toBeDefined();
    expect(e).not.toHaveProperty('fit');
    expect(e).not.toHaveProperty('design');
  }
  expect(s).not.toHaveProperty('estimateWithoutOutliers');
  expect(structuredClone(s)).toEqual(s);
});

test('three years of daily data with a 3-week change runs in under 3 seconds', () => {
  const data = simulate('2022-01-01', '2024-12-31');
  const t0 = performance.now();
  const a = analyzeChange(data, spec('2024-10-01', '2024-10-21'));
  const ms = performance.now() - t0;
  expect(a.status).toBe('ok');
  expect(ms).toBeLessThan(3000);
});
