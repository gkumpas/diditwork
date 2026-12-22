// Run once: node tests/fixtures/make_xlsx.mjs  (writes handmade_es.xlsx)
import * as XLSX from 'xlsx';
import { writeFileSync } from 'node:fs';

const rows = [
  ['Fecha', 'Ventas'],
  [45724, 120.5], // 2025-03-08
  [45724, 30], // same day, second sale
  [45725, 200], // 2025-03-09
  [45727, 80.25], // 2025-03-11
];
const ws = XLSX.utils.aoa_to_sheet(rows);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Hoja1');
const out = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
writeFileSync(new URL('./handmade_es.xlsx', import.meta.url), out);
