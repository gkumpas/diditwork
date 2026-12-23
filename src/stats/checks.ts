import type { ChangeSpec, DailyData, DayRow, ISODate } from '../types';
import { daysBetween, weekday } from '../data/parseDate';
import { buildDesign, designOptionsFor, monthsCovered, type Design } from './design';
import { estimateChange, fitDroppingRedundant, type Estimate } from './estimate';
import { TooFewRowsError, type OlsFit } from './linalg';

export const REFUSAL_REASONS = [
  'tooFewBefore',
  'tooFewDuring',
  'tooFewWeeks',
  'changeOutsideData',
  'endBeforeStart',
  'noTreatedDays',
  'cannotSeparate',
] as const;
export type RefusalReason = (typeof REFUSAL_REASONS)[number];
export type Refusal = { reason: RefusalReason; have: number; need: number };

export const WARNING_KEYS = ['gap', 'seasonalCaveat', 'seasonalCap', 'bounce', 'overlap', 'outliers'] as const;
export type WarningKey = (typeof WARNING_KEYS)[number];
export type Warning =
  | { key: 'seasonalCaveat'; monthsMore: number }
  | { key: 'seasonalCap'; monthsMore: number }
  | { key: 'bounce'; pctBelow: number }
  | { key: 'overlap'; event: string }
  | { key: 'outliers'; dates: ISODate[]; changesHeadline: boolean }
  | { key: 'gap'; start: ISODate; end: ISODate };

export const MIN_BEFORE = 28;
export const MIN_DURING = 7;
const SEASON_MONTHS = 13;
const BOUNCE_DAYS = 28;
const BOUNCE_PCT = 10;
const OUTLIER_SDS = 4;
const MAD_TO_SD = 1.4826;

/**
 * Why the daily model cannot give a headline number, or null if it can.
 * Checks run in a fixed order and the first hit wins. A change in open days
 * only gets the date checks; the weekly model does its own length check.
 */
export function refusal(data: DailyData, change: ChangeSpec): Refusal | null {
  if (change.end !== null && change.end < change.start) return { reason: 'endBeforeStart', have: 0, need: 0 };
  if (change.start > data.last || (change.end !== null && change.end < data.first)) {
    return { reason: 'changeOutsideData', have: 0, need: 0 };
  }
  if (change.changesOpenDays) return null;

  const end = change.end ?? data.last;
  const treated = data.days.filter(
    (r) => r.date >= change.start && r.date <= end && change.weekdays[weekday(r.date)],
  ).length;
  if (treated === 0) return { reason: 'noTreatedDays', have: 0, need: MIN_DURING };
  const before = data.days.filter((r) => r.date < change.start).length;
  if (before < MIN_BEFORE) return { reason: 'tooFewBefore', have: before, need: MIN_BEFORE };
  if (treated < MIN_DURING) return { reason: 'tooFewDuring', have: treated, need: MIN_DURING };
  return null;
}

/**
 * Honest caveats on an estimate, in the order of WARNING_KEYS. headlineOf maps
 * an estimate to its verdict's headline key (passed in to avoid an import
 * cycle); without it, outliers never report changesHeadline.
 */
export function warnings(
  data: DailyData,
  change: ChangeSpec,
  est: Estimate,
  headlineOf?: (e: Estimate) => string,
): Warning[] {
  const out: Warning[] = [...gapWarnings(data), ...seasonWarnings(data, change)];
  const end = change.end ?? data.last;

  const pctBelow = bouncePctBelow(data, change, end);
  if (pctBelow !== null && pctBelow > BOUNCE_PCT) out.push({ key: 'bounce', pctBelow });

  out.push(...overlapWarnings(data, change));

  const dates = outlierDates(data.days);
  if (dates.length) {
    let changesHeadline = false;
    if (headlineOf) {
      const drop = new Set(dates);
      const cleaned = { ...data, days: data.days.filter((r) => !drop.has(r.date)) };
      let refit: Estimate | undefined;
      try {
        refit = estimateChange(cleaned, change);
      } catch {
        refit = undefined; // the change cannot be fitted without them, so they carry the answer
      }
      changesHeadline = refit === undefined || headlineOf(refit) !== headlineOf(est);
    }
    out.push({ key: 'outliers', dates, changesHeadline });
  }

  return out;
}

/**
 * The warnings that hold for the weekly model too (gap, seasonal, overlap), in
 * the order of WARNING_KEYS. Bounce and outliers are daily-model checks.
 */
export function calendarWarnings(data: DailyData, change: ChangeSpec): Warning[] {
  return [...gapWarnings(data), ...seasonWarnings(data, change), ...overlapWarnings(data, change)];
}

/** True when the label must be capped at "Moderately": under 13 months of data and the change meets the retail season. */
export function seasonallyCapped(data: DailyData, change: ChangeSpec): boolean {
  return monthsCovered(data) < SEASON_MONTHS && touchesRetailSeason(change.start, change.end ?? data.last);
}

function gapWarnings(data: DailyData): Warning[] {
  return data.gaps.map((g) => ({ key: 'gap', start: g.start, end: g.end }));
}

function seasonWarnings(data: DailyData, change: ChangeSpec): Warning[] {
  const months = monthsCovered(data);
  if (months >= SEASON_MONTHS) return [];
  const monthsMore = SEASON_MONTHS - months;
  const out: Warning[] = [{ key: 'seasonalCaveat', monthsMore }];
  if (seasonallyCapped(data, change)) out.push({ key: 'seasonalCap', monthsMore });
  return out;
}

function overlapWarnings(data: DailyData, change: ChangeSpec): Warning[] {
  const end = change.end ?? data.last;
  const length = daysBetween(change.start, end) + 1;
  const out: Warning[] = [];
  for (const ev of change.otherEvents) {
    const a = ev.start > change.start ? ev.start : change.start;
    const b = ev.end < end ? ev.end : end;
    const covered = a <= b ? daysBetween(a, b) + 1 : 0;
    if (covered > length / 2) out.push({ key: 'overlap', event: ev.label });
  }
  return out;
}

/** True when [start, end] meets Nov 15 to Jan 5 of any year. */
function touchesRetailSeason(start: ISODate, end: ISODate): boolean {
  const y0 = Number(start.slice(0, 4)) - 1;
  const y1 = Number(end.slice(0, 4));
  for (let y = y0; y <= y1; y++) {
    const s = `${y}-11-15`;
    const e = `${y + 1}-01-05`;
    if (start <= e && end >= s) return true;
  }
  return false;
}

/**
 * How far (in %) the 28 open days before the change ran below a model fitted
 * without them and without the change window. Null when there are fewer than
 * 28 days before the change, fewer than 28 rows to fit on, or fewer rows than
 * the model has columns.
 */
function bouncePctBelow(data: DailyData, change: ChangeSpec, end: ISODate): number | null {
  const pre = data.days.filter((r) => r.date < change.start);
  if (pre.length < BOUNCE_DAYS) return null;
  const dip = pre.slice(-BOUNCE_DAYS);
  const fitRows = [
    ...pre.slice(0, -BOUNCE_DAYS),
    ...(change.end === null ? [] : data.days.filter((r) => r.date > end)),
  ];
  if (fitRows.length < BOUNCE_DAYS) return null;

  const rows: DayRow[] = [...fitRows, ...dip].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const full = withoutChangeColumn(buildDesign(rows, change, change.otherEvents, designOptionsFor(data), true));
  const dipDates = new Set(dip.map((r) => r.date));
  const isFit = full.dates.map((d) => !dipDates.has(d));
  const fitDesign: Design = {
    X: full.X.filter((_, i) => isFit[i]),
    y: full.y.filter((_, i) => isFit[i]),
    dates: full.dates.filter((_, i) => isFit[i]),
    cols: full.cols,
    changeCol: -1,
  };
  let fitted: { fit: OlsFit; design: Design };
  try {
    fitted = fitDroppingRedundant(fitDesign);
  } catch (e) {
    if (e instanceof TooFewRowsError) return null; // too little data around the dip to predict it
    throw e;
  }
  const { fit, design } = fitted;
  const idx = design.cols.map((c) => full.cols.findIndex((f) => f.name === c.name));

  let actual = 0;
  let predicted = 0;
  full.dates.forEach((d, i) => {
    if (isFit[i]) return;
    let xb = 0;
    idx.forEach((j, m) => (xb += full.X[i][j] * fit.beta[m]));
    predicted += Math.exp(xb);
    actual += Math.exp(full.y[i]);
  });
  return 100 * (1 - actual / predicted);
}

function withoutChangeColumn(d: Design): Design {
  const c = d.changeCol;
  return {
    X: d.X.map((r) => r.filter((_, j) => j !== c)),
    y: d.y,
    dates: d.dates,
    cols: d.cols.filter((_, j) => j !== c),
    changeCol: -1,
  };
}

/** Open days more than 4 robust SDs (1.4826 * MAD) of log sales from their weekday median, in date order. */
function outlierDates(days: DayRow[]): ISODate[] {
  const byWeekday: DayRow[][] = [[], [], [], [], [], [], []];
  for (const r of days) byWeekday[weekday(r.date)].push(r);
  const flagged: ISODate[] = [];
  for (const group of byWeekday) {
    if (!group.length) continue;
    const logs = group.map((r) => Math.log(r.sales));
    const m = median(logs);
    const mad = median(logs.map((x) => Math.abs(x - m)));
    if (mad === 0) continue;
    const limit = OUTLIER_SDS * MAD_TO_SD * mad;
    group.forEach((r, i) => {
      if (Math.abs(logs[i] - m) > limit) flagged.push(r.date);
    });
  }
  return flagged.sort();
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
