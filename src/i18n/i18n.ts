import { useEffect, useState } from 'preact/hooks';
import type { ISODate } from '../types';
import en from './en.json';
import es from './es.json';

export type Lang = 'en' | 'es';
const STORAGE_KEY = 'diw.lang';
const COPY: Record<Lang, Record<string, string>> = { en, es };
const LOCALE: Record<Lang, string> = { en: 'en-US', es: 'es-US' };
const MINUS = '\u2212';
const NBSP = '\u00a0';

/** Stored choice (diw.lang), else a browser language starting with "es", else English. */
export function detectLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'es') return stored;
  } catch {
    // private mode can throw; fall through to the browser language
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language : '';
  return nav.toLowerCase().startsWith('es') ? 'es' : 'en';
}

let current: Lang | null = null; // read lazily so importing this module never touches storage
const listeners = new Set<() => void>();

export const getLang = (): Lang => (current ??= detectLang());

export function setLang(l: Lang): void {
  current = l;
  try {
    localStorage.setItem(STORAGE_KEY, l);
  } catch {
    // not being able to remember the choice is fine
  }
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  listeners.forEach((fn) => fn());
}

/** The copy for key in the current language, with {name} placeholders filled in. A missing key returns the key. */
export function t(key: string, params?: Record<string, string | number>): string {
  const raw = COPY[getLang()][key];
  if (raw === undefined) return key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/** Returns t, and re-renders the calling component when the language changes. */
export function useT(): typeof t {
  const [, bump] = useState(0);
  useEffect(() => {
    const fn = () => bump((n) => n + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return t;
}

/** Signed whole percent with a real minus sign: "+6%" / "\u22129%" in English, "+6 %" / "\u22129 %" in Spanish. */
export function fmtPct(x: number): string {
  const r = Math.round(x);
  const sign = r > 0 ? '+' : r < 0 ? MINUS : '';
  return `${sign}${Math.abs(r)}${getLang() === 'es' ? NBSP : ''}%`;
}

/** Unsigned whole percent, for copy that already says the direction ("lowered sales by about 12%"). */
export function fmtPctAbs(x: number): string {
  return `${Math.abs(Math.round(x))}${getLang() === 'es' ? NBSP : ''}%`;
}

/** Signed whole number of percentage points with a real minus sign: "+4" / "\u22125". */
export function fmtPoints(x: number): string {
  const r = Math.round(x);
  return `${r > 0 ? '+' : r < 0 ? MINUS : ''}${Math.abs(r)}`;
}

/** Up to max dates, separated by semicolons, then "and N more" when there are more. */
export function fmtDateList(dates: ISODate[], max = 5): string {
  const shown = dates.slice(0, max).map(fmtDate);
  const more = dates.length - shown.length;
  if (more > 0) shown.push(t('data.moreDates', { n: more }));
  return shown.join('; ');
}

export function fmtMoney(x: number): string {
  return new Intl.NumberFormat(LOCALE[getLang()], { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(x);
}

export function fmtDate(d: ISODate): string {
  const [y, m, day] = d.split('-').map(Number);
  return new Intl.DateTimeFormat(LOCALE[getLang()], { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, day)),
  );
}

/** Month name for a 1-based month; with a year, "Mar 2025". */
export function fmtMonth(month: number, year?: number): string {
  return new Intl.DateTimeFormat(LOCALE[getLang()], {
    month: year === undefined ? 'long' : 'short',
    year: year === undefined ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year ?? 2001, month - 1, 1)));
}
