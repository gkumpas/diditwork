import type { ChangeSpec } from '../types';
import type { HeadlineKey } from '../answer/verdict';
import { samplePromo } from '../sample/bakery';

/**
 * The practice files the Guide offers, built by tools/make_practice.mjs into src/practice/files/.
 * `change` is exactly what the Guide tells people to enter; tests/practice/practice.test.ts
 * runs each file with it and checks the promised headline and that the 90% range holds
 * the true effect hidden in the file. Copy lives under guide.practice.<id>.* in the i18n files.
 */
export interface PracticeFile {
  id: 'taqueria' | 'flowers' | 'panaderia' | 'foodtruck';
  file: string;
  kind: 'csv' | 'xlsx';
  change: Omit<ChangeSpec, 'label'>;
  trueEffectPct: number;
  expectHeadline: HeadlineKey;
  expectColumns: { date: string; sales: string };
}

const ALL = [true, true, true, true, true, true, true];

export const PRACTICE: readonly PracticeFile[] = [
  {
    id: 'taqueria',
    file: 'taqueria-happy-hour.csv',
    kind: 'csv',
    change: {
      start: '2025-06-03',
      end: null,
      weekdays: [false, false, true, true, true, false, false],
      changesOpenDays: false,
      otherEvents: [],
    },
    trueEffectPct: 12,
    expectHeadline: 'yesUp',
    expectColumns: { date: 'Day', sales: 'Total sales' },
  },
  {
    id: 'flowers',
    file: 'flower-shop-items.csv',
    kind: 'csv',
    change: { start: '2025-04-01', end: null, weekdays: ALL, changesOpenDays: false, otherEvents: [] },
    trueEffectPct: 0,
    expectHeadline: 'littleOrNone',
    expectColumns: { date: 'Date', sales: 'Net Sales' },
  },
  {
    id: 'panaderia',
    file: 'panaderia-ventas.xlsx',
    kind: 'xlsx',
    change: {
      start: '2025-09-08',
      end: '2025-10-19',
      weekdays: ALL,
      changesOpenDays: false,
      otherEvents: [{ label: 'guide.practice.panaderia.event', start: '2025-09-12', end: '2025-09-14' }],
    },
    trueEffectPct: -18,
    expectHeadline: 'noDown',
    expectColumns: { date: 'Fecha', sales: 'Ventas' },
  },
  {
    id: 'foodtruck',
    file: 'food-truck-new-menu.csv',
    kind: 'csv',
    change: { start: '2025-09-15', end: null, weekdays: ALL, changesOpenDays: false, otherEvents: [] },
    trueEffectPct: 5,
    expectHeadline: 'cantTell',
    expectColumns: { date: 'Date', sales: 'Sales' },
  },
];

/**
 * A made-up shop someone can open in one click: the sample bakery or a practice file.
 * The change is prefilled with exactly these values, and the answer card reveals the
 * true effect hidden in the data. Labels are copy keys, shown through changeName().
 */
export interface Demo {
  id: 'bakery' | PracticeFile['id'];
  change: ChangeSpec;
  trueEffectPct: number;
}

/** Copy key for a demo's shop name and its one-line description. */
export const demoKey = (id: Demo['id'], k: 'name' | 'short') => (id === 'bakery' ? `sample.${k}` : `guide.practice.${id}.${k}`);

/** The sample bakery's true promo effect (src/sample/bakery.ts: +6% on Fri to Sun). */
const BAKERY_TRUE_PCT = 6;

export function demoFor(id: Demo['id']): Demo {
  if (id === 'bakery') return { id, change: samplePromo, trueEffectPct: BAKERY_TRUE_PCT };
  const p = PRACTICE.find((x) => x.id === id)!;
  return { id, change: { label: `guide.practice.${id}.what`, ...p.change }, trueEffectPct: p.trueEffectPct };
}

/** Labels that are copy keys (demo changes and events) rather than the owner's own words. */
export const isCopyKey = (label: string) => label.startsWith('sample.') || label.startsWith('guide.practice.');
