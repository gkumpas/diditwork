import { getLang, setLang, useT, type Lang } from '../i18n/i18n';

const LANGS: readonly Lang[] = ['en', 'es'];

/** Two buttons, each named in its own language. The pressed one is the current language. */
export function LanguageSwitch() {
  const t = useT();
  const current = getLang();
  return (
    <div class="lang-switch" role="group" aria-label={t('lang.switch')}>
      {LANGS.map((l) => (
        <button
          type="button"
          key={l}
          lang={l}
          aria-pressed={current === l}
          onClick={() => {
            setLang(l);
          }}
        >
          {t(`lang.${l}`)}
        </button>
      ))}
    </div>
  );
}
