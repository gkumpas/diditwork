import type { DailyData, DatedEvent, DayRow, HolidayKey, ISODate } from '../types';
import { daysBetween, weekday } from '../data/parseDate';
import { usHolidays } from '../data/calendar';

export type Component = 'weekday' | 'season' | 'trend' | 'events' | 'change';

export interface DesignOptions {
  seasonMode: 'none' | 'fourier' | 'months';
  quadratic: boolean;
  originDate: ISODate;
}

export interface Design {
  X: number[][];
  y: number[];
  dates: ISODate[];
  cols: { name: string; component: Component | 'intercept' }[];
  changeCol: number;
}

const DAYS_PER_MONTH = 30.4375;
const DAYS_PER_YEAR = 365.25;

/** Whole months from first to last date: floor(days / 30.4375). */
export function monthsCovered(data: DailyData): number {
  return Math.floor(daysBetween(data.first, data.last) / DAYS_PER_MONTH);
}

/** Season term by months covered (none under 13, Fourier 13 to 23, month dummies 24+); quadratic trend past 2 years. */
export function designOptionsFor(data: DailyData): DesignOptions {
  const months = monthsCovered(data);
  const seasonMode = months < 13 ? 'none' : months < 24 ? 'fourier' : 'months';
  return { seasonMode, quadratic: daysBetween(data.first, data.last) > 730, originDate: data.first };
}

/**
 * Value of a season column ('m2'..'m12', 'sin1', 'cos1', 'sin2', 'cos2') on a date,
 * using 0-based day of year over 365.25 for the sine and cosine terms.
 */
export function seasonColumnValue(name: string, d: ISODate): number {
  const month = /^m(\d+)$/.exec(name);
  if (month) return Number(d.slice(5, 7)) === Number(month[1]) ? 1 : 0;
  const angle = (2 * Math.PI * daysBetween(`${d.slice(0, 4)}-01-01`, d)) / DAYS_PER_YEAR;
  switch (name) {
    case 'sin1': return Math.sin(angle);
    case 'cos1': return Math.cos(angle);
    case 'sin2': return Math.sin(2 * angle);
    case 'cos2': return Math.cos(2 * angle);
    default: throw new Error(`Not a season column: ${name}`);
  }
}

type Col = Design['cols'][number] & { value: (date: ISODate) => number };

/**
 * Regression design for log daily sales on open days.
 * Columns: intercept, dow1..dow6 (Sunday reference), season, trend[, trend2],
 * hol:<key>, ev:<index>, change (last). Columns that are all zero in the
 * sample are dropped, except intercept and change.
 */
export function buildDesign(
  days: DayRow[],
  change: { start: ISODate; end: ISODate | null; weekdays: boolean[] },
  events: DatedEvent[],
  opts: DesignOptions,
  includePostEnd: boolean,
): Design {
  const rows = includePostEnd || change.end === null ? days : days.filter((r) => r.date <= change.end!);
  const changeEnd = change.end ?? (days.length ? days[days.length - 1].date : change.start);

  const cols: Col[] = [{ name: 'intercept', component: 'intercept', value: () => 1 }];

  for (let k = 1; k <= 6; k++) {
    cols.push({ name: `dow${k}`, component: 'weekday', value: (d) => (weekday(d) === k ? 1 : 0) });
  }

  if (opts.seasonMode === 'months') {
    for (let m = 2; m <= 12; m++) {
      cols.push({ name: `m${m}`, component: 'season', value: (d) => seasonColumnValue(`m${m}`, d) });
    }
  } else if (opts.seasonMode === 'fourier') {
    for (const name of ['sin1', 'cos1', 'sin2', 'cos2']) {
      cols.push({ name, component: 'season', value: (d) => seasonColumnValue(name, d) });
    }
  }

  const trend = (d: ISODate) => daysBetween(opts.originDate, d) / DAYS_PER_YEAR;
  cols.push({ name: 'trend', component: 'trend', value: trend });
  if (opts.quadratic) cols.push({ name: 'trend2', component: 'trend', value: (d) => trend(d) ** 2 });

  // One flag per holiday, pooled across every year in the sample.
  const holidays = new Map<ISODate, HolidayKey>();
  if (rows.length) {
    const y0 = Number(rows[0].date.slice(0, 4));
    const y1 = Number(rows[rows.length - 1].date.slice(0, 4));
    for (let y = y0; y <= y1; y++) for (const [d, key] of usHolidays(y)) holidays.set(d, key);
  }
  const keys = [...new Set(usHolidays(2000).values())];
  for (const key of keys) {
    cols.push({ name: `hol:${key}`, component: 'events', value: (d) => (holidays.get(d) === key ? 1 : 0) });
  }

  events.forEach((ev, i) => {
    cols.push({ name: `ev:${i}`, component: 'events', value: (d) => (d >= ev.start && d <= ev.end ? 1 : 0) });
  });

  cols.push({
    name: 'change',
    component: 'change',
    value: (d) => (d >= change.start && d <= changeEnd && change.weekdays[weekday(d)] ? 1 : 0),
  });

  const full = rows.map((r) => cols.map((c) => c.value(r.date)));
  const keep = cols
    .map((_, j) => j)
    .filter((j) => {
      const name = cols[j].name;
      return name === 'intercept' || name === 'change' || full.some((r) => r[j] !== 0);
    });

  const kept = keep.map((j) => ({ name: cols[j].name, component: cols[j].component }));
  return {
    X: full.map((r) => keep.map((j) => r[j])),
    y: rows.map((r) => Math.log(r.sales)),
    dates: rows.map((r) => r.date),
    cols: kept,
    changeCol: kept.findIndex((c) => c.name === 'change'),
  };
}
