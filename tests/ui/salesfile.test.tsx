// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/preact';
import { App } from '../../src/ui/App';
import { t, setLang } from '../../src/i18n/i18n';

const run = async () => {
  throw new Error('not used');
};

beforeEach(() => setLang('en'));
afterEach(cleanup);

function csv(name: string, from: number, to: number) {
  const lines = ['Date,Net Sales'];
  for (let d = from; d <= to; d++) lines.push(`1/${d}/2025,${100 + d}`);
  return new File([lines.join('\n')], name, { type: 'text/csv' });
}

describe('where do I get this file?', () => {
  it('shows the steps for the chosen system and says whether a real file was checked', () => {
    render(<App run={run} />);
    fireEvent.click(screen.getByText(t('pos.title')));
    fireEvent.click(screen.getByRole('button', { name: t('pos.toast.name') }));
    expect(screen.getByText(t('pos.toast.step1'))).toBeTruthy();
    expect(screen.getByText(t('pos.unchecked', { pos: t('pos.toast.name') }))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t('pos.sheet.name') }));
    expect(screen.getByText(t('pos.checked'))).toBeTruthy();
    expect(screen.queryByText(t('pos.toast.step1'))).toBeNull();
  });
});

describe('several files', () => {
  it('combines files of the same report and says how many days overlapped', async () => {
    render(<App run={run} />);
    const input = screen.getByLabelText(t('btn.chooseFile')) as HTMLInputElement;
    expect(input.multiple).toBe(true);
    fireEvent.change(input, { target: { files: [csv('a.csv', 1, 20), csv('b.csv', 19, 31)] } });
    const summary = await screen.findByTestId('import-summary');
    expect(summary.textContent).toContain('31 days');
    expect(screen.getByText(t('data.overlap', { n: 2 }))).toBeTruthy();
  });

  it('refuses files with different columns', async () => {
    render(<App run={run} />);
    const other = new File(['Day,Total\n2/1/2025,5\n2/2/2025,6'], 'c.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText(t('btn.chooseFile')), { target: { files: [csv('a.csv', 1, 20), other] } });
    expect(await screen.findByText(t('data.mixedFiles'))).toBeTruthy();
  });

  it('explains a file with the days across the top', async () => {
    render(<App run={run} />);
    const head = ['Metric', ...Array.from({ length: 7 }, (_, i) => `1/${i + 1}/2025`)].join(',');
    const file = new File([`${head}\nNet Sales,1,2,3,4,5,6,7`], 'summary.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText(t('btn.chooseFile')), { target: { files: [file] } });
    expect(await screen.findByText(t('data.daysAcross'))).toBeTruthy();
  });
});
