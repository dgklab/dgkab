# Technical documentation

## Build

Node 22 or later.

```
npm install
npm run dev          # development server
npm test             # unit tests
npm run build        # type check, then writes Trainer-Cockpit.html
npm run e2e          # drives the built file in Chromium; needs Playwright, Python 3 and openpyxl
npm run demo:files   # rewrites demo/ relative to today
```

Preact, TypeScript and Vite, inlined into one HTML file. `scripts/finish-build.mjs` sets the content security policy (`connect-src 'none'`) and fails the build if an external reference remains. The font is Barlow (SIL Open Font License), embedded.

## Structure

| Path | Content |
|---|---|
| `src/core/xlsx-read.ts`, `xlsx-write.ts` | Small Excel reader and writer on top of `fflate` |
| `src/core/columns.ts` | Heading synonyms, detection of sheet and heading row, personal columns |
| `src/core/parse.ts` | Rows to courses: validation, duplicates, co-trainers, sessions |
| `src/core/importer.ts` | Import draft, date from file name, duplicate detection |
| `src/core/history.ts` | Matching courses between weeks, weekly changes |
| `src/core/metrics.ts` | Status rules, workload, filters, all figures |
| `src/core/insights.ts` | Insights and suggested steps |
| `src/core/store.ts`, `backup.ts` | IndexedDB, backup format |
| `src/core/demo.ts` | Fictional data set |
| `src/ui/` | Views. No figures are calculated here beyond formatting and simple sums |

`src/core` does not depend on the interface and can be reused with a server.

## Data model

A `Snapshot` is one import and is never changed after saving. It holds the date the data describes (`asOf`), the courses and the data checks. A `Course` has a `key`: its ID, or name, start date and place if there is none. See `types.ts`.

The identity that follows a course through time (`uid`) is not stored. `link()` works it out from all snapshots each time, so deleting or adding an older import corrects the history by itself. Similar courses are linked automatically when the match is strong. Uncertain ones are linked only if the user confirms, and the answers are kept in `settings.decisions`.

"Previous import" is the latest snapshot from an earlier import week. The week starts on the import day set in Settings.

IndexedDB database `trainer-cockpit`, version 1: `snapshots` (key `id`) and `kv` (settings). An import is written in one transaction, so it is stored completely or not at all.

## Calculation rules

Definitions in plain language are in the application under Settings. Points that are easy to get wrong when changing the code:

- Dates are whole day numbers, not `Date` objects, so daylight saving cannot shift them.
- Missing is `null`, never `0`. Courses without the needed values are left out of a figure, and counted where that matters.
- Hours are spread evenly over a course's training days and only those inside the period count.
- If hours are missing they come from days × full day, then from start and end time (breaks included), otherwise they are unknown.
- A trainer on a shared course is assigned all its hours unless the file states hours per trainer.
- Hybrid courses are shown as their own group, not split.
- Cancelled courses are in no figure.

## Common changes

| Change | Where |
|---|---|
| Recognise another heading | `FIELDS` in `columns.ts` |
| Recognise another format or status word | `readFormat`, `readStatus` in `parse.ts` |
| Default limits | `DEFAULTS` in `types.ts` |
| Suggested steps | `insights.ts` |
| Colours | Variables at the top of `styles.css` |

## Tests

Unit tests cover reading, validation, privacy, matching, changes and figures. `test/expected.py` recalculates the main figures from the Excel files without sharing any code with the application, and the browser test compares the two for the team and every trainer.

## Limits

- `.xls`, `.xlsb` and password-protected files are not supported.
- One user per browser. Sharing across a team needs a server, login and roles.
- If hosted, any static web server works. Data then belongs to that web address in each user's browser.
