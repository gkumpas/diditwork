import { fmtDate, fmtPct, useT } from '../i18n/i18n';
import { PRACTICE, type PracticeFile } from './practice';
import { PRACTICE_URL } from '../practice/files';

const STEPS = [1, 2, 3, 4, 5] as const;
const TIPS: ReadonlySet<number> = new Set([1, 4]);
const QUESTIONS = [1, 2, 3] as const;

/** The step-by-step guide and the practice files, shown in place of the app until the person goes back. */
export function Guide({ onClose, onOpen }: { onClose(): void; onOpen(id: PracticeFile['id']): void }) {
  const t = useT();
  return (
    <div class="guide">
      <section class="card guide-intro" aria-labelledby="guide-title">
        <h2 id="guide-title">{t('guide.title')}</h2>
        <p>{t('guide.intro')}</p>
        <h3>{t('guide.questionsTitle')}</h3>
        <ul class="questions">
          {QUESTIONS.map((n) => (
            <li key={n}>{t(`guide.question${n}`)}</li>
          ))}
        </ul>
        <p class="note">{t('guide.notFor')}</p>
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
            <PracticeCard key={p.id} p={p} onOpen={onOpen} />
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

function PracticeCard({ p, onOpen }: { p: PracticeFile; onOpen(id: PracticeFile['id']): void }) {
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
      <div class="practice-actions">
        <button
          type="button"
          class="btn btn-primary"
          onClick={() => {
            onOpen(p.id);
          }}
        >
          {t('guide.openShop')}
        </button>
        <a class="btn btn-secondary download" href={PRACTICE_URL[p.id]} download={p.file}>
          {t('guide.download', { file: p.file })}
        </a>
      </div>
      <p class="hint">{t('guide.openHint')}</p>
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
