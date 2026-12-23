import type { ChangeSpec, DailyData, Label } from '../types';
import { estimateChange, type Estimate } from '../stats/estimate';
import { placeboShare } from '../stats/placebo';
import { estimateWeekly } from '../stats/weekly';
import { calendarWarnings, refusal, seasonallyCapped, warnings, type Refusal, type Warning } from '../stats/checks';
import { decompose, type Breakdown } from '../stats/decompose';
import { RankError, TooFewRowsError } from '../stats/linalg';
import { headline, label, type HeadlineKey } from './verdict';

export const SUGGESTIONS = ['alternate', 'moreData', 'longer'] as const;
export type Suggestion = (typeof SUGGESTIONS)[number];

/** An Estimate as it travels in an Answer: fit and design are stripped before it leaves the worker. */
export type AnswerEstimate = Omit<Estimate, 'fit' | 'design'> & Partial<Pick<Estimate, 'fit' | 'design'>>;

export interface Answer {
  status: 'ok' | 'refused';
  refusal?: Refusal;
  outcome: 'daily' | 'weekly';
  /** The main estimate (daily: days after an ended change left out). */
  estimate?: AnswerEstimate;
  /** Daily, ended changes only: days after the end counted as comparison days. */
  estimateWithPostEnd?: AnswerEstimate;
  /** Daily only, when outliers were flagged and the refit without them succeeds. */
  estimateWithoutOutliers?: AnswerEstimate;
  placebo: { share: number; nWindows: number } | null;
  label?: Label;
  headline?: { key: HeadlineKey; showNumber: boolean };
  breakdown?: Breakdown;
  warnings: Warning[];
  /** Always set on an ok answer; on a refusal only when more data would help. */
  suggestion: Suggestion | null;
}

/** Refusals that more data can fix; the others (dates, ticked days, a clashing event) get no suggestion. */
const MORE_DATA_REFUSALS: ReadonlySet<Refusal['reason']> = new Set(['tooFewBefore', 'tooFewDuring', 'tooFewWeeks']);

const WEEKDAYS_IN_WEEK = 7;

/**
 * The whole answer for one change, in a fixed order: refusal checks, then the
 * daily or weekly estimate, placebo check (daily only), warnings, label,
 * headline and the raw-vs-adjusted breakdown.
 */
export function analyzeChange(data: DailyData, change: ChangeSpec): Answer {
  const outcome = change.changesOpenDays ? 'weekly' : 'daily';
  const refused = (r: Refusal): Answer => ({
    status: 'refused',
    refusal: r,
    outcome,
    placebo: null,
    warnings: [],
    suggestion: MORE_DATA_REFUSALS.has(r.reason) ? 'moreData' : null,
  });

  const r = refusal(data, change);
  if (r) return refused(r);

  if (outcome === 'weekly') {
    const e = separable(() => estimateWeekly(data, change));
    if ('reason' in e) return refused(e);
    const ws = calendarWarnings(data, change);
    return verdict(outcome, e, null, ws, WEEKDAYS_IN_WEEK, {});
  }

  const est = separable(() => estimateChange(data, change));
  if ('reason' in est) return refused(est);

  const placebo = placeboShare(data, change, est.t);
  const cap = seasonallyCapped(data, change);
  const keyOf = (e: Estimate) => headline(label(excludesZero(e), placebo?.share ?? null, cap), e).key;
  const ws = warnings(data, change, est, keyOf);

  const extra: Partial<Answer> = { breakdown: decompose(data, change, est) };
  if (change.end !== null) extra.estimateWithPostEnd = tryEstimate(() => estimateChange(data, change, true));
  const outliers = ws.find((w) => w.key === 'outliers');
  if (outliers) {
    const drop = new Set(outliers.dates);
    const cleaned = { ...data, days: data.days.filter((row) => !drop.has(row.date)) };
    extra.estimateWithoutOutliers = tryEstimate(() => estimateChange(cleaned, change));
  }
  return verdict(outcome, est, placebo, ws, change.weekdays.filter(Boolean).length, extra);
}

function verdict(
  outcome: Answer['outcome'],
  est: Estimate,
  placebo: Answer['placebo'],
  ws: Warning[],
  nWeekdays: number,
  extra: Partial<Answer>,
): Answer {
  const cap = ws.some((w) => w.key === 'seasonalCap');
  const lab = label(excludesZero(est), placebo?.share ?? null, cap);
  const suggestion: Suggestion = cap
    ? 'moreData'
    : lab !== 'fairlySure' && nWeekdays < WEEKDAYS_IN_WEEK
      ? 'alternate'
      : 'longer'; // a "fairly sure" answer still suggests confirming over a longer run
  return {
    status: 'ok',
    outcome,
    estimate: est,
    placebo,
    label: lab,
    headline: headline(lab, est),
    warnings: ws,
    suggestion,
    ...extra,
  };
}

function excludesZero(e: Pick<Estimate, 'lo90Pct' | 'hi90Pct'>): boolean {
  return e.lo90Pct > 0 || e.hi90Pct < 0;
}

/**
 * Run an estimate, turning "the change cannot be told apart from the rest of
 * the model" (a RankError on the change column, or no residual degrees of
 * freedom: TooFewRowsError) into the cannotSeparate refusal.
 */
function separable<T extends Estimate | Refusal>(run: () => T): T | Refusal {
  const cannot: Refusal = { reason: 'cannotSeparate', have: 0, need: 0 };
  let e: T;
  try {
    e = run();
  } catch (err) {
    if (err instanceof RankError || err instanceof TooFewRowsError) return cannot;
    throw err;
  }
  return e;
}

function tryEstimate(run: () => Estimate): Estimate | undefined {
  try {
    return run();
  } catch {
    return undefined;
  }
}

/** The Answer without each estimate's fit and design, small enough to post from the worker. */
export function stripAnswer(a: Answer): Answer {
  const strip = (e?: AnswerEstimate): AnswerEstimate | undefined => {
    if (!e) return undefined;
    const { fit: _fit, design: _design, ...rest } = e;
    return rest;
  };
  const out: Answer = { ...a };
  for (const k of ['estimate', 'estimateWithPostEnd', 'estimateWithoutOutliers'] as const) {
    if (out[k]) out[k] = strip(out[k]);
  }
  return out;
}
