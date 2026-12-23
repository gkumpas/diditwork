import type { ChangeSpec, DailyData, ISODate } from '../types';
import { addDays, daysBetween, weekday } from '../data/parseDate';
import { usHolidays } from '../data/calendar';
import type { Refusal } from './checks';
import { designOptionsFor, monthsCovered, type Design } from './design';
import { estimateFromDesign, type Estimate } from './estimate';

/** Newey-West lag for the weekly model, in rows (weeks). */
export const WEEKLY_LAGS = 4;
/** Weeks needed on each side of the change. */
export const MIN_WEEKS = 8;

const DAYS_PER_YEAR = 365.25;
const SEASON_MONTHS = 13;

type Col = Design['cols'][number] & { value: (monday: ISODate) => number };

/** Share of the 7 days starting at monday that fall inside [start, end]. */
function weekShare(monday: ISODate, start: ISODate, end: ISODate): number {
  const sunday = addDays(monday, 6);
  const a = start > monday ? start : monday;
  const b = end < sunday ? end : sunday;
  return a <= b ? (daysBetween(a, b) + 1) / 7 : 0;
}

/**
 * Regression design for log weekly revenue, for changes to which days the
 * shop is open. One row per full Monday-to-Sunday week inside the data
 * (partial first and last weeks dropped, weeks with no sales dropped, weeks
 * starting after the change ends left out); dates are the weeks' Mondays.
 * Columns: intercept, sin1/cos1/sin2/cos2 (13+ months, on the Thursday's day
 * of year), trend[, trend2], hol:thanksgivingWeek, hol:christmasWeek, ev:<index>,
 * change (last). Events and the change enter as the share of the week's 7 days
 * they cover; ticked weekdays do not matter. All-zero columns are dropped,
 * except intercept and change.
 */
export function buildWeeklyDesign(data: DailyData, change: ChangeSpec): Design {
  const changeEnd = change.end ?? data.last;

  const sales = new Map<ISODate, number>();
  for (const r of data.days) if (r.sales > 0) sales.set(r.date, r.sales);

  const mondays: ISODate[] = [];
  const totals: number[] = [];
  let monday = addDays(data.first, (8 - weekday(data.first)) % 7);
  for (; addDays(monday, 6) <= data.last; monday = addDays(monday, 7)) {
    if (change.end !== null && monday > change.end) break;
    let total = 0;
    for (let i = 0; i < 7; i++) total += sales.get(addDays(monday, i)) ?? 0;
    if (total <= 0) continue;
    mondays.push(monday);
    totals.push(total);
  }

  const origin = mondays.length ? mondays[0] : data.first;
  const cols: Col[] = [{ name: 'intercept', component: 'intercept', value: () => 1 }];

  if (monthsCovered(data) >= SEASON_MONTHS) {
    const angle = (m: ISODate) => {
      const thursday = addDays(m, 3);
      return (2 * Math.PI * daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday)) / DAYS_PER_YEAR;
    };
    cols.push(
      { name: 'sin1', component: 'season', value: (m) => Math.sin(angle(m)) },
      { name: 'cos1', component: 'season', value: (m) => Math.cos(angle(m)) },
      { name: 'sin2', component: 'season', value: (m) => Math.sin(2 * angle(m)) },
      { name: 'cos2', component: 'season', value: (m) => Math.cos(2 * angle(m)) },
    );
  }

  const trend = (m: ISODate) => daysBetween(origin, m) / DAYS_PER_YEAR;
  cols.push({ name: 'trend', component: 'trend', value: trend });
  if (designOptionsFor(data).quadratic) cols.push({ name: 'trend2', component: 'trend', value: (m) => trend(m) ** 2 });

  const thanksgiving: ISODate[] = [];
  const christmas: ISODate[] = [];
  const y0 = Number(data.first.slice(0, 4));
  const y1 = Number(data.last.slice(0, 4));
  for (let y = y0; y <= y1; y++) {
    for (const [d, key] of usHolidays(y)) {
      if (key === 'thanksgiving') thanksgiving.push(d);
      if (key === 'christmas') christmas.push(d);
    }
  }
  const containsAny = (m: ISODate, dates: ISODate[]) => (dates.some((d) => weekShare(m, d, d) > 0) ? 1 : 0);
  cols.push(
    { name: 'hol:thanksgivingWeek', component: 'events', value: (m) => containsAny(m, thanksgiving) },
    { name: 'hol:christmasWeek', component: 'events', value: (m) => containsAny(m, christmas) },
  );

  change.otherEvents.forEach((ev, i) => {
    cols.push({ name: `ev:${i}`, component: 'events', value: (m) => weekShare(m, ev.start, ev.end) });
  });

  cols.push({ name: 'change', component: 'change', value: (m) => weekShare(m, change.start, changeEnd) });

  const full = mondays.map((m) => cols.map((c) => c.value(m)));
  const keep = cols
    .map((_, j) => j)
    .filter((j) => {
      const name = cols[j].name;
      return name === 'intercept' || name === 'change' || full.some((r) => r[j] !== 0);
    });

  const kept = keep.map((j) => ({ name: cols[j].name, component: cols[j].component }));
  return {
    X: full.map((r) => keep.map((j) => r[j])),
    y: totals.map((t) => Math.log(t)),
    dates: mondays,
    cols: kept,
    changeCol: kept.findIndex((c) => c.name === 'change'),
  };
}

/**
 * The change measured on weekly revenue, for changes to which days the shop
 * is open (per-open-day sales are the wrong outcome there). Refuses with
 * tooFewWeeks unless there are 8 full weeks before the change and 8 during it.
 */
export function estimateWeekly(data: DailyData, change: ChangeSpec): Estimate | Refusal {
  const d = buildWeeklyDesign(data, change);
  let before = 0;
  let during = 0;
  d.X.forEach((row, i) => {
    if (row[d.changeCol] > 0) during++;
    else if (addDays(d.dates[i], 6) < change.start) before++;
  });
  if (before < MIN_WEEKS || during < MIN_WEEKS) {
    return { reason: 'tooFewWeeks', have: Math.min(before, during), need: MIN_WEEKS };
  }
  return estimateFromDesign(d, WEEKLY_LAGS);
}
