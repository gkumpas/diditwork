import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import en from '../../src/i18n/en.json';
import es from '../../src/i18n/es.json';
import reviewed from '../../docs/spanish-reviewed.json';
import { t, setLang, getLang, detectLang, fmtPct, fmtPctAbs, fmtPoints, fmtDateList, fmtMoney, fmtDate } from '../../src/i18n/i18n';
import { LABELS, HEADLINE_KEYS } from '../../src/answer/verdict';
import { REFUSAL_REASONS, WARNING_KEYS } from '../../src/stats/checks';
import { PIECE_KEYS } from '../../src/stats/decompose';
import { SUGGESTIONS } from '../../src/answer/analyze';
import { HOLIDAY_KEYS } from '../../src/data/calendar';

// jsdom cannot load under Vitest on this machine (Node 25), so the browser globals are stubbed.
function stubBrowser(language = 'en-US', stored?: string, throws = false) {
  const store = new Map<string, string>(stored ? [['diw.lang', stored]] : []);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => {
      if (throws) throw new Error('blocked');
      return store.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (throws) throw new Error('blocked');
      store.set(k, v);
    },
  });
  vi.stubGlobal('navigator', { language });
  const doc = { documentElement: { lang: '' } };
  vi.stubGlobal('document', doc);
  return doc;
}
afterEach(() => vi.unstubAllGlobals());

const enMap = en as Record<string, string>;
const esMap = es as Record<string, string>;
const copyKeys = (m: Record<string, string>) => Object.keys(m).filter((k) => !k.startsWith('_')).sort();
const params = (v: string) => [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

describe('copy files', () => {
  it('have identical key sets', () => {
    expect(copyKeys(esMap)).toEqual(copyKeys(enMap));
  });
  it('have no empty values', () => {
    for (const m of [enMap, esMap]) {
      for (const k of copyKeys(m)) expect(typeof m[k] === 'string' && m[k].trim().length > 0, k).toBe(true);
    }
  });
  it('keep every English {param} in the Spanish value', () => {
    for (const k of copyKeys(enMap)) {
      for (const p of params(enMap[k])) expect(params(esMap[k]), `${k} {${p}}`).toContain(p);
    }
  });
  it('contain no em dash', () => {
    for (const m of [enMap, esMap]) for (const v of Object.values(m)) expect(v.includes('\u2014')).toBe(false);
  });
  it('record the Spanish review', () => {
    expect(esMap._status).toBe('reviewed by a fluent speaker, 2026-12-23');
  });
  it('still have every key the fluent speaker reviewed', () => {
    // The review sheet marks lines new or changed against this snapshot; a renamed key would hide a review.
    const missing = Object.keys(reviewed).filter((k) => !(k in esMap));
    expect(missing).toEqual([]);
  });

  it('cover every key the code can produce', () => {
    const need = [
      ...HEADLINE_KEYS.map((k) => `headline.${k}`),
      ...HEADLINE_KEYS.map((k) => `meaning.${k}`),
      ...LABELS.map((k) => `label.${k}`),
      ...REFUSAL_REASONS.map((k) => `refusal.${k}`),
      ...WARNING_KEYS.map((k) => `warning.${k}`),
      ...PIECE_KEYS.map((k) => `piece.${k}`),
      ...SUGGESTIONS.map((k) => `suggestion.${k}`),
      ...HOLIDAY_KEYS.map((k) => `holiday.${k}`),
      'sample.promoLabel', 'sample.name', 'chance.line', 'chance.none', 'chance.tooShort',
      'error.analysisFailed', 'math.seKind.classical', 'math.seKind.hac', 'math.range90',
      'chance.weekly', 'math.weeks', 'data.moreDates', 'answer.other',
    ];
    for (const k of need) {
      expect(enMap[k], `en ${k}`).toBeTruthy();
      expect(esMap[k], `es ${k}`).toBeTruthy();
    }
  });
});

describe('t()', () => {
  beforeEach(() => {
    stubBrowser();
    setLang('en');
  });
  it('interpolates params in both languages', () => {
    expect(t('headline.yesUp', { pct: '+6%' })).toBe('Yes. About +6%.');
    setLang('es');
    expect(t('headline.yesUp', { pct: '+6 %' })).toContain('+6 %');
  });
  it('returns the key when missing', () => {
    expect(t('no.such.key')).toBe('no.such.key');
  });
  it('sets the document language and remembers it', () => {
    const doc = stubBrowser();
    setLang('es');
    expect(getLang()).toBe('es');
    expect(doc.documentElement.lang).toBe('es');
    expect(detectLang()).toBe('es');
  });
});

describe('detectLang', () => {
  it('prefers the stored language', () => {
    stubBrowser('en-US', 'es');
    expect(detectLang()).toBe('es');
  });
  it('falls back to the browser language, then English', () => {
    stubBrowser('es-MX');
    expect(detectLang()).toBe('es');
    stubBrowser('fr-FR');
    expect(detectLang()).toBe('en');
  });
  it('survives storage that throws', () => {
    stubBrowser('es-US', undefined, true);
    expect(detectLang()).toBe('es');
    expect(() => setLang('en')).not.toThrow();
  });
});

describe('formatting', () => {
  beforeEach(() => stubBrowser());
  it('fmtPct is signed, whole, with a real minus', () => {
    setLang('en');
    expect(fmtPct(-9)).toBe('\u22129%');
    expect(fmtPct(5.6)).toBe('+6%');
    expect(fmtPct(0)).toBe('0%');
    expect(fmtPct(-0.2)).toBe('0%');
    setLang('es');
    expect(fmtPct(-9)).toBe('\u22129\u00a0%');
    expect(fmtPct(6)).toBe('+6\u00a0%');
    expect(fmtPct(0)).toBe('0\u00a0%');
  });
  it('fmtPctAbs drops the sign, fmtPoints keeps it without a percent sign', () => {
    setLang('en');
    expect(fmtPctAbs(-12.4)).toBe('12%');
    expect(fmtPctAbs(7.6)).toBe('8%');
    expect(fmtPctAbs(-0.2)).toBe('0%');
    expect(fmtPoints(-5.4)).toBe('\u22125');
    expect(fmtPoints(4.6)).toBe('+5');
    setLang('es');
    expect(fmtPctAbs(-12)).toBe('12\u00a0%');
  });
  it('fmtDateList shows up to five dates, then how many more', () => {
    setLang('en');
    expect(fmtDateList(['2025-03-01', '2025-03-02'])).toBe('Mar 1, 2025; Mar 2, 2025');
    const seven = ['01', '02', '03', '04', '05', '06', '07'].map((d) => `2025-03-${d}`);
    expect(fmtDateList(seven)).toBe('Mar 1, 2025; Mar 2, 2025; Mar 3, 2025; Mar 4, 2025; Mar 5, 2025; and 2 more');
    setLang('es');
    expect(fmtDateList(seven).endsWith('y 2 más')).toBe(true);
  });
  it('fmtMoney and fmtDate follow the language', () => {
    setLang('en');
    expect(fmtMoney(1234.5)).toBe('$1,235');
    expect(fmtDate('2025-03-08')).toBe('Mar 8, 2025');
    setLang('es');
    expect(fmtMoney(1234.5)).toContain('1,235');
    expect(fmtDate('2025-03-08')).toMatch(/2025/);
    setLang('en');
  });
});

describe('UI text scan', () => {
  it('finds no literal JSX text in src/ui', () => {
    const root = join(__dirname, '../../src/ui');
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith('.tsx')) files.push(p);
      }
    };
    if (existsSync(root)) walk(root);
    const bad = files.filter((f) => />\s*[A-Za-z\u00c1\u00c9\u00cd\u00d3\u00da\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1\u00d1]{2,}/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
