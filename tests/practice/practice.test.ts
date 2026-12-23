import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ChangeSpec } from '../../src/types';
import { parseCsv, parseXlsx } from '../../src/data/parseFile';
import { guessColumns } from '../../src/data/guessColumns';
import { toDaily } from '../../src/data/toDaily';
import { analyzeChange } from '../../src/answer/analyze';
import { PRACTICE } from '../../src/ui/practice';

// Each practice file is run through the same import and analysis a shop owner's file gets,
// with exactly what the Guide tells people to enter, and must give the answer the Guide promises.
const dir = join(__dirname, '..', '..', 'src', 'practice', 'files');

function load(file: string) {
  const path = join(dir, file);
  const buf = readFileSync(path);
  const table = file.endsWith('.xlsx')
    ? parseXlsx(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer)
    : parseCsv(buf.toString('utf8'));
  const cols = guessColumns(table);
  return { table, cols };
}

describe.each(PRACTICE)('practice file $file', (p) => {
  const { table, cols } = load(p.file);

  it('picks the right date and sales columns on its own', () => {
    expect(cols).not.toBeNull();
    expect(table.headers[cols!.date]).toBe(p.expectColumns.date);
    expect(table.headers[cols!.sales]).toBe(p.expectColumns.sales);
  });

  it('gives the answer the Guide promises, and its range holds the true effect', () => {
    const data = toDaily(table, cols!);
    const change: ChangeSpec = { label: p.id, ...p.change };
    const a = analyzeChange(data, change);
    expect(a.status).toBe('ok');
    expect(a.headline?.key).toBe(p.expectHeadline);
    expect(a.estimate!.lo90Pct).toBeLessThanOrEqual(p.trueEffectPct);
    expect(a.estimate!.hi90Pct).toBeGreaterThanOrEqual(p.trueEffectPct);
  });
});
