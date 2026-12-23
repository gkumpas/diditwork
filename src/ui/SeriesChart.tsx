import type { DayRow, ISODate } from '../types';
import { daysBetween } from '../data/parseDate';
import { fmtDate, fmtMoney, useT } from '../i18n/i18n';

interface Props {
  days: DayRow[];
  title: string;
  /** Only days from..to are drawn; defaults to the whole series. */
  from?: ISODate;
  to?: ISODate;
  /** The change window, drawn as a shaded band. */
  band?: { start: ISODate; end: ISODate } | null;
}

const W = 600;
const H = 160;
const PAD = 6;

/** Daily sales as a hand-written SVG line, with the change window shaded and a spoken summary. */
export function SeriesChart({ days, title, from, to, band }: Props) {
  const t = useT();
  const lo = from ?? days[0]?.date;
  const hi = to ?? days[days.length - 1]?.date;
  if (!lo || !hi) return null;
  const shown = days.filter((r) => r.date >= lo && r.date <= hi);
  if (!shown.length) return null;

  const span = Math.max(1, daysBetween(lo, hi));
  let min = Infinity;
  let max = 0;
  for (const r of shown) {
    min = Math.min(min, r.sales);
    max = Math.max(max, r.sales);
  }
  const bottom = Math.min(0, min); // a refund day can total below zero
  const top = max - bottom || 1;
  const x = (d: ISODate) => (daysBetween(lo, d) / span) * W;
  const y = (v: number) => H - PAD - ((v - bottom) / top) * (H - 2 * PAD);
  const points = shown.map((r) => `${x(r.date).toFixed(1)},${y(r.sales).toFixed(1)}`).join(' ');

  let bandRect = null;
  let summary = t('chart.summary', { first: fmtDate(shown[0].date), last: fmtDate(shown[shown.length - 1].date), min: fmtMoney(min), max: fmtMoney(max) });
  if (band) {
    const b0 = band.start < lo ? lo : band.start;
    const b1 = hi < band.end ? hi : band.end;
    if (b0 <= b1) {
      const left = x(b0);
      const width = Math.max(2, x(b1) - left + W / span);
      bandRect = <rect class="chart-band" x={left} y={0} width={Math.min(width, W - left)} height={H} />;
      summary += ' ' + t('chart.band', { start: fmtDate(band.start), end: fmtDate(band.end) });
    }
  }

  return (
    <figure class="chart">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={summary}>
        {bandRect}
        <polyline class="chart-line" points={points} fill="none" vector-effect="non-scaling-stroke" />
      </svg>
    </figure>
  );
}
