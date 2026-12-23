import { useT } from '../i18n/i18n';

const STEPS = [
  { key: 'progress.data', target: 'step-data' },
  { key: 'progress.change', target: 'step-change' },
  { key: 'progress.answer', target: 'step-answer' },
] as const;

/**
 * Where the person is in the three steps. Steps already reached jump to their card;
 * later ones are shown but cannot be pressed yet.
 */
export function Progress({ step }: { step: 1 | 2 | 3 }) {
  const t = useT();
  return (
    <nav class="progress" aria-label={t('progress.label')}>
      <ol>
        {STEPS.map((s, i) => {
          const n = i + 1;
          const state = n < step ? 'done' : n === step ? 'current' : 'todo';
          return (
            <li key={s.key} class={`progress-${state}`}>
              <button
                type="button"
                aria-current={state === 'current' ? 'step' : undefined}
                disabled={state === 'todo'}
                onClick={() => {
                  document.getElementById(s.target)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
                }}
              >
                <span class="progress-dot" aria-hidden="true">
                  {state === 'done' ? '\u2713' : n}
                </span>
                <span class="progress-text">{t(s.key)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
