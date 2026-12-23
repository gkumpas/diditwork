import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { ChangeSpec, DailyData } from '../types';
import type { Answer } from '../answer/analyze';
import type { Warning } from '../stats/checks';
import { addDays } from '../data/parseDate';
import { fmtDate, fmtPct, fmtPctAbs, fmtPoints, t as tr, useT } from '../i18n/i18n';
import { changeName } from './ChangeForm';
import { MathPanel } from './MathPanel';
import { Feedback } from './Feedback';
import { Payoff } from './Payoff';
import { SeriesChart } from './SeriesChart';
import { demoKey, type Demo } from './practice';

interface Props {
  answer: Answer;
  change: ChangeSpec;
  data: DailyData;
  /** The made-up shop, when one is open: its true effect is revealed under the answer. */
  demo?: Demo | null;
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
export function AnswerView({ answer, change, data, demo = null }: Props) {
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
        <p class="hint">{t('answer.refusedHelp')}</p>
        <Feedback kind={r ? `refused.${r.reason}` : 'refused'} />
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
      <p class="meaning" data-testid="meaning">
        {t(`meaning.${head.key}`)}
      </p>
      {shown ? null : suggestion}
      {raw ? (
        <div class="compare-row" data-testid="compare-row">
          <p class="compare-cell">{t('answer.compareRaw', { pct: fmtPct(raw.rawPct!) })}</p>
          <p class="compare-cell ours">{t('answer.compareOurs', { pct: fmtPct(est.effectPct) })}</p>
        </div>
      ) : null}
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
      {shown ? <Payoff data={data} change={change} est={est} weekly={answer.outcome === 'weekly'} /> : null}
      {shown ? suggestion : null}
      {demo ? <Reveal demo={demo} lo={est.lo90Pct} hi={est.hi90Pct} pct={est.effectPct} shown={shown} cantTell={head.key === 'cantTell'} /> : null}
      <ReadingHelp />
      <MathPanel answer={answer} />
      <CopyAnswer text={plainAnswer(title, answer, change, data)} />
      <PrintAnswer />
      <Feedback kind={head.key} />
    </div>
  );
}

/** The browser's own print dialog, which also saves as PDF; the print stylesheet keeps only the answer. */
function PrintAnswer() {
  const t = useT();
  return (
    <p class="no-print">
      <button
        type="button"
        class="btn btn-secondary"
        onClick={() => {
          window.print();
        }}
      >
        {t('btn.print')}
      </button>
    </p>
  );
}

const maxDate = (a: string, b: string) => (a < b ? b : a);
const minDate = (a: string, b: string) => (a < b ? a : b);

/** The answer key for a made-up shop: the true effect hidden in its data, next to what the answer said. */
function Reveal({ demo, lo, hi, pct, shown, cantTell }: { demo: Demo; lo: number; hi: number; pct: number; shown: boolean; cantTell: boolean }) {
  const t = useT();
  const truth = fmtPct(demo.trueEffectPct);
  const inside = lo <= demo.trueEffectPct && demo.trueEffectPct <= hi;
  const verdict = cantTell ? 'reveal.cantTell' : inside ? 'reveal.inside' : 'reveal.outside';
  return (
    <section class="answer-part reveal" data-testid="reveal">
      <h4>{t('reveal.title', { shop: t(demoKey(demo.id, 'name')) })}</h4>
      <p>
        {t('reveal.truth', { pct: truth })}{' '}
        {shown ? t('reveal.ours', { pct: fmtPct(pct), lo: fmtPct(lo), hi: fmtPct(hi) }) : t('reveal.oursRange', { lo: fmtPct(lo), hi: fmtPct(hi) })}
      </p>
      <p class={inside || cantTell ? 'reveal-ok' : 'reveal-miss'}>{t(verdict)}</p>
    </section>
  );
}

const HELP_ITEMS = ['labels', 'range', 'raw', 'chance', 'notAdvice'] as const;

/** Plain explanations of every term the answer uses, closed until asked for. */
function ReadingHelp() {
  const t = useT();
  return (
    <details class="explain">
      <summary>{t('help.title')}</summary>
      <dl>
        {HELP_ITEMS.map((k) => (
          <div key={k} class="explain-item">
            <dt>{t(`help.${k}.term`)}</dt>
            <dd>{t(`help.${k}.body`)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/** Copies the answer as plain text to paste into a message or notes; shows it to select by hand if copying is blocked. */
function CopyAnswer({ text }: { text: string }) {
  const t = useT();
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const copy = () => {
    const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    if (!clip) {
      setState('manual');
      return;
    }
    clip.writeText(text).then(
      () => {
        setState('copied');
      },
      () => {
        setState('manual');
      },
    );
  };
  return (
    <div class="copy-answer">
      <button type="button" class="btn btn-secondary" onClick={copy}>
        {t('btn.copyAnswer')}
      </button>
      <span class="copy-status" role="status">
        {state === 'copied' ? t('copy.done') : ''}
      </span>
      {state === 'manual' ? (
        <label class="field">
          <span class="field-label">{t('copy.manual')}</span>
          <textarea
            readOnly
            rows={8}
            value={text}
            onFocus={(e) => {
              (e.currentTarget as HTMLTextAreaElement).select();
            }}
          />
        </label>
      ) : null}
    </div>
  );
}

/** The answer as plain text, in the same words the page shows. */
export function plainAnswer(title: string, answer: Answer, change: ChangeSpec, data: DailyData): string {
  const lines = [title];
  const est = answer.estimate;
  const head = answer.headline;
  if (answer.status === 'refused' || !est || !head || !answer.label) {
    lines.push(tr('answer.refusedTitle'));
    if (answer.refusal) lines.push(tr(`refusal.${answer.refusal.reason}`, { have: answer.refusal.have, need: answer.refusal.need }));
  } else {
    const pct = DOWN_KEYS.has(head.key) ? fmtPctAbs(est.effectPct) : fmtPct(est.effectPct);
    const lo = fmtPct(est.lo90Pct);
    const hi = fmtPct(est.hi90Pct);
    let h = tr(`headline.${head.key}`, { pct, lo, hi });
    if (head.showNumber && head.key !== 'littleOrNone') h += ' ' + tr('headline.range', { lo, hi });
    lines.push(h, tr(`meaning.${head.key}`));
    lines.push(tr('answer.howSure') + ' ' + tr(`label.${answer.label}`) + '. ' + chanceText(answer.placebo, answer.outcome));
    const bd = answer.breakdown;
    if (head.showNumber && bd && bd.rawPct !== null) lines.push(tr('answer.rawSays', { pct: fmtPct(bd.rawPct) }));
    if (answer.suggestion) lines.push(tr(`suggestion.${answer.suggestion}`));
  }
  const days = data.days.length;
  lines.push('', tr('copy.footer', { days, first: fmtDate(data.first), last: fmtDate(data.last), start: fmtDate(change.start) }));
  return lines.join('\n');
}
