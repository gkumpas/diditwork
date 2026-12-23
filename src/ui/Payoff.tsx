import { useState } from 'preact/hooks';
import type { ChangeSpec, DailyData } from '../types';
import type { AnswerEstimate } from '../answer/analyze';
import { payoff } from '../answer/payoff';
import { parseMoney } from '../data/guessColumns';
import { fmtMoney, useT } from '../i18n/i18n';

const ALL_DAYS = [true, true, true, true, true, true, true];

/** A typed amount of zero or more ("$120" is fine), or null. */
function amount(raw: string): number | null {
  const n = parseMoney(raw);
  return n !== null && Number.isFinite(n) && n >= 0 ? n : null;
}

/** Dollars left of each $100 in sales: above 0 and up to 100 ("35" or "35%"), or null. */
function kept(raw: string): number | null {
  const n = amount(raw.trim().replace(/%$/, ''));
  return n !== null && n > 0 && n <= 100 ? n : null;
}

/**
 * "Did it pay?": two numbers from the owner turn the sales effect into money left each week.
 * Nothing typed here leaves the page.
 */
export function Payoff({ data, change, est, weekly }: { data: DailyData; change: ChangeSpec; est: AnswerEstimate; weekly: boolean }) {
  const t = useT();
  const [cost, setCost] = useState('');
  const [keep, setKeep] = useState('');
  const costN = amount(cost);
  const keepN = kept(keep);
  const errCost = cost.trim() !== '' && costN === null;
  const errKeep = keep.trim() !== '' && keepN === null;
  const days = { start: change.start, weekdays: weekly ? ALL_DAYS : change.weekdays };
  const p = costN !== null && keepN !== null ? payoff(data, days, est, costN, keepN) : null;
  const val = (e: Event) => (e.currentTarget as HTMLInputElement).value;

  return (
    <section class="answer-part payoff" aria-labelledby="payoff-title">
      <h4 id="payoff-title">{t('payoff.title')}</h4>
      <p class="hint">{t('payoff.intro')}</p>
      <div class="field">
        <label class="field-label" for="payoff-cost">{t('payoff.cost')}</label>
        <p class="hint">{t('payoff.costHint')}</p>
        <input id="payoff-cost" type="text" inputMode="decimal" autoComplete="off" value={cost} aria-invalid={errCost} onInput={(e) => {
          setCost(val(e));
        }} />
        {errCost ? <p class="error" role="alert">{t('payoff.errorCost')}</p> : null}
      </div>
      <div class="field">
        <label class="field-label" for="payoff-kept">{t('payoff.kept')}</label>
        <p class="hint">{t('payoff.keptHint')}</p>
        <input id="payoff-kept" type="text" inputMode="decimal" autoComplete="off" value={keep} aria-invalid={errKeep} onInput={(e) => {
          setKeep(val(e));
        }} />
        {errKeep ? <p class="error" role="alert">{t('payoff.errorKept')}</p> : null}
      </div>
      {p ? (
        <div aria-live="polite" class="payoff-result" data-testid="payoff-result">
          <p>{t('payoff.base', { base: fmtMoney(p.base) })}</p>
          <p>{t('payoff.result', { lo: fmtMoney(p.lo), hi: fmtMoney(p.hi), mid: fmtMoney(p.mid) })}</p>
          <p class={`payoff-verdict ${p.verdict}`}>{t(`payoff.${p.verdict}`)}</p>
        </div>
      ) : null}
    </section>
  );
}
