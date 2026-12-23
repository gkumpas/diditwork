import { describe, expect, test } from 'vitest';
import type { DailyData, DayRow, ISODate } from '../../src/types';
import { addDays, daysBetween, weekday } from '../../src/data/parseDate';
import { buildDesign, designOptionsFor, monthsCovered, type DesignOptions } from '../../src/stats/design';

/** Open every day from a to b except the weekdays in `closedWd`; sales vary by day. */
function makeDays(a: ISODate, b: ISODate, closedWd: number[] = []): DayRow[] {
  const out: DayRow[] = [];
  for (let d = a, i = 0; d <= b; d = addDays(d, 1), i++) {
    if (!closedWd.includes(weekday(d))) out.push({ date: d, sales: 100 + (i % 17) * 3 });
  }
  return out;
}

function dataFor(first: ISODate, last: ISODate): DailyData {
  return { days: [], closed: [], nonPositive: [], gaps: [], first, last };
}

const ALL = [true, true, true, true, true, true, true];
const noChange = (start: ISODate) => ({ start, end: null, weekdays: ALL });
const opts = (o: Partial<DesignOptions> & { originDate: ISODate }): DesignOptions =>
  ({ seasonMode: 'none', quadratic: false, ...o });

function col(design: ReturnType<typeof buildDesign>, name: string): number[] {
  const j = design.cols.findIndex((c) => c.name === name);
  if (j < 0) throw new Error(`no column ${name}`);
  return design.X.map((r) => r[j]);
}
const names = (design: ReturnType<typeof buildDesign>) => design.cols.map((c) => c.name);
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

describe('monthsCovered and designOptionsFor', () => {
  test('2024-01-01 to 2025-01-31 covers 13 months', () => {
    expect(monthsCovered(dataFor('2024-01-01', '2025-01-31'))).toBe(13);
  });

  test('season mode follows the 13 and 24 month rules', () => {
    expect(designOptionsFor(dataFor('2024-01-01', '2024-12-31')).seasonMode).toBe('none'); // 11 months
    expect(designOptionsFor(dataFor('2024-01-01', '2025-01-31')).seasonMode).toBe('fourier'); // 13
    expect(designOptionsFor(dataFor('2024-01-01', '2025-12-31')).seasonMode).toBe('fourier'); // 23
    expect(designOptionsFor(dataFor('2024-01-01', '2026-01-01')).seasonMode).toBe('months'); // 24
  });

  test('quadratic only when the span is more than 730 days', () => {
    const a = dataFor('2024-01-01', addDays('2024-01-01', 730));
    const b = dataFor('2024-01-01', addDays('2024-01-01', 731));
    expect(designOptionsFor(a).quadratic).toBe(false);
    expect(designOptionsFor(b).quadratic).toBe(true);
  });

  test('origin is the first date', () => {
    expect(designOptionsFor(dataFor('2024-03-05', '2025-01-31')).originDate).toBe('2024-03-05');
  });
});

describe('buildDesign', () => {
  test('weekday dummies: 6 columns, Sunday is the reference', () => {
    const days = makeDays('2025-02-03', '2025-03-30');
    const d = buildDesign(days, noChange('2025-03-10'), [], opts({ originDate: '2025-02-03' }), true);
    expect(names(d).slice(0, 7)).toEqual(['intercept', 'dow1', 'dow2', 'dow3', 'dow4', 'dow5', 'dow6']);
    d.dates.forEach((date, i) => {
      const wd = weekday(date);
      for (let k = 1; k <= 6; k++) expect(d.X[i][k]).toBe(wd === k ? 1 : 0);
      expect(d.X[i][0]).toBe(1);
    });
    expect(d.cols.filter((c) => c.component === 'weekday')).toHaveLength(6);
  });

  test('months mode gives 11 dummies with January as reference', () => {
    const days = makeDays('2023-01-01', '2025-01-31');
    const d = buildDesign(days, noChange('2024-06-01'), [], opts({ seasonMode: 'months', originDate: '2023-01-01' }), true);
    const season = d.cols.filter((c) => c.component === 'season').map((c) => c.name);
    expect(season).toEqual(['m2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12']);
    const i = d.dates.indexOf('2024-07-15');
    expect(col(d, 'm7')[i]).toBe(1);
    expect(col(d, 'm8')[i]).toBe(0);
    const jan = d.dates.indexOf('2024-01-20');
    for (const n of season) expect(col(d, n)[jan]).toBe(0);
  });

  test('fourier mode gives sin1, cos1, sin2, cos2 on day of year / 365.25', () => {
    const days = makeDays('2024-01-01', '2025-01-31');
    const d = buildDesign(days, noChange('2024-06-01'), [], opts({ seasonMode: 'fourier', originDate: '2024-01-01' }), true);
    expect(d.cols.filter((c) => c.component === 'season').map((c) => c.name)).toEqual(['sin1', 'cos1', 'sin2', 'cos2']);
    const i = d.dates.indexOf('2024-03-01');
    const doy = daysBetween('2024-01-01', '2024-03-01'); // 60
    const w = (2 * Math.PI * doy) / 365.25;
    expect(col(d, 'sin1')[i]).toBeCloseTo(Math.sin(w), 12);
    expect(col(d, 'cos1')[i]).toBeCloseTo(Math.cos(w), 12);
    expect(col(d, 'sin2')[i]).toBeCloseTo(Math.sin(2 * w), 12);
    expect(col(d, 'cos2')[i]).toBeCloseTo(Math.cos(2 * w), 12);
    const jan1 = d.dates.indexOf('2025-01-01');
    expect(col(d, 'sin1')[jan1]).toBeCloseTo(0, 12);
    expect(col(d, 'cos1')[jan1]).toBeCloseTo(1, 12);
  });

  test('trend is years since originDate; trend2 is its square', () => {
    const days = makeDays('2023-01-01', '2025-03-01');
    const d = buildDesign(days, noChange('2024-06-01'), [],
      opts({ quadratic: true, originDate: '2022-12-01' }), true);
    const i = d.dates.indexOf('2024-01-01');
    const t = daysBetween('2022-12-01', '2024-01-01') / 365.25;
    expect(col(d, 'trend')[i]).toBeCloseTo(t, 12);
    expect(col(d, 'trend2')[i]).toBeCloseTo(t * t, 12);
    expect(d.cols.filter((c) => c.component === 'trend').map((c) => c.name)).toEqual(['trend', 'trend2']);
    const lin = buildDesign(days, noChange('2024-06-01'), [], opts({ originDate: '2022-12-01' }), true);
    expect(names(lin)).toContain('trend');
    expect(names(lin)).not.toContain('trend2');
  });

  test('holiday flags only for holidays on open days, pooled across years', () => {
    // Closed on Thursdays: Thanksgiving never open. July 4 2024 is a Thursday, 2025 a Friday.
    const days = makeDays('2024-01-01', '2025-12-31', [4]);
    const d = buildDesign(days, noChange('2025-03-01'), [], opts({ originDate: '2024-01-01' }), true);
    expect(names(d)).not.toContain('hol:thanksgiving');
    expect(names(d)).toContain('hol:blackFriday');
    const eve = col(d, 'hol:christmasEve'); // Tue 2024, Wed 2025
    expect(sum(eve)).toBe(2);
    expect(eve[d.dates.indexOf('2024-12-24')]).toBe(1);
    expect(eve[d.dates.indexOf('2025-12-24')]).toBe(1);
    expect(sum(col(d, 'hol:christmas'))).toBe(1); // 2025-12-25 is a Thursday
    expect(sum(col(d, 'hol:july4'))).toBe(1);
    expect(d.cols.filter((c) => c.name.startsWith('hol:')).every((c) => c.component === 'events')).toBe(true);
  });

  test('event columns are 1 inside [start, end]', () => {
    const days = makeDays('2025-02-01', '2025-04-30');
    const events = [
      { label: 'street fair', start: '2025-02-10', end: '2025-02-12' },
      { label: 'before data', start: '2024-01-01', end: '2024-01-05' },
    ];
    const d = buildDesign(days, noChange('2025-04-01'), events, opts({ originDate: '2025-02-01' }), true);
    const ev = col(d, 'ev:0');
    expect(sum(ev)).toBe(3);
    expect(ev[d.dates.indexOf('2025-02-09')]).toBe(0);
    expect(ev[d.dates.indexOf('2025-02-10')]).toBe(1);
    expect(ev[d.dates.indexOf('2025-02-12')]).toBe(1);
    expect(ev[d.dates.indexOf('2025-02-13')]).toBe(0);
    expect(names(d)).not.toContain('ev:1');
    expect(d.cols.find((c) => c.name === 'ev:0')!.component).toBe('events');
  });

  test('change is 1 only on ticked weekdays inside the window', () => {
    // Closed Mondays.
    const days = makeDays('2025-01-01', '2025-04-30', [1]);
    const friSatSun = [true, false, false, false, false, true, true];
    const change = { start: '2025-03-08', end: '2025-03-24', weekdays: friSatSun };
    const d = buildDesign(days, change, [], opts({ originDate: '2025-01-01' }), false);
    expect(d.cols[d.changeCol]).toEqual({ name: 'change', component: 'change' });
    expect(d.changeCol).toBe(d.cols.length - 1);
    const expected = days.filter((r) => r.date >= '2025-03-08' && r.date <= '2025-03-24'
      && [0, 5, 6].includes(weekday(r.date))).length;
    expect(expected).toBe(8); // Sat 8, Sun 9, Fri 14 to Sun 16, Fri 21 to Sun 23
    const c = d.X.map((r) => r[d.changeCol]);
    expect(sum(c)).toBe(expected);
    d.dates.forEach((date, i) => {
      if (c[i] === 1) expect([0, 5, 6]).toContain(weekday(date));
    });
  });

  test('includePostEnd controls rows after end', () => {
    const days = makeDays('2025-01-01', '2025-04-30');
    const change = { start: '2025-03-08', end: '2025-03-24', weekdays: ALL };
    const without = buildDesign(days, change, [], opts({ originDate: '2025-01-01' }), false);
    expect(without.dates[without.dates.length - 1]).toBe('2025-03-24');
    expect(without.X).toHaveLength(without.dates.length);
    expect(without.y).toHaveLength(without.dates.length);
    const withPost = buildDesign(days, change, [], opts({ originDate: '2025-01-01' }), true);
    expect(withPost.dates).toHaveLength(days.length);
    withPost.dates.forEach((date, i) => {
      if (date > '2025-03-24') expect(withPost.X[i][withPost.changeCol]).toBe(0);
    });
    expect(sum(withPost.X.map((r) => r[withPost.changeCol]))).toBe(17);
  });

  test('change with end null runs to the last row', () => {
    const days = makeDays('2025-01-01', '2025-04-30');
    const d = buildDesign(days, { start: '2025-04-01', end: null, weekdays: ALL }, [],
      opts({ originDate: '2025-01-01' }), false);
    expect(d.dates).toHaveLength(days.length);
    expect(sum(d.X.map((r) => r[d.changeCol]))).toBe(30);
  });

  test('all-zero columns are dropped after row filtering; change column kept', () => {
    // Data ends before July 4, and Saturdays closed.
    const days = makeDays('2025-01-01', '2025-04-30', [6]);
    const events = [{ label: 'after end', start: '2025-04-20', end: '2025-04-22' }];
    const change = { start: '2025-03-08', end: '2025-03-24', weekdays: [false, false, false, false, false, false, true] };
    const d = buildDesign(days, change, events, opts({ originDate: '2025-01-01' }), false);
    expect(names(d)).not.toContain('dow6');
    expect(names(d)).not.toContain('hol:july4');
    expect(names(d)).not.toContain('ev:0'); // only in rows removed after end
    expect(names(d)).toContain('intercept');
    expect(d.cols[d.changeCol].name).toBe('change');
    expect(sum(d.X.map((r) => r[d.changeCol]))).toBe(0);
    for (let j = 0; j < d.cols.length; j++) {
      if (j === d.changeCol) continue;
      expect(d.X.some((r) => r[j] !== 0)).toBe(true);
    }
    d.X.forEach((r) => expect(r).toHaveLength(d.cols.length));
  });

  test('y is the natural log of sales', () => {
    const days = makeDays('2025-01-01', '2025-02-28');
    const d = buildDesign(days, noChange('2025-02-01'), [], opts({ originDate: '2025-01-01' }), true);
    d.y.forEach((v, i) => expect(v).toBeCloseTo(Math.log(days[i].sales), 12));
    expect(d.dates).toEqual(days.map((r) => r.date));
  });
});
