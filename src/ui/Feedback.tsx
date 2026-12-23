import { useState } from 'preact/hooks';
import { getLang, useT } from '../i18n/i18n';

const CHOICES = ['yes', 'no', 'confusing'] as const;
type Choice = (typeof CHOICES)[number];

/**
 * Posts to the site itself, where Netlify Forms stores it (form "feedback" in index.html).
 * Only the choice, the comment, the kind of answer and the language go: never sales or dates.
 */
export async function sendFeedback(fields: Record<string, string>): Promise<boolean> {
  try {
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'form-name': 'feedback', ...fields }).toString(),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** "Was this useful?" under an answer: pick one, add a comment if you like, send. */
export function Feedback({ kind }: { kind: string }) {
  const t = useT();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [comment, setComment] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  if (state === 'sent') {
    return (
      <section class="answer-part feedback no-print" aria-live="polite">
        <p>{t('feedback.sent')}</p>
      </section>
    );
  }

  const send = async () => {
    if (!choice) return;
    setState('sending');
    const ok = await sendFeedback({ choice, kind, lang: getLang(), comment: comment.trim() });
    setState(ok ? 'sent' : 'failed');
  };

  return (
    <section class="answer-part feedback no-print" aria-labelledby="feedback-title">
      <h4 id="feedback-title">{t('feedback.title')}</h4>
      <div class="feedback-choices">
        {CHOICES.map((c) => (
          <button
            key={c}
            type="button"
            class="pos-chip"
            aria-pressed={choice === c}
            onClick={() => {
              setChoice(c);
            }}
          >
            {t(`feedback.${c}`)}
          </button>
        ))}
      </div>
      <label class="field">
        <span class="field-label">{t('feedback.comment')}</span>
        <textarea
          rows={2}
          maxLength={1000}
          value={comment}
          onInput={(e) => {
            setComment((e.currentTarget as HTMLTextAreaElement).value);
          }}
        />
      </label>
      <p class="hint">{t('feedback.privacy')}</p>
      <button
        type="button"
        class="btn btn-secondary"
        disabled={!choice || state === 'sending'}
        onClick={() => {
          void send();
        }}
      >
        {t('feedback.send')}
      </button>
      {state === 'failed' ? (
        <p class="error" role="alert">
          {t('feedback.failed')}
        </p>
      ) : null}
    </section>
  );
}
