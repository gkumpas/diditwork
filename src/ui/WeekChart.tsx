import { fmtMoney, useT } from '../i18n/i18n';

export interface WeekDayStat { weekday: number; median: number; q25: number; q75: number }

/** Monday first, Sunday last. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const W = 600;
const H = 180;
const PAD_TOP = 8;
const LABEL_H = 22;
const SLOT = W / 7;

/**
 * Typical sales by weekday as hand-written SVG: a bar at the median, a shaded
 * band from the 25th to the 75th percentile, and a labeled "closed" slot for a
 * weekday with no open day in the window.
 */
export function WeekChart({ stats, title }: { stats: WeekDayStat[]; title: string }) {
  const t = useT();
  const byDay = new Map(stats.map((s) => [s.weekday, s]));
  const top = Math.max(1, ...stats.map((s) => (Math.max(s.q75, s.median))));
  const plotH = H - PAD_TOP - LABEL_H;
  const y = (v: number) => (PAD_TOP + plotH - (Math.max(0, v) / top) * plotH);

  const parts = WEEK_ORDER.map((wd) => {
    const day = t(`weekday.${wd}`);
    const s = byDay.get(wd);
    return s
      ? t('health.weekDay', { day, median: fmtMoney(s.median), lo: fmtMoney(s.q25), hi: fmtMoney(s.q75) })
      : t('health.weekClosed', { day });
  });
  const summary = t('health.weekSummary', { list: parts.join('; ') });

  return (
    <figure class="chart week-chart">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
        {WEEK_ORDER.map((wd, i) => {
          const s = byDay.get(wd);
          const cx = i * SLOT + SLOT / 2;
          const label = (
            <text class="week-label" x={cx} y={H - 6} text-anchor="middle">
              {t(`weekday.${wd}`)}
            </text>
          );
          if (!s) {
            return (
              <g key={wd} class="week-slot-closed">
                <text class="week-closed" x={cx} y={PAD_TOP + plotH / 2} text-anchor="middle">
                  {t('health.closed')}
                </text>
                {label}
              </g>
            );
          }
          const barW = SLOT * 0.5;
          const bandTop = y(s.q75);
          return (
            <g key={wd}>
              <rect class="week-band" x={cx - SLOT * 0.4} y={bandTop} width={SLOT * 0.8} height={Math.max(2, y(s.q25) - bandTop)} />
              <rect class="week-bar" data-weekday={wd} x={cx - barW / 2} y={y(s.median)} width={barW} height={Math.max(1, PAD_TOP + plotH - y(s.median))} />
              {label}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
