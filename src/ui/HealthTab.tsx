import { useMemo, useState } from 'preact/hooks';
import type { DailyData } from '../types';
import { parseMoney } from '../data/guessColumns';
import { monthsCovered } from '../stats/design';
import { typicalWeek } from '../health/typicalWeek';
import { yoyGrowth } from '../health/growth';
import { slowSeason } from '../health/slowSeason';
import { cashCushion, recentWeeklyMedian } from '../health/cashCushion';
import { fmtMonth, fmtMoney, fmtPct, useT } from '../i18n/i18n';
import { WeekChart } from './WeekChart';

const val = (e: Event) => (e.currentTarget as HTMLInputElement).value;
const WEEKS_PER_YEAR = 52;
const MONTHS_PER_YEAR = 12;

/** A typed positive number ("$4,333.33" is fine), or null. */
function positive(raw: string): number | null {
  const n = parseMoney(raw);
  return n !== null && Number.isFinite(n) && n > 0 ? n : null;
}

/** A typed gross margin, "25" or "25%": above 0 and up to 100, or null. */
function margin(raw: string): number | null {
  const n = positive(raw.trim().replace(/%$/, ''));
  return n !== null && n <= 100 ? n : null;
}

/**
 * The health check: typical week, year-over-year growth, slow season and the
 * optional cash cushion. The cash inputs live in component state only.
 */
export function HealthTab({ data }: { data: DailyData }) {
  const t = useT();
  const [cash, setCash] = useState('');
  const [fixed, setFixed] = useState('');
  const [gm, setGm] = useState('');

  const months = monthsCovered(data);
  const week = useMemo(() => (typicalWeek(data)), [data]);
  const growth = useMemo(() => (months > 13 ? yoyGrowth(data).slice(-12) : null), [data, months]);
  const slow = useMemo(() => (slowSeason(data)), [data]);
  const hasSlow = slow !== null && slow.months.length > 0;

  const fallbackSales = useMemo(() => (hasSlow ? null : recentWeeklyMedian(data)), [data, hasSlow]);

  const cashN = positive(cash);
  const fixedN = positive(fixed);
  const gmN = margin(gm);
  const errCash = cash.trim() !== '' && cashN === null;
  const errFixed = fixed.trim() !== '' && fixedN === null;
  const errGm = gm.trim() !== '' && gmN === null;

  // Whole weeks rounded down (a hair of float noise is forgiven), with one and less-than-one worded on their own.
  const weeksLine = (weeks: number, key: string) => {
    const whole = Math.floor(weeks + 1e-9);
    if (whole < 1) return t(`${key}Less`);
    return whole === 1 ? t(`${key}One`) : t(key, { weeks: whole });
  };

  let cushion = null;
  if (cashN !== null && fixedN !== null && !errGm) {
    const slowSales = hasSlow ? slow.slowWeeklySales : (fallbackSales ?? 0);
    cushion = cashCushion({ cash: cashN, monthlyFixed: fixedN, grossMarginPct: gmN ?? undefined }, slowSales);
  }

  return (
    <div class="health">
      <section class="card">
        <h2>{t('health.typicalWeek')}</h2>
        <p class="hint">{t('health.typicalWeekHint')}</p>
        {week.length ? <WeekChart stats={week} /> : null}
      </section>

      <section class="card">
        <h2>{t('health.growth')}</h2>
        {growth === null ? <p>{t('health.growthNeedMore')}</p> : null}
        {growth !== null && !growth.length ? <p>{t('health.growthNoMonths')}</p> : null}
        {growth !== null && growth.length ? (
          <ul class="growth-list">
            {growth.map((g) => (
              <li key={g.month}>
                {t('health.growthLine', { month: fmtMonth(Number(g.month.slice(5, 7)), Number(g.month.slice(0, 4))), pct: fmtPct(g.pct) })}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section class="card">
        <h2>{t('health.slowSeason')}</h2>
        {slow === null ? <p>{t('health.slowNeedMore')}</p> : null}
        {slow !== null && !hasSlow ? <p>{t('health.slowSeasonNone')}</p> : null}
        {slow !== null && hasSlow ? (
          <>
            <p>
              {t('health.slowSeasonLine', {
                months: slow.months.map((m) => (fmtMonth(m))).join(', '),
                weeks: Math.round((slow.months.length * WEEKS_PER_YEAR) / MONTHS_PER_YEAR),
                depth: fmtPct(Math.abs(slow.depthPct)).replace(/^\+/, ''),
              })}
            </p>
            {slow.deepened && slow.deepened.length ? (
              <>
                <h3>{t('health.deepenedTitle')}</h3>
                <ul class="growth-list">
                  {slow.deepened.map((d) => (
                    <li key={d.month}>{t('health.deepenedLine', { month: fmtMonth(d.month), pct: fmtPct(d.pct) })}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </>
        ) : null}
      </section>

      <section class="card">
        <h2>{t('health.cushion')}</h2>
        <p class="hint">{t('health.cushionHint')}</p>
        <div class="field">
          <label class="field-label" for="health-cash">{t('health.cashOnHand')}</label>
          <input id="health-cash" type="text" inputMode="decimal" autoComplete="off" value={cash} aria-invalid={errCash} onInput={(e) => {
            setCash(val(e));
          }} />
          {errCash ? <p class="error" role="alert">{t('health.errorCash')}</p> : null}
        </div>
        <div class="field">
          <label class="field-label" for="health-fixed">{t('health.fixedCosts')}</label>
          <input id="health-fixed" type="text" inputMode="decimal" autoComplete="off" value={fixed} aria-invalid={errFixed} onInput={(e) => {
            setFixed(val(e));
          }} />
          {errFixed ? <p class="error" role="alert">{t('health.errorFixed')}</p> : null}
        </div>
        <div class="field">
          <label class="field-label" for="health-margin">{t('health.grossMargin')}</label>
          <input id="health-margin" type="text" inputMode="decimal" autoComplete="off" value={gm} aria-invalid={errGm} onInput={(e) => {
            setGm(val(e));
          }} />
          {errGm ? <p class="error" role="alert">{t('health.errorMargin')}</p> : null}
        </div>
        {cushion ? (
          <div aria-live="polite" class="cushion-result">
            {cushion.kind === 'weeks' ? <p>{weeksLine(cushion.weeks, 'health.cushionLine')}</p> : null}
            {cushion.kind === 'covered' ? <p>{t('health.cushionCovered')}</p> : null}
            {cushion.kind === 'fixedOnly' ? <p>{weeksLine(cushion.weeks, 'health.cushionFixedOnly')}</p> : null}
            {cushion.kind !== 'fixedOnly' && fallbackSales !== null ? (
              <p class="hint">{t(slow === null ? 'health.cushionFallback' : 'health.cushionNoSlow', { sales: fmtMoney(fallbackSales) })}</p>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
