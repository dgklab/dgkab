# Stillwood Valley – working notes for Claude

## Always propose the next iteration

At the end of every iteration (and whenever an answer leaves the work at a
natural stopping point), finish the reply with a proposal for the next
iteration:

- a version number and a short theme,
- 2–4 concrete items, each with its backlog id (from docs/BACKLOG.md or the
  audit in docs/audit/index.html), why it comes next, and how we will know it
  is done (acceptance criteria or a measurable target),
- anything only the user can do (playtests, measurements on an iPhone,
  trademark checks), kept apart from what Claude can build.

The user says "Börja med nästa iteration" to start it. Reply in the user's
language (usually Swedish); the game's own texts stay in English.

## Conventions

- Plain ES modules, no build step. `npm test` must pass; `npm run budget`
  must stay within its draw-call budget; `npm run sound`, `npm run newcomer`, `npm run restless`, `npm run title` and `npm run a11y`
  must pass.
- iOS and web only, no Android. Haptics go through
  `window.webkit.messageHandlers.haptic`.
- No pay-to-win, loot boxes, dark patterns or punishment for breaks.
- Every iteration updates CHANGELOG.md, docs/BACKLOG.md and docs/DEVLOG.md,
  bumps the version (package.json, src/data/version.js, the `?v=` in
  index.html) and keeps the `claude:search` meta in index.html accurate.
- Saves are versioned (core/state.js); a format change needs a migration
  and a test. Old `everwood.*` storage keys must keep loading.
- No GQI score is raised without evidence from real playtests.
