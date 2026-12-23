import { useEffect, useRef, useState } from 'preact/hooks';
import type { ChangeSpec, DailyData } from '../types';
import type { Answer } from '../answer/analyze';
import { runAnalysis, runPlan } from '../worker/client';
import { demoKey, type Demo } from './practice';
import { Progress } from './Progress';
import { useT } from '../i18n/i18n';
import { AnswerView } from './AnswerView';
import { ChangeForm } from './ChangeForm';
import { ImportStep } from './ImportStep';
import { HealthTab } from './HealthTab';
import { LanguageSwitch } from './LanguageSwitch';
import { Guide } from './Guide';
import { Compare } from './Compare';
import { PlanTest } from './PlanTest';

const TABS = ['answer', 'health'] as const;

type Result = { answer: Answer; change: ChangeSpec } | { failed: true };

/**
 * The whole "did it work?" page: bring data, describe the change, the answer.
 * The answer card sits on top once there is one. run defaults to the worker.
 */
export function App({ run = runAnalysis, plan = runPlan }: { run?: typeof runAnalysis; plan?: typeof runPlan }) {
  const t = useT();
  const [data, setData] = useState<DailyData | null>(null);
  const [demo, setDemo] = useState<Demo | null>(null);
  const [pendingDemo, setPendingDemo] = useState<Demo['id'] | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'answer' | 'health'>('answer');
  const [guide, setGuide] = useState(false);
  const request = useRef(0);
  const answerRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = t('app.title');
  });

  useEffect(() => {
    if (result) answerRef.current?.focus();
  }, [result]);

  const onData = (d: DailyData | null, shop: Demo | null) => {
    request.current++; // a result still on its way is for the old data
    setData(d);
    setDemo(shop);
    setDataVersion((v) => v + 1);
    setResult(null);
    setBusy(false);
    if (!d) setTab('answer');
  };

  const openGuide = (open: boolean) => {
    setGuide(open);
    window.scrollTo?.(0, 0);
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
        <div class="awning" aria-hidden="true" />
        <div class="top-row">
          <h1>{t('app.title')}</h1>
          <div class="top-actions">
            <button
              type="button"
              class="btn btn-quiet"
              aria-pressed={guide}
              onClick={() => {
                openGuide(!guide);
              }}
            >
              {t('nav.guide')}
            </button>
            <LanguageSwitch />
          </div>
        </div>
        <p class="tagline">{t('app.tagline')}</p>
      </header>
      {guide ? (
        <main>
          <Guide
            onClose={() => {
              openGuide(false);
            }}
            onOpen={(id) => {
              setPendingDemo(id);
              openGuide(false);
            }}
          />
        </main>
      ) : (
      <main>
        {data ? (
          <div class="tabs" role="tablist" aria-label={t('health.tabs')}>
            {TABS.map((k) => (
              <button
                type="button"
                role="tab"
                key={k}
                id={`tab-${k}`}
                aria-selected={tab === k}
                aria-controls={`panel-${k}`}
                onClick={() => {
                  setTab(k);
                }}
              >
                {t(`tab.${k}`)}
              </button>
            ))}
          </div>
        ) : null}
        {!data && !result && !busy ? (
          <Compare
            onTry={() => {
              setPendingDemo('taqueria');
            }}
          />
        ) : null}
        {tab === 'answer' ? <Progress step={result || busy ? 3 : data ? 2 : 1} /> : null}
        <div role={data ? 'tabpanel' : undefined} id="panel-answer" aria-labelledby={data ? 'tab-answer' : undefined} hidden={tab !== 'answer'}>
          {busy || result ? (
            <section class="card answer-card" aria-live="polite" aria-busy={busy}>
              <h2 id="step-answer" ref={answerRef} tabIndex={-1}>
                {t('step.answer')}
              </h2>
              {busy ? <p class="working">{t('answer.working')}</p> : null}
              {result && 'failed' in result ? (
                <p class="error" role="alert">
                  {t('error.analysisFailed')}
                </p>
              ) : null}
              {result && 'answer' in result && data ? (
                <AnswerView answer={result.answer} change={result.change} data={data} demo={demo} />
              ) : null}
            </section>
          ) : null}
          <ImportStep
            data={data}
            demo={demo}
            onData={onData}
            onGuide={() => {
              openGuide(true);
            }}
            openDemo={pendingDemo}
            onDemoOpened={() => {
              setPendingDemo(null);
            }}
          />
          {data ? <PlanTest key={dataVersion} data={data} plan={plan} /> : null}
          {data ? (
            <ChangeForm
              key={dataVersion}
              initial={demo?.change ?? null}
              demoName={demo ? t(demoKey(demo.id, 'name')) : undefined}
              busy={busy}
              onSubmit={onSubmit}
            />
          ) : null}
        </div>
        {data && tab === 'health' ? (
          <div role="tabpanel" id="panel-health" aria-labelledby="tab-health">
            <HealthTab data={data} />
          </div>
        ) : null}
      </main>
      )}
      <footer class="privacy">
        <p>{t('app.privacy')}</p>
      </footer>
    </div>
  );
}
