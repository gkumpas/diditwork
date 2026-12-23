import { useState } from 'preact/hooks';
import { useT } from '../i18n/i18n';
import { POS, type PosId } from './pos';

/** "Where do I get this file?": pick a system, see the clicks that export its daily sales. */
export function SalesFileHelp({ initial }: { initial?: PosId }) {
  const t = useT();
  const [id, setId] = useState<PosId | null>(initial ?? null);
  const pos = POS.find((p) => p.id === id) ?? null;
  const name = pos ? t(`pos.${pos.id}.name`) : '';
  return (
    <details class="file-help" open={initial ? true : undefined}>
      <summary>{t('pos.title')}</summary>
      <p class="file-help-pick">{t('pos.pick')}</p>
      <ul class="pos-list">
        {POS.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              class="pos-chip"
              aria-pressed={p.id === id}
              onClick={() => {
                setId(p.id);
              }}
            >
              {t(`pos.${p.id}.name`)}
            </button>
          </li>
        ))}
      </ul>
      {pos ? (
        <div class="pos-steps" aria-live="polite">
          <ol>
            {Array.from({ length: pos.steps }, (_, i) => (
              <li key={i}>{t(`pos.${pos.id}.step${i + 1}`)}</li>
            ))}
          </ol>
          <p class="hint">{t(`pos.${pos.id}.note`)}</p>
          <p class={pos.checked ? 'pos-status checked' : 'pos-status'}>
            {pos.checked ? t('pos.checked') : t('pos.unchecked', { pos: name })}
          </p>
        </div>
      ) : null}
    </details>
  );
}
