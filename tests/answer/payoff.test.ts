import { describe, expect, it } from 'vitest';
import { payoff } from '../../src/answer/payoff';
import type { DailyData } from '../../src/types';
import { addDays } from '../../src/data/parseDate';

// 8 weeks before 2025-03-03 (a Monday), $100 every day: $700 a week on all days, $100 on Mondays only.
const days = Array.from({ length: 56 }, (_, i) => ({ date: addDays('2025-01-06', i), sales: 100 }));
const data: DailyData = { days, closed: [], nonPositive: [], gaps: [], first: days[0].date, last: days[55].date };
const every = { start: '2025-03-03', weekdays: [true, true, true, true, true, true, true] };
const mondays = { start: '2025-03-03', weekdays: [false, true, false, false, false, false, false] };

describe('payoff', () => {
  it('turns the effect range into money left each week', () => {
    // +10% of $700 = $70 extra sales; $40 of each $100 left = $28; minus $10 cost = $18.
    const p = payoff(data, every, { lo90Pct: 5, effectPct: 10, hi90Pct: 15 }, 10, 40)!;
    expect(p.base).toBeCloseTo(700);
    expect(p.mid).toBeCloseTo(18);
    expect(p.lo).toBeCloseTo(4);
    expect(p.hi).toBeCloseTo(32);
    expect(p.verdict).toBe('pays');
  });

  it('uses only the days the change runs', () => {
    expect(payoff(data, mondays, { lo90Pct: 10, effectPct: 10, hi90Pct: 10 }, 0, 50)!.base).toBeCloseTo(100);
  });

  it('says it does not pay when even the high end loses money, and cannot tell in between', () => {
    expect(payoff(data, every, { lo90Pct: 5, effectPct: 10, hi90Pct: 15 }, 50, 40)!.verdict).toBe('doesNot');
    expect(payoff(data, every, { lo90Pct: -5, effectPct: 3, hi90Pct: 11 }, 10, 40)!.verdict).toBe('cantTell');
  });

  it('gives nothing when there were no sales before the change', () => {
    expect(payoff(data, { ...every, start: data.first }, { lo90Pct: 1, effectPct: 2, hi90Pct: 3 }, 0, 50)).toBeNull();
  });
});
