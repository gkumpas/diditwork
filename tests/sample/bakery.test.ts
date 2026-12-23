import { describe, expect, test } from 'vitest';
import { sampleBakery, samplePromo } from '../../src/sample/bakery';
import { weekday } from '../../src/data/parseDate';
import { analyzeChange } from '../../src/answer/analyze';

describe('sampleBakery', () => {
  const data = sampleBakery();

  test('spans two years, closed on Mondays and Dec 25, no gaps', () => {
    expect(data.first).toBe('2024-01-02'); // Jan 1 2024 is a Monday, so closed
    expect(data.last).toBe('2025-12-31');
    expect(data.days.some(r => weekday(r.date) === 1 || r.date.endsWith('-12-25'))).toBe(false);
    expect(data.closed.every(d => weekday(d) === 1 || d.endsWith('-12-25'))).toBe(true);
    expect(data.nonPositive).toEqual([]);
    expect(data.gaps).toEqual([]);
    expect(data.days.every(r => Number.isInteger(r.sales) && r.sales > 0)).toBe(true);
  });

  test('is deterministic', () => {
    expect(sampleBakery()).toEqual(data);
  });

  test('weekends sell more than weekdays', () => {
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const wk = data.days.filter(r => [0, 6].includes(weekday(r.date))).map(r => r.sales);
    const wd = data.days.filter(r => [2, 3, 4].includes(weekday(r.date))).map(r => r.sales);
    expect(mean(wk) / mean(wd)).toBeGreaterThan(1.15);
    expect(mean(wk) / mean(wd)).toBeLessThan(1.3);
  });

  test('the promo answer is ok, contains the true 6%, and is moderately sure', () => {
    const a = analyzeChange(data, samplePromo);
    expect(a.status).toBe('ok');
    const est = a.estimate!;
    expect(est.lo90Pct).toBeLessThan(6);
    expect(est.hi90Pct).toBeGreaterThan(6);
    expect(a.label).toBe('moderately');
    expect(a.breakdown!.rawPct).toBeGreaterThan(est.effectPct + 8);
    expect(a.breakdown!.bullets.length).toBeGreaterThan(0);
  });
});
