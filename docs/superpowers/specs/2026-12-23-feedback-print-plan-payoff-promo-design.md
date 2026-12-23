# Feedback, print, plan a test, did it pay, promotion: design

Approved by GK on 2026-12-23 ("approve, build it").

## Why

The tool works; nobody knows yet whether owners find it useful. These five pieces find that out (feedback), let the answer travel (print), cut "can't tell" answers before they happen (plan a test), answer the question owners actually have (did it pay), and bring people in (promotion).

## Goals

1. **Was this useful?** Yes / No / Confusing plus an optional comment under every answer. It goes to Netlify Forms by a same-site POST, so `connect-src 'self'` stays. It sends only the choice, the comment, the answer kind (headline key or refusal) and the language: never sales, dates or file names. GK turns on form detection in Netlify (asked before clicking).
2. **Print or save as PDF.** A button that calls the browser's print. A print stylesheet shows only the answer card. No upload.
3. **Plan a test.** With a file loaded: "Planning a change? See how long to run it." It uses the owner's own history: pretend past windows got +5%, +10% or +15%, run the same estimate the answer uses, and count how often the 90% range sits above zero. It reports the shortest of 4, 8 or 12 weeks at which that happens at least 8 times in 10, for two patterns: every day, and on alternating weekdays (Mon, Wed, Fri). It runs in the worker.
4. **Did it pay?** After an answer that shows a number: weekly cost of the change, and how much of each $100 in sales is left after the cost of goods (no default). The output is the extra profit a week at the low, middle and high effect, minus the cost, with a verdict: likely pays, likely does not, or can't tell.
5. **Promotion drafts.** A Substack post in GK's voice (the Taquería example), a short Spanish piece for local business groups, and a list of places to submit the site. Drafts only, in `docs/promo/`; nothing posted or sent.

## Non-goals and anti-goals

- No analytics, cookies or tracking scripts. Feedback is opt-in, one click.
- Plan a test never recommends a pattern the tool cannot then measure.
- Did it pay is about sales after the cost of goods, not a full profit and loss statement.

## Approaches

- Feedback: **Netlify Forms (chosen)** keeps everything on the site's own address. A Google Form or Formspree would need an outside connection and a weaker privacy promise.
- Print: **browser print with a print stylesheet (chosen)**. Drawing an image in a canvas means more code and a worse result on paper.
- Plan a test: **simulation on the owner's own data with the real estimator (chosen)**. A textbook power formula would ignore weekday mix, season and autocorrelation, which are the very things the tool adjusts for.

## My calls (correct any)

- GK's "switch it on and off every other week" became "alternating weekdays (Mon, Wed, Fri)". The tool measures a change on some weekdays and not others; it does not yet model on/off weeks, and plan a test must only suggest patterns the answer can measure.
- "Detected" means the 90% range sits above zero, the same bar as "probably up".
- Baseline sales for did it pay: average weekly sales on the change's weekdays over the 8 weeks before it started.
