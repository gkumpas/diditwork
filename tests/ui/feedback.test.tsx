// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/preact';
import { Feedback } from '../../src/ui/Feedback';
import { t, setLang } from '../../src/i18n/i18n';

beforeEach(() => setLang('en'));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('was this useful?', () => {
  it('sends the choice, the comment and the kind of answer to the site itself, and nothing else', async () => {
    const fetchFn = vi.fn(async () => new Response('', { status: 200 }));
    vi.stubGlobal('fetch', fetchFn);
    render(<Feedback kind="probablyUp" />);
    fireEvent.click(screen.getByRole('button', { name: t('feedback.yes') }));
    fireEvent.input(screen.getByLabelText(t('feedback.comment')), { target: { value: 'Clear enough' } });
    fireEvent.click(screen.getByRole('button', { name: t('feedback.send') }));
    expect(await screen.findByText(t('feedback.sent'))).toBeTruthy();
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/');
    const body = new URLSearchParams(String(init.body));
    expect(Object.fromEntries(body)).toEqual({
      'form-name': 'feedback',
      choice: 'yes',
      kind: 'probablyUp',
      lang: 'en',
      comment: 'Clear enough',
    });
  });

  it('says so when it cannot send', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('offline');
    }));
    render(<Feedback kind="cantTell" />);
    fireEvent.click(screen.getByRole('button', { name: t('feedback.confusing') }));
    fireEvent.click(screen.getByRole('button', { name: t('feedback.send') }));
    expect(await screen.findByText(t('feedback.failed'))).toBeTruthy();
  });

  it('cannot send before a choice is made', () => {
    render(<Feedback kind="cantTell" />);
    expect((screen.getByRole('button', { name: t('feedback.send') }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('print or save as PDF', () => {
  it('opens the browser print dialog from the answer', async () => {
    const { App } = await import('../../src/ui/App');
    const { analyzeChange, stripAnswer } = await import('../../src/answer/analyze');
    const print = vi.fn();
    vi.stubGlobal('print', print);
    render(<App run={async (d, c) => stripAnswer(analyzeChange(d, c))} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
    fireEvent.click(screen.getByRole('button', { name: t('btn.check') }));
    fireEvent.click(await screen.findByRole('button', { name: t('btn.print') }, { timeout: 15000 }));
    expect(print).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: t('feedback.title') })).toBeTruthy();
  }, 30000);
});

describe('did it pay?', () => {
  it('turns the answer into money left each week, in English and Spanish', async () => {
    const { App } = await import('../../src/ui/App');
    const { analyzeChange, stripAnswer } = await import('../../src/answer/analyze');
    render(<App run={async (d, c) => stripAnswer(analyzeChange(d, c))} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
    fireEvent.click(screen.getByRole('button', { name: t('btn.check') }));
    const cost = await screen.findByLabelText(t('payoff.cost'), {}, { timeout: 15000 });
    expect(screen.queryByTestId('payoff-result')).toBeNull();
    fireEvent.input(cost, { target: { value: '$50' } });
    fireEvent.input(screen.getByLabelText(t('payoff.kept')), { target: { value: '60' } });
    const result = screen.getByTestId('payoff-result');
    expect(result.textContent).not.toMatch(/NaN|Infinity/);
    expect(result.textContent).toMatch(/\$/);
    setLang('es');
    expect((await screen.findByTestId('payoff-result')).textContent).toContain('a la semana');
  }, 30000);

  it('flags a share above 100', async () => {
    const { App } = await import('../../src/ui/App');
    const { analyzeChange, stripAnswer } = await import('../../src/answer/analyze');
    render(<App run={async (d, c) => stripAnswer(analyzeChange(d, c))} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
    fireEvent.click(screen.getByRole('button', { name: t('btn.check') }));
    fireEvent.input(await screen.findByLabelText(t('payoff.kept'), {}, { timeout: 15000 }), { target: { value: '140' } });
    expect(screen.getByText(t('payoff.errorKept'))).toBeTruthy();
  }, 30000);
});
