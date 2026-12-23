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
      expect(link.getAttribute('href')).toBe(`practice/${p.file}`);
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
