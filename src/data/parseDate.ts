import type { ISODate } from '../types';

const DAY_MS = 86400000;
const MONTH_NAMES: string[][] = [
  ['january', 'enero'], ['february', 'febrero'], ['march', 'marzo'], ['april', 'abril'],
  ['may', 'mayo'], ['june', 'junio'], ['july', 'julio'], ['august', 'agosto'],
  ['september', 'septiembre', 'setiembre'], ['october', 'octubre'], ['november', 'noviembre'],
  ['december', 'diciembre'],
];

/** Month number for an English or Spanish name or abbreviation (3+ letters, prefix of a full name). */
function monthNumber(token: string): number | null {
  const t = token.toLowerCase();
  if (t.length < 3) return null;
  const i = MONTH_NAMES.findIndex((names) => names.some((n) => n.startsWith(t)));
  return i < 0 ? null : i + 1;
}

function pad(n: number, w = 2): string { return String(n).padStart(w, '0'); }

function toMs(d: ISODate): number {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
}

function fromMs(ms: number): ISODate {
  const dt = new Date(ms);
  return `${pad(dt.getUTCFullYear(), 4)}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function addDays(d: ISODate, n: number): ISODate { return fromMs(toMs(d) + n * DAY_MS); }
export function daysBetween(a: ISODate, b: ISODate): number { return Math.round((toMs(b) - toMs(a)) / DAY_MS); }
export function weekday(d: ISODate): number { return new Date(toMs(d)).getUTCDay(); }

/** Build an ISO date only if y/m/d form a real calendar date. */
function make(y: number, m: number, d: number): ISODate | null {
  if (!Number.isInteger(y) || y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

function year(s: string): number {
  const n = Number(s);
  return s.length <= 2 ? 2000 + n : n;
}

export function parseDate(raw: string | number): ISODate | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 20000 || raw > 80000) return null;
    return fromMs(Date.UTC(1970, 0, 1) + (Math.floor(raw) - 25569) * DAY_MS);
  }
  const s = String(raw).trim();
  if (!s) return null;
  let m: RegExpMatchArray | null;
  // ISO, optionally with time
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/))) return make(+m[1], +m[2], +m[3]);
  // US numeric M/D/Y (also with time suffix)
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:[T\s].*)?$/))) return make(year(m[3]), +m[1], +m[2]);
  // Month D, YYYY (a time may follow: "Dec 23, 2026 2:15 PM")
  if ((m = s.match(/^([A-Za-z\u00C0-\u017F]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4}|\d{2})(?:\s.*)?$/))) {
    const mo = monthNumber(m[1]);
    if (mo) return make(year(m[3]), mo, +m[2]);
  }
  // D Month YYYY
  else if ((m = s.match(/^(\d{1,2})\s+(?:de\s+)?([A-Za-z\u00C0-\u017F]+)\.?,?\s+(?:de\s+)?(\d{4}|\d{2})(?:\s.*)?$/))) {
    const mo = monthNumber(m[2]);
    if (mo) return make(year(m[3]), mo, +m[1]);
  }
  // D-Mon-YYYY ("23-Dec-2026 02:15 PM PST")
  else if ((m = s.match(/^(\d{1,2})[-/]([A-Za-z\u00C0-\u017F]+)\.?[-/](\d{4}|\d{2})(?:[\sT].*)?$/))) {
    const mo = monthNumber(m[2]);
    if (mo) return make(year(m[3]), mo, +m[1]);
  }
  // numeric string that is an Excel serial
  else if (/^\d{5}(\.\d+)?$/.test(s)) return parseDate(Number(s));
  // A weekday name in front ("Tue, Dec 23, 2026", "martes, 23 de diciembre de 2026"). Tried last,
  // so "Mar 8, 2025" stays March even though "mar" is also short for martes.
  if ((m = s.match(WEEKDAY_PREFIX))) return parseDate(m[1]);
  return null;
}

const WEEKDAY_PREFIX = new RegExp(
  '^(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|' +
    'lun|mar|mi[eé]|jue|vie|s[aá]b|dom|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\\.?,?\\s+(.+)$',
  'i',
);
