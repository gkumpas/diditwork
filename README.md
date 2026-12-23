# Did It Work?

A static, browser-only web app that tells small shop owners whether a change
(a promo, a price) moved their sales.

## Commands

- Run: `npm run dev` starts the dev server.
- Test: `npx vitest run` runs the whole suite. Vitest is set to at most 2 workers because this Mac has 16 GB of memory; check that no other test run is going first (`pgrep -fl "[v]itest|[n]ode.*--test"`). While working, run only the files you touch, for example `npx vitest run tests/build.test.ts`.
- Build: `npm run build` type-checks and writes `dist/`, including the service worker (`sw.js`) that makes the app work offline. `tests/build.test.ts` checks that output and is skipped when `dist/` is missing.
- Practice files: `node tools/make_practice.mjs` rebuilds the four made-up shop files in `src/practice/files/` (the same bytes every run). The app opens them in one click (loaded on demand, kept out of the offline install) and the Guide offers them as downloads; `src/ui/practice.ts` lists what to enter for each and the answer to expect, and `tests/practice/practice.test.ts` checks that each file really gives that answer. If you change the analysis and that test fails, update the Guide copy, not just the test.
- Spanish review sheet: `node tools/spanish_review.mjs` regenerates `docs/spanish-review.md`. A fluent speaker checked all of the Spanish on 2026-12-23; new or changed Spanish needs a fresh check before it ships.

## Hosting

The live site is https://diditwork.gkumpas.com, hosted on Netlify (project `diditwork-gk`). Netlify builds from this GitHub repo: every push to `main` runs `npm run build` and publishes `dist/`, using the settings in `netlify.toml`. Run the tests before pushing, because Netlify only builds; it does not run them.

The build uses the default base path (`/`), so serve `dist/` from the root of a domain. To host under a subpath, set `base` in `vite.config.ts`.

## Privacy design

Your sales file is read and analyzed inside your browser; the page has no server calls for data, and its Content-Security-Policy (`connect-src 'self'`) blocks requests to other sites. There are no analytics, no cookies and no outside fonts or scripts, and the only thing stored on your device is your language choice (`diw.lang` in localStorage). The build test checks that the built files contain no outside web addresses and no network calls beyond a short, explained allow-list.
