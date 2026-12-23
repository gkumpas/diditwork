import type { RawTable } from './parseFile';
import { parseDate } from './parseDate';

/**
 * Stack several exports of the same report (say, one per year) into one table.
 * The columns must match, so a sales report is never mixed with an items report.
 * When two files cover the same day, the first file's rows for that day win:
 * adding both would count the day twice.
 */
export function combineTables(
  tables: RawTable[],
  cols: { date: number; sales: number },
): { table: RawTable; overlapDays: number } | { error: 'data.mixedFiles' } {
  if (tables.length === 1) return { table: tables[0], overlapDays: 0 };
  const key = (t: RawTable) => t.headers.map((h) => h.trim()).join('\u0000');
  const first = key(tables[0]);
  if (tables.some((t) => key(t) !== first)) return { error: 'data.mixedFiles' };

  const seen = new Set<string>();
  const dropped = new Set<string>();
  const rows: RawTable['rows'] = [];
  for (const t of tables) {
    const mine = new Set<string>();
    for (const row of t.rows) {
      const v = row[cols.date];
      const d = v == null ? null : parseDate(v);
      if (d && seen.has(d)) { dropped.add(d); continue; }
      if (d) mine.add(d);
      rows.push(row);
    }
    mine.forEach((d) => seen.add(d));
  }
  return { table: { headers: tables[0].headers, rows }, overlapDays: dropped.size };
}
