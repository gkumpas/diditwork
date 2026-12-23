import { fmtDate, fmtPct, useT } from '../i18n/i18n';
import { PRACTICE, type PracticeFile } from './practice';

const STEPS = [1, 2, 3, 4, 5] as const;
const TIPS: ReadonlySet<number> = new Set([1, 4]);

/** The step-by-step guide and the practice files, shown in place of the app until the person goes back. */
export function Guide({ onClose }: { onClose(): void }) {
  const t = useT();
  return (
    <div class="guide">
      <section class="card guide-intro" aria-labelledby="guide-title">
        <h2 id="guide-title">{t('guide.title')}</h2>
        <p>{t('guide.intro')}</p>
      </section>

      <section class="card" aria-labelledby="guide-steps">
        <h2 id="guide-steps">{t('guide.stepsTitle')}</h2>
        <ol class="steps">
          {STEPS.map((n) => (
            <li key={n} class="steps-item">
              <h3>{t(`guide.step${n}.title`)}</h3>
              <p>{t(`guide.step${n}.body`)}</p>
              {TIPS.has(n) ? <p class="tip">{t(`guide.step${n}.tip`)}</p> : null}
            </li>
          ))}
        </ol>
      </section>

      <section class="card" id="practice" aria-labelledby="guide-practice">
        <h2 id="guide-practice">{t('guide.practiceTitle')}</h2>
        <p>{t('guide.practiceIntro')}</p>
        <div class="practice-list">
          {PRACTICE.map((p) => (
            <PracticeCard key={p.id} p={p} />
          ))}
        </div>
      </section>

      <p class="note">{t('guide.privacy')}</p>
      <button
        type="button"
        class="btn btn-primary"
        onClick={() => {
          onClose();
        }}
      >
        {t('guide.start')}
      </button>
    </div>
  );
}

function PracticeCard({ p }: { p: PracticeFile }) {
  const t = useT();
  const key = (k: string) => `guide.practice.${p.id}.${k}`;
  const allDays = p.change.weekdays.every(Boolean);
  const days = allDays
    ? t('guide.allDays')
    : p.change.weekdays
        .map((on, i) => (on ? t(`weekday.${i}`) : null))
        .filter(Boolean)
        .join(', ');
  return (
    <article class="practice" aria-labelledby={`practice-${p.id}`}>
      <div class="practice-head">
        <h3 id={`practice-${p.id}`}>{t(key('name'))}</h3>
        <span class="file-kind">{p.kind === 'xlsx' ? t('guide.kindExcel') : t('guide.kindCsv')}</span>
      </div>
      <p>{t(key('story'))}</p>
      <a class="btn btn-secondary download" href={`practice/${p.file}`} download={p.file}>
        {t('guide.download', { file: p.file })}
      </a>
      <h4>{t('guide.enter')}</h4>
      <ul class="enter">
        <li>{t('guide.what', { what: t(key('what')) })}</li>
        <li>{t('guide.started', { date: fmtDate(p.change.start) })}</li>
        <li>{p.change.end ? t('guide.ended', { date: fmtDate(p.change.end) }) : t('guide.stillGoing')}</li>
        <li>{t('guide.days', { days })}</li>
        {p.change.otherEvents.map((e) => (
          <li key={e.start}>
            {t('guide.alsoAdd', { event: t(e.label), start: fmtDate(e.start), end: fmtDate(e.end) })}
          </li>
        ))}
      </ul>
      <h4>{t('guide.expect')}</h4>
      <p>{t(key('expect'))}</p>
      <p class="truth">{t('guide.truth', { pct: fmtPct(p.trueEffectPct) })}</p>
    </article>
  );
}
