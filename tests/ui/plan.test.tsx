// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/preact';
import { App } from '../../src/ui/App';
import { planTest } from '../../src/answer/plan';
import { t, setLang, fmtPct } from '../../src/i18n/i18n';

beforeEach(() => setLang('en'));
afterEach(cleanup);

const run = async () => {
  throw new Error('not used');
};

describe('planning a change', () => {
  it('works out how long to run a change from the loaded sales', async () => {
    render(<App run={run} plan={async (d) => planTest(d)} />);
    expect(screen.queryByText(t('plan.title'))).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
    fireEvent.click(screen.getByText(t('plan.title')));
    fireEvent.click(screen.getByRole('button', { name: t('plan.go') }));
    const table = await screen.findByTestId('plan-table', {}, { timeout: 10000 });
    for (const s of [5, 10, 15]) expect(table.textContent).toContain(fmtPct(s));
    expect(table.textContent).toContain(t('plan.alternate'));
  }, 20000);

  it('says when the file is too short', async () => {
    render(<App run={run} plan={async () => ({ tooShort: true })} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
    fireEvent.click(screen.getByText(t('plan.title')));
    fireEvent.click(screen.getByRole('button', { name: t('plan.go') }));
    expect(await screen.findByText(t('plan.tooShort'))).toBeTruthy();
  });
});
