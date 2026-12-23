import { describe, expect, it } from 'vitest';
import { planTest, type PlanRow } from '../../src/answer/plan';
import { sampleBakery } from '../../src/sample/bakery';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, parseXlsx } from '../../src/data/parseFile';
import { guessColumns } from '../../src/data/guessColumns';
import { toDaily } from '../../src/data/toDaily';
import { PRACTICE } from '../../src/ui/practice';

const rank = (w: PlanRow['weeks']) => w ?? 99;

describe('planTest', () => {
  const data = sampleBakery();
  const plan = planTest(data);

  it('gives a row for each pattern and size', () => {
    if ('tooShort' in plan) throw new Error('bakery should be long enough');
    expect(plan.rows).toHaveLength(6);
    expect(plan.nWindows).toBe(12);
  });

  it('needs no longer to catch a bigger boost', () => {
    if ('tooShort' in plan) throw new Error('bakery should be long enough');
    for (const pattern of ['every', 'alternate'] as const) {
      const r = plan.rows.filter((x) => x.pattern === pattern);
      expect(rank(r[2].weeks)).toBeLessThanOrEqual(rank(r[1].weeks));
      expect(rank(r[1].weeks)).toBeLessThanOrEqual(rank(r[0].weeks));
    }
    // A +15% boost every day on the bakery's sales is easy to see within 12 weeks.
    expect(plan.rows.find((x) => x.pattern === 'every' && x.sizePct === 15)!.weeks).not.toBeNull();
  });

  it('says the file is too short when there is not enough history', () => {
    const short = { ...data, days: data.days.slice(-60), first: data.days[data.days.length - 60].date, gaps: [], closed: [] };
    expect(planTest(short)).toEqual({ tooShort: true });
  });

  it('catches a big boost within 4 weeks on the taquería, whose first December is the only one before its last year', () => {
    const p = PRACTICE.find((x) => x.id === 'taqueria')!;
    const buf = readFileSync(join(__dirname, '..', '..', 'src', 'practice', 'files', p.file));
    const table = p.file.endsWith('.xlsx')
      ? parseXlsx(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer)
      : parseCsv(buf.toString('utf8'));
    const t = planTest(toDaily(table, guessColumns(table)!));
    if ('tooShort' in t) throw new Error('taquería should be long enough');
    expect(t.rows.find((x) => x.pattern === 'every' && x.sizePct === 15)!.weeks).toBe(4);
  });
});
