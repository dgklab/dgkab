# Everwood development log

Each entry has these parts:

- date and version
- what changed
- measurements: tests, draw calls (start view, seed 12345), bot time to goal 18, leftovers
- playtest findings (marked as observed, or "none")
- GQI delta and the evidence behind it
- next steps

Scores may only go up when there is new evidence.

## 2026-12-21 · 0.3.0 · Quality audit (baseline)

- **Change:** No game code changed. The full audit report (in Swedish) is in `docs/audit/index.html`.
- **Tests:** 39/39 pass.
- **Draw calls:** 141 in the start view; about 221 by day and 198 by night in a built-up village.
- **Bot playthrough:**
  - All 18 goals done after 36 trees felled, 191 strikes, 38 craft orders and 7 builds.
  - Estimated active time is about 12 minutes.
- **Leftovers at goal 18:** 72 branches, 36 bark, 19 oak seeds, 11 pine seeds and 5 cedar seeds.
- **Mastery at goal 18:** cultivation is still at level 1.
- **Playtests:** none. Nothing has been tested by a human or on a real iPhone yet.
- **GQI:** baseline is **51**; the target is 80. By group:
  - Design 50.3
  - Visuals 54.6
  - Technical 56.0
  - Product 40.0
- **Next steps (0.4):**
  - Unlock notification queue (B04).
  - Night light floor (B10).
  - Masterworks you can place (B07).
  - Prototype of the commissions board (B05/B06).
  - First playtest on an iPhone (B01/B02).
