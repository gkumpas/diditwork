import type { DailyData } from '../types';
import { addDays, weekday } from '../data/parseDate';
import { fitBaseline, seasonEffect } from './baseline';
import { quantileSorted } from './weeks';

const WINDOW_DAYS = 84;

/**
 * Median and quartiles of sales by weekday over the last 84 calendar days.
 * Weekdays with no open day in the window are left out. With 13+ months,
 * each day's sales is first divided by exp(season term - its mean over all open days).
 */
export function typicalWeek(data: DailyData): { weekday: number; median: number; q25: number; q75: number }[] {
  const base = fitBaseline(data);
  let adjust = (_date: string) => 1;
  if (base) {
    const meanSeason = data.days.reduce((s, r) => s + seasonEffect(base, r.date), 0) / data.days.length;
    adjust = (date) => Math.exp(seasonEffect(base, date) - meanSeason);
  }
  const from = addDays(data.last, -(WINDOW_DAYS - 1));
  const byDay: number[][] = Array.from({ length: 7 }, () => []);
  for (const r of data.days) {
    if (r.date >= from && r.date <= data.last) byDay[weekday(r.date)].push(r.sales / adjust(r.date));
  }
  const out: { weekday: number; median: number; q25: number; q75: number }[] = [];
  byDay.forEach((vals, wd) => {
    if (!vals.length) return;
    vals.sort((a, b) => a - b);
    out.push({ weekday: wd, median: quantileSorted(vals, 0.5), q25: quantileSorted(vals, 0.25), q75: quantileSorted(vals, 0.75) });
  });
  return out;
}
