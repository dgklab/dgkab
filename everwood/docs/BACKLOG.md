# Everwood – Backlog

Prioritised. Each item has acceptance criteria; an item is done when they all hold and `npm test` passes.

## Next iteration (0.2) – deepen the core

1. **Device performance pass on real iPhones**
   - 60 fps on iPhone 12 at Medium in the starting meadow, 45+ with 10 lit buildings at night.
   - Trees rendered with per-species instancing; draw calls under 150 in a typical view.
2. **iOS app shell**
   - WKWebView app with haptics bridge, `.ambient` audio session, saves in the app container.
   - Survives backgrounding mid-chop and restores exactly.
3. **Onboarding polish**
   - First-time hints appear in-world (a soft glow on the first pine, a pulse on Build once 4 pine logs are held). No modal tutorials.
   - A new player fells a tree within 30 s without reading any text.
4. **Modular building (walls, roofs, windows, balconies)**
   - A "free build" mode for cabins using snapped modules; timber choice per module.
   - Existing prefab buildings stay valid; saves migrate.
5. **Timber quality**
   - Logs carry a quality (Common, Fine, Exquisite) from tree age and clean-strike ratio; quality affects masterwork appearance, not numbers.

## Later

- **Second region: Alpine Valleys** (spruce, Alpine architecture, mountain lodge, watermill).
- **Seasonal plants and rare seasonal variants** (e.g. snow-birch only in winter).
- **Forest restoration** sites: degraded patches you replant to bring wildlife back.
- **Character customisation** beyond hat and jacket.
- **Blueprints**: save a layout and share it as a code; browse community blueprints (asynchronous, opt-in).
- **Visits**: view another player's vale read-only.
- **iCloud sync** across iPhone and iPad.

## Known issues

- Point lights are capped at six; very large villages show only the nearest lights at night (by design, but could fade more gracefully).
- Path finding is grid A* without smoothing around corners.
- Thumbnails render on first open of a panel; a brief stall on very slow devices.
