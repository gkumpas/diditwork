# Did It Work? Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A free, private, bilingual (English/Spanish) web page where a small shop owner drops in daily sales, describes a change, and gets an honest answer to "did this change work?", plus a business health check.

**Architecture:** A static site; nothing runs on a server. Pure TypeScript modules do the work (import, statistics, verdict, health check, i18n) with no DOM dependency, so they are unit-tested in Node. A Web Worker runs the analysis off the main thread, and a thin Preact UI renders it. A content security policy forbids network calls to other hosts, so the owner's data physically cannot leave the page.

**Tech Stack:** Vite 6, TypeScript 5 (strict), Preact 10, Vitest 3 (+ jsdom, @testing-library/preact), PapaParse 5 (CSV), SheetJS `xlsx` 0.20 (Excel), vite-plugin-pwa (offline). Python 3 with statsmodels 0.14 is used only to produce reference fixtures.

**Spec:** `docs/2026-12-22-did-it-work-design.md` (read it before any task; section numbers below refer to it).

**Project root:** `/Users/gkumpas0822/Library/CloudStorage/Dropbox/Other/03_Business_ideas/Business Ideas/DidItWork` (the path contains spaces: always quote it). All paths below are relative to it.

## Global Constraints

- **Toolchain path:** Node and npm live in `/opt/miniconda3/bin` (Node v25). Prefix shell commands with `export PATH="/opt/miniconda3/bin:$PATH"`. The Python with statsmodels 0.14.6 is `/opt/miniconda3/bin/python`.
- **Dropbox:** the project lives in Dropbox. Before the first `npm install`, create `node_modules/`, `dist/` and `.venv/` and mark each with `xattr -w com.dropbox.ignored 1 <dir>` so Dropbox does not sync them. Only one session writes to this folder at a time (Dropbox `CLAUDE.md` rule 1).
- **Test memory limit (this Mac has 16 GB):** Vitest runs with `maxWorkers: 2`. While working, run only the test files for the task. Before any full-suite run, check `pgrep -fl "vitest|node.*--test"` and wait if one is running. Pass this rule to every subagent.
- **No em dashes** anywhere: code comments, UI copy (both languages), commit messages, docs.
- **No network for data:** `index.html` carries `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'">`. No analytics, no fonts or scripts from CDNs, no cookies. `localStorage` holds only the key `diw.lang`.
- **US only, version 1:** US holidays, ambiguous dates read as MM/DD, dollars.
- **Every user-facing string** comes from `src/i18n/en.json` / `src/i18n/es.json` through `t()`. No literal text in components.
- **Plain language** at about an 8th-grade reading level on the main screens, both languages. No "coefficient", "p-value", "HAC", "regression", "significant" outside the Show-the-math panel.
- **Spec thresholds (copy exactly):** 28 open days before, 7 open days during; 8 weeks each side for the weekly model; 13 and 24 months for the season-term rules; quadratic trend when span > 2 years; Newey-West Bartlett lag 7 rows, no small-sample correction; 90% ranges with t critical values on n − k df; placebo needs ≥ 20 windows; label cut-offs 5% and 20% (20% is "Can't tell"); bullets only for pieces > 3 percentage points; bounce warning at more than 10% below prediction over the 28 days before; overlap warning when an event covers more than half the change's length; retail season Nov 15 to Jan 5; outliers beyond 4 robust SDs from the weekday median; "Little or no effect" when the 90% range is inside −3% to +3%.
- **Commits** end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Messy register exports:** `"$1,234.50"`, `"(12.00)"` for refunds, a trailing `Total` row, timestamps like `2025-03-08 14:22:01`, a BOM at the start of the file. Expect correct daily totals and the Total row ignored. Test in Task 3.
2. **Excel dates as serial numbers** (`45359` is `2024-03-08`) and two-digit years (`3/8/25` is `2025-03-08`). Test in Task 2 and Task 3.
3. **Impossible change input:** start after the data ends, end before start, or ticked weekdays on which the shop never opens. Expect a named refusal, never a crash or NaN on screen. Test in Task 9.
4. **Big files:** three years of transaction-level rows (about 200k). Expect import under 3 s and analysis under 3 s, with the page responsive because the analysis runs in the worker. Test in Task 3 and Task 9.
5. **Long gaps** (closed three months for renovation, or a month missing from the export). Expect the gap reported to the owner as a gap, not silently treated as ordinary closed days, and the model still fitted. Test in Task 3 and Task 9.

## Decisions this plan makes beyond the spec (GK may overrule)

- With fewer than 20 placebo windows, the label from the range alone is "Moderately" if the range excludes 0, else "Can't tell".
- A range inside −3% to +3% gives "Little or no effect" with the number shown, even when the table would say "Can't tell": a tight range around zero is a confident answer.
- Placebo windows are fitted on the pre-change sample only; at most 400 evenly spaced start dates are used to bound run time.
- Weekly model: Monday-to-Sunday weeks, partial first and last weeks dropped, season as two sine/cosine pairs in week of year (52 week dummies are not identified with a few years), Newey-West lag 4, change measured as the share of the week's days inside the window.
- Months covered = floor(days from first to last date ÷ 30.4375).

## File structure

```
index.html                     CSP meta, mount point
vite.config.ts                 Preact preset, PWA plugin, Vitest config (maxWorkers 2, jsdom for ui tests)
src/types.ts                   shared types (Task 2)
src/data/parseDate.ts          date parsing (Task 2)
src/data/calendar.ts           US holidays and retail days (Task 2)
src/data/parseFile.ts          CSV/XLSX to a raw table (Task 3)
src/data/guessColumns.ts       date and sales column guessing, EN and ES headers (Task 3)
src/data/toDaily.ts            raw table to DailyData (Task 3)
src/stats/linalg.ts            OLS by QR, Newey-West (Task 4)
src/stats/tdist.ts             t quantiles (Task 4)
src/stats/design.ts            design matrix (Task 5)
src/stats/estimate.ts          estimateChange (Task 6)
src/stats/placebo.ts           placebo share (Task 6)
src/stats/decompose.ts         raw vs adjusted gap (Task 7)
src/stats/checks.ts            refusals and warnings (Task 7)
src/stats/weekly.ts            weekly-total model (Task 8)
src/answer/verdict.ts          label and headline rules (Task 9)
src/answer/analyze.ts          analyzeChange orchestrator (Task 9)
src/worker/analysis.worker.ts  worker wrapper + src/worker/client.ts (Task 9)
src/health/*.ts                typicalWeek, yoyGrowth, slowSeason, cashCushion (Task 10)
src/sample/bakery.ts           synthetic sample data (Task 11)
src/i18n/{en,es}.json, i18n.ts (Task 12)
src/ui/*.tsx                   screens (Tasks 13 and 14)
tools/make_fixtures.py         statsmodels reference values (Task 4)
tests/**                       mirrors src/
```

---

### Task 1: Project skeleton

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `.gitignore`, `README.md`, `tests/smoke.test.ts`

**Interfaces:**
- Produces: `npm test -- <file>` runs Vitest with `maxWorkers: 2`; `npm run build` writes `dist/`.

- [ ] **Step 1:** `git init` in the project root; create `node_modules`, `dist`, `.venv`; run `xattr -w com.dropbox.ignored 1` on each; `.gitignore` lists them.
- [ ] **Step 2:** `npm init -y`; install `preact`, `papaparse`, `xlsx@https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` (the npm registry copy is outdated) and dev deps `vite`, `@preact/preset-vite`, `typescript`, `vitest`, `jsdom`, `@testing-library/preact`, `@types/papaparse`, `vite-plugin-pwa`. Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`).
- [ ] **Step 3:** `tsconfig.json` strict, `jsx: react-jsx`, `jsxImportSource: preact`. `vite.config.ts` test block: `{ maxWorkers: 2, minWorkers: 1, environment: 'node', environmentMatchGlobs: [['tests/ui/**', 'jsdom']] }`.
- [ ] **Step 4:** `index.html` with the CSP meta tag from Global Constraints, `<div id="app">`, `lang="en"`.
- [ ] **Step 5:** `tests/smoke.test.ts`: `expect(1 + 1).toBe(2)`; also reads `index.html` and asserts it contains `connect-src 'self'` and no `http://` or `https://` URL.
- [ ] **Step 6:** Run `npm test -- tests/smoke.test.ts`. Expected: 2 passed. Run `npm run build`. Expected: exit 0.
- [ ] **Step 7:** Commit `chore: project skeleton`.

### Task 2: Shared types, dates and holidays

**Files:**
- Create: `src/types.ts`, `src/data/parseDate.ts`, `src/data/calendar.ts`
- Test: `tests/data/parseDate.test.ts`, `tests/data/calendar.test.ts`

**Interfaces:**
- Produces, in `src/types.ts`:
```ts
export type ISODate = string;                       // "2025-03-08"
export interface DayRow { date: ISODate; sales: number }
export interface DailyData {
  days: DayRow[];                                   // open days, sales > 0, ascending
  closed: ISODate[];                                // in-range days with no rows or total == 0
  nonPositive: ISODate[];                           // days whose net total < 0
  gaps: { start: ISODate; end: ISODate }[];         // runs of 14+ consecutive closed days
  first: ISODate; last: ISODate;
}
export interface DatedEvent { label: string; start: ISODate; end: ISODate }
export interface ChangeSpec {
  label: string; start: ISODate; end: ISODate | null;   // null = still going
  weekdays: boolean[];                                  // length 7, index 0 = Sunday
  changesOpenDays: boolean;
  otherEvents: DatedEvent[];
}
export type Label = 'fairlySure' | 'moderately' | 'cantTell';
export type HolidayKey = 'newYear'|'mlk'|'presidents'|'memorial'|'juneteenth'|'july4'|'labor'|'columbus'|'veterans'|'thanksgiving'|'christmas'|'blackFriday'|'christmasEve'|'valentines'|'mothersDay';
```
- Produces: `parseDate(raw: string | number): ISODate | null` and `usHolidays(year: number): Map<ISODate, HolidayKey>`; date helpers `addDays(d: ISODate, n: number): ISODate`, `daysBetween(a: ISODate, b: ISODate): number`, `weekday(d: ISODate): number` (0 = Sunday), all in `parseDate.ts`, computed in UTC.

- [ ] **Step 1: Write the failing tests**
```ts
test.each([
  ['2025-03-08', '2025-03-08'], ['3/8/2025', '2025-03-08'], ['03/08/25', '2025-03-08'],
  ['2025-03-08 14:22:01', '2025-03-08'], ['2025-03-08T14:22:01Z', '2025-03-08'],
  [45359, '2024-03-08'], ['Mar 8, 2025', '2025-03-08'], ['8 mar 2025', '2025-03-08'],
  ['13/45/2025', null], ['', null], ['Total', null],
])('parseDate(%s)', (raw, want) => expect(parseDate(raw)).toBe(want));
test('weekday', () => expect(weekday('2025-03-08')).toBe(6));
test('holidays 2025', () => {
  const h = usHolidays(2025);
  expect(h.get('2025-11-27')).toBe('thanksgiving');
  expect(h.get('2025-11-28')).toBe('blackFriday');
  expect(h.get('2025-05-11')).toBe('mothersDay');
  expect(h.get('2025-01-20')).toBe('mlk');
  expect(h.get('2025-05-26')).toBe('memorial');
  expect(h.get('2025-12-24')).toBe('christmasEve');
  expect(h.size).toBe(15);
});
```
- [ ] **Step 2:** Run `npm test -- tests/data`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement. Excel serials use the 1900 system (serial 25569 = 1970-01-01). Two-digit years map to 20YY. Month names in English and Spanish (ene, feb, mar, abr, may, jun, jul, ago, sep, oct, nov, dic). Holidays use the actual date, not the observed weekday.
- [ ] **Step 4:** Run `npm test -- tests/data`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: dates and US holiday calendar`.

### Task 3: Import a sales file

**Files:**
- Create: `src/data/parseFile.ts`, `src/data/guessColumns.ts`, `src/data/toDaily.ts`
- Test: `tests/data/import.test.ts`, fixtures `tests/fixtures/square_items.csv`, `tests/fixtures/shopify_daily.csv`, `tests/fixtures/handmade_es.xlsx` (write each small fixture by hand or with a script in the test setup)

**Interfaces:**
- Consumes: `parseDate`, `addDays`, `daysBetween`, `DailyData` (Task 2).
- Produces:
```ts
export interface RawTable { headers: string[]; rows: (string | number | null)[][] }
export function parseCsv(text: string): RawTable;
export function parseXlsx(buf: ArrayBuffer): RawTable;           // first sheet
export function guessColumns(t: RawTable): { date: number; sales: number } | null;
export function parseMoney(raw: string | number | null): number | null;
export function toDaily(t: RawTable, cols: { date: number; sales: number }): DailyData;
```

- [ ] **Step 1: Write the failing tests**
```ts
test('money', () => {
  expect(parseMoney('$1,234.50')).toBe(1234.5);
  expect(parseMoney('(12.00)')).toBe(-12);
  expect(parseMoney('-$3')).toBe(-3);
  expect(parseMoney('abc')).toBeNull();
});
test('guess english and spanish headers', () => {
  expect(guessColumns({ headers: ['Date', 'Time', 'Gross Sales', 'Net Sales'], rows: [] })).toEqual({ date: 0, sales: 3 });
  expect(guessColumns({ headers: ['Fecha', 'Ventas'], rows: [] })).toEqual({ date: 0, sales: 1 });
});
test('transaction rows sum by day; refunds net; Total row ignored; BOM ok', () => {
  const d = toDaily(parseCsv('\uFEFFDate,Net Sales\n2025-03-01 09:00:00,$10.00\n2025-03-01 10:00:00,(4.00)\n2025-03-03,5\nTotal,11'), { date: 0, sales: 1 });
  expect(d.days).toEqual([{ date: '2025-03-01', sales: 6 }, { date: '2025-03-03', sales: 5 }]);
  expect(d.closed).toEqual(['2025-03-02']);
});
test('non-positive days listed and dropped', () => {
  const d = toDaily(parseCsv('Date,Sales\n2025-03-01,5\n2025-03-02,-2\n2025-03-03,0\n2025-03-04,1'), { date: 0, sales: 1 });
  expect(d.nonPositive).toEqual(['2025-03-02']);
  expect(d.closed).toEqual(['2025-03-03']);
  expect(d.days.map(x => x.date)).toEqual(['2025-03-01', '2025-03-04']);
});
test('a 20-day hole is a gap', () => { /* rows 2025-01-01..01-10 and 01-31..02-10 */
  expect(d.gaps).toEqual([{ start: '2025-01-11', end: '2025-01-30' }]);
});
test('200k transaction rows import in under 3 s', () => { /* generated CSV string, 3 years */ });
```
Also one test per fixture file: Square item export (Date, Time, Net Sales columns), Shopify daily summary (Day, Total sales), hand-made Spanish xlsx (Fecha, Ventas, Excel serial dates), each asserting first/last date and one day's total.
- [ ] **Step 2:** Run `npm test -- tests/data/import.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. `guessColumns` scores headers: date words `date, day, fecha, día, dia`; sales words, preferring net over gross: `net sales, net, total sales, sales, total, ventas netas, ventas, total`; ties go to the column whose first 20 values mostly parse with `parseMoney`. Rows whose date does not parse are skipped (this drops the Total row).
- [ ] **Step 4:** Run the test file. Expected: PASS.
- [ ] **Step 5:** Commit `feat: import CSV and Excel sales exports`.

### Task 4: Least squares, Newey-West, t quantiles

**Files:**
- Create: `src/stats/linalg.ts`, `src/stats/tdist.ts`, `tools/make_fixtures.py`, `tests/fixtures/ols_nw.json` (generated)
- Test: `tests/stats/linalg.test.ts`

**Interfaces:**
- Produces:
```ts
export interface OlsFit { beta: number[]; resid: number[]; xtxInv: number[][]; df: number }
export function ols(X: number[][], y: number[]): OlsFit;          // throws RankError if X is rank deficient
export class RankError extends Error { constructor(public column: number) }
export function neweyWestCov(X: number[][], resid: number[], xtxInv: number[][], maxLags: number): number[][];
export function tQuantile(p: number, df: number): number;
```

- [ ] **Step 1:** Write `tools/make_fixtures.py`: with `numpy.random.default_rng(7)`, make 3 datasets (n = 40, 120, 700; k = 3, 8, 30, with dummy columns), fit `sm.OLS(y, X).fit(cov_type="HAC", cov_kwds={"maxlags": 7}, use_t=True)`, and write `X`, `y`, `params`, `bse`, `df_resid` to `tests/fixtures/ols_nw.json`, plus `scipy.stats.t.ppf(0.95, df)` for df in 5, 10, 30, 56, 1000. Run with `/opt/miniconda3/bin/python tools/make_fixtures.py`. (Checked 2026-12-22: statsmodels 0.14.6 HAC equals `B S B` with `S = Σ u_t u_tᵀ + Σ_{l=1..7} (1 − l/8)(Γ_l + Γ_lᵀ)`, `u_t = x_t e_t`, `B = (XᵀX)⁻¹`, no n scaling.)
- [ ] **Step 2: Write the failing tests:** for each dataset, `beta` and `sqrt(diag(neweyWestCov(...)))` match `params` and `bse` to 1e-4 relative; `df` equals `df_resid`; `tQuantile(0.95, df)` matches each fixture value to 1e-6; `ols` on a matrix with a duplicated column throws `RankError` naming that column.
- [ ] **Step 3:** Run `npm test -- tests/stats/linalg.test.ts`. Expected: FAIL.
- [ ] **Step 4:** Implement `ols` by Householder QR (rank tolerance 1e-10 × largest |R_ii|). `tQuantile` by bisection on the t CDF computed from the regularized incomplete beta (continued fraction).
- [ ] **Step 5:** Run the test file. Expected: PASS.
- [ ] **Step 6:** Commit `feat: OLS with Newey-West errors matched to statsmodels`.

### Task 5: Design matrix

**Files:**
- Create: `src/stats/design.ts`
- Test: `tests/stats/design.test.ts`

**Interfaces:**
- Consumes: `DailyData`, `ChangeSpec`, `usHolidays`, date helpers.
- Produces:
```ts
export type Component = 'weekday' | 'season' | 'trend' | 'events' | 'change';
export interface DesignOptions { seasonMode: 'none' | 'fourier' | 'months'; quadratic: boolean; originDate: ISODate }
export function designOptionsFor(data: DailyData): DesignOptions;
export function monthsCovered(data: DailyData): number;
export interface Design {
  X: number[][]; y: number[]; dates: ISODate[];
  cols: { name: string; component: Component | 'intercept' }[];
  changeCol: number;
}
export function buildDesign(days: DayRow[], change: { start: ISODate; end: ISODate | null; weekdays: boolean[] },
  events: DatedEvent[], opts: DesignOptions, includePostEnd: boolean): Design;
```

- [ ] **Step 1: Write the failing tests:**
  - `monthsCovered` of 2024-01-01..2025-01-31 is 13; `designOptionsFor` gives `none` under 13, `fourier` for 13 to 23, `months` at 24+; `quadratic` true only when last − first > 730 days.
  - The weekday columns are 6 dummies (Sunday is the reference). Months mode gives 11 dummies (January is the reference). Fourier mode gives 4 columns `sin1, cos1, sin2, cos2` using day of year ÷ 365.25.
  - Trend is in years since `originDate`.
  - Holiday flags appear only for holidays that fall on an open day in `days`; event columns are 1 inside `[start, end]`.
  - The change column is 1 only on days in the window whose weekday is ticked: for a Mar 8 to 24 2025 window with only Fri, Sat and Sun ticked, the sum of the change column equals the number of open Fri/Sat/Sun days in it.
  - With `includePostEnd = false`, rows after `end` are absent; with `true` they are present with the change column 0.
  - Columns that are all zero in the sample are dropped.
  - `y` is the natural log of sales.
- [ ] **Step 2:** Run `npm test -- tests/stats/design.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the test file. Expected: PASS.
- [ ] **Step 5:** Commit `feat: design matrix with weekday, season, trend, holiday and change terms`.

### Task 6: The change estimate and the placebo check

**Files:**
- Create: `src/stats/estimate.ts`, `src/stats/placebo.ts`
- Test: `tests/stats/estimate.test.ts`

**Interfaces:**
- Consumes: `ols`, `neweyWestCov`, `tQuantile`, `buildDesign`, `designOptionsFor`.
- Produces:
```ts
export interface Estimate { beta: number; se: number; t: number; df: number; effectPct: number; lo90Pct: number; hi90Pct: number; nObs: number; fit: OlsFit; design: Design }
export function estimateFromDesign(d: Design, maxLags: number): Estimate;   // effectPct = 100*(exp(beta)-1); range = 100*(exp(beta ± tQuantile(0.95,df)*se)-1)
export function estimateChange(data: DailyData, change: ChangeSpec, includePostEnd?: boolean): Estimate;
export function placeboShare(data: DailyData, change: ChangeSpec, realT: number): { share: number; nWindows: number } | null;  // null when < 20 windows
```

- [ ] **Step 1: Write the failing tests** (synthetic data from a seeded generator inside the test: log sales = weekday effect + noise SD 0.1, 400 days):
  - With a true +10% change on ticked days, `effectPct` is within 3 points of 10 and the range contains 10.
  - With no true change, the range contains 0 in at least 85 of 100 seeds (checks that the 90% range is calibrated; use n = 200 days to keep it fast).
  - `placeboShare` with no true change returns a share above 0.05 for a typical seed and `nWindows` ≤ 400; with a +25% true change the share is 0.
  - With 30 open days before a 7-day change, `placeboShare` returns `null` (fewer than 20 windows).
  - Placebo windows copy the ticked weekdays: spy on `buildDesign` and check that each fake change column is nonzero only on the ticked weekdays.
- [ ] **Step 2:** Run `npm test -- tests/stats/estimate.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Placebo: sample = open days before `change.start`; window length L = calendar days in the change (for "still going", up to the last data date); candidate starts are every day from the first date to `start − L`, thinned to at most 400 evenly spaced; skip windows with no treated open day; each fit uses the same `DesignOptions` as the main model; share = count(|t_fake| ≥ |realT|) / nWindows.
- [ ] **Step 4:** Run the test file. Expected: PASS.
- [ ] **Step 5:** Commit `feat: change estimate with 90% range and placebo check`.

### Task 7: Raw-vs-adjusted breakdown, refusals and warnings

**Files:**
- Create: `src/stats/decompose.ts`, `src/stats/checks.ts`
- Test: `tests/stats/decompose.test.ts`, `tests/stats/checks.test.ts`

**Interfaces:**
- Consumes: `Estimate`, `Design`, `buildDesign`, `estimateFromDesign`.
- Produces:
```ts
export interface Breakdown { rawPct: number; pieces: { key: 'weekday' | 'season' | 'trend' | 'events'; pp: number }[]; otherPp: number; bullets: ('weekday' | 'season' | 'trend' | 'events')[]; lastYear: { pct: number } | null }
export function decompose(data: DailyData, change: ChangeSpec, est: Estimate): Breakdown;
export type Refusal = { reason: 'tooFewBefore' | 'tooFewDuring' | 'tooFewWeeks' | 'changeOutsideData' | 'endBeforeStart' | 'noTreatedDays'; have: number; need: number };
export type Warning =
  | { key: 'seasonalCaveat'; monthsMore: number } | { key: 'seasonalCap'; monthsMore: number }
  | { key: 'bounce'; pctBelow: number } | { key: 'overlap'; event: string }
  | { key: 'outliers'; dates: ISODate[]; changesHeadline: boolean } | { key: 'gap'; start: ISODate; end: ISODate };
export function refusal(data: DailyData, change: ChangeSpec): Refusal | null;
export function warnings(data: DailyData, change: ChangeSpec, est: Estimate): Warning[];
```

- [ ] **Step 1: Write the failing tests:**
  - **decompose:** `rawPct` = 100 × (mean sales during ÷ mean sales over the same number of calendar days just before − 1). Pieces are taken in the fixed order weekday, season, trend, events: piece_k = predicted ratio with components k..events on, minus the ratio with components k+1..events on (in points; predictions use exp(Xβ) with the change term set to 0; "off" means those columns set to their mean over the two windows). `otherPp = rawPct − effectPct − Σ pieces`. Test that `rawPct ≈ effectPct + Σ pp + otherPp` to 1e-9. On synthetic data where the change window is weekends only and the weekend premium is 22%, the weekday piece is within 3 points of the weekend share × 22. Bullets list only pieces with |pp| > 3. `lastYear` is the raw change between the same two calendar windows one year earlier (the spec's "+8% last year, no promo" bullet); it is `null` unless both windows a year earlier hold at least 7 open days each.
  - **refusal:** 27 open days before gives `{reason:'tooFewBefore', have:27, need:28}`; 6 open days during gives `tooFewDuring`; start after `data.last` gives `changeOutsideData`; end before start gives `endBeforeStart`; only Mondays ticked when the shop never opens on Monday gives `noTreatedDays`.
  - **warnings:** 10 months of data gives `seasonalCaveat` with `monthsMore: 3`; a change touching Dec 1 with 10 months adds `seasonalCap`. Bounce: the 28 days before run 15% below a model fitted without those days and the change, giving `bounce` with `pctBelow ≈ 15`; at 8% below, no warning. An event covering 6 of 10 change days gives `overlap`; 5 of 10 gives none. A day at 5 robust SDs (1.4826 × MAD) from its weekday median is listed under `outliers`, and `changesHeadline` is true when refitting without the outliers changes the verdict's headline key (call `verdict` from Task 9 through a parameter to avoid a cycle: `warnings(..., headlineOf?: (e: Estimate) => string)`). Each `data.gaps` entry becomes a `gap` warning.
- [ ] **Step 2:** Run both test files. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run both test files. Expected: PASS.
- [ ] **Step 5:** Commit `feat: raw vs adjusted breakdown, refusals and warnings`.

### Task 8: Weekly model for changes to open days

**Files:**
- Create: `src/stats/weekly.ts`
- Test: `tests/stats/weekly.test.ts`

**Interfaces:**
- Consumes: `ols`, `neweyWestCov`, `tQuantile`, `usHolidays`, `Estimate` shape, `monthsCovered`.
- Produces: `estimateWeekly(data: DailyData, change: ChangeSpec): Estimate | Refusal` (the refusal is `tooFewWeeks` with have/need = 8).

- [ ] **Step 1: Write the failing tests:** a shop open Tue to Sun that starts opening Mondays (each Monday adds 8% of a week's revenue while other days fall 2%) gives a weekly `effectPct` within 3 points of +6 with the range excluding 0, while `estimateChange` on the same data gives a negative per-day effect (this is the reason the weekly model exists). 7 full weeks after the change gives `tooFewWeeks`. Weeks run Monday to Sunday; partial first and last weeks are dropped; closed days count as 0; the change regressor is the share of the week's days inside the window; season is a Fourier pair k = 1, 2 in week of year when 13+ months; holiday-week flags for weeks containing Thanksgiving and Christmas; Newey-West lag 4.
- [ ] **Step 2:** Run `npm test -- tests/stats/weekly.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the test file. Expected: PASS.
- [ ] **Step 5:** Commit `feat: weekly revenue model for open-day changes`.

### Task 9: Verdict, orchestrator and worker

**Files:**
- Create: `src/answer/verdict.ts`, `src/answer/analyze.ts`, `src/worker/analysis.worker.ts`, `src/worker/client.ts`
- Test: `tests/answer/verdict.test.ts`, `tests/answer/analyze.test.ts`

**Interfaces:**
- Consumes: everything in Tasks 5 to 8.
- Produces:
```ts
export type HeadlineKey = 'yesUp' | 'noDown' | 'probablyUp' | 'probablyDown' | 'littleOrNone' | 'cantTell';
export function label(rangeExcludesZero: boolean, placebo: number | null, capModerately: boolean): Label;
export function headline(lab: Label, est: Pick<Estimate, 'effectPct' | 'lo90Pct' | 'hi90Pct'>): { key: HeadlineKey; showNumber: boolean };
export interface Answer {
  status: 'ok' | 'refused'; refusal?: Refusal; outcome: 'daily' | 'weekly';
  estimate?: Estimate; estimateWithPostEnd?: Estimate; estimateWithoutOutliers?: Estimate;
  placebo: { share: number; nWindows: number } | null;
  label?: Label; headline?: { key: HeadlineKey; showNumber: boolean };
  breakdown?: Breakdown; warnings: Warning[]; suggestion: 'alternate' | 'moreData' | 'longer';
}
export function analyzeChange(data: DailyData, change: ChangeSpec): Answer;
export function runAnalysis(data: DailyData, change: ChangeSpec): Promise<Answer>;   // client.ts, posts to the worker
```

- [ ] **Step 1: Write the failing verdict tests** (the honesty table, spec section 6):
```ts
test.each([
  [true, 0.04, 'fairlySure'], [false, 0.04, 'moderately'],
  [true, 0.05, 'moderately'], [true, 0.19, 'moderately'], [false, 0.10, 'cantTell'],
  [true, 0.20, 'cantTell'], [false, 0.50, 'cantTell'],
  [true, null, 'moderately'], [false, null, 'cantTell'],
])('label(%s, %s)', (ex, p, want) => expect(label(ex, p, false)).toBe(want));
test('season cap', () => expect(label(true, 0.01, true)).toBe('moderately'));
test('cant tell hides the number', () =>
  expect(headline('cantTell', { effectPct: 4, lo90Pct: -9, hi90Pct: 15 })).toEqual({ key: 'cantTell', showNumber: false }));
test('tight null is an answer', () =>
  expect(headline('cantTell', { effectPct: 0.5, lo90Pct: -2, hi90Pct: 2.9 })).toEqual({ key: 'littleOrNone', showNumber: true }));
test('signs', () => {
  expect(headline('fairlySure', { effectPct: 12, lo90Pct: 6, hi90Pct: 18 }).key).toBe('yesUp');
  expect(headline('fairlySure', { effectPct: -12, lo90Pct: -18, hi90Pct: -6 }).key).toBe('noDown');
  expect(headline('moderately', { effectPct: 6, lo90Pct: 1, hi90Pct: 11 }).key).toBe('probablyUp');
});
```
- [ ] **Step 2: Write the failing analyze tests:**
  - Each refusal reason from Task 7 comes back as `status: 'refused'`, no `estimate`, and no NaN anywhere in the object (walk it).
  - `changesOpenDays: true` routes to `estimateWeekly` and sets `outcome: 'weekly'`.
  - An ended change reports both `estimate` (post-end days left out) and `estimateWithPostEnd`.
  - `suggestion`: `'alternate'` when the label is not `fairlySure` and the change has fewer than 7 ticked weekdays; `'longer'` when it has 7; `'moreData'` when refused or seasonally capped.
  - Data with a 90-day gap: answer is `ok`, `warnings` includes `gap`.
  - Performance: three years of daily data with a 3-week change, `analyzeChange` finishes in under 3000 ms.
- [ ] **Step 3:** Run `npm test -- tests/answer`. Expected: FAIL.
- [ ] **Step 4:** Implement. `analyzeChange` order: refusal, then route to daily or weekly, estimate, placebo (daily only; weekly uses `null`), warnings (pass `t => headline(...).key` for the outlier check), `capModerately` = any `seasonalCap` warning, label, headline, breakdown. The worker posts `{ data, change }` and returns the `Answer` with `fit` and `design` stripped.
- [ ] **Step 5:** Run `npm test -- tests/answer`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: verdict rules and analysis worker`.

### Task 10: Business health check

**Files:**
- Create: `src/health/typicalWeek.ts`, `src/health/growth.ts`, `src/health/slowSeason.ts`, `src/health/cashCushion.ts`
- Test: `tests/health/health.test.ts`

**Interfaces:**
- Consumes: `DailyData`, `buildDesign`, `ols`, `designOptionsFor`, `monthsCovered`.
- Produces:
```ts
export function typicalWeek(data: DailyData): { weekday: number; median: number; q25: number; q75: number }[];   // last 84 calendar days
export function yoyGrowth(data: DailyData): { month: string; pct: number }[];       // "2025-03"; months with ≥ 20 open days in both years
export function slowSeason(data: DailyData): { months: number[]; depthPct: number; deepened: { month: number; pct: number }[] | null; slowWeeklySales: number } | null;  // null under 13 months
export type Cushion = { kind: 'weeks'; weeks: number } | { kind: 'covered' } | { kind: 'fixedOnly'; weeks: number };
export function cashCushion(i: { cash: number; monthlyFixed: number; grossMarginPct?: number }, slowWeeklySales: number): Cushion;
```

- [ ] **Step 1: Write the failing tests:**
```ts
test('cushion weeks', () => expect(cashCushion({ cash: 5000, monthlyFixed: 52000 / 12, grossMarginPct: 25 }, 3000)).toEqual({ kind: 'weeks', weeks: 20 }));
test('cushion covered', () => expect(cashCushion({ cash: 5000, monthlyFixed: 52000 / 12, grossMarginPct: 40 }, 3000)).toEqual({ kind: 'covered' }));
test('cushion fixed only', () => expect(cashCushion({ cash: 5000, monthlyFixed: 52000 / 12 }, 3000)).toEqual({ kind: 'fixedOnly', weeks: 5 }));
```
  Plus: `typicalWeek` on constant-by-weekday data returns those constants with q25 = q75; when 13+ months exist, values are divided by exp(season term − its mean) from a no-change model. `yoyGrowth` weekday-adjusts: a March with five Saturdays vs four, with identical per-weekday sales, gives 0%. `slowSeason` on two years with a sine season lists the low months; `deepened` is `null` at 24 months and present at 25+. Under 13 months `slowSeason` returns `null`, and the UI falls back to the median of the last 12 weekly totals for the cushion and says so.
- [ ] **Step 2:** Run `npm test -- tests/health`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test -- tests/health`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: business health check`.

### Task 11: Sample bakery

**Files:**
- Create: `src/sample/bakery.ts`
- Test: `tests/sample/bakery.test.ts`

**Interfaces:**
- Produces: `sampleBakery(): DailyData` (deterministic, seeded mulberry32 with seed 2025) and `samplePromo: ChangeSpec` (`label` is an i18n key `sample.promoLabel`, start `2025-03-08`, end `2025-03-24`, Fri/Sat/Sun ticked).

- [ ] **Step 1: Write the failing test:** the data spans 2024-01-01 to 2025-12-31, is closed on Mondays and Dec 25, and has a weekend premium of about 22%, a March bump of about 8% each year, 4% yearly growth and a true promo effect of +6% on Fri to Sun from Mar 8 to 24 2025. `analyzeChange(sampleBakery(), samplePromo)` gives `status: 'ok'`, a range containing 6, `rawPct` above 20, and a `weekday` bullet. This doubles as the end-to-end test of the pipeline.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Tune the noise SD so that the label comes out `moderately`, matching the spec's example screen; record the seed and SD in a comment.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat: sample bakery data`.

### Task 12: English and Spanish

**Files:**
- Create: `src/i18n/en.json`, `src/i18n/es.json`, `src/i18n/i18n.ts`
- Test: `tests/i18n/i18n.test.ts`

**Interfaces:**
- Produces: `t(key: string, params?: Record<string, string | number>): string`, `setLang(l: 'en' | 'es')`, `getLang()`, `detectLang(): 'en' | 'es'` (stored `diw.lang`, else `navigator.language` starting with `es`, else `en`), `fmtPct(x: number): string` (signed, whole percent, locale aware, real minus sign), `fmtMoney(x)`, `fmtDate(d: ISODate)`, and a `useT()` Preact hook that re-renders on language change.

- [ ] **Step 1: Write the failing tests:** `en.json` and `es.json` have identical key sets, and no value is empty; every `{param}` in an English value appears in the Spanish value. The keys cover every `HeadlineKey`, `Label`, `Refusal.reason`, `Warning.key`, breakdown piece, suggestion, every `HolidayKey`, and `sample.promoLabel` (import the union members from code via exported arrays so a new member without copy fails the test). No value in either file contains the em dash character (U+2014). A scan of `src/ui/**/*.tsx` finds no JSX text node of 2+ letters outside `t()` (regex on `>\s*[A-Za-zÁÉÍÓÚáéíóúñÑ]{2,}`). `fmtPct(-9)` gives `−9%` in `en` and `−9 %` in `es`.
- [ ] **Step 2:** Run `npm test -- tests/i18n`. Expected: FAIL.
- [ ] **Step 3:** Write the copy. English follows the spec's sample screen wording (section 5). Spanish is a first draft written for US Spanish speakers in plain words (usted form, "ventas", "promoción", "cambio"); mark the file's top-level `"_status": "draft, needs fluent review"`.
- [ ] **Step 4:** Run `npm test -- tests/i18n`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: English and Spanish copy`.

### Task 13: Screens: bring data, describe the change, the answer

**Files:**
- Create: `src/ui/App.tsx`, `src/ui/ImportStep.tsx`, `src/ui/ChangeForm.tsx`, `src/ui/AnswerView.tsx`, `src/ui/MathPanel.tsx`, `src/ui/SeriesChart.tsx`, `src/ui/LanguageSwitch.tsx`, `src/ui/styles.css`; modify `src/main.tsx`
- Test: `tests/ui/flow.test.tsx`

**Interfaces:**
- Consumes: Tasks 3, 9, 11, 12. UI tests call `analyzeChange` directly through a `runAnalysis` that is injected as a prop (`App` takes `run?: typeof runAnalysis`).

- [ ] **Step 1: Write the failing tests** (jsdom, @testing-library/preact):
  - Click "try it with a sample bakery": the import summary shows 2024 to 2025 and the count of closed days.
  - The change form is prefilled with the sample promo; submit, and the answer shows the headline for `probablyUp`, the raw number, the weekday bullet and the "1 in N windows" line.
  - Inject a `run` that returns a `cantTell` answer: no element with `data-testid="headline-number"` exists, the range text is shown, and the suggestion comes right after it.
  - Inject a refusal: the screen shows the refusal copy with `have` and `need`.
  - Switch to Spanish: the headline text changes to the `es.json` value and `document.documentElement.lang` is `es`.
  - Show the math lists effect, se, df, lag 7, the 90% range, the placebo count, and the post-end variant; it is closed by default.
- [ ] **Step 2:** Run `npm test -- tests/ui/flow.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement. Layout per spec section 5: three steps on one page, the answer card on top once there is a result. Import: a drop zone plus a file input, column dropdowns prefilled by `guessColumns`, and a plain summary sentence. Change form fields: label, start, end or still going, weekday checkboxes (all ticked), open-days yes/no, other events (add/remove rows); validation messages come from i18n. Charts are hand-written SVG; mark the change window as a shaded band.
- [ ] **Step 4:** Run the test file. Expected: PASS.
- [ ] **Step 5:** Run `npm run dev`, load the sample, and check the screen against the spec's mockup in a browser at desktop and 375 px widths.
- [ ] **Step 6:** Commit `feat: import, change form and answer screens`.

### Task 14: Screen: health check

**Files:**
- Create: `src/ui/HealthTab.tsx`, `src/ui/WeekChart.tsx`
- Test: `tests/ui/health.test.tsx`

**Interfaces:**
- Consumes: Task 10, Task 12.

- [ ] **Step 1: Write the failing tests:** with the sample bakery, the tab shows 6 weekday bars (Monday closed is shown as closed), the year-over-year list, and the slow-season sentence. Entering cash 5000, monthly fixed 4333.33 and margin 25% shows the `weeks` sentence with a number. With no margin it shows the `fixedOnly` sentence including the "ignores sales" note. With 10 months of data the slow-season block is replaced by the needs-more-data copy and the cushion uses the 12-week fallback copy. Inputs are never written to `localStorage` (spy on it).
- [ ] **Step 2:** Run the test file. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the test file. Expected: PASS.
- [ ] **Step 5:** Commit `feat: health check tab`.

### Task 15: Offline, build check and Spanish review

**Files:**
- Modify: `vite.config.ts` (PWA), `README.md`
- Create: `tests/build.test.ts`, `docs/spanish-review.md`

- [ ] **Step 1:** Configure `vite-plugin-pwa` with `registerType: 'autoUpdate'`, precaching all built assets, and a manifest (name "Did It Work?", `lang` en, theme colors from `styles.css`).
- [ ] **Step 2: Write the failing test** `tests/build.test.ts` (runs after `npm run build`; skipped if `dist/` is missing): `dist/index.html` keeps the CSP meta; no file in `dist/` contains `https://` except inside the SheetJS license comment; `dist/sw.js` exists.
- [ ] **Step 3:** Run `npm run build && npm test -- tests/build.test.ts`. Expected: PASS.
- [ ] **Step 4:** Check `pgrep -fl "vitest|node.*--test"`, then run the full suite once with `npm test`. Expected: all pass.
- [ ] **Step 5:** Write `docs/spanish-review.md`: a two-column table (English | Spanish draft) generated from the JSON files, with a note for GK to send it to a fluent reviewer. The Spanish ships only after that review. README: how to run, test and build, and the privacy design in three sentences.
- [ ] **Step 6:** Commit `feat: offline support, build checks, Spanish review sheet`.
