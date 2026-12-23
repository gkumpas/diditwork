import type { RawTable } from './parseFile';
import { parseDate } from './parseDate';

// "opened" is Toast's order time, "created" Shopify's, "datetime" Epos Now's.
const DATE_WORDS = ['date', 'day', 'fecha', 'dia', 'opened', 'created', 'datetime'];
// Most preferred first; net beats gross. "nett" is Epos Now's spelling. "amount" (before tax and tip in
// order exports) ranks above "total", which in those files includes tax and tip.
const SALES_WORDS = ['net sales', 'net', 'nett', 'total sales', 'sales', 'amount', 'total', 'ventas netas', 'ventas'];

function norm(h: string): string {
  return h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function score(header: string, words: string[]): number {
  const h = norm(header);
  const exact = words.indexOf(h);
  if (exact >= 0) return 1000 - exact; // exact match, earlier word wins
  const tokens = h.split(/[^a-z]+/).filter(Boolean);
  let best = 0;
  words.forEach((w, i) => {
    if (w.split(' ').every(p => tokens.includes(p))) best = Math.max(best, 100 - i);
  });
  return best; // 0 = no match
}

export function parseMoney(raw: string | number | null): number | null {
  if (raw == null) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  let s = raw.trim();
  if (!s) return null;
  let neg = false;
  if (s.startsWith('(') && s.endsWith(')')) { neg = true; s = s.slice(1, -1); }
  s = s.replace(/[$\s,]/g, '');
  if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
  if (s.startsWith('+')) s = s.slice(1);
  s = s.replace(/^\$/, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const v = parseFloat(s);
  return neg ? -v : v;
}

function share(t: RawTable, col: number, ok: (v: string | number | null) => boolean): number {
  const vals = t.rows.slice(0, 20).map(r => r[col] ?? null).filter(v => v !== null);
  if (!vals.length) return 0;
  return vals.filter(ok).length / vals.length;
}

function pick(t: RawTable, words: string[], ok: (v: string | number | null) => boolean, skip: number): number {
  let best = -1;
  let bestKey = -1;
  t.headers.forEach((h, i) => {
    if (i === skip) return;
    const s = score(h, words);
    if (s === 0) return;
    const key = s + share(t, i, ok) * 0.5; // parse share only breaks ties
    if (key > bestKey) { bestKey = key; best = i; }
  });
  return best;
}

export function guessColumns(t: RawTable): { date: number; sales: number } | null {
  const date = pick(t, DATE_WORDS, v => v !== null && parseDate(v) !== null, -1);
  if (date < 0) return null;
  const sales = pick(t, SALES_WORDS, v => parseMoney(v) !== null, date);
  if (sales < 0) return null;
  return { date, sales };
}

/** Index of a "Voided" / "Void" column (order exports mark cancelled orders there), or -1. */
export function voidColumn(headers: string[]): number {
  return headers.findIndex((h) => ['voided', 'void'].includes(norm(h)));
}

/** True for a value that marks a row as voided. */
export function isVoided(v: string | number | null | undefined): boolean {
  return v != null && /^(true|yes|y|1)$/i.test(String(v).trim());
}

/** True when the days run across the header row (a summary laid out sideways), not down the rows. */
export function daysAcross(t: RawTable): boolean {
  return t.headers.filter((h) => h && parseDate(h) !== null).length >= 7;
}
