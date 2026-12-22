import type { ISODate } from '../types';

const DAY_MS = 86400000;
const MONTHS: Record<string, number> = {
  jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7,
  aug: 8, ago: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12, dic: 12,
};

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
  // Month D, YYYY
  if ((m = s.match(/^([A-Za-z\u00C0-\u017F]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4}|\d{2})$/))) {
    const mo = MONTHS[m[1].toLowerCase()];
    return mo ? make(year(m[3]), mo, +m[2]) : null;
  }
  // D Month YYYY
  if ((m = s.match(/^(\d{1,2})\s+(?:de\s+)?([A-Za-z\u00C0-\u017F]+)\.?,?\s+(?:de\s+)?(\d{4}|\d{2})$/))) {
    const mo = MONTHS[m[2].toLowerCase()];
    return mo ? make(year(m[3]), mo, +m[1]) : null;
  }
  // numeric string that is an Excel serial
  if (/^\d{5}(\.\d+)?$/.test(s)) return parseDate(Number(s));
  return null;
}
