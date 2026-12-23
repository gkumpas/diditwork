import { useState } from 'preact/hooks';
import type { DailyData } from '../types';
import { PLAN_PATTERNS, PLAN_SIZES, type PlanResult, type PlanRow } from '../answer/plan';
import { runPlan } from '../worker/client';
import { fmtPct, useT } from '../i18n/i18n';

/** "Planning a change?": from the owner's own sales, how long a change has to run before we can tell. */
export function PlanTest({ data, plan = runPlan }: { data: DailyData; plan?: typeof runPlan }) {
  const t = useT();
  const [state, setState] = useState<'idle' | 'working' | 'failed'>('idle');
  const [result, setResult] = useState<PlanResult | null>(null);

  const go = () => {
    setState('working');
    plan(data).then(
      (r) => {
        setResult(r);
        setState('idle');
      },
      () => {
        setState('failed');
      },
    );
  };

  const cell = (row: PlanRow | undefined) => (row?.weeks ? t('plan.weeks', { n: row.weeks }) : t('plan.longer'));

  return (
    <details class="card plan-test">
      <summary>{t('plan.title')}</summary>
      <p>{t('plan.intro')}</p>
      {result === null ? (
        <button type="button" class="btn btn-secondary" disabled={state === 'working'} onClick={go}>
          {state === 'working' ? t('plan.working') : t('plan.go')}
        </button>
      ) : 'tooShort' in result ? (
        <p data-testid="plan-short">{t('plan.tooShort')}</p>
      ) : (
        <>
          <table class="plan-table" data-testid="plan-table">
            <thead>
              <tr>
                <th scope="col">{t('plan.size')}</th>
                {PLAN_PATTERNS.map((p) => (
                  <th scope="col" key={p}>
                    {t(`plan.${p}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PLAN_SIZES.map((s) => (
                <tr key={s}>
                  <th scope="row">{fmtPct(s)}</th>
                  {PLAN_PATTERNS.map((p) => (
                    <td key={p}>{cell(result.rows.find((r) => r.pattern === p && r.sizePct === s))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p class="hint">{t('plan.read')}</p>
        </>
      )}
      {state === 'failed' ? (
        <p class="error" role="alert">
          {t('plan.failed')}
        </p>
      ) : null}
    </details>
  );
}
