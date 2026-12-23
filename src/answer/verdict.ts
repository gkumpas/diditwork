import type { Label } from '../types';
import type { Estimate } from '../stats/estimate';

export const LABELS = ['fairlySure', 'moderately', 'cantTell'] as const satisfies readonly Label[];
export const HEADLINE_KEYS = ['yesUp', 'noDown', 'probablyUp', 'probablyDown', 'littleOrNone', 'cantTell'] as const;
export type HeadlineKey = (typeof HEADLINE_KEYS)[number];

const SURE_SHARE = 0.05;
const CANT_TELL_SHARE = 0.2;
const LITTLE_OR_NONE_PCT = 3;

/**
 * How sure the answer is: the more cautious of the 90% range and the placebo
 * share (spec section 6). With no placebo share (fewer than 20 windows, or the
 * weekly model) the range alone decides: excludes zero gives "Moderately".
 * The retail-season cap turns "Fairly sure" into "Moderately".
 */
export function label(rangeExcludesZero: boolean, placebo: number | null, capModerately: boolean): Label {
  let lab: Label;
  if (placebo === null) lab = rangeExcludesZero ? 'moderately' : 'cantTell';
  else if (placebo < SURE_SHARE) lab = rangeExcludesZero ? 'fairlySure' : 'moderately';
  else if (placebo < CANT_TELL_SHARE) lab = rangeExcludesZero ? 'moderately' : 'cantTell';
  else lab = 'cantTell';
  return capModerately && lab === 'fairlySure' ? 'moderately' : lab;
}

/**
 * The short answer. A 90% range inside -3% to +3% is a confident "little or no
 * effect" whatever the label; otherwise "Can't tell" hides the number and the
 * other labels follow the sign of the effect.
 */
export function headline(
  lab: Label,
  est: Pick<Estimate, 'effectPct' | 'lo90Pct' | 'hi90Pct'>,
): { key: HeadlineKey; showNumber: boolean } {
  if (est.lo90Pct >= -LITTLE_OR_NONE_PCT && est.hi90Pct <= LITTLE_OR_NONE_PCT) {
    return { key: 'littleOrNone', showNumber: true };
  }
  if (lab === 'cantTell') return { key: 'cantTell', showNumber: false };
  const up = est.effectPct >= 0;
  if (lab === 'fairlySure') return { key: up ? 'yesUp' : 'noDown', showNumber: true };
  return { key: up ? 'probablyUp' : 'probablyDown', showNumber: true };
}
