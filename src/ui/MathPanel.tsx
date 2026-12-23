import { useState } from 'preact/hooks';
import type { Answer } from '../answer/analyze';
import { DAILY_LAGS } from '../stats/estimate';
import { WEEKLY_LAGS } from '../stats/weekly';
import { fmtPct, useT } from '../i18n/i18n';

/** A share (0 to 1) as an unsigned whole percent in the current language's style. */
function fmtShare(share: number): string {
  return fmtPct(share * 100).replace('+', '');
}

/** "Show the math": the numbers behind the answer, closed until the owner opens it. */
export function MathPanel({ answer }: { answer: Answer }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const est = answer.estimate;
  if (!est) return null;
  const weekly = answer.outcome === 'weekly';
  const lag = weekly ? WEEKLY_LAGS : DAILY_LAGS;
  // Under "Can't tell" the answer hides the number, so the panel hides every point estimate too.
  const points = answer.headline?.showNumber ?? false;
  const row = (label: string, value: string) => (
    <div class="math-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );

  return (
    <details
      class="math"
      data-testid="math"
      open={open}
      onToggle={(e) => {
        setOpen((e.currentTarget as HTMLDetailsElement).open);
      }}
    >
      <summary>{open ? t('btn.hideMath') : t('btn.showMath')}</summary>
      <h4>{t('math.title')}</h4>
      <dl>
        {points ? row(t('math.effect'), fmtPct(est.effectPct)) : null}
        {row(t('math.range'), t('math.rangeValue', { lo: fmtPct(est.lo90Pct), hi: fmtPct(est.hi90Pct) }))}
        {row(t('math.se'), est.se.toFixed(4))}
        {row(t('math.df'), String(est.df))}
        {row(t(weekly ? 'math.weeks' : 'math.rows'), String(est.nObs))}
        {answer.placebo ? row(t('math.windows'), String(answer.placebo.nWindows)) : null}
        {answer.placebo ? row(t('math.share'), fmtShare(answer.placebo.share)) : null}
      </dl>
      <p>{t(`math.seKind.${est.seKind}`, { lag })}</p>
      <p>{t('math.range90')}</p>
      {points && answer.estimateWithPostEnd ? (
        <p>{t('answer.withPostEnd', { pct: fmtPct(answer.estimateWithPostEnd.effectPct) })}</p>
      ) : null}
      {points && answer.estimateWithoutOutliers ? (
        <p>{t('answer.withoutOutliers', { pct: fmtPct(answer.estimateWithoutOutliers.effectPct) })}</p>
      ) : null}
    </details>
  );
}
