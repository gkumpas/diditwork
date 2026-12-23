import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, parseXlsx } from '../../src/data/parseFile';
import { guessColumns } from '../../src/data/guessColumns';
import { toDaily } from '../../src/data/toDaily';
import { analyzeChange } from '../../src/answer/analyze';
import { PRACTICE } from '../../src/ui/practice';
import { HERO } from '../../src/ui/heroNumbers';

// The first screen quotes the taquería's numbers; they must be the numbers the tool gives.
describe('first-screen example', () => {
  it('matches a real run of the taquería practice file', () => {
    const p = PRACTICE.find((x) => x.id === 'taqueria')!;
    const buf = readFileSync(join(__dirname, '..', '..', 'src', 'practice', 'files', p.file));
    const table = p.file.endsWith('.xlsx')
      ? parseXlsx(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer)
      : parseCsv(buf.toString('utf8'));
    const a = analyzeChange(toDaily(table, guessColumns(table)!), { label: p.id, ...p.change });
    expect(Math.round(a.breakdown!.rawPct!)).toBe(HERO.rawPct);
    expect(Math.round(a.estimate!.effectPct)).toBe(HERO.effectPct);
    expect(Math.round(a.estimate!.lo90Pct)).toBe(HERO.loPct);
    expect(Math.round(a.estimate!.hi90Pct)).toBe(HERO.hiPct);
  });
});
