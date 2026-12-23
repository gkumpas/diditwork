import { describe, expect, it } from 'vitest';
import { combineTables } from '../../src/data/combine';
import type { RawTable } from '../../src/data/parseFile';
import { toDaily } from '../../src/data/toDaily';

const cols = { date: 0, sales: 1 };
const a: RawTable = { headers: ['Date', 'Net Sales'], rows: [['2025-01-01', 10], ['2025-01-02', 20], ['2025-01-03', 30], ['2025-01-04', 40]] };
const b: RawTable = { headers: ['Date', 'Net Sales'], rows: [['2025-01-02', 99], ['2025-01-03', 99], ['2025-01-04', 99], ['2025-01-05', 50]] };

describe('combineTables', () => {
  it('drops later rows for dates an earlier file already has', () => {
    const out = combineTables([a, b], cols);
    if ('error' in out) throw new Error('unexpected error');
    expect(out.overlapDays).toBe(3);
    const daily = toDaily(out.table, cols);
    expect(daily.days.map((d) => d.sales)).toEqual([10, 20, 30, 40, 50]);
  });

  it('refuses files with different columns', () => {
    const c: RawTable = { headers: ['Day', 'Total'], rows: [['2025-01-06', 1]] };
    expect(combineTables([a, c], cols)).toEqual({ error: 'data.mixedFiles' });
  });

  it('leaves one file as it is', () => {
    const out = combineTables([a], cols);
    expect(out).toEqual({ table: a, overlapDays: 0 });
  });
});
