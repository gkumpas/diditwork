import type { ComponentChildren } from 'preact';
import type { ChangeSpec, DailyData } from '../types';
import type { Answer } from '../answer/analyze';
import type { Warning } from '../stats/checks';
import { addDays } from '../data/parseDate';
import { fmtDate, fmtPct, fmtPctAbs, fmtPoints, t as tr, useT } from '../i18n/i18n';
import { changeName } from './ChangeForm';
import { MathPanel } from './MathPanel';
import { SeriesChart } from './SeriesChart';

interface Props {
  answer: Answer;
  change: ChangeSpec;
  data: DailyData;
}

const MARK = '\u0001';
const CHART_DAYS_BEFORE = 56;
const CHART_DAYS_AFTER = 28;
/** At 1 in 2 or more often, "about 1 of k" reads oddly; say the size is common instead. */
const COMMON_K = 2;
/** The "other" line joins the why list only above this many points, like the named pieces. */
const OTHER_PP = 3;
/** Headlines whose copy already says "lowered", so the number is shown without a sign. */
const DOWN_KEYS = new Set(['noDown', 'probablyDown']);

/** The headline sentence, with the effect number in its own element when it may be shown. */
function headlineParts(key: string, pct: string, lo: string, hi: string, showNumber: boolean): ComponentChildren {
  const text = tr(`headline.${key}`, { pct: MARK, lo, hi });
  const [before, after] = text.split(MARK);
  if (after === undefined) return text;
  if (!showNumber) return before + after; // never print a number the answer may not show
  return [before, <strong data-testid="headline-number">{pct}</strong>, after];
}

function warningText(w: Warning): string {
  switch (w.key) {
    case 'gap':
      return tr('warning.gap', { start: fmtDate(w.start), end: fmtDate(w.end) });
    case 'seasonalCaveat':
    case 'seasonalCap':
      return tr(`warning.${w.key}`, { monthsMore: w.monthsMore });
    case 'bounce':
      return tr('warning.bounce', { pctBelow: fmtPct(-w.pctBelow) });
    case 'overlap':
      return tr('warning.overlap', { event: w.event });
    case 'outliers':
      return (
        tr('warning.outliers', { n: w.dates.length, dates: w.dates.map(fmtDate).join(', ') }) +
        ' ' +
        tr(w.changesHeadline ? 'warning.outliersChange' : 'warning.outliersSame')
      );
  }
}

function chanceText(placebo: Answer['placebo'], outcome: Answer['outcome']): string {
  if (outcome === 'weekly') return tr('chance.weekly');
  if (placebo === null) return tr('chance.tooShort');
  if (placebo.share === 0) return tr('chance.none', { n: placebo.nWindows });
  const k = Math.round(1 / placebo.share);
  if (k <= COMMON_K) return tr('chance.common', { n: placebo.nWindows });
  return tr('chance.line', { k, n: placebo.nWindows });
}

/** Step 3: the short answer, why the raw number misleads, how sure it is, what would help, and the math. */
export function AnswerView({ answer, change, data }: Props) {
  const t = useT();
  const name = changeName(change.label);
  const title =
    change.end === null
      ? t('answer.title', { change: name })
      : t('answer.titleDates', { change: name, start: fmtDate(change.start), end: fmtDate(change.end) });
  const heading = (
    <h3 class="answer-title" data-testid="answer-title">
      {title}
    </h3>
  );

  const est = answer.estimate;
  const head = answer.headline;
  if (answer.status === 'refused' || !est || !head || !answer.label) {
    const r = answer.refusal;
    return (
      <div class="answer">
        {heading}
        <p class="kicker">{t('answer.refusedTitle')}</p>
        {r ? <p data-testid="refusal">{t(`refusal.${r.reason}`, { have: r.have, need: r.need })}</p> : null}
        {answer.suggestion ? <p data-testid="refusal-suggestion">{t(`suggestion.${answer.suggestion}`)}</p> : null}
      </div>
    );
  }

  const pct = DOWN_KEYS.has(head.key) ? fmtPctAbs(est.effectPct) : fmtPct(est.effectPct);
  const lo = fmtPct(est.lo90Pct);
  const hi = fmtPct(est.hi90Pct);
  const shown = head.showNumber;
  const bd = answer.breakdown;
  const end = change.end ?? data.last;

  const suggestion = (
    <section class="answer-part">
      <h4>{t('answer.whatClearer')}</h4>
      {answer.suggestion ? <p>{t(`suggestion.${answer.suggestion}`)}</p> : null}
    </section>
  );

  // No raw number (too few open days to compare) means no raw line and no why list.
  const raw = shown && bd && bd.rawPct !== null ? bd : null;
  const otherShown = raw !== null && raw.otherPp !== null && OTHER_PP < Math.abs(raw.otherPp);
  const why =
    raw && (raw.bullets.length || raw.lastYear || otherShown) ? (
      <section class="answer-part">
        <h4>{t('answer.whyRawMisleads')}</h4>
        <ul>
          {raw.bullets.map((k) => (
            <li key={k}>{t(`piece.${k}`)}</li>
          ))}
          {otherShown ? <li data-testid="why-other">{t('answer.other', { pp: fmtPoints(raw.otherPp!) })}</li> : null}
          {raw.lastYear ? <li>{t('answer.lastYear', { pct: fmtPct(raw.lastYear.pct) })}</li> : null}
        </ul>
      </section>
    ) : null;

  return (
    <div class="answer">
      {heading}
      <p class="kicker">{t('answer.short')}</p>
      <p class="headline" data-testid="headline">
        {headlineParts(head.key, pct, lo, hi, shown)}
        {shown && head.key !== 'littleOrNone' ? ' ' + t('headline.range', { lo, hi }) : null}
      </p>
      {shown ? null : suggestion}
      {raw ? <p class="raw">{t('answer.rawSays', { pct: fmtPct(raw.rawPct!) })}</p> : null}
      <SeriesChart
        days={data.days}
        title={t('data.chartTitle')}
        from={maxDate(data.first, addDays(change.start, -CHART_DAYS_BEFORE))}
        to={minDate(data.last, addDays(end, CHART_DAYS_AFTER))}
        band={{ start: change.start, end }}
      />
      {why}
      <section class="answer-part">
        <h4>{t('answer.howSure')}</h4>
        <p>
          <strong class={`label label-${answer.label}`}>{t(`label.${answer.label}`)}</strong>
          {' ' + chanceText(answer.placebo, answer.outcome)}
        </p>
        {answer.warnings.length ? (
          <ul class="warnings">
            {answer.warnings.map((w, i) => (
              <li key={i}>{warningText(w)}</li>
            ))}
          </ul>
        ) : null}
      </section>
      {shown ? suggestion : null}
      <MathPanel answer={answer} />
    </div>
  );
}

const maxDate = (a: string, b: string) => (a < b ? b : a);
const minDate = (a: string, b: string) => (a < b ? a : b);
