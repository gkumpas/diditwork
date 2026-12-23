// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/preact';
import { HealthTab } from '../../src/ui/HealthTab';
import { App } from '../../src/ui/App';
import { sampleBakery } from '../../src/sample/bakery';
import { yoyGrowth } from '../../src/health/growth';
import { slowSeason } from '../../src/health/slowSeason';
import { recentWeeklyMedian } from '../../src/health/cashCushion';
import { t, setLang, fmtMoney, fmtMonth } from '../../src/i18n/i18n';
import type { DailyData } from '../../src/types';

const full = sampleBakery();

/** The bakery cut off after `last`, as an import of a shorter file would give. */
function upTo(last: string): DailyData {
  const days = full.days.filter((r) => r.date <= last);
  return { ...full, days, closed: full.closed.filter((d) => d <= last), gaps: [], last: days[days.length - 1].date };
}

beforeEach(() => setLang('en'));
afterEach(() => {
  cleanup();
  setLang('en');
  vi.restoreAllMocks();
});

const type = (label: string, value: string) => {
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
};

describe('health check with the sample bakery', () => {
  it('shows six weekday bars, Monday as closed, growth list and the slow-season sentence', () => {
    const { container } = render(<HealthTab data={full} />);
    expect(container.querySelectorAll('.week-bar').length).toBe(6);
    const chart = screen.getByRole('img', { name: new RegExp(t('health.weekClosed', { day: t('weekday.1') })) });
    expect(chart).toBeTruthy();
    expect(container.querySelector('.week-closed')?.textContent).toBe(t('health.closed'));

    const growth = yoyGrowth(full).slice(-12);
    expect(growth.length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.growth-list li').length).toBeGreaterThanOrEqual(growth.length);
    expect(screen.queryByText(t('health.growthNeedMore'))).toBeNull();

    const slow = slowSeason(full)!;
    expect(slow.months.length).toBeGreaterThan(0);
    const names = slow.months.map((m) => fmtMonth(m)).join(', ');
    expect(container.textContent).toContain(`Sales run slow in ${names}`);
    expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('cash, fixed costs and margin give a weeks sentence with a number', () => {
    // Small slow-season gross profit against fixed costs of $1,000 a week: a shortfall, so weeks.
    const slow = slowSeason(full)!;
    expect(slow.slowWeeklySales * 0.05).toBeLessThan(1000);
    render(<HealthTab data={full} />);
    type(t('health.cashOnHand'), '5000');
    type(t('health.fixedCosts'), '4333.33');
    type(t('health.grossMargin'), '5');
    expect(screen.getByText(/^Your cash covers about \d+ weeks of the slow season\.$/)).toBeTruthy();
  });

  it('shows the covered sentence when slow-season sales cover the fixed costs', () => {
    render(<HealthTab data={full} />);
    type(t('health.cashOnHand'), '5000');
    type(t('health.fixedCosts'), '$4,333.33');
    type(t('health.grossMargin'), '95%');
    expect(screen.getByText(t('health.cushionCovered'))).toBeTruthy();
  });

  it('without a margin shows the fixed-costs sentence with the ignores-sales note', () => {
    render(<HealthTab data={full} />);
    type(t('health.cashOnHand'), '5000');
    type(t('health.fixedCosts'), '4333.33');
    const line = screen.getByText(/^Your cash covers about \d+ weeks of fixed costs\./);
    expect(line.textContent).toContain('This ignores sales.');
    expect(screen.queryByText(/of the slow season/)).toBeNull();
  });

  it('rounds weeks down to a whole number', () => {
    render(<HealthTab data={full} />);
    type(t('health.cashOnHand'), '5000');
    type(t('health.fixedCosts'), '4333.33'); // $1,000 a week, so 5 weeks exactly
    expect(screen.getByText(t('health.cushionFixedOnly', { weeks: 5 }))).toBeTruthy();
    type(t('health.cashOnHand'), '5900');
    expect(screen.getByText(t('health.cushionFixedOnly', { weeks: 5 }))).toBeTruthy();
  });
});

describe('cash input validation', () => {
  const cases: [string, string, string, string][] = [
    ['fixed 0', '5000', '0', ''],
    ['negative cash', '-5', '4000', ''],
    ['text cash', 'abc', '4000', ''],
    ['margin 0', '5000', '4000', '0'],
    ['margin 150', '5000', '4000', '150'],
    ['margin negative', '5000', '4000', '-5'],
  ];
  for (const [name, cash, fixed, gm] of cases) {
    it(`${name} shows a message and no result`, () => {
      const { container } = render(<HealthTab data={full} />);
      type(t('health.cashOnHand'), cash);
      type(t('health.fixedCosts'), fixed);
      if (gm) type(t('health.grossMargin'), gm);
      expect(container.querySelector('.cushion-result')).toBeNull();
      expect(container.querySelectorAll('[role="alert"]').length).toBeGreaterThan(0);
      expect(container.textContent).not.toMatch(/NaN|Infinity|-\d+ weeks/);
    });
  }

  it('shows no result and no error while a field is still empty', () => {
    const { container } = render(<HealthTab data={full} />);
    type(t('health.cashOnHand'), '5000');
    expect(container.querySelector('.cushion-result')).toBeNull();
    expect(container.querySelectorAll('[role="alert"]').length).toBe(0);
  });
});

describe('under 13 months', () => {
  const short = upTo('2024-10-31');

  it('replaces the slow-season block and the growth list with needs-more-data copy', () => {
    const { container } = render(<HealthTab data={short} />);
    expect(screen.getByText(t('health.slowNeedMore'))).toBeTruthy();
    expect(screen.getByText(t('health.growthNeedMore'))).toBeTruthy();
    expect(container.querySelector('.growth-list')).toBeNull();
  });

  it('the cushion uses the 12-week typical sales fallback', () => {
    render(<HealthTab data={short} />);
    type(t('health.cashOnHand'), '5000');
    type(t('health.fixedCosts'), '4333.33');
    type(t('health.grossMargin'), '25');
    expect(screen.getByText(t('health.cushionFallback', { sales: fmtMoney(recentWeeklyMedian(short)) }))).toBeTruthy();
  });
});

describe('privacy', () => {
  it('never writes the inputs to storage, cookies or the URL', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const session = vi.spyOn(Storage.prototype, 'removeItem');
    const push = vi.spyOn(window.history, 'pushState');
    const replace = vi.spyOn(window.history, 'replaceState');
    render(<HealthTab data={full} />);
    type(t('health.cashOnHand'), '5000');
    type(t('health.fixedCosts'), '4333.33');
    type(t('health.grossMargin'), '25');
    expect(setItem).not.toHaveBeenCalled();
    expect(session).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(document.cookie).toBe('');
    expect(window.location.search + window.location.hash).toBe('');
  });
});

describe('the tab in the app', () => {
  it('appears once data is loaded and switches to the health check', () => {
    const run = vi.fn();
    const { container } = render(<App run={run} />);
    expect(screen.queryByRole('tab')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('btn.trySample') }));
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((x) => x.textContent)).toEqual([t('tab.answer'), t('tab.health')]);
    expect(screen.getByRole('tab', { name: t('tab.answer') }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: t('tab.health') }));
    expect(screen.getByRole('tab', { name: t('tab.health') }).getAttribute('aria-selected')).toBe('true');
    expect(container.querySelectorAll('.week-bar').length).toBe(6);
    fireEvent.click(screen.getByRole('tab', { name: t('tab.answer') }));
    expect(container.querySelector('.week-bar')).toBeNull();
  });
});
