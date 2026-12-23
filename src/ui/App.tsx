import { useEffect, useRef, useState } from 'preact/hooks';
import type { ChangeSpec, DailyData } from '../types';
import type { Answer } from '../answer/analyze';
import { runAnalysis } from '../worker/client';
import { samplePromo } from '../sample/bakery';
import { useT } from '../i18n/i18n';
import { AnswerView } from './AnswerView';
import { ChangeForm } from './ChangeForm';
import { ImportStep } from './ImportStep';
import { LanguageSwitch } from './LanguageSwitch';

type Result = { answer: Answer; change: ChangeSpec } | { failed: true };

/**
 * The whole "did it work?" page: bring data, describe the change, the answer.
 * The answer card sits on top once there is one. run defaults to the worker.
 */
export function App({ run = runAnalysis }: { run?: typeof runAnalysis }) {
  const t = useT();
  const [data, setData] = useState<DailyData | null>(null);
  const [sample, setSample] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const answerRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = t('app.title');
  });

  useEffect(() => {
    if (result) answerRef.current?.focus();
  }, [result]);

  const onData = (d: DailyData | null, isSample: boolean) => {
    request.current++; // a result still on its way is for the old data
    setData(d);
    setSample(isSample);
    setDataVersion((v) => v + 1);
    setResult(null);
    setBusy(false);
  };

  const onSubmit = (change: ChangeSpec) => {
    if (!data) return;
    const id = ++request.current;
    setBusy(true);
    setResult(null);
    run(data, change).then(
      (answer) => {
        if (id === request.current) setResult({ answer, change });
      },
      () => {
        if (id === request.current) setResult({ failed: true });
      },
    ).finally(() => {
      if (id === request.current) setBusy(false);
    });
  };

  return (
    <div class="app">
      <header class="top">
        <div class="top-row">
          <h1>{t('app.title')}</h1>
          <LanguageSwitch />
        </div>
        <p class="tagline">{t('app.tagline')}</p>
      </header>
      <main>
        {busy || result ? (
          <section class="card answer-card" aria-live="polite" aria-busy={busy}>
            <h2 ref={answerRef} tabIndex={-1}>
              {t('step.answer')}
            </h2>
            {busy ? <p class="working">{t('answer.working')}</p> : null}
            {result && 'failed' in result ? (
              <p class="error" role="alert">
                {t('error.analysisFailed')}
              </p>
            ) : null}
            {result && 'answer' in result && data ? (
              <AnswerView answer={result.answer} change={result.change} data={data} />
            ) : null}
          </section>
        ) : null}
        <ImportStep data={data} sample={sample} onData={onData} />
        {data ? (
          <ChangeForm key={dataVersion} initial={sample ? samplePromo : null} busy={busy} onSubmit={onSubmit} />
        ) : null}
      </main>
      <footer class="privacy">
        <p>{t('app.privacy')}</p>
      </footer>
    </div>
  );
}
