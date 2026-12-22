import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export interface RawTable { headers: string[]; rows: (string | number | null)[][] }

type Cell = string | number | null;

function fromMatrix(matrix: Cell[][]): RawTable {
  const [head, ...rows] = matrix;
  const headers = (head ?? []).map(h => (h == null ? '' : String(h).trim()));
  return { headers, rows };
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
