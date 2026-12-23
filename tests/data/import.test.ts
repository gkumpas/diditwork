import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseCsv, parseXlsx } from '../../src/data/parseFile';
import { guessColumns, parseMoney } from '../../src/data/guessColumns';
import { toDaily } from '../../src/data/toDaily';

const fx = (n: string) => new URL(`../fixtures/${n}`, import.meta.url);

describe('import', () => {
  test('sales header preference: net sales, then total sales, then sales, then total, then the Spanish words', () => {
    const table = (headers: string[]) => ({ headers, rows: [headers.map((_, i) => (i === 0 ? '2025-03-01' : '10'))] });
    expect(guessColumns(table(['Fecha', 'Ventas', 'Total']))!.sales).toBe(2);
    expect(guessColumns(table(['Date', 'Total', 'Sales']))!.sales).toBe(2);
    expect(guessColumns(table(['Date', 'Total', 'Net sales']))!.sales).toBe(2);
    expect(guessColumns(table(['Fecha', 'Ventas', 'Ventas netas']))!.sales).toBe(2);
  });
  test('money', () => {
    expect(parseMoney('$1,234.50')).toBe(1234.5);
    expect(parseMoney('(12.00)')).toBe(-12);
    expect(parseMoney('-$3')).toBe(-3);
    expect(parseMoney('abc')).toBeNull();
  });

  test('guess english and spanish headers', () => {
    expect(guessColumns({ headers: ['Date', 'Time', 'Gross Sales', 'Net Sales'], rows: [] })).toEqual({ date: 0, sales: 3 });
    expect(guessColumns({ headers: ['Fecha', 'Ventas'], rows: [] })).toEqual({ date: 0, sales: 1 });
  });

  test('transaction rows sum by day; refunds net; Total row ignored; BOM ok', () => {
    const d = toDaily(parseCsv('\uFEFFDate,Net Sales\n2025-03-01 09:00:00,$10.00\n2025-03-01 10:00:00,(4.00)\n2025-03-03,5\nTotal,11'), { date: 0, sales: 1 });
    expect(d.days).toEqual([{ date: '2025-03-01', sales: 6 }, { date: '2025-03-03', sales: 5 }]);
    expect(d.closed).toEqual(['2025-03-02']);
    expect(d.first).toBe('2025-03-01');
    expect(d.last).toBe('2025-03-03');
  });

  test('non-positive days listed and dropped', () => {
    const d = toDaily(parseCsv('Date,Sales\n2025-03-01,5\n2025-03-02,-2\n2025-03-03,0\n2025-03-04,1'), { date: 0, sales: 1 });
    expect(d.nonPositive).toEqual(['2025-03-02']);
    expect(d.closed).toEqual(['2025-03-03']);
    expect(d.days.map(x => x.date)).toEqual(['2025-03-01', '2025-03-04']);
  });

  test('a 20-day hole is a gap', () => {
    const lines = ['Date,Sales'];
    for (let i = 1; i <= 10; i++) lines.push(`2025-01-${String(i).padStart(2, '0')},10`);
    lines.push('2025-01-31,10');
    for (let i = 1; i <= 10; i++) lines.push(`2025-02-${String(i).padStart(2, '0')},10`);
    const d = toDaily(parseCsv(lines.join('\n')), { date: 0, sales: 1 });
    expect(d.gaps).toEqual([{ start: '2025-01-11', end: '2025-01-30' }]);
    expect(d.closed).toHaveLength(20);
  });

  test('a 13-day hole is not a gap', () => {
    const d = toDaily(parseCsv('Date,Sales\n2025-01-01,1\n2025-01-15,1'), { date: 0, sales: 1 });
    expect(d.closed).toHaveLength(13);
    expect(d.gaps).toEqual([]);
  });

  test('200k transaction rows import in under 3 s', () => {
    const lines = ['Date,Time,Net Sales'];
    for (let i = 0; i < 200000; i++) {
      const day = new Date(Date.UTC(2022, 0, 1) + (i % 1095) * 86400000).toISOString().slice(0, 10);
      lines.push(`${day},12:00:00,$${(i % 50) + 1}.25`);
    }
    const text = lines.join('\n');
    const t0 = performance.now();
    const d = toDaily(parseCsv(text), { date: 0, sales: 2 });
    const ms = performance.now() - t0;
    expect(d.days).toHaveLength(1095);
    expect(ms).toBeLessThan(3000);
  });

  test('Square item export', () => {
    const t = parseCsv(readFileSync(fx('square_items.csv'), 'utf8'));
    const cols = guessColumns(t)!;
    expect(cols).toEqual({ date: 0, sales: 7 });
    const d = toDaily(t, cols);
    expect(d.first).toBe('2025-03-08');
    expect(d.last).toBe('2025-03-09');
    expect(d.days).toEqual([{ date: '2025-03-08', sales: 10.5 }, { date: '2025-03-09', sales: 1230 }]);
  });

  test('Shopify daily summary', () => {
    const t = parseCsv(readFileSync(fx('shopify_daily.csv'), 'utf8'));
    const cols = guessColumns(t)!;
    expect(cols).toEqual({ date: 0, sales: 5 });
    const d = toDaily(t, cols);
    expect(d.first).toBe('2025-03-01');
    expect(d.last).toBe('2025-03-04');
    expect(d.days.find(x => x.date === '2025-03-02')?.sales).toBe(50);
    expect(d.closed).toEqual(['2025-03-03']);
  });

  test('hand-made Spanish xlsx with Excel serial dates', () => {
    const b = readFileSync(fx('handmade_es.xlsx'));
    const t = parseXlsx(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    expect(t.headers).toEqual(['Fecha', 'Ventas']);
    const cols = guessColumns(t)!;
    expect(cols).toEqual({ date: 0, sales: 1 });
    const d = toDaily(t, cols);
    expect(d.first).toBe('2025-03-08');
    expect(d.last).toBe('2025-03-11');
    expect(d.days[0]).toEqual({ date: '2025-03-08', sales: 150.5 });
    expect(d.closed).toEqual(['2025-03-10']);
  });
});
