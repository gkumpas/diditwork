# Sales-file guides, sturdier import, first screen: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Owners of Square, Clover, Toast, Shopify and Epos Now shops can find and load their sales file, and first-time visitors see how this answer differs from a POS's "% vs last period".

**Architecture:** Import gets more forgiving in `src/data` (header-row search, more date shapes, voided rows, combined yearly files, days-across-columns detection). Step 1 gains a POS chooser fed by i18n keys and `src/ui/pos.ts`. A comparison card built from the Taquería practice result sits above the steps until data loads. Copy and layout polish follow.

**Tech Stack:** Preact, TypeScript, Vite, Vitest (happy-dom for UI), PapaParse, SheetJS.

**Spec:** `docs/superpowers/specs/2026-12-23-sales-file-guides-and-first-screen-design.md`

## Global Constraints

- Static, browser-only; CSP `connect-src 'self'`; no new network calls (`tests/build.test.ts` checks).
- Every new string in both `src/i18n/en.json` and `src/i18n/es.json`, same keys, every English `{param}` kept in Spanish, no em dash.
- No literal text in JSX (`tests/i18n` scans `src/ui/*.tsx` with `/>\s*[A-Za-z...]{2,}/`; avoid `=> word` arrow bodies).
- Tests: `npx vitest run <files>` while working; before any run check `pgrep -f "[v]itest|[n]ode.*--test"` and wait if busy; one full suite at a time; Vitest max 2 workers.
- Commits: no Co-Authored-By or AI lines.
- Practice-file answers must not change (`tests/practice/practice.test.ts` stays green).

## Review Focus

1. A per-transaction file with a "Total" (tax + tip) and a "Net Sales"/"Amount" column: the import must pick the net/amount column.
2. A report with 1-3 title lines above the header: must load as if they were absent.
3. Two yearly exports that overlap by a few days: overlap counted once, and the owner told.
4. A daily-summary CSV with days across columns: a clear message, never a wrong answer.
5. Spanish weekday-prefixed dates ("martes, 23 de diciembre de 2026"): must parse.

---

### Task 1: More date shapes

**Files:** Modify `src/data/parseDate.ts`; Test `tests/data/parseDate.test.ts`

- [ ] Add failing cases to `parseDate.test.ts`:
  `'Dec 23, 2026 2:15 PM'`, `'Tue, Dec 23, 2026'`, `'Tuesday, December 23, 2026 14:15'`, `'23-Dec-2026 02:15 PM PST'`, `'23-dic-2026'`, `'martes, 23 de diciembre de 2026'`, `'12/23/26 2:15 PM'` all `→ '2026-12-23'`; `'Total'`, `'Dec 2026'`, `'Tue'` `→ null`.
- [ ] Run, see failures.
- [ ] In `parseDate`: strip a leading weekday word (English or Spanish, full or 3-letter, optional comma); for the month-name patterns allow an optional trailing time/zone (`(?:[\sT].*)?$`); add D-Mon-YYYY with `-` or `/` separators.
- [ ] Run `npx vitest run tests/data` and `tests/practice`; all pass.
- [ ] Commit `import: accept weekday prefixes, times after month-name dates, D-Mon-YYYY`.

### Task 2: Header row search, column words, voided rows, days across columns

**Files:** Modify `src/data/parseFile.ts`, `src/data/guessColumns.ts`, `src/data/toDaily.ts`; Test `tests/data/import.test.ts`

**Interfaces (produces):**
- `findHeaderRow(matrix: (string|number|null)[][]): number` in `parseFile.ts`: index of the first of the first 15 rows for which `guessColumns` (on that row as headers and the rows below) finds both columns and at least half of the next 20 non-empty rows parse as dates in the date column; `0` if none qualifies. `fromMatrix` uses it, so `parseCsv`/`parseXlsx` return the table starting at the found header.
- `daysAcross(t: RawTable): boolean` in `guessColumns.ts`: true when 7 or more header cells parse as dates.
- `voidColumn(headers: string[]): number` in `guessColumns.ts`: index of a header equal (after `norm`) to `voided` or `void`, else `-1`. `toDaily` skips rows whose value there is `true`/`yes`/`1`/`y` (case-insensitive).
- `DATE_WORDS` gains `opened`, `created`, `datetime`; `SALES_WORDS` becomes `['net sales','net','nett','total sales','sales','amount','total','ventas netas','ventas']`.

- [ ] Failing tests in `import.test.ts`:
  - title lines: `'Sales report\nJun 1 2025 - May 31 2026\nDate,Net Sales\n2025-06-03,512.40\n2025-06-04,498.00\n'` → headers `['Date','Net Sales']`, 2 rows.
  - Square-like: headers `Date,Time,Time Zone,Gross Sales,Discounts,Service Charges,Net Sales,Gift Card Sales,Tax,Tip,Partial Refunds,Total Collected,Fees,Net Total` → picks `Date` and `Net Sales`.
  - Toast-like: `Order Id,Opened,Amount,Tax,Tip,Total,Voided` with one `True` row → picks `Opened` and `Amount`; `toDaily` total excludes the voided row.
  - Epos-like: `DateTime,Nett,VAT,Gross` with `12/23/2026 00:00` dates → picks `DateTime` and `Nett`.
  - days across: `'Metric,2025-06-01,2025-06-02,...,2025-06-07\nNet sales,1,2,3,4,5,6,7'` → `daysAcross` true.
  - existing fixtures `square_items.csv`, `shopify_daily.csv` still pick the same columns.
- [ ] Run, see failures. Implement. Run `tests/data tests/practice`; pass.
- [ ] Commit `import: find the header row, prefer net/amount, skip voided rows, detect days across columns`.

### Task 3: Several files at once

**Files:** Create `src/data/combine.ts`; Test `tests/data/combine.test.ts`

**Interface (produces):** `combineTables(tables: RawTable[], cols: {date:number;sales:number}): { table: RawTable; overlapDays: number } | { error: 'data.mixedFiles' }`. Headers must match exactly (after trim) across tables, else the error. Rows of later tables whose parsed date already appears in an earlier table are dropped; `overlapDays` counts distinct dropped dates.

- [ ] Failing tests: two tables, same headers, overlapping on 3 dates → `overlapDays 3`, each overlapping date's total equals the first table's; different headers → `{ error: 'data.mixedFiles' }`; one table → unchanged, `overlapDays 0`.
- [ ] Implement; run `tests/data`; commit `import: combine several exports of the same report`.

### Task 4: Step 1 UI: several files, clearer messages, the POS chooser

**Files:** Create `src/ui/pos.ts`, `src/ui/SalesFileHelp.tsx`; Modify `src/ui/ImportStep.tsx`, `src/ui/Guide.tsx`, `src/ui/styles.css`, `src/i18n/en.json`, `src/i18n/es.json`; Test `tests/ui/salesfile.test.tsx`

**Interfaces:**
- `pos.ts`: `export const POS = [{id:'square',checked:false},{id:'clover',checked:false},{id:'toast',checked:false},{id:'shopify',checked:false},{id:'epos',checked:false},{id:'sheet',checked:true}] as const; export type PosId = typeof POS[number]['id'];` Keys: `pos.<id>.name`, `pos.<id>.steps` (array-free: `pos.<id>.step1`..`stepN`, N in `POS_STEPS[id]`), `pos.<id>.note`. Shared keys: `pos.title` ("Where do I get this file?"), `pos.checked`, `pos.unchecked` (with `{pos}`).
- `SalesFileHelp({ initial?: PosId })`: a `<details>` whose body is a row of `aria-pressed` chips and the chosen system's numbered steps, note and status line.
- `ImportStep`: `<input multiple>`; drop handles all files. One file: as now. Several: parse each, guess columns on the first, `combineTables`; show `data.mixedFiles` on error, `data.overlap` (`{n}`) when `overlapDays > 0`. `daysAcross(table)` → error `data.daysAcross`. Replace `data.whatFile` text with "One column of dates and one of sales. Several yearly files can go in together."
- Guide step 1 body points to the chooser ("Use 'Where do I get this file?' on the first step").
- Step text comes from the spec's research table; Epos Now steps from the Epos Now research.

- [ ] Failing UI test: open the chooser, pick Toast, see its step 1 text and the unchecked line naming Toast; pick "My own spreadsheet", see the checked line; load two CSV `File`s overlapping by 2 days → summary shows the overlap message; a days-across file shows `data.daysAcross`.
- [ ] Implement; run `tests/ui tests/i18n`; commit `step 1: where to get the file, several files at once, plain messages`.

### Task 5: The first screen shows the difference

**Files:** Create `src/ui/Compare.tsx`, `src/ui/heroNumbers.ts`; Modify `src/ui/App.tsx`, `src/ui/styles.css`, i18n; Test `tests/practice/hero.test.ts`, `tests/ui/flow.test.tsx`

**Interfaces:**
- `heroNumbers.ts`: `export const HERO = { rawPct: 8, effectPct: 13, loPct: 11, hiPct: 15 } as const;`
- `Compare({ onTry(): void })`: card with `hero.title`, the two rows (`hero.posSays` `{pct}`, `hero.weSay` `{pct}{lo}{hi}`), `hero.adjusts`, `hero.cantTell`, the promises line `hero.promises`, button `hero.try` calling `onTry`.
- `App` renders `<Compare>` above `<Progress>` on the answer tab when `!data && !result && !busy`; `onTry` sets `pendingDemo = 'taqueria'`.

- [ ] Failing `hero.test.ts`: run the Taquería practice file through `toDaily` + `analyzeChange` with its practice change; `Math.round(breakdown.rawPct) === HERO.rawPct`, `Math.round(estimate.effectPct) === HERO.effectPct`, `Math.round(lo90Pct) === HERO.loPct`, `Math.round(hi90Pct) === HERO.hiPct`.
- [ ] Failing flow test: card visible on load; its button opens the Taquería; card gone once data is loaded.
- [ ] Implement; run `tests/practice/hero.test.ts tests/ui`; commit `first screen: compare a POS % change with this answer`.

### Task 6: Polish

**Files:** Modify `src/i18n/*.json`, `src/ui/styles.css`, `src/ui/AnswerView.tsx`; Test `tests/ui/flow.test.tsx`

- [ ] `app.tagline`, `app.privacy`, footer and any "computer" wording → "phone or computer" ("teléfono o computadora").
- [ ] Progress labels one line at 375 px (`white-space: nowrap`, smaller gap; check in the browser pane at the mobile preset).
- [ ] Answer: when a raw number exists, render a two-cell `.compare-row` ("A simple before/after says {pct}" | "After weekdays, season and growth: {pct}") in place of the single `answer.rawSays` line; flow test asserts both cells.
- [ ] Run `tests/ui tests/i18n`; commit `polish: phone wording, one-line steps, side-by-side answer`.

### Task 7: Spanish bookkeeping

**Files:** Create `docs/spanish-reviewed-keys.txt` (the 294 keys present at the 2026-12-23 review, from commit 3a44833's `es.json`); Modify `tools/spanish_review.mjs`, `tests/i18n/i18n.test.ts`

- [ ] Sheet gains a `Reviewed` column: `yes` for keys in the snapshot, `new` otherwise; status line counts new keys.
- [ ] Test: every key in the snapshot exists in `es.json`.
- [ ] Regenerate the sheet; commit `spanish sheet: mark keys added after the 2026-12-23 review`.

### Task 8: Verify and ship

- [ ] Full suite once (`pgrep` first), `npm run build`, `npx vitest run tests/build.test.ts`.
- [ ] Browser pane at the mobile preset: first screen, chooser, Taquería, answer; then desktop.
- [ ] Push; wait for the Netlify deploy; check the live page shows the comparison card.
- [ ] If GK has sent a real Epos Now export: add it (anonymised check only, not committed if it holds real sales) as a local test, and flip `epos.checked` only if it loads and picks the right columns.
