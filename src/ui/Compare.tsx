import { fmtPct, useT } from '../i18n/i18n';
import { HERO } from './heroNumbers';

// The scale both bars share, in percent. Wide enough for the range's top end.
const MAX = 20;
const at = (pct: number) => `${(Math.max(0, Math.min(MAX, pct)) / MAX) * 100}%`;

/**
 * The first screen: the same change measured two ways, from the made-up taquería.
 * A plain before/after (what a sales report shows) next to this tool's answer and range.
 */
export function Compare({ onTry }: { onTry(): void }) {
  const t = useT();
  return (
    <section class="card compare" aria-labelledby="compare-title">
      <h2 id="compare-title">{t('hero.title')}</h2>
      <p class="compare-example">{t('hero.example')}</p>
      <dl class="compare-rows">
        <div class="compare-line plain">
          <dt>{t('hero.posSays')}</dt>
          <dd>
            <span class="compare-num">{fmtPct(HERO.rawPct)}</span>
            <span class="compare-track" aria-hidden="true">
              <span class="compare-dot" style={{ left: at(HERO.rawPct) }} />
            </span>
          </dd>
        </div>
        <div class="compare-line ours">
          <dt>{t('hero.weSay')}</dt>
          <dd>
            <span class="compare-num">{fmtPct(HERO.effectPct)}</span>
            <span class="compare-track" aria-hidden="true">
              <span class="compare-band" style={{ left: at(HERO.loPct), width: `calc(${at(HERO.hiPct)} - ${at(HERO.loPct)})` }} />
              <span class="compare-dot" style={{ left: at(HERO.effectPct) }} />
            </span>
            <span class="compare-range">{t('hero.range', { lo: fmtPct(HERO.loPct), hi: fmtPct(HERO.hiPct) })}</span>
          </dd>
        </div>
      </dl>
      <p>{t('hero.why')}</p>
      <p>{t('hero.cantTell')}</p>
      <p class="compare-promises">{t('hero.promises')}</p>
      <button
        type="button"
        class="btn btn-secondary"
        onClick={() => {
          onTry();
        }}
      >
        {t('hero.try')}
      </button>
    </section>
  );
}
