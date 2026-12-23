// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/preact';
import { App } from '../../src/ui/App';
import { SeriesChart } from '../../src/ui/SeriesChart';
import { analyzeChange, stripAnswer, type Answer } from '../../src/answer/analyze';
import { sampleBakery, samplePromo } from '../../src/sample/bakery';
import { t, setLang, useT, fmtPct, fmtDate } from '../../src/i18n/i18n';
import type { ChangeSpec, DailyData } from '../../src/types';

type Run = (d: DailyData, c: ChangeSpec) => Promise<Answer>;

// The real analysis of the sample promo, computed once and shared by the tests that need it.
let realAnswer: Answer | null = null;
const realRun: Run = async (d, c) => {
  realAnswer ??= stripAnswer(analyzeChange(d, c));
  return realAnswer;
};

const baseEstimate = { beta: 0.03, se: 0.07, seKind: 'hac' as const, t: 0.4, df: 120, nObs: 150 };

const cantTellAnswer: Answer = {
  status: 'ok',
  outcome: 'daily',
  estimate: { ...baseEstimate, effectPct: 3, lo90Pct: -9, hi90Pct: 15 },
  placebo: { share: 0.3, nWindows: 200 },
  label: 'cantTell',
  headline: { key: 'cantTell', showNumber: false },
  breakdown: { rawPct: 31, pieces: [], otherPp: 0, bullets: [], lastYear: null },
  warnings: [{ key: 'bounce', pctBelow: 15 }],
  suggestion: 'alternate',
};

const refusedAnswer: Answer = {
  status: 'refused',
  refusal: { reason: 'tooFewBefore', have: 12, need: 28 },
  outcome: 'daily',
  placebo: null,
  warnings: [],
  suggestion: 'moreData',
};

beforeEach(() => setLang('en'));
afterEach(() => {
  cleanup();
  setLang('en');
  vi.unstubAllGlobals();
});

async function loadSampleAndCheck(run: Run) {
  render(<App run={run} />);
  fireEvent.click(screen.getByRole('button', { name: t('btn.trySample') }));
  fireEvent.click(await screen.findByRole('button', { name: t('btn.check') }));
}

describe('bring data', () => {
  it('the sample bakery shows 2024 to 2025 and the count of closed days', () => {
    render(<App run={realRun} />);
    fireEvent.click(screen.getByRole('button', { name: t('btn.trySample') }));
    const data = sampleBakery();
    const summary = screen.getByTestId('import-summary').textContent ?? '';
    // 2024-01-01 is a Monday, when the bakery is closed, so the data starts on Jan 2.
    expect(data.first.startsWith('2024')).toBe(true);
    expect(data.last.startsWith('2025')).toBe(true);
    expect(summary).toContain(fmtDate(data.first));
    expect(summary).toContain(fmtDate(data.last));
    expect(summary).toContain(t('data.closedDays', { n: data.closed.length }));
    expect(screen.getByRole('img', { name: /2024/ })).toBeTruthy();
  });

  it('reads a CSV file and prefills the column choices', async () => {
    render(<App run={realRun} />);
    const lines = ['Day,Note,Net sales'];
    for (let d = 1; d <= 28; d++) lines.push(`2/${d}/2025,x,"$1,${100 + d}.00"`);
    const file = new File([lines.join('\n')], 'register.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(t('btn.chooseFile')) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    const summary = await screen.findByTestId('import-summary');
    expect(summary.textContent).toContain(t('data.found', { days: 28, first: fmtDate('2025-02-01'), last: fmtDate('2025-02-28') }));
    expect((screen.getByLabelText(t('data.dateColumn')) as HTMLSelectElement).value).toBe('0');
    expect((screen.getByLabelText(t('data.salesColumn')) as HTMLSelectElement).value).toBe('2');
  });

  it('says so when the file cannot be read', async () => {
    render(<App run={realRun} />);
    const file = new File([''], 'empty.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText(t('btn.chooseFile')), { target: { files: [file] } });
    expect(await screen.findByText(t('data.readError'))).toBeTruthy();
  });
});

describe('describe the change', () => {
  it('starts from the sample promo when the sample is loaded', () => {
    render(<App run={realRun} />);
    fireEvent.click(screen.getByRole('button', { name: t('btn.trySample') }));
    expect((screen.getByLabelText(t('form.what')) as HTMLInputElement).value).toBe(t('sample.promoLabel'));
    expect((screen.getByLabelText(t('form.started')) as HTMLInputElement).value).toBe(samplePromo.start);
    const ticked = [0, 1, 2, 3, 4, 5, 6].map(
      (i) => (screen.getByLabelText(t(`weekday.${i}`)) as HTMLInputElement).checked,
    );
    expect(ticked).toEqual(samplePromo.weekdays);
  });

  it('shows i18n validation messages and does not run the analysis', () => {
    const run = vi.fn(realRun);
    render(<App run={run} />);
    fireEvent.click(screen.getByRole('button', { name: t('btn.trySample') }));
    fireEvent.input(screen.getByLabelText(t('form.what')), { target: { value: '' } });
    fireEvent.input(screen.getByLabelText(t('form.ended')), { target: { value: '2025-03-01' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.addEvent') }));
    fireEvent.click(screen.getByRole('button', { name: t('btn.check') }));
    const alert = screen.getByRole('alert').textContent ?? '';
    expect(alert).toContain(t('form.errorLabel'));
    expect(alert).toContain(t('refusal.endBeforeStart'));
    expect(alert).toContain(t('form.errorEvent'));
    expect(run).not.toHaveBeenCalled();
  });
});

describe('the answer', () => {
  it('shows the probablyUp headline, the raw number, the weekday bullet and the chance line', async () => {
    await loadSampleAndCheck(realRun);
    const headline = await screen.findByTestId('headline');
    const a = realAnswer!;
    const e = a.estimate!;
    expect(a.headline!.key).toBe('probablyUp');
    expect(headline.textContent).toContain(t('headline.probablyUp', { pct: fmtPct(e.effectPct) }));
    expect(headline.textContent).toContain(t('headline.range', { lo: fmtPct(e.lo90Pct), hi: fmtPct(e.hi90Pct) }));
    expect(screen.getByTestId('headline-number').textContent).toBe(fmtPct(e.effectPct));
    expect(screen.getByText(t('answer.rawSays', { pct: fmtPct(a.breakdown!.rawPct) }))).toBeTruthy();
    expect(a.breakdown!.bullets).toContain('weekday');
    expect(screen.getByText(t('piece.weekday'))).toBeTruthy();
    const p = a.placebo!;
    expect(p.share).toBeGreaterThan(0);
    expect(
      screen.getByText(t('chance.line', { k: Math.round(1 / p.share), n: p.nWindows }), { exact: false }),
    ).toBeTruthy();
    expect(screen.getByTestId('answer-title').textContent).toContain(t('sample.promoLabel'));
  });

  it('under cantTell hides the number and the raw figure, and goes straight to the suggestion', async () => {
    await loadSampleAndCheck(async () => cantTellAnswer);
    const headline = await screen.findByTestId('headline');
    expect(screen.queryByTestId('headline-number')).toBeNull();
    expect(headline.textContent).toBe(t('headline.cantTell', { lo: fmtPct(-9), hi: fmtPct(15) }));
    expect(screen.queryByText(t('answer.rawSays', { pct: fmtPct(31) }))).toBeNull();
    expect(headline.textContent).not.toContain(t('headline.range', { lo: fmtPct(-9), hi: fmtPct(15) }));
    expect(headline.nextElementSibling?.textContent).toContain(t('suggestion.alternate'));
    expect(screen.getByText(t('warning.bounce', { pctBelow: fmtPct(-15) }))).toBeTruthy();
    expect(screen.getByText(t('label.cantTell'))).toBeTruthy();
  });

  it('shows a refusal with have and need', async () => {
    await loadSampleAndCheck(async () => refusedAnswer);
    expect(await screen.findByText(t('refusal.tooFewBefore', { have: 12, need: 28 }))).toBeTruthy();
    expect(screen.getByText(t('answer.refusedTitle'))).toBeTruthy();
    expect(screen.queryByTestId('headline')).toBeNull();
    expect(screen.getByTestId('refusal-suggestion').textContent).toBe(t('suggestion.moreData'));
  });

  it('never prints the number when showNumber is false, even for a headline with {pct}', async () => {
    const hidden: Answer = {
      ...cantTellAnswer,
      estimate: { ...baseEstimate, effectPct: 37, lo90Pct: 20, hi90Pct: 55 },
      label: 'moderately',
      headline: { key: 'probablyUp', showNumber: false },
    };
    await loadSampleAndCheck(async () => hidden);
    const headline = await screen.findByTestId('headline');
    expect(screen.queryByTestId('headline-number')).toBeNull();
    expect(headline.textContent).not.toContain(fmtPct(37));
    expect(headline.textContent).not.toContain('37');
  });

  it('says changes this size are common when the chance is 1 in 2 or more', async () => {
    const common = { ...cantTellAnswer, placebo: { share: 0.7, nWindows: 90 } };
    await loadSampleAndCheck(async () => common);
    expect(await screen.findByText(t('chance.common', { n: 90 }), { exact: false })).toBeTruthy();
    expect(document.body.textContent).not.toContain(t('chance.line', { k: 1, n: 90 }));
  });

  it('shows a plain message when the analysis fails', async () => {
    await loadSampleAndCheck(() => Promise.reject(new Error('boom: stack trace here')));
    expect(await screen.findByText(t('error.analysisFailed'))).toBeTruthy();
    expect(document.body.textContent).not.toContain('boom');
  });

  it('says when nothing like the change showed up by chance', async () => {
    const none = { ...cantTellAnswer, placebo: { share: 0, nWindows: 150 } };
    await loadSampleAndCheck(async () => none);
    expect(await screen.findByText(t('chance.none', { n: 150 }), { exact: false })).toBeTruthy();
  });

  it('switches to Spanish', async () => {
    await loadSampleAndCheck(realRun);
    await screen.findByTestId('headline');
    fireEvent.click(screen.getByRole('button', { name: t('lang.es') }));
    const e = realAnswer!.estimate!;
    const es = t('headline.probablyUp', { pct: fmtPct(e.effectPct) });
    expect(es.startsWith('Probablemente')).toBe(true);
    expect(screen.getByTestId('headline').textContent).toContain(es);
    expect(document.documentElement.lang).toBe('es');
  });

  it('show the math lists the numbers and is closed by default', async () => {
    await loadSampleAndCheck(realRun);
    const math = (await screen.findByTestId('math')) as HTMLDetailsElement;
    expect(math.open).toBe(false);
    const a = realAnswer!;
    const e = a.estimate!;
    const text = math.textContent ?? '';
    expect(text).toContain(t('math.effect'));
    expect(text).toContain(fmtPct(e.effectPct));
    expect(text).toContain(t('math.se'));
    expect(text).toContain(e.se.toFixed(4));
    expect(text).toContain(t('math.df'));
    expect(text).toContain(String(e.df));
    expect(text).toContain(t(`math.seKind.${e.seKind}`, { lag: 7 }));
    expect(text).toContain('lag 7');
    expect(text).toContain(t('math.rangeValue', { lo: fmtPct(e.lo90Pct), hi: fmtPct(e.hi90Pct) }));
    expect(text).toContain(t('math.range90'));
    expect(text).toContain(t('math.windows'));
    expect(text).toContain(String(a.placebo!.nWindows));
    expect(text).toContain(t('answer.withPostEnd', { pct: fmtPct(a.estimateWithPostEnd!.effectPct) }));
  });
});

describe('useT', () => {
  it('re-renders a component when the language changes', () => {
    function Title() {
      const tr = useT();
      return <h1>{tr('app.title')}</h1>;
    }
    render(<Title />);
    expect(screen.getByRole('heading').textContent).toBe('Did It Work?');
    act(() => setLang('es'));
    expect(screen.getByRole('heading').textContent).toBe('¿Funcionó?');
  });
});

describe('worker client', () => {
  it('drops a worker that failed so the next request starts a new one', async () => {
    const made: FakeWorker[] = [];
    class FakeWorker {
      onmessage: ((e: { data: unknown }) => void) | null = null;
      onerror: ((e: { message: string; preventDefault: () => void }) => void) | null = null;
      onmessageerror: (() => void) | null = null;
      terminated = false;
      constructor() {
        made.push(this);
      }
      postMessage() {
        const i = made.indexOf(this);
        queueMicrotask(() => {
          if (i === 0) this.onerror?.({ message: 'crash', preventDefault: () => undefined });
          else if (i === 1) this.onmessage?.({ data: { error: 'bad input' } });
          else this.onmessage?.({ data: refusedAnswer });
        });
      }
      terminate() {
        this.terminated = true;
      }
    }
    vi.stubGlobal('Worker', FakeWorker);
    vi.resetModules();
    const { runAnalysis } = await import('../../src/worker/client');
    const data = sampleBakery();
    await expect(runAnalysis(data, samplePromo)).rejects.toThrow('crash');
    await expect(runAnalysis(data, samplePromo)).rejects.toThrow('bad input');
    await expect(runAnalysis(data, samplePromo)).resolves.toEqual(refusedAnswer);
    expect(made.length).toBe(3);
    expect(made[0].terminated && made[1].terminated).toBe(true);
    expect(made[2].terminated).toBe(false);
  });
});

describe('series chart', () => {
  it('keeps a negative (refund) day inside the viewBox', () => {
    const days = [
      { date: '2025-03-01', sales: 500 },
      { date: '2025-03-02', sales: -120 },
      { date: '2025-03-03', sales: 800 },
    ];
    const { container } = render(<SeriesChart days={days} title="chart" />);
    const [, , , h] = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number);
    const ys = container
      .querySelector('polyline')!
      .getAttribute('points')!
      .split(' ')
      .map((p) => Number(p.split(',')[1]));
    expect(ys.length).toBe(3);
    for (const y of ys) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(h);
    }
  });
});
