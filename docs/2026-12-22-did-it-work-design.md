# Did It Work? Design

*Working name. Written 2026-12-22 from a brainstorming session with GK, then revised after an independent builder check. Status: awaiting GK's approval.*

## 1. Intent and why

GK saw *dofile*, a free, open-source engine that runs Stata `.do` files in the browser without a license, and liked the move it makes: take something expensive and locked away and make it free, private and installable by nobody. This project makes the same move with **applied economic reasoning** instead of a software license.

The user is a **small shop owner with daily sales data** (a bakery, a café, a boutique). They are not a numbers person. They change things all the time (a promo, a price, new hours, a hire, a sign) and then guess whether it worked from raw before/after numbers, which are usually misleading. An applied economist would control for weekday, season and trend, check whether the "effect" is bigger than ordinary noise, and say how sure we can be. Nobody does that for a shop owner. This tool does.

What makes it different from "chat with your data" tools: **honesty is the product.** Other tools say "your promo raised sales 31%." This one says "the raw numbers say +31%, but most of that is weekends and March; the promo itself is about +6%, somewhere between +1% and +11%."

## 2. Users and their questions

Primary user: a small shop owner who can export daily sales from a register system (Square, Shopify, Clover, Toast) or keeps them in a spreadsheet.

In order of priority:

1. **"Did this change work?"** (GK confirmed this comes first.) The owner names a change and the dates it ran.
2. **Business health check** (GK's "financial wellness", inside the same tool, not a separate one). From the same sales data:
   - *What's my normal?* A typical week by weekday, with a band, so a bad week is recognizable.
   - *Am I growing, or is it the season?* Same-period year-over-year change, once there is more than a year of data.
   - *How long is my slow season, and is it getting worse?*
   - *Cash cushion* (my proposal): if the owner optionally types monthly fixed costs and cash on hand, show how many weeks of the slow season the cash covers. Sales data alone cannot answer this, so these two inputs are optional and stay in the browser.

## 3. Goals, non-goals, anti-goals

**Goals**
- A shop owner with no statistics gets a correct, plain-English answer to "did this change work?" in under two minutes from opening the page.
- The answer always shows: the raw before/after number, the adjusted estimate, a range, a confidence label, *why* the two numbers differ, and what would make the answer clearer.
- Data never leaves the owner's computer. No account, no install, free.

**Non-goals (version 1)**
- Free-form English questions or AI-written answers (that is option B, a possible later upgrade).
- Bookkeeping, taxes, inventory, forecasting, or anything about individual products.
- Multi-location or multi-shop comparison.
- Personal or household finance.

**Anti-goals (failure even if it technically works)**
- A confident answer the data cannot support. When the data cannot separate the change from season or noise, the tool says so plainly and does not produce a headline number.
- Jargon on the main screen ("coefficient", "p-value", "HAC", "regression"). A "show the math" panel may use it.
- Lecturing or moralizing about the owner's business.
- Any upload of the owner's data, including analytics that capture data values.

## 4. Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| **A** | Static web page, all math in the browser, the question asked through a short form (what changed, when it started, when it ended) | No free-form chat; fully private, free to host, nothing to maintain | **Chosen by GK** |
| B | A, plus an AI model that writes the explanation and parses free-form questions; only results, not data, are sent | Reads more naturally; needs a small server for the API key, costs per use, weaker privacy promise | Possible later upgrade on top of A |
| C | Python server with statsmodels | Easiest math; data leaves the owner's computer and hosting costs money, against the core idea | Dropped |

Why A fits: "did this change work?" reduces to a label and two dates, so a short form is clearer than a chat box and never misreads the question.

## 5. What the owner sees

**Step 1, bring data.** Drop a CSV or Excel file, or click "try it with a sample bakery". The tool guesses the date column and the sales column and shows them for confirmation, with a small chart of the whole series. It reports what it found: "412 days, Jan 3 2025 to Feb 18 2026, 31 days with no sales (treated as closed)."

**Step 2, describe the change.** Fields: *What did you change?* (free text, used only as a label), *Started on*, *Ended on* (or "still going"), *Which days did it apply to?* (weekday checkboxes, all ticked by default, so a weekend-only promo or a Tuesday happy hour is coded correctly), *Did this change which days you're open?* (yes/no; see section 6), and an optional "Anything else unusual in this period?" list of other dated events (a road closure, a festival) that the model treats as separate controls.

**Step 3, the answer.**

```
Did my 20%-off weekend promo (Mar 8–24) work?

Short answer: Probably a little. About +6% (likely between +1% and +11%).
The raw numbers say +31%.

Why the raw number misleads
  • Promo days were mostly weekends, which run 22% above weekdays anyway
  • March is up every year in your data (+8% last year, no promo)

How sure is this?  Moderately. Changes this size show up by chance
in about 1 of 12 random promo-shaped windows in your data.

What would make this clearer: run it again on alternating weekends
for 6 weeks, so promo and non-promo weekends can be compared.

[Show the math]
```

**Health check tab.** Typical week chart with a normal band; year-over-year line (if more than 13 months of data); slow-season summary; optional cash-cushion calculator.

## 6. The method

All in the browser, in TypeScript.

**Data preparation**
- One row per calendar day. Multiple rows on a day (transaction-level exports) are summed. Missing days and zero-sales days are treated as closed and dropped from the model, and reported to the owner.
- Refunds: net them into the day's total. A day whose total is zero or negative cannot enter a log model, so it is dropped from the model and listed for the owner.
- Outliers: flag days more than 4 robust standard deviations from their weekday median; report them, keep them in the main estimate, and show the estimate without them in "show the math" if it changes the headline.

**Main model** (ordinary least squares on log daily sales):

log(sales_t) = day-of-week effects + season term + trend + holiday flags + other-event flags + β · change_on_t + error

- *change_on_t* is 1 on days inside the change window that fall on the ticked weekdays, 0 otherwise.
- *Days after an ended change* are left out of the estimation by default, because prices, signs and hires often carry over after the "end" date. The estimate is therefore a before-vs-during comparison. "Show the math" also reports the version that counts post-end days as comparison days. A "still going" change is a break on top of the trend.
- *Season term:* with 24+ months of data, month-of-year effects. With 13 to 23 months, a smooth seasonal curve (two pairs of sine and cosine terms in day of year) instead, because single-appearance months cannot be separated from the trend. Under 13 months, no season term, and the seasonal warning below applies. The "+8% last year, no promo" style of bullet appears only when the same calendar period exists in an earlier year.
- *Trend:* linear in time; add a quadratic term only when the data covers more than two years.
- *Holidays:* US federal holidays plus the main retail days (Black Friday, Christmas Eve, Valentine's Day, Mother's Day), each its own flag.
- *Standard errors:* Newey-West with a Bartlett kernel and a lag of 7 rows (open days; with closed days dropped this is about one week), no small-sample correction, matching statsmodels `cov_type="HAC", cov_kwds={"maxlags": 7}`. Ranges use t critical values with n − k degrees of freedom, which widens them in short samples.
- *Reported effect:* exp(β) − 1 as a percent, with a 90% range. 90% rather than 95% because the audience reads "likely between", and the range is a decision aid, not a publication test. The method panel says so.

**Changes to which days the shop is open.** When the owner answers yes to *Did this change which days you're open?*, the per-day model is the wrong outcome (it measures sales per open day, which can move the opposite way to total revenue). The tool then fits the same model on weekly totals (closed days count as zero), with week-of-year season and holiday-week flags, and reports the change in weekly revenue. If fewer than 8 weeks exist on either side, no headline number.

**Raw comparison:** mean daily sales during the change vs the same-length window just before it. The gap between raw and adjusted is decomposed in a fixed order (weekday mix, then season, then trend, then holidays and other events), each piece measured as the change in the model's predicted mean when that component is switched off. Whatever is left (including the difference between arithmetic and geometric means) is shown as "other". Bullets are drawn only for pieces larger than 3 percentage points, so the bullets always come from actual numbers and the parts add up to the gap.

**Placebo check (the honesty engine):** re-run the model with the change pattern (same length, same ticked weekdays) moved to every possible start date in the pre-change data, excluding any window that overlaps the real one. For each fake window, record β divided by its standard error. Report the share of fake windows whose value is at least as large *in absolute size* as the real one. This becomes the "shows up by chance in about 1 of N windows" line. At least 20 fake windows are needed for a placebo share; with fewer, the label comes from the 90% range alone and the line says the data is too short for the chance check.

**Turning the two measures into a headline.** The 90% range and the placebo share can disagree. Rule (GK agreed 2026-12-22): the label is the more cautious of the two, and under "Can't tell" no headline number is shown.

| | Range excludes 0 | Range includes 0 |
|---|---|---|
| Placebo share < 5% | "Fairly sure" | "Moderately" |
| Placebo share 5% to under 20% | "Moderately" | "Can't tell" |
| Placebo share 20% or more | "Can't tell" | "Can't tell" |

Under "Can't tell", the headline number is hidden: the answer says "This data can't tell whether it worked", shows the range ("anywhere from −9% to +15%"), and moves straight to "what would make this clearer". The short-answer phrase follows the label and the sign: "Fairly sure" gives "Yes, about +X%" (or "No, it lowered sales about X%"); "Moderately" gives "Probably a little, about +X%"; a range entirely inside −3% to +3% gives "Little or no effect".

**Refusal and warning rules**
- Fewer than 28 open days before the change, or fewer than 7 open days during it: no headline number. Explain what is missing and how much more data is needed.
- Less than 13 months of data: a seasonal caveat always appears in "How sure is this?". If the change touches November 15 to January 5 (the retail season), the label is capped at "Moderately" and the tool says how many more months of data would remove the cap.
- Bad-month bounce: fit the model on data that leaves out the 28 days before the change and the change itself; if those 28 days ran more than 10% below that model's prediction, warn that slow stretches tend to bounce back on their own and part of the effect may be that.
- Overlapping events: if another listed event overlaps the change by more than half its length, say the two cannot be separated.

**Health check math**
- Typical week: median and interquartile range of sales by weekday over the most recent 12 weeks, seasonally adjusted when 13+ months exist.
- Growth: same-month year-over-year change, adjusted for the number of each weekday in the month.
- Slow season: months whose seasonal effect is below average; report length and depth. Whether it deepened compared with the previous year comes from a separate comparison of each slow month with the same month a year earlier (weekday-adjusted), shown only when 25+ months exist.
- Cash cushion, all in weekly units: weekly fixed costs = monthly fixed costs × 12 ÷ 52; expected slow-season weekly gross profit = typical slow-season weekly sales × gross margin. Weekly shortfall = fixed costs − gross profit. If the shortfall is positive, show "your cash covers about N weeks of slow season" (cash ÷ shortfall). If it is zero or negative, say "your slow-season sales cover your fixed costs; your cash is a cushion for surprises". Gross margin is optional; without it, show only how many weeks of fixed costs the cash covers, and say that this ignores sales.

## 7. Constraints

- Static site: HTML, CSS and TypeScript, built to plain files. No backend, no account, no cookies beyond local storage of the owner's own settings.
- Works offline after first load. Works on a laptop browser; usable on a phone for reading results (data entry on a laptop is fine).
- File import: CSV and Excel (.xlsx). Must handle the daily-summary and transaction exports of Square and Shopify at minimum, and a hand-made two-column sheet.
- No analytics that capture data. A page-view counter without data values is acceptable later.
- US shops only in version 1: US holidays, US date order (MM/DD) when a date is ambiguous, dollars.
- **English and Spanish from the start** (GK). A language switch on every screen, defaulting to the browser's language. Every user-facing string lives in translation files from day one; no text is hard-coded in components. The Spanish is written for US Spanish speakers by someone fluent (reviewed, not machine-only), at the same plain reading level. Column guessing also recognizes Spanish headers (Fecha, Ventas, Total). Holiday names and the sample bakery appear in both languages.
- Plain language at about an 8th-grade reading level on the main screens, in both languages.

## 8. Decided

- Audience: small shop owners with daily sales (GK).
- First question: "did this change work?" (GK).
- Financial wellness lives inside the same tool as a business health check, not as a separate tool (GK).
- Build approach A (GK).
- When the evidence is weak, hide the number: the more-cautious-of-the-two label rule, and no headline number under "Can't tell" (GK).
- English and Spanish in version 1, US shops only (GK).

## 9. My calls (GK may overrule)

- Working name "Did It Work?" and project folder `Other/03_Business_ideas/Business Ideas/DidItWork/`.
- The placebo-window check (absolute t-statistic, at least 20 windows) as one basis for the confidence label, combined with the 90% range by the more-cautious-of-the-two rule.
- Weekday checkboxes on the change form; weekly totals for changes to open days.
- Post-end days left out of the main estimate (carry-over); smooth seasonal curve for 13 to 23 months of data; a fixed retail-season cap under 13 months.
- The raw-vs-adjusted decomposition order and the "other" piece.
- 90% ranges on screen.
- The cash-cushion calculator with optional typed-in inputs.
- A built-in synthetic sample bakery dataset (clearly labeled made up) so people can try it without their own data.
- TypeScript with Vite as the build tool; CSV parsing with PapaParse and Excel parsing with SheetJS; my own small OLS and Newey-West code rather than a heavy statistics library.
- The statistics code is checked against Python statsmodels on fixture datasets so the browser numbers match a standard econometrics package to four decimal places.

## 10. Left to the builder

- UI framework (plain DOM, Preact or Svelte), styling and chart drawing, as long as the result is small and fast.
- Exact column-guessing heuristics and how register exports are recognized.
- Holiday list implementation details.
- File layout, test framework and project structure.
- Hosting (any static host); GK decides where to publish when it is ready.
