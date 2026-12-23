# Sales-file guides, sturdier import, and a first screen that shows the difference

Date: 2026-12-23. Approved by GK the same day ("approve, build it").

## Why

GK does not yet know whether Did It Work? is useful to shop owners. Two things stand between a shop owner and a first answer:

1. **Getting the file out.** Owners know their POS, not CSV files. The app currently promises that "exports from Square, Shopify, Clover and Toast" work; nobody has checked that, and research (below) shows several likely layouts would fail today.
2. **Seeing why it is worth the bother.** Every tool an owner already has (Square, Clover, Toast IQ, Shopify, Lightspeed, ChatGPT/Julius on an upload, QuickBooks) answers "did it work?" with this-period-vs-last-period % change, sometimes summarised by an AI. None allows for weekday mix, season or the shop's own growth; none gives a range or says "can't tell". The tools that do it properly (Google CausalImpact, Meta GeoLift) need R and comparison series. The current first screen does not show this difference.

## Goals

- An owner of a Square, Clover, Toast, Shopify or Epos Now shop can find the right export in under two minutes, in English or Spanish.
- Files with the layouts we expect from those systems load without the owner editing them.
- When a file cannot be read, the message says what is wrong and what to do, in plain words.
- A first-time visitor sees, before loading anything, how this answer differs from "+8% vs last month", and the three promises: it allows for weekday/season/growth; it says when it can't tell; it is free, bilingual, needs no account, and the sales never leave the phone or computer.

## Non-goals

- No POS connection or sign-in (would need a server and break the data-stays-on-your-device promise).
- No item-level, profit or multi-store analysis.
- No analytics or tracking.

## Anti-goals (a failure even if it works)

- A guide that claims "this works" for a layout nobody has checked.
- An importer that silently picks the wrong column (for example a total that includes tax and tip) and gives a confident wrong answer.
- A hero that oversells: the comparison numbers on the first screen must be the app's real output on a practice shop, not invented.

## Approaches considered

- **A. Guides plus a forgiving importer plus a first screen that shows the difference (chosen).** Guides age when POS menus change; a forgiving importer keeps working. The hero uses the app's real Taquería practice output.
- **B. Guides only.** Cheapest, but research says several expected layouts fail today, so owners would follow the guide and hit an error.
- **C. Connect to POS accounts through their APIs.** Rejected: needs sign-ins, a server and stored tokens, which breaks the privacy promise that is one of the app's three real differences.

## What research found (2026-12-23)

Official help pages document click paths but not exact column names for any of the four big systems.

| POS | Export the guide points to | Known risk |
|---|---|---|
| Square | Dashboard › Transactions (or Orders & payments › Transactions) › Export › Transactions CSV; one row per sale; reported headers start `Date, Time, Time Zone, Gross Sales, Discounts, Service Charges, Net Sales, ...` | The daily Sales summary CSV may put days across columns |
| Clover | Reports › Sales report › custom range (one year at a time) › View by: Daily sales › Options › Export | One year per file; longer ranges may be emailed |
| Toast | Reports › Sales › Sales breakdown, grouped by "Sale Date" › download (CSV/XLS); needs "Sales Reports" permission | Order-level files call the date "Opened"; "Total" includes tax and tip; voided orders marked in a "Voided" column |
| Shopify | Analytics › Reports › Total sales over time › Custom range › Dimensions: day › ⋯ › Export › CSV | Report shows at most 1,000 rows (about 2.7 years of days) |
| Epos Now | Back Office › Reporting › Downloader › Accounting › Tax Summary › + Generate › Start/End date › Generate › Reports Hub › download (CSV, one row per day; reaches back further than live reports). Headers documented as `DateTime`, `Nett`, `VAT`, `Gross`. Fallback: Reporting › Sales Reports › Time Period › Custom › CSV at the bottom | Header words `DateTime` and `Nett` are not matched today; date format on US accounts undocumented (UK help centre); Fireworks Now uses it, so GK can export a real file |

Reading the importer code, these fail today: a title line above the header row; "Dec 23, 2026 2:15 PM" (time after a month-name date); weekday prefixes ("Tue, Dec 23, 2026"); "23-Dec-2026 02:15 PM PST"; a date column named "Opened"; several yearly files; days laid out across columns.

## Design

### 1. Sturdier import (src/data)

- **Header row search.** Look at the first 15 rows and use the first row where a date column and a sales column are both found and most of the following rows parse as dates. Lines above it (report titles, date ranges, store names) are ignored.
- **Dates.** Also accept: a leading weekday name ("Tue, Dec 23, 2026", "martes 23 de diciembre de 2026"); a time and time zone after any supported date ("Dec 23, 2026 2:15 PM", "23-Dec-2026 02:15 PM PST"); D-Mon-YYYY with dashes.
- **Columns.** Date words add "opened", "created" and "datetime"; sales words add "nett" right after "net". Sales words, best first: net sales, net, total sales, sales, amount, total. "Amount" ranks above "total" because order files use "Total" for the amount with tax and tip.
- **Voided rows.** If a column is named "voided" or "void", rows whose value is true/yes/1 are skipped.
- **Several files.** The file picker accepts several files at once (one per year is what Clover and Square push owners to). Files with the same header row are combined. A date that appears in more than one file is counted once, from the first file that has it, and the owner is told how many days overlapped. Files with different headers get a plain message asking to load one at a time.
- **Days across columns.** If the header row holds seven or more dates, say so plainly and suggest the per-day or per-transaction export for that POS.
- **Messages.** Every failure names the problem and the next step, in both languages.

### 2. "Where is my sales file?" (step 1)

Under the drop box: "Where do I get this file?" opens a row of choices: Square, Clover, Toast, Shopify, Epos Now, My own spreadsheet. Picking one shows numbered steps for that system (from the table above), what the file should contain, and a status line: "Checked with a real file" only for a system tested against a real export; otherwise "We have not seen a real file from {pos} yet. If it does not load, the message will say why." The Guide's step 1 links to the same help. Steps live in en.json/es.json; a small `src/data/pos.ts` (or `src/ui/pos.ts`) lists the systems, their key prefix and checked status. The current claim in `data.whatFile` is replaced.

### 3. First screen that shows the difference

Before any file is loaded, above the steps, a compact comparison card using the app's real Taquería practice result:

```
Your POS compares months:   +8% vs before
Did It Work? says:          Yes. About +13% (likely +11% to +15%)
                            after taking out weekdays, the season and your growth.
                            When the evidence is weak, it says "Can't tell".
Free · English and Español · no account · your sales stay on your phone or computer
[See it on a made-up shop]   (button opens the Taquería practice shop)
```

The numbers are read from the practice test's expectations, and a test pins them so the card can never drift from what the app really says. The card hides once a file or shop is loaded.

### 4. Polish

- "computer" becomes "phone or computer" in the privacy lines.
- Progress step labels fit on one line at 375 px wide.
- On the answer screen, the raw before/after and the adjusted answer sit side by side ("A simple before/after says +8%" | "After weekdays, season and growth: +13%").
- Bilingual throughout; no em dashes; tests that scan for literal JSX text keep passing.

### 5. Spanish

GK reviewed all 294 Spanish strings on 2026-12-23. New strings get a Spanish draft; the review sheet marks which keys were added after the review so a reviewer checks only those (a snapshot of the reviewed keys is kept in `docs/spanish-reviewed-keys.txt`).

## Constraints

- Static, browser-only; CSP `connect-src 'self'`; no new network calls.
- Tests: at most 2 vitest workers; one full suite at a time across sessions (`pgrep` first); run only touched test files while working.
- Commits carry no Co-Authored-By or AI lines (GK 12-07).
- Netlify deploys on push to `main`; run tests before pushing.

## Left to the builder

- Exact wording of messages and guide steps, within the voice of the existing copy.
- Visual details of the comparison card and the POS chooser, within the existing gkumpas.com palette and components.
