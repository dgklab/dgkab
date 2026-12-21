# Everwood – Backlog

Prioritised. Each item has acceptance criteria; an item is done when they all hold and `npm test` passes.

## 0.2–0.3 – deepen the core

1. **Performance pass** – *partly done*
   - Done: instanced trees; static building parts merged, with plain colours baked into one vertex-coloured mesh per model; rigid parts of animals and the forester merged per joint; glow materials shared per model; small parts skip the shadow pass. Starting view (seed 12345): 683 → 141 draw calls, shadow pass included, so under the 150 target there.
   - Open: a built-up village with 21 buildings and a free-built house still costs about 220 draw calls; 60 fps on iPhone 12 at Medium and 45+ at night with 10 lit buildings, measured on a real device.
2. **iOS app shell** – *not started* (needs Xcode and a device)
   - WKWebView app with haptics bridge, `.ambient` audio session, saves in the app container.
   - Survives backgrounding mid-chop and restores exactly.
3. **Onboarding polish** – *done*
   - The first four goals are guided in the world: a shaft of light and a golden ring on the nearest pine, a gentle pulse on the dock button to open, and a highlight on the card, recipe or seed to pick. No modal tutorials; the hints follow the "Suggested goals" setting and step back while you chop or browse.
   - A scripted first-time player who only taps the glowing tree fells it with no other input. At hatchet speed this is about 5–10 seconds of play; still to confirm with real players.
4. **Modular building (walls, roofs, windows, balconies)** – *done (0.3)*
   - Free build: floors, walls, window walls, door walls, roof tiles and balcony rails, each in a timber of your choice. Walls snap to the tile edge you point at; floors and roofs to the tile. Pieces stack into up to three storeys of walls with a roof on top, and every piece of a house shares one base height so it stays level on slopes.
   - Walls, windows and rails block walking; doors and gaps let you in. Decks raise the forester. Pieces holding others up can't be removed; removing refunds everything.
   - Unlocks with the carpenter's workshop. Prefab buildings are unchanged; saves migrate to v4.
   - Open: stairs (upper storeys are for looks; the forester stays on the ground floor), and blueprints for saving a design.
5. **Timber quality** – *done*
   - Every fell is graded Common, Fine or Exquisite from the share of clean strikes (65%) and how long the tree had grown (35%); ancient trees are always Exquisite.
   - Fine and Exquisite timber is set aside per species and used by the next building made of that wood, which gets richer colour (and, for Exquisite, an occasional glint). Taking the building down returns it. Yields never change.
   - Shown in toasts, a first-Exquisite journal entry, build cards ("Exquisite pine will be used"), the building's card and a new Timber quality section in the journal.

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
