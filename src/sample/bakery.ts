import type { ChangeSpec, DailyData } from '../types';
import type { RawTable } from '../data/parseFile';
import { toDaily } from '../data/toDaily';
import { addDays, weekday } from '../data/parseDate';

/**
 * A clearly made-up bakery: two years of daily sales, closed Mondays and Dec 25.
 * Built as rows and run through toDaily so the sample uses the real import path.
 *
 * Seed 2025 (mulberry32), noise SD 0.06 (share of the day's expected sales).
 * Structure: base $900, Sat and Sun +22%, 4% yearly growth, a smooth spring lift
 * (sine, twice a year, up to 14%, rising fastest around Mar 7) and a true +6% promo on
 * Fri to Sun from 2025-03-08 to 2025-03-24.
 *
 * Why smooth and not a Feb dip plus a March step: the analysis leaves out days after an
 * ended change, so only about 14 months are used and the season term is two sine pairs.
 * A step at Mar 1 cannot be fitted by that, and bleeds into the promo estimate (about +6
 * points of bias). A smooth rise is fitted, so the raw before/after gap is mostly season
 * and weekday mix, which the answer removes. With this seed the answer is about +4%,
 * 90% range about 0.5% to 8.4%, which contains the true 6%.
 */
export const SAMPLE_SEED = 2025;
export const SAMPLE_NOISE_SD = 0.06;
const BASE = 900;
const SEASON_AMPLITUDE = 0.14;
const PROMO_START = '2025-03-08';
const PROMO_END = '2025-03-24';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function doy(d: string): number {
  return Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(d.slice(0, 4) + '-01-01T00:00:00Z')) / 86400000);
}

export function sampleBakery(): DailyData {
  const u = mulberry32(SAMPLE_SEED);
  const normal = () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u());
  const rows: (string | number | null)[][] = [];
  const first = '2024-01-01';
  const last = '2025-12-31';
  let i = 0;
  for (let d = first; d <= last; d = addDays(d, 1), i++) {
    const z = normal(); // drawn every day so the stream does not depend on closures
    const wd = weekday(d);
    if (wd === 1 || d.endsWith('-12-25')) continue;
    let m = 1 + 0.04 * (i / 365);
    if (wd === 0 || wd === 6) m *= 1.22;
    m *= 1 + SEASON_AMPLITUDE * Math.sin((4 * Math.PI * (doy(d) - 66)) / 365.25);
    if (d >= PROMO_START && d <= PROMO_END && (wd === 5 || wd === 6 || wd === 0)) m *= 1.06;
    rows.push([d, Math.round(BASE * m * (1 + SAMPLE_NOISE_SD * z))]);
  }
  const table: RawTable = { headers: ['Date', 'Sales'], rows };
  return toDaily(table, { date: 0, sales: 1 });
}

export const samplePromo: ChangeSpec = {
  label: 'sample.promoLabel',
  start: PROMO_START,
  end: PROMO_END,
  weekdays: [true, false, false, false, false, true, true],
  changesOpenDays: false,
  otherEvents: [],
};
