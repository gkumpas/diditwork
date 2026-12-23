// Writes the practice files people download from the Guide into src/practice/files/.
// Every shop is made up, and each file hides a change with a known true effect,
// so the Guide can say what answer to expect. tests/practice/practice.test.ts
// runs each file through the real import and analysis and checks that answer.
// Run: node tools/make_practice.mjs   (output is the same on every run)
import { mkdirSync, writeFileSync } from 'node:fs';
import * as XLSX from 'xlsx';

const out = new URL('../src/practice/files/', import.meta.url);
mkdirSync(out, { recursive: true });

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normalFrom = (u) => () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u());

const DAY = 86400000;
const ms = (d) => Date.parse(d + 'T00:00:00Z');
const iso = (t) => new Date(t).toISOString().slice(0, 10);
function* days(first, last) {
  for (let t = ms(first); t <= ms(last); t += DAY) yield iso(t);
}
const weekday = (d) => new Date(ms(d)).getUTCDay(); // 0 = Sunday
const doy = (d) => Math.round((ms(d) - ms(d.slice(0, 4) + '-01-01')) / DAY);
const yearsFrom = (d, first) => (ms(d) - ms(first)) / (365 * DAY);
const money = (v) => v.toFixed(2);
const csvCell = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const csv = (rows) => rows.map((r) => r.map((c) => csvCell(String(c))).join(',')).join('\n') + '\n';

/** Thanksgiving: 4th Thursday of November. Mother's Day: 2nd Sunday of May (US). */
function nthWeekday(year, month, wd, n) {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return iso(Date.UTC(year, month - 1, 1 + ((wd - first + 7) % 7) + 7 * (n - 1)));
}

// 1. Taqueria: daily export, happy hour Tue to Thu, still going. True effect +12% on those days.
{
  const u = mulberry32(101);
  const z = normalFrom(u);
  const first = '2024-01-01';
  const rows = [['Day', 'Orders', 'Gross sales', 'Discounts', 'Returns', 'Total sales']];
  const closed = new Set(['2024-11-28', '2024-12-25', '2025-11-27', '2025-12-25']);
  for (const d of days(first, '2025-12-31')) {
    const e = z();
    const r = u();
    if (closed.has(d)) continue;
    const wd = weekday(d);
    let m = [1.1, 0.85, 0.9, 0.92, 0.97, 1.35, 1.4][wd];
    m *= 1 + 0.06 * yearsFrom(d, first);
    m *= 1 + 0.1 * Math.sin((2 * Math.PI * (doy(d) - 105)) / 365.25); // busy summer
    if (d >= '2025-06-03' && wd >= 2 && wd <= 4) m *= 1.12;
    const total = Math.round(1400 * m * (1 + 0.07 * e) * 100) / 100;
    const discounts = Math.round(total * 0.03 * 100) / 100;
    const returns = r < 0.05 ? Math.round((10 + 30 * u()) * 100) / 100 : 0;
    const gross = total + discounts + returns;
    rows.push([d, Math.round(total / 18), money(gross), money(discounts), money(returns), money(total)]);
  }
  writeFileSync(new URL('taqueria-happy-hour.csv', out), csv(rows));
}

// 2. Flower shop: item-by-item export (one row per item sold), closed Mondays.
//    Prices up 8% from 2025-04-01 and people bought fewer stems: true effect 0.
{
  const u = mulberry32(202);
  const z = normalFrom(u);
  const first = '2024-01-01';
  const items = [
    ['Flowers', 'Dozen roses', 45],
    ['Flowers', 'Mixed bouquet', 35],
    ['Flowers', 'Tulips (10)', 22],
    ['Flowers', 'Single stem', 4],
    ['Plants', 'Potted orchid', 28],
    ['Gifts', 'Greeting card', 5],
    ['Gifts', 'Glass vase', 15],
  ];
  const rows = [['Date', 'Time', 'Category', 'Item', 'Qty', 'Gross Sales', 'Discounts', 'Net Sales']];
  const fmt = (v) => (v < 0 ? `($${(-v).toFixed(2)})` : `$${v.toFixed(2)}`);
  for (const d of days(first, '2025-12-31')) {
    const e = z();
    const wd = weekday(d);
    const year = Number(d.slice(0, 4));
    if (wd === 1 || d.endsWith('-12-25')) continue;
    let m = [0.8, 1, 0.9, 0.95, 1, 1.25, 1.3][wd];
    m *= 1 + 0.03 * yearsFrom(d, first);
    m *= 1 + 0.12 * Math.sin((2 * Math.PI * (doy(d) - 60)) / 365.25); // spring and early summer
    if (d.endsWith('-02-14')) m *= 4;
    if (d.endsWith('-02-13')) m *= 2;
    if (d === nthWeekday(year, 5, 0, 2)) m *= 3;
    const target = 520 * m * (1 + 0.05 * e);
    const price = d >= '2025-04-01' ? 1.08 : 1;
    let sum = 0;
    let minute = 9 * 60 + Math.floor(u() * 20);
    while (sum < target) {
      const [cat, name, base] = items[Math.floor(u() * items.length)];
      const qty = name === 'Single stem' ? 1 + Math.floor(u() * 6) : 1;
      const gross = Math.round(base * price * qty * 100) / 100;
      const disc = u() < 0.08 ? Math.round(gross * 0.1 * 100) / 100 : 0;
      const time = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}:00`;
      rows.push([d, time, cat, name, qty, fmt(gross), fmt(disc), fmt(gross - disc)]);
      sum += gross - disc;
      minute = Math.min(minute + 1 + Math.floor(u() * 25), 18 * 60 + 59);
    }
    if (u() < 0.03) {
      // an occasional refund, shown as a negative row like a real export
      const [cat, name, base] = items[1];
      const v = Math.round(base * price * 100) / 100;
      rows.push([d, '18:30:00', cat, name, -1, fmt(-v), fmt(0), fmt(-v)]);
    }
  }
  writeFileSync(new URL('flower-shop-items.csv', out), csv(rows));
}

// 3. Panaderia: a handmade Spanish spreadsheet, closed Sundays. Street works from
//    2025-09-08 to 2025-10-19 cut sales 18%. A neighborhood fair on 2025-09-12 to 14
//    lifted sales 30%; listing it as another event keeps it out of the answer.
{
  const u = mulberry32(303);
  const z = normalFrom(u);
  const first = '2024-01-01';
  const rows = [['Fecha', 'Ventas', 'Notas']];
  for (const d of days(first, '2025-12-31')) {
    const e = z();
    const wd = weekday(d);
    if (wd === 0 || d.endsWith('-12-25') || d.endsWith('-01-01')) continue;
    let m = [1, 0.95, 0.9, 0.92, 0.97, 1.1, 1.3][wd];
    m *= 1 + 0.05 * yearsFrom(d, first);
    m *= 1 + 0.08 * Math.sin((2 * Math.PI * (doy(d) - 250)) / 365.25); // autumn and winter bread season
    let note = '';
    if (d >= '2025-09-08' && d <= '2025-10-19') {
      m *= 0.82;
      note = 'Obras en la calle';
    }
    if (d >= '2025-09-12' && d <= '2025-09-14') {
      m *= 1.3;
      note = 'Feria del barrio';
    }
    const v = Math.round(1100 * m * (1 + 0.06 * e) * 100) / 100;
    const [y, mo, da] = d.split('-').map(Number);
    rows.push([new Date(Date.UTC(y, mo - 1, da)), v, note || null]);
  }
  const ws = XLSX.utils.aoa_to_sheet(rows, { cellDates: true, dateNF: 'dd/mm/yyyy' });
  ws['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 20 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Ventas');
  // Fixed timestamps keep the file the same on every run.
  wb.Props = { Title: 'Ventas panaderia', CreatedDate: new Date(Date.UTC(2026, 0, 1)), ModifiedDate: new Date(Date.UTC(2026, 0, 1)) };
  writeFileSync(new URL('panaderia-ventas.xlsx', out), XLSX.write(wb, { type: 'buffer', bookType: 'xlsx', compression: true }));
}

// 4. Food truck: only five months of data, new menu from 2025-09-15. True effect +5%,
//    but with this little data and this much day-to-day swing, the honest answer is "Can't tell".
{
  const u = mulberry32(404);
  const z = normalFrom(u);
  const rows = [['Date', 'Sales']];
  for (const d of days('2025-06-01', '2025-10-31')) {
    const e = z();
    const wd = weekday(d);
    if (wd === 1 || wd === 2) continue;
    let m = [1.2, 1, 1, 0.85, 0.95, 1.3, 1.45][wd];
    if (d >= '2025-09-15') m *= 1.05;
    const v = Math.round(780 * m * (1 + 0.18 * e));
    const [y, mo, da] = d.split('-');
    rows.push([`${Number(mo)}/${Number(da)}/${y}`, `$${v.toLocaleString('en-US')}`]);
  }
  writeFileSync(new URL('food-truck-new-menu.csv', out), csv(rows));
}

console.log('practice files written to src/practice/files/');
