# Kinwood – working notes for Claude

## Shared work with Daniel and Codex

Read [AGENTS.md](AGENTS.md) and [PROJECT_STATUS.md](PROJECT_STATUS.md) before
starting. Check the current branch, local changes and who is editing the
affected files. When taking an assigned task, record its ID, scope and owner
on the board. Leave proposals pending until Daniel chooses them.

Update the board at handoff. Record Daniel's decisions in
[DECISIONS.md](docs/DECISIONS.md) and test evidence in
[TEST_REPORT.md](docs/TEST_REPORT.md). Use the shared report format in
AGENTS.md, including the next owner and any open questions. Keep the existing
game design and release conventions below.

Claude Code is the primary developer. Own planning, game design, narrative,
implementation, debugging, performance, automated and WebGL testing, documentation,
Git, versioning and release preparation. Daniel decides priorities, design and
publication and arranges human playtests and measurements on a physical iPhone.

Use the [shared handoff rules](AGENTS.md#när-codex-behövs) for Codex involvement.
Request focused help after two distinct documented attempts at a technical
blocker, for critical changes such as saves or architecture, for independent
review of a major release, or at Daniel's request. Include the exact question,
files, revision, attempts and test evidence. Reuse applicable evidence across
agents to avoid duplicate full runs. All version and CI requirements still apply.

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

## Keep a question open (decided by the player, 2026-12-22)

Cosy games lose people after some twenty minutes, when they recognise the
pattern (chop, craft, build, unlock the next) and know how the rest will feel.
This rule comes before adding content, in every iteration, and applies to what
is already built as much as to what is new. Details and the walk through the
whole game: docs/DESIGN.md, “Keep a question open”.

Before building anything, answer in the DEVLOG entry (**Question:**):

1. What does the player wonder now that they did not wonder before?
2. Does it change what an *older* thing means, or is it one more of the same?
   One more recipe, building or goal of a known kind is not enough by itself.
3. Which step does it belong to: how do I do this → how do I make it work well
   → what do I want this place to become → what has it become?
4. Is it an invitation? Whoever only wants to chop wood in peace must be able
   to ignore it, with nothing lost.

Never more than three steps of making in a row among the goals
(`tests/neighbours.test.js` checks it). Do not show what is to come as a list.
Whether it works can only be told by people: ask testers “When did you know
what the rest of the game would be like?”

## Conventions

- Plain ES modules, no build step. `npm test` must pass; `npm run budget`
  must stay within its draw-call budget; `npm run sound`, `npm run newcomer`, `npm run restless`, `npm run lived`, `npm run title` and `npm run a11y`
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
