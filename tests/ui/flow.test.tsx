// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/preact';
import { App } from '../../src/ui/App';
import { SeriesChart } from '../../src/ui/SeriesChart';
import { analyzeChange, stripAnswer, type Answer } from '../../src/answer/analyze';
import { sampleBakery, samplePromo } from '../../src/sample/bakery';
import { t, setLang, useT, fmtPct, fmtDate, fmtDateList } from '../../src/i18n/i18n';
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
  fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
  fireEvent.click(await screen.findByRole('button', { name: t('btn.check') }));
}

describe('bring data', () => {
  it('the sample bakery shows 2024 to 2025 and the count of closed days', () => {
    render(<App run={realRun} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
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
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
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
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('sample.name')) }));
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
    const row = screen.getByTestId('compare-row');
    expect(row.textContent).toContain(t('answer.compareRaw', { pct: fmtPct(a.breakdown!.rawPct!) }));
    expect(row.textContent).toContain(t('answer.compareOurs', { pct: fmtPct(e.effectPct) }));
    expect(a.breakdown!.bullets).toContain('weekday');
    expect(screen.getByText(t('piece.weekday'))).toBeTruthy();
    const p = a.placebo!;
    expect(p.share).toBeGreaterThan(0);
    expect(
      screen.getByText(t('chance.line', { k: Math.round(1 / p.share), n: p.nWindows }), { exact: false }),
    ).toBeTruthy();
    expect(screen.getByTestId('answer-title').textContent).toContain(t('sample.promoLabel'));
  });

  it('under cantTell hides the number and the raw figure, and goes straight to what it means and the suggestion', async () => {
    await loadSampleAndCheck(async () => cantTellAnswer);
    const headline = await screen.findByTestId('headline');
    expect(screen.queryByTestId('headline-number')).toBeNull();
    expect(headline.textContent).toBe(t('headline.cantTell', { lo: fmtPct(-9), hi: fmtPct(15) }));
    expect(screen.queryByTestId('compare-row')).toBeNull();
    expect(headline.textContent).not.toContain(t('headline.range', { lo: fmtPct(-9), hi: fmtPct(15) }));
    expect(headline.nextElementSibling?.textContent).toBe(t('meaning.cantTell'));
    expect(headline.nextElementSibling?.nextElementSibling?.textContent).toContain(t('suggestion.alternate'));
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

describe('final-review fixes', () => {
  const okAnswer = (over: Partial<Answer>): Answer => ({
    status: 'ok',
    outcome: 'daily',
    estimate: { ...baseEstimate, effectPct: -12, lo90Pct: -20, hi90Pct: -4 },
    placebo: { share: 0.01, nWindows: 200 },
    label: 'fairlySure',
    headline: { key: 'noDown', showNumber: true },
    breakdown: { rawPct: -10, pieces: [], otherPp: 0, bullets: [], lastYear: null },
    warnings: [],
    suggestion: 'longer',
    ...over,
  });

  it('a raw comparison with too few open days hides the raw line and the why list, and never shows NaN', async () => {
    const noRaw = okAnswer({
      breakdown: { rawPct: null, pieces: [], otherPp: null, bullets: [], lastYear: { pct: 8 } },
    });
    await loadSampleAndCheck(async () => noRaw);
    await screen.findByTestId('headline');
    expect(document.body.textContent).not.toContain(t('answer.whyRawMisleads'));
    expect(screen.queryByTestId('compare-row')).toBeNull();
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });

  it('the sample bakery closed May 1-14 2025 with a promo on reopening shows a real raw number', async () => {
    const full = sampleBakery();
    const shut = (d: string) => d >= '2025-05-01' && d <= '2025-05-14';
    const data = { ...full, days: full.days.filter((r) => !shut(r.date)) };
    const c: ChangeSpec = { ...samplePromo, start: '2025-05-15', end: '2025-05-28', weekdays: [true, true, true, true, true, true, true] };
    const real = stripAnswer(analyzeChange(data, c));
    // The real label is Can't tell, which hides the raw line; force a shown headline so the raw line renders.
    const up = real.estimate!.effectPct >= 0;
    const a: Answer = { ...real, label: 'moderately', headline: { key: up ? 'probablyUp' : 'probablyDown', showNumber: true } };
    await loadSampleAndCheck(async () => a);
    await screen.findByTestId('headline');
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
    expect(Number.isFinite(a.breakdown!.rawPct)).toBe(true);
    expect(screen.getByText(t('answer.compareRaw', { pct: fmtPct(a.breakdown!.rawPct!) }))).toBeTruthy();
  });

  it('lists the unexplained remainder when it is above 3 points, and not when it is below', async () => {
    const big = okAnswer({ breakdown: { rawPct: -4, pieces: [], otherPp: 6.4, bullets: [], lastYear: null } });
    await loadSampleAndCheck(async () => big);
    expect((await screen.findByTestId('why-other')).textContent).toBe(t('answer.other', { pp: '+6' }));
    cleanup();
    const small = okAnswer({ breakdown: { rawPct: -10, pieces: [], otherPp: -2.9, bullets: [], lastYear: null } });
    await loadSampleAndCheck(async () => small);
    await screen.findByTestId('headline');
    expect(screen.queryByTestId('why-other')).toBeNull();
  });

  it.each([
    ['en', 'noDown', 'No. It lowered sales by about 12%.'],
    ['en', 'probablyDown', 'Probably lowered sales a little, by about 12%.'],
    ['es', 'noDown', 'No. Redujo las ventas en cerca de 12\u00a0%.'],
    ['es', 'probablyDown', 'Probablemente redujo un poco las ventas, en cerca de 12\u00a0%.'],
  ] as const)('%s %s reads without a double negative', async (lang, key, sentence) => {
    setLang(lang);
    const label = key === 'noDown' ? 'fairlySure' : 'moderately';
    await loadSampleAndCheck(async () => okAnswer({ label, headline: { key, showNumber: true } }));
    const headline = await screen.findByTestId('headline');
    expect(headline.textContent!.startsWith(sentence)).toBe(true);
    expect(screen.getByTestId('headline-number').textContent).not.toContain('\u2212');
  });

  it('lists refund days by date, up to five and then how many more, and says they were left out', () => {
    const lines = ['Date,Sales'];
    for (let d = 1; d <= 28; d++) lines.push(`2025-03-${String(d).padStart(2, '0')},${d <= 7 ? -50 : 1000}`);
    render(<App run={realRun} />);
    const file = new File([lines.join('\n')], 'refunds.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText(t('btn.chooseFile')), { target: { files: [file] } });
    return screen.findByTestId('negative-days').then((p) => {
      const dates = ['2025-03-01', '2025-03-02', '2025-03-03', '2025-03-04', '2025-03-05', '2025-03-06', '2025-03-07'];
      const list = fmtDateList(dates);
      expect(list).toContain(fmtDate('2025-03-05'));
      expect(list).not.toContain(fmtDate('2025-03-06'));
      expect(list).toContain(t('data.moreDates', { n: 2 }));
      expect(p.textContent).toBe(t('data.negativeDays', { n: 7, dates: list }));
      expect(p.textContent).toContain('left them out');
      expect(p.textContent).not.toContain('kept them');
    });
  });

  it('a weekly (open days) answer says the chance check is not run and counts weeks in the math', async () => {
    const weekly = okAnswer({
      outcome: 'weekly',
      estimate: { ...baseEstimate, effectPct: 14, lo90Pct: 5, hi90Pct: 23, nObs: 80 },
      placebo: null,
      label: 'moderately',
      headline: { key: 'probablyUp', showNumber: true },
      breakdown: undefined,
    });
    await loadSampleAndCheck(async () => weekly);
    expect(await screen.findByText(t('chance.weekly'), { exact: false })).toBeTruthy();
    expect(document.body.textContent).not.toContain(t('chance.tooShort'));
    const math = screen.getByTestId('math').textContent ?? '';
    expect(math).toContain(t('math.weeks'));
    expect(math).not.toContain(t('math.rows'));
  });

  it("under Can't tell the math panel hides every point estimate and keeps the range and counts", async () => {
    const hidden: Answer = {
      ...cantTellAnswer,
      estimate: { ...baseEstimate, effectPct: 37, lo90Pct: -9, hi90Pct: 83 },
      estimateWithPostEnd: { ...baseEstimate, effectPct: 41, lo90Pct: -5, hi90Pct: 87 },
      estimateWithoutOutliers: { ...baseEstimate, effectPct: 44, lo90Pct: -2, hi90Pct: 90 },
    };
    await loadSampleAndCheck(async () => hidden);
    const math = (await screen.findByTestId('math')).textContent ?? '';
    expect(math).not.toContain(t('math.effect'));
    for (const n of ['37', '41', '44']) expect(math).not.toContain(n);
    expect(math).toContain(t('math.rangeValue', { lo: fmtPct(-9), hi: fmtPct(83) }));
    expect(math).toContain(baseEstimate.se.toFixed(4));
    expect(math).toContain(String(baseEstimate.df));
    expect(math).toContain(String(baseEstimate.nObs));
  });

  it('a refusal that more data cannot fix shows no suggestion', async () => {
    const r: Answer = { ...refusedAnswer, refusal: { reason: 'endBeforeStart', have: 0, need: 0 }, suggestion: null };
    await loadSampleAndCheck(async () => r);
    expect(await screen.findByText(t('refusal.endBeforeStart'))).toBeTruthy();
    expect(screen.queryByTestId('refusal-suggestion')).toBeNull();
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
  it('keeps a negative value inside the viewBox (defensive: refund days are left out of the data and never charted)', () => {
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

describe('the first screen', () => {
  it('compares a plain before/after with this answer, and opens the example', async () => {
    render(<App run={realRun} />);
    const card = screen.getByRole('region', { name: t('hero.title') });
    expect(card.textContent).toContain(fmtPct(8));
    expect(card.textContent).toContain(fmtPct(13));
    expect(card.textContent).toContain(t('hero.range', { lo: fmtPct(11), hi: fmtPct(15) }));
    fireEvent.click(screen.getByRole('button', { name: t('hero.try') }));
    const shop = t('guide.practice.taqueria.name');
    expect(await screen.findByText(t('data.practiceNote', { shop }), {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByRole('region', { name: t('hero.title') })).toBeNull();
  });
});
