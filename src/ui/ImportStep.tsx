import { useEffect, useRef, useState } from 'preact/hooks';
import type { DailyData } from '../types';
import { parseCsv, parseXlsx, type RawTable } from '../data/parseFile';
import { daysAcross, guessColumns } from '../data/guessColumns';
import { combineTables } from '../data/combine';
import { toDaily } from '../data/toDaily';
import { daysBetween } from '../data/parseDate';
import { sampleBakery } from '../sample/bakery';
import { loadPracticeTable } from '../practice/files';
import { fmtDate, fmtDateList, useT } from '../i18n/i18n';
import { demoFor, demoKey, PRACTICE, type Demo } from './practice';
import { SeriesChart } from './SeriesChart';
import { SalesFileHelp } from './SalesFileHelp';

interface Props {
  data: DailyData | null;
  /** The made-up shop that is open, or null for the person's own file. */
  demo: Demo | null;
  onData(data: DailyData | null, demo: Demo | null): void;
  onGuide?(): void;
  /** A shop the Guide asked to open; cleared through onDemoOpened once it is loading. */
  openDemo?: Demo['id'] | null;
  onDemoOpened?(): void;
}

type Cols = { date: number; sales: number };

const SHOPS: readonly Demo['id'][] = ['bakery', ...PRACTICE.map((p) => p.id)];

/** Too little in it to be a sales file: fewer than two columns, or no rows. */
function unreadable(tbl: RawTable): boolean {
  return tbl.headers.length < 2 || !tbl.rows.length;
}

function isExcel(name: string): boolean {
  const n = name.toLowerCase();
  return n.endsWith('.xlsx') || n.endsWith('.xls');
}

/** Moves to step 2 and puts the cursor in its first field. */
function goToChange() {
  const step = document.getElementById('step-change');
  step?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  step?.closest('section')?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
}

/**
 * Step 1: a drop zone and file input, or a made-up shop in one click; column choices;
 * a plain summary, a chart, and a button on to step 2.
 */
export function ImportStep({ data, demo, onData, onGuide, openDemo, onDemoOpened }: Props) {
  const t = useT();
  const [table, setTable] = useState<RawTable | null>(null);
  const [cols, setCols] = useState<Cols | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [opening, setOpening] = useState<Demo['id'] | null>(null);
  const [overlap, setOverlap] = useState(0); // days found in more than one of the files loaded together
  const current = useRef<Demo | null>(null); // the shop the table belongs to, kept when columns change
  const request = useRef(0);

  function apply(tbl: RawTable, c: Cols) {
    setCols(c);
    const d = toDaily(tbl, c);
    if (!d.days.length) {
      setError('data.noDates');
      onData(null, null);
      return;
    }
    setError(null);
    onData(d, current.current);
  }

  function fail(key: string) {
    setOverlap(0);
    setTable(null);
    setCols(null);
    setError(key);
    onData(null, null);
  }

  async function readOne(file: File): Promise<RawTable> {
    try {
      return isExcel(file.name) ? parseXlsx(await file.arrayBuffer()) : parseCsv(await file.text());
    } catch {
      return { headers: [], rows: [] };
    }
  }

  /** One file, or several exports of the same report (one per year, say) loaded together. */
  async function readFiles(files: File[]) {
    const id = ++request.current;
    current.current = null;
    setOpening(null);
    const tables = await Promise.all(files.map(readOne));
    if (id !== request.current) return;
    if (tables.some(daysAcross)) {
      fail('data.daysAcross');
      return;
    }
    if (tables.some(unreadable)) {
      fail('data.readError');
      return;
    }
    const cols = guessColumns(tables[0]) ?? { date: 0, sales: 1 };
    const combined = combineTables(tables, cols);
    if ('error' in combined) {
      fail(combined.error);
      return;
    }
    setOverlap(combined.overlapDays);
    setTable(combined.table);
    apply(combined.table, cols);
  }

  function openShop(shop: Demo['id']) {
    const id = ++request.current;
    const d = demoFor(shop);
    current.current = d;
    setError(null);
    setOverlap(0);
    if (shop === 'bakery') {
      setOpening(null);
      setTable(null);
      setCols(null);
      onData(sampleBakery(), d);
      return;
    }
    setOpening(shop);
    loadPracticeTable(shop).then(
      (tbl) => {
        if (id !== request.current) return;
        setOpening(null);
        setTable(tbl);
        apply(tbl, guessColumns(tbl) ?? { date: 0, sales: 1 });
      },
      () => {
        if (id !== request.current) return;
        setOpening(null);
        fail('data.readError');
      },
    );
  }

  useEffect(() => {
    if (openDemo) {
      openShop(openDemo);
      onDemoOpened?.();
    }
  }, [openDemo]);

  const pick = (e: Event) => {
    const files = [...((e.currentTarget as HTMLInputElement).files ?? [])];
    if (files.length) void readFiles(files);
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = [...(e.dataTransfer?.files ?? [])];
    if (files.length) void readFiles(files);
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

  const shopList = (
    <ul class="shop-list">
      {SHOPS.map((s) => (
        <li key={s}>
          <button
            type="button"
            class="shop-chip"
            aria-pressed={demo?.id === s}
            disabled={opening !== null}
            onClick={() => {
              openShop(s);
            }}
          >
            <span class="shop-name">{t(demoKey(s, 'name'))}</span>
            <span class="shop-short">{t(demoKey(s, 'short'))}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  const shopName = demo ? t(demoKey(demo.id, 'name')) : '';

  return (
    <section class="card step" aria-labelledby="step-data">
      <h2 id="step-data">{t('step.data')}</h2>
      {data ? null : <p class="step-intro">{t('data.intro')}</p>}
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
          <input class="visually-hidden" type="file" multiple accept=".csv,.txt,.xlsx,.xls,text/csv" onChange={pick} />
        </label>
        <p class="hint drop-hint">{t('data.whatFile')}</p>
      </div>
      <SalesFileHelp />

      {data ? (
        <details class="try-shops">
          <summary>{t('data.tryAnother')}</summary>
          {shopList}
        </details>
      ) : (
        <div class="try-shops">
          <p class="try-title">{t('data.tryShops')}</p>
          {shopList}
          {onGuide ? (
            <button
              type="button"
              class="btn btn-link"
              onClick={() => {
                onGuide();
              }}
            >
              {t('data.newHere')}
            </button>
          ) : null}
        </div>
      )}

      {opening ? (
        <p class="working" role="status">
          {t('data.opening', { shop: t(demoKey(opening, 'name')) })}
        </p>
      ) : null}

      {error && (
        <p class="error" role="alert">
          {t(error)}
        </p>
      )}

      {data && (
        <div class="summary">
          {demo ? (
            <p class="callout" role="note">
              {demo.id === 'bakery' ? t('sample.note') : t('data.practiceNote', { shop: shopName })}
            </p>
          ) : null}
          {table && cols ? (
            <>
              <p class="hint">{t('data.columnsHint')}</p>
              <div class="columns">
                {columnSelect('date', 'data.dateColumn')}
                {columnSelect('sales', 'data.salesColumn')}
              </div>
            </>
          ) : null}
          <div data-testid="import-summary">
            <p>{t('data.found', { days: daysBetween(data.first, data.last) + 1, first: fmtDate(data.first), last: fmtDate(data.last) })}</p>
            <p>{t('data.closedDays', { n: data.closed.length })}</p>
            {overlap > 0 ? <p>{t('data.overlap', { n: overlap })}</p> : null}
          </div>
          {data.gaps.map((g) => (
            <p key={g.start}>{t('data.gap', { start: fmtDate(g.start), end: fmtDate(g.end) })}</p>
          ))}
          {data.nonPositive.length ? (
            <p data-testid="negative-days">
              {t('data.negativeDays', { n: data.nonPositive.length, dates: fmtDateList(data.nonPositive) })}
            </p>
          ) : null}
          {demo ? null : <p class="note">{t('data.dateOrder')}</p>}
          <SeriesChart days={data.days} title={t('data.chartTitle')} />
          <p class="hint">{t('data.chartHint')}</p>
          <button type="button" class="btn btn-primary" onClick={goToChange}>
            {demo ? t('data.nextDemo') : t('data.next')}
          </button>
        </div>
      )}
    </section>
  );
}
