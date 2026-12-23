import { describe, expect, it } from 'vitest';
import { planTest, type PlanRow } from '../../src/answer/plan';
import { sampleBakery } from '../../src/sample/bakery';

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
});
