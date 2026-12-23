# Feedback, print, plan a test, did it pay, promotion: implementation plan

> For agentic workers: executed natively in the session that wrote it.

**Goal:** Ship the five pieces in the design, each tested and pushed when green.
**Architecture:** Preact components in `src/ui`, pure functions in `src/answer`, simulation in the existing worker.
**Spec:** `docs/superpowers/specs/2026-12-23-feedback-print-plan-payoff-promo-design.md`

## Global constraints

- No em dashes. Every new key in en.json and es.json, same `{params}`. The JSX text scan flags `=> word`.
- Tests: `npx vitest run --maxWorkers=1 <files>` while working; one full suite at the end (`pgrep` first).
- Commits carry no Co-Authored-By line. Real sales files are never committed.

## Review focus

- Feedback offline or blocked: the button says it could not send; the answer is unaffected.
- Plan a test on a short file (under about 4 months): a plain "needs more history" line, no table.
- Did it pay with a margin of 0, empty fields, or a negative effect: no NaN, the verdict still reads right.
- Print in Spanish: the printed page carries the Spanish answer.
- Feedback never includes sales numbers: the test inspects the request body.

### Task 1: Feedback
Files: `src/ui/Feedback.tsx`, `index.html` (hidden `<form name="feedback" data-netlify="true" netlify-honeypot="bot-field" hidden>` with `choice`, `kind`, `lang`, `comment`), AnswerView, i18n, `tests/ui/feedback.test.tsx`.
`sendFeedback(fields: Record<string,string>, fetchFn = fetch): Promise<boolean>` POSTs urlencoded `form-name=feedback&...` to `/`.
Test: the clicks send a body with `form-name=feedback`, `choice=yes`, `kind=<headline key>`, and no digits from the sales; a failed fetch shows `feedback.failed`.

### Task 2: Print
A `btn.print` button in AnswerView calls `window.print()`; `@media print` hides everything outside `.answer-card` along with the buttons. Test: clicking calls the stubbed `window.print`.

### Task 3: Plan a test
`src/answer/plan.ts`: `planTest(data: DailyData): PlanResult | { tooShort: true }`, with `PlanResult = { nWindows: number; rows: { pattern: 'every'|'alternate'; sizePct: 5|10|15; weeks: 4|8|12|null }[] }`.
Windows: up to 12 starts, evenly spaced, each with at least 56 days before it and room for the window. Data is truncated at the window's end, sales in the window on pattern weekdays are multiplied by (1+e), `estimateChange` runs, and detection is `lo90Pct > 0`. `weeks` is the first length where at least 80% of windows detect; null otherwise. Fewer than 6 windows means `tooShort`.
The worker gains `{kind:'plan'}`; the client gains `runPlan`. The UI is `PlanTest.tsx`, a collapsible card under step 1 when data is loaded.
Tests: on the bakery sample, +15% every day needs no more weeks than +5%; `tooShort` on 60 days; the UI renders a row per size.

### Task 4: Did it pay
`src/answer/payoff.ts`: `payoff(data, change, est, costPerWeek, keptPer100): { base: number; lo: number; mid: number; hi: number; verdict: 'pays'|'doesNot'|'cantTell' }`. Each value is weekly profit after the cost of goods and the change's cost.
UI: `Payoff.tsx` in AnswerView when the number is shown. Tests: the arithmetic on a hand case; the verdict at the boundaries; the UI shows money in both languages.

### Task 5: Promotion drafts
`docs/promo/substack-did-it-work.md` (gk-writing-voice skill), `docs/promo/es-grupos-de-negocios.md`, `docs/promo/where-to-list.md`. Not committed until GK has read them? No: they are drafts in the repo's docs, which is public, so keep them out of git (`docs/promo/` in `.gitignore`) until GK says publish.

### Task 6: Verify and ship
Full suite, build, build test, browser check (mobile), push, live check, then ask GK to turn on Netlify form detection.
