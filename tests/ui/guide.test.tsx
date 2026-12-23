// @vitest-environment happy-dom
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/preact';
import { App } from '../../src/ui/App';
import { PRACTICE } from '../../src/ui/practice';
import { setLang, t } from '../../src/i18n/i18n';

beforeEach(() => setLang('en'));
afterEach(() => cleanup());

describe('the guide', () => {
  it('opens from the first screen, offers every practice file, and goes back', () => {
    render(<App run={() => new Promise(() => {})} />);
    fireEvent.click(screen.getByRole('button', { name: t('data.newHere') }));
    expect(screen.getByRole('heading', { name: t('guide.title') })).toBeTruthy();
    for (const p of PRACTICE) {
      const link = screen.getByRole('link', { name: t('guide.download', { file: p.file }) });
      expect(link.getAttribute('href')).toContain(p.file.replace(/\.[a-z]+$/, ''));
      expect(link.hasAttribute('download')).toBe(true);
    }
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(5);
    fireEvent.click(screen.getByRole('button', { name: t('guide.start') }));
    expect(screen.queryByRole('heading', { name: t('guide.title') })).toBeNull();
    expect(screen.getByRole('heading', { name: t('step.data') })).toBeTruthy();
  });

  it('opens and closes from the header button, which shows when it is open', () => {
    render(<App run={() => new Promise(() => {})} />);
    const btn = screen.getByRole('button', { name: t('nav.guide') });
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('heading', { name: t('guide.title') })).toBeTruthy();
    fireEvent.click(btn);
    expect(screen.queryByRole('heading', { name: t('guide.title') })).toBeNull();
  });
});

describe('opening a practice shop', () => {
  it('loads the shop from the guide, fills in its change, and the answer reveals the true effect', async () => {
    const { analyzeChange } = await import('../../src/answer/analyze');
    const run = (d: Parameters<typeof analyzeChange>[0], c: Parameters<typeof analyzeChange>[1]) => Promise.resolve(analyzeChange(d, c));
    render(<App run={run} />);
    fireEvent.click(screen.getByRole('button', { name: t('nav.guide') }));
    fireEvent.click(screen.getAllByRole('button', { name: t('guide.openShop') })[0]);
    const shop = t('guide.practice.taqueria.name');
    expect(await screen.findByText(t('data.practiceNote', { shop }), {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText(t('form.demoFilled', { shop }))).toBeTruthy();
    expect((screen.getByLabelText(t('form.started')) as HTMLInputElement).value).toBe('2025-06-03');
    fireEvent.click(screen.getByRole('button', { name: t('btn.check') }));
    const reveal = await screen.findByTestId('reveal', {}, { timeout: 10000 });
    expect(reveal.textContent).toContain(t('reveal.truth', { pct: '+12%' }));
    expect(reveal.textContent).toContain(t('reveal.inside'));
    expect(screen.getByTestId('meaning').textContent).toBe(t('meaning.yesUp'));
  }, 20000);

  it('copies the answer, or shows it to copy by hand when the clipboard is blocked', async () => {
    const { analyzeChange } = await import('../../src/answer/analyze');
    const run = (d: Parameters<typeof analyzeChange>[0], c: Parameters<typeof analyzeChange>[1]) => Promise.resolve(analyzeChange(d, c));
    render(<App run={run} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
    fireEvent.click(screen.getByRole('button', { name: t('btn.check') }));
    const copy = await screen.findByRole('button', { name: t('btn.copyAnswer') }, { timeout: 10000 });
    let copied = '';
    const setClipboard = (writeText: (x: string) => Promise<void>) => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    };
    setClipboard((x) => {
      copied = x;
      return Promise.resolve();
    });
    fireEvent.click(copy);
    expect(await screen.findByText(t('copy.done'))).toBeTruthy();
    expect(copied).toContain(t('meaning.probablyUp'));
    setClipboard(() => Promise.reject(new Error('blocked')));
    fireEvent.click(copy);
    const box = (await screen.findByLabelText(t('copy.manual'))) as HTMLTextAreaElement;
    expect(box.value).toContain(t('meaning.probablyUp'));
    expect(box.value).toContain(t('label.moderately'));
  }, 20000);
});
