# Kinwood

A cozy forestry and crafting game. You start in an untouched vale with a stone hatchet and slowly turn it into a place of your own: felling and replanting trees, milling timber, raising cabins, bridges and landmarks, and filling a journal with what you find.

This folder holds the first playable vertical slice. The release target is **iOS** (iPhone and iPad). The game runs in the browser during development, and the same build is what ships inside the iOS app shell (see `docs/ARCHITECTURE.md`).

## Play it

No build step. Serve this folder with any static server and open it in a browser:

```
cd timber-valley
python3 -m http.server 8080
# open http://localhost:8080
```

Controls:

- **Tap a tree** to walk over and chop. A ring closes over the notch; tap as it closes for a *clean strike* (double progress and better odds of rare figured timber). Missing a beat never costs anything.
- **Tap the ground** to walk. **Drag** to look around. **Pinch** or scroll to zoom.
- The dock opens **Bag**, **Craft**, **Build**, **Plant** and **Photo** mode. The book icon opens the **Journal**.
- Keyboard (desktop): WASD/arrows pan, Q/E rotate, +/− zoom, Space recentres, I/C/B/P/J open panels, R rotates while placing, Esc closes.

Add `?autostart&fresh&seed=123` to the URL to skip the title screen with a fresh world (for testing).

## What is in the slice

- One hand-composed, procedurally detailed vale (64×64 tiles, about 350 trees) with a stream, a lake, hills and a misty grove reached only by building a bridge.
- Five tree species in the world (pine, birch, oak, cedar, silverwood), 15 described in data. Each has its own model, bark, grain, growth rate, tool tier, habitat and rare figured variant.
- Gentle in-world guidance for the first steps: a light on the tree to fell, a pulse on the button to press.
- Tactile felling: wind-up, strike, chips, notch that deepens, shake, creak, fall, thud, leaves, logs bouncing home.
- A living forest: growth stages, natural seeding, stumps that rot and resprout, ancient trees, a nursery and the Elder Oak speeding growth.
- Three felling tools (stone hatchet, felling axe, bow saw), five stations, 33 recipes, 18 buildings, 5 masterworks.
- Free building: floors, walls, windows, doors, roofs and balcony rails that snap together into homes of up to three storeys.
- House plans: raise a whole house at once, keep the plans of your own and send them to a friend as text.
- People who come ashore, walk up to your notice board and remember what you made for them.
- Playable without aiming in the 3D world: “Around you” lists what is near, for VoiceOver, keyboards and switches (key N, or a button from Settings › Comfort).
- Invitations: send a friend your valley as a short text, and walk about in theirs. No account, no server.
- House plans to raise at once, or to mark out on the ground and fill in as the timber comes.
- A second valley to sail to: mountains, a long lake, spruce forest, five landmarks, a watermill and a mountain lodge to build, and Ylva, who keeps the refuge there.
- Something new in every season: anemones, blueberries, chanterelles and juniper to gather, wreaths to bind, and one tree in its glory to find.
- Worn places to replant: bare ground that greens over as your trees grow, and an animal that moves back in.
- Keepsakes from old friends: a kiln, bee skeps, a flowering rowboat and more.
- Furniture for the houses you build: tables, chairs, beds, shelves, lamps and rugs.
- Friends who come at dusk to sit by your campfire and tell a story.
- A notice board where travellers pin commissions: deliver kindling, baskets, seeds, planks or fine heartwood for gifts and rare timber. Nothing expires.
- Masterworks stand on display in the Moon Pavilion.
- Construction with ghost preview, rotation, and a material choice that visibly changes the building (an oak cabin looks different from a birch one).
- Day and night, four seasons (autumn colour, winter snow), rain, snow and cloud.
- Wildlife (deer, fox, birds, butterflies, fireflies, an owl you only hear).
- A fully procedural soundscape and four slow tunes for day, night, winter and the high valley, with an ASMR "close listening" mode.
- Timber quality: clean strikes and old trees give Fine or Exquisite timber that makes your next building of that wood richer.
- Journal, mastery in five disciplines, gentle suggested goals and, after them, wishes for whenever you like, photo mode with an album and postcards, favourite places.
- Local saves with a rolling backup, versioned migrations, offline growth, and export/import strings.

## Tests

```
npm test
```

Runs Node's built-in test runner (625 tests) over the game model, which has no DOM or WebGL dependencies. It covers content integrity, world generation for several seeds, the forest, crafting, construction, mastery, saves and migrations, a scripted player that completes every goal, and one that reaches the cabin by following only the in-world guidance.

```
npm run budget
```

Renders the opening view and a built-up yard at night in headless Chromium (needs Playwright) and fails if the built world in either goes over its draw-call budget (160 and 200, and 230 for a village of 129 buildings); animals and particles, which move at random, are counted separately (limit 60). CI runs both on every push that touches the game.

```
npm run sound
```

Renders the game's sounds offline and fails if any of them is harsh (more than 5% of its energy above 4 kHz) or clips (peak above −3 dBFS). CI runs it too, along with `npm run clear`, which looks at seven moments of the first hour on four screens and in two text sizes and fails if the label does not name what to do, if a dot lies on a number, or if what is marked is not in view, and `npm run a11y`, which checks text size, contrast and reduced motion on a small phone screen.

## Folders

- `src/data/` – species, items, tools, recipes, buildings, landmarks, goals. Content lives here.
- `src/core/` – state and saves, world generation, path finding, the `Game` model.
- `src/systems/` – forest, crafting, construction, progress (inventory, mastery, unlocks, journal).
- `src/world/` – Three.js rendering: terrain, water, trees, buildings, character, particles, wildlife, atmosphere.
- `src/audio/` – the WebAudio soundscape.
- `src/ui/` – interface and SVG item illustrations.
- `docs/` – design, architecture, backlog.
- `vendor/` – Three.js r188 (MIT), without comments and spaces (see docs/ARCHITECTURE.md).

## On an iPhone, without a Mac

Put the folder on any static host that serves https. Open the page in Safari, tap Share, then Add to Home Screen. The game then runs in full screen, works without a network and keeps its saves apart from the browser's.

`sw.js` keeps every file of one build together; a new build is fetched while the old one is played and takes over the next time the game is opened. `node tools/offline.mjs` writes its list of files, and `npm test` fails if it is out of date. It is not used on localhost, unless the address contains `?offline`.
