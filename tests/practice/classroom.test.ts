import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ChangeSpec } from '../../src/types';
import { parseCsv, parseXlsx } from '../../src/data/parseFile';
import { guessColumns } from '../../src/data/guessColumns';
import { toDaily } from '../../src/data/toDaily';
import { analyzeChange } from '../../src/answer/analyze';
import { planTest } from '../../src/answer/plan';
import { PRACTICE } from '../../src/ui/practice';

// The classroom worksheet and answer key (docs/classroom) print what the tool shows for each
// practice shop. These numbers live in docs/classroom/numbers.json. If the analysis changes and
// the tool starts showing something else, this test fails: rerun the analysis, update the JSON,
// and rebuild the Word and PDF files with tools/classroom_docs.mjs.
const root = join(__dirname, '..', '..');
const dir = join(root, 'src', 'practice', 'files');

interface Shop {
  raw: number;
  est: [number, number, number];
  label: string;
  headline: string;
  truth: number;
  plan: { rows: { pattern: string; sizePct: number; weeks: number | null }[] };
}
const N = JSON.parse(readFileSync(join(root, 'docs', 'classroom', 'numbers.json'), 'utf8')) as Record<string, Shop>;

function load(file: string) {
  const buf = readFileSync(join(dir, file));
  const table = file.endsWith('.xlsx')
    ? parseXlsx(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer)
    : parseCsv(buf.toString('utf8'));
  return toDaily(table, guessColumns(table)!);
}

describe.each(PRACTICE)('classroom key for $id', (p) => {
  const want = N[p.id];
  const data = load(p.file);

  it('is in the numbers file', () => {
    expect(want).toBeDefined();
  });

  it('matches what the tool shows: plain change, estimate, range, label and headline', () => {
    const change: ChangeSpec = { label: p.id, ...p.change };
    const a = analyzeChange(data, change);
    expect(a.status).toBe('ok');
    // Within 0.05 points, so the rounded percent the documents print cannot move.
    expect(a.breakdown!.rawPct!).toBeCloseTo(want.raw, 1);
    expect(a.estimate!.effectPct).toBeCloseTo(want.est[0], 1);
    expect(a.estimate!.lo90Pct).toBeCloseTo(want.est[1], 1);
    expect(a.estimate!.hi90Pct).toBeCloseTo(want.est[2], 1);
    expect(a.label).toBe(want.label);
    expect(a.headline!.key).toBe(want.headline);
  });

  it('prints the true effect the tool reveals, and it falls inside the range', () => {
    expect(want.truth).toBe(p.trueEffectPct);
    expect(want.est[1]).toBeLessThanOrEqual(want.truth);
    expect(want.est[2]).toBeGreaterThanOrEqual(want.truth);
  });
});

describe('classroom key: planning a test at the taquería', () => {
  it('gives the weeks the worksheet asks about', () => {
    const tq = PRACTICE.find((p) => p.id === 'taqueria')!;
    const plan = planTest(load(tq.file));
    expect('rows' in plan).toBe(true);
    if ('rows' in plan) expect(plan.rows).toEqual(N.taqueria.plan.rows);
  });
});
