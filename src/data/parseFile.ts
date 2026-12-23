import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { guessColumns } from './guessColumns';
import { parseDate } from './parseDate';

export interface RawTable { headers: string[]; rows: (string | number | null)[][] }

type Cell = string | number | null;

const asHeaders = (row: Cell[] | undefined) => (row ?? []).map(h => (h == null ? '' : String(h).trim()));

/**
 * Row index of the column headers. Reports often put a title, a date range or a store name above them,
 * so look through the first 15 rows for one that names a date and a sales column with mostly dates
 * below it. 0 when none does (the first row is used, as before).
 */
export function findHeaderRow(matrix: Cell[][]): number {
  for (let i = 0; i < Math.min(15, matrix.length - 1); i++) {
    const headers = asHeaders(matrix[i]);
    const rows = matrix.slice(i + 1);
    const cols = guessColumns({ headers, rows });
    if (!cols) continue;
    const sample = rows.map(r => r[cols.date]).filter(v => v != null).slice(0, 20);
    if (sample.length && sample.filter(v => parseDate(v as string | number) !== null).length * 2 >= sample.length) return i;
  }
  return 0;
}

function fromMatrix(matrix: Cell[][]): RawTable {
  const at = findHeaderRow(matrix);
  return { headers: asHeaders(matrix[at]), rows: matrix.slice(at + 1) };
}

export function parseCsv(text: string): RawTable {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const res = Papa.parse<string[]>(clean, { skipEmptyLines: 'greedy' });
  const matrix: Cell[][] = res.data.map(r => r.map(c => (c === '' ? null : c)));
  return fromMatrix(matrix);
}

export function parseXlsx(buf: ArrayBuffer): RawTable {
  const wb = XLSX.read(buf, { type: 'array', cellDates: false });
  const name = wb.SheetNames[0];
  if (!name) return { headers: [], rows: [] };
  const raw = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, raw: true, defval: null, blankrows: false });
  const matrix: Cell[][] = raw.map(r =>
    r.map(c => (c == null || c === '' ? null : typeof c === 'number' ? c : String(c))),
  );
  return fromMatrix(matrix);
}
