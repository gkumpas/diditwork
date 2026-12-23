import { useState } from 'preact/hooks';
import type { DailyData } from '../types';
import { parseCsv, parseXlsx, type RawTable } from '../data/parseFile';
import { guessColumns } from '../data/guessColumns';
import { toDaily } from '../data/toDaily';
import { daysBetween } from '../data/parseDate';
import { sampleBakery } from '../sample/bakery';
import { fmtDate, fmtDateList, useT } from '../i18n/i18n';
import { SeriesChart } from './SeriesChart';

interface Props {
  data: DailyData | null;
  sample: boolean;
  onData(data: DailyData | null, sample: boolean): void;
  onGuide?(): void;
}

type Cols = { date: number; sales: number };

function isExcel(name: string): boolean {
  const n = name.toLowerCase();
  return n.endsWith('.xlsx') || n.endsWith('.xls');
}

/** Step 1: a drop zone and file input, or the sample bakery; column choices; a plain summary and a chart. */
export function ImportStep({ data, sample, onData, onGuide }: Props) {
  const t = useT();
  const [table, setTable] = useState<RawTable | null>(null);
  const [cols, setCols] = useState<Cols | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function apply(tbl: RawTable, c: Cols) {
    setCols(c);
    const d = toDaily(tbl, c);
    if (!d.days.length) {
      setError('data.noDates');
      onData(null, false);
      return;
    }
    setError(null);
    onData(d, false);
  }

  async function readFile(file: File) {
    let tbl: RawTable;
    try {
      tbl = isExcel(file.name) ? parseXlsx(await file.arrayBuffer()) : parseCsv(await file.text());
    } catch {
      tbl = { headers: [], rows: [] };
    }
    if (tbl.headers.length < 2 || !tbl.rows.length) {
      setTable(null);
      setCols(null);
      setError('data.readError');
      onData(null, false);
      return;
    }
    setTable(tbl);
    apply(tbl, guessColumns(tbl) ?? { date: 0, sales: 1 });
  }

  function loadSample() {
    setTable(null);
    setCols(null);
    setError(null);
    onData(sampleBakery(), true);
  }

  const pick = (e: Event) => {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (f) void readFile(f);
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) void readFile(f);
  };

  const columnSelect = (which: keyof Cols, labelKey: string) => (
    table && cols ? (
      <label class="field">
        <span class="field-label">{t(labelKey)}</span>
        <select
          value={String(cols[which])}
          onChange={(e) => {
            apply(table, { ...cols, [which]: Number((e.currentTarget as HTMLSelectElement).value) });
          }}
        >
          {table.headers.map((h, i) => (
            <option key={i} value={String(i)}>
              {h || `#${i + 1}`}
            </option>
          ))}
        </select>
      </label>
    ) : null
  );

  return (
    <section class="card step" aria-labelledby="step-data">
      <h2 id="step-data">{t('step.data')}</h2>
      <div
        class={dragging ? 'drop dragging' : 'drop'}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={drop}
      >
        <p>{t('data.drop')}</p>
        <label class="btn btn-secondary file-btn">
          {t('btn.chooseFile')}
          <input class="visually-hidden" type="file" accept=".csv,.txt,.xlsx,.xls,text/csv" onChange={pick} />
        </label>
      </div>
      <button type="button" class="btn btn-link" onClick={loadSample}>
        {t('btn.trySample')}
      </button>
      {onGuide && !data ? (
        <p class="new-here">
          <button
            type="button"
            class="btn btn-link"
            onClick={() => {
              onGuide();
            }}
          >
            {t('data.newHere')}
          </button>
        </p>
      ) : null}

      {error && (
        <p class="error" role="alert">
          {t(error)}
        </p>
      )}

      {table && cols && (
        <div class="columns">
          {columnSelect('date', 'data.dateColumn')}
          {columnSelect('sales', 'data.salesColumn')}
        </div>
      )}

      {data && (
        <div class="summary">
          <div data-testid="import-summary">
            <p>{t('data.found', { days: daysBetween(data.first, data.last) + 1, first: fmtDate(data.first), last: fmtDate(data.last) })}</p>
            <p>{t('data.closedDays', { n: data.closed.length })}</p>
          </div>
          {data.gaps.map((g) => (
            <p key={g.start}>{t('data.gap', { start: fmtDate(g.start), end: fmtDate(g.end) })}</p>
          ))}
          {data.nonPositive.length ? (
            <p data-testid="negative-days">
              {t('data.negativeDays', { n: data.nonPositive.length, dates: fmtDateList(data.nonPositive) })}
            </p>
          ) : null}
          <p class="note">{sample ? t('sample.note') : t('data.dateOrder')}</p>
          <SeriesChart days={data.days} title={t('data.chartTitle')} />
        </div>
      )}
    </section>
  );
}
