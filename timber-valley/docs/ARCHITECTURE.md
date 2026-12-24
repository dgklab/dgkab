# Kinwood – Technical architecture

## Technology choice

| Option | For | Against |
|---|---|---|
| **Three.js + WebGL in a native iOS shell (chosen for now)** | Fast iteration, no build step, runs everywhere for testing, tiny download (no audio or texture assets), testable game model in Node | Lower ceiling than a native engine for heavy effects |
| Unity | Mature mobile pipeline, profiler, asset store | Heavy for a stylised procedural game; slower iteration from this environment |
| Godot | Open source, good 3D, small runtime | iOS export path less battle-tested |

The slice proves the game in Three.js. The **game model is engine-independent**: `src/core`, `src/systems` and `src/data` have no DOM or WebGL code, so they could be ported to an engine later without redesign.

### iOS release path

1. Wrap the web build in a WKWebView app (Capacitor or a small Swift shell). WebGL2 and WebAudio work in WKWebView on iOS 15+.
2. Native bridges, already stubbed in the code:
   - **Haptics**: `App.haptic(style)` posts `light | medium | heavy` to `window.webkit.messageHandlers.haptic`; the shell maps these to `UIImpactFeedbackGenerator`.
   - **Saves**: `core/storage.js` is the only persistence module; swap `localStorage` for files in the app container, then iCloud key-value or CloudKit for cross-device sync.
   - **Audio session**: set `AVAudioSession` to `.ambient` so the game mixes politely with the player's music.
3. Safe areas are handled in CSS (`env(safe-area-inset-*)`); the UI is designed for portrait iPhone first, landscape iPad second.

Android is out of scope.

## Module map

```
src/
  systems/guide.js    first-steps hints (pure)
  systems/quality.js  timber grades (pure)
  systems/blueprints.js, data/plans.js  whole houses: ready-made plans, turning, sharing as text, raising at once (pure)
  systems/modules.js  free-build pieces: snapping, storeys, support, walls for walking (pure)
  systems/commissions.js  notice board notes, delivery and gifts (pure; templates in data/commissions.js)
  systems/perks.js    what each mastery level does; every perk in data/world.js is read from here (pure)
  data/look.js        the forester's free appearance choices; turns settings of any age into a valid look (pure)
  data/music.js       the tunes as data (day, night, winter) and the Conductor that changes between them at phrase ends (pure)
  systems/nearby.js   what is around the forester as a list, for VoiceOver, switches and keyboards (pure); App.goNear() acts on an entry as a tap would
  data/places.js, systems/travel.js   the valleys you can sail to. `state` always holds the place you are in; the others wait in `state.elsewhere`. App.sail() swaps them and builds a new Game, World and UI around the same state
  systems/visitors.js   settle() gives a place its resident (PATRONS[id].place); everyone else comes and goes
  systems/outline.js   a house marked out and filled in over time: `state.frame` holds the plan, what is built is read from the modules themselves
  systems/spots.js     the nearest place where something can stand, for any `fits(x, z, rot)`
  tests/soak.test.js   a bot that does everything in random order and checks the world after every step
  systems/play.js      the puppet play: which scenes are true here, the evening on the stage, and the play as a text (`TVP1…`), checked value by value on the way in; as a link it stands after `#`, which is never sent to a server
  systems/visits.js    a valley as text (`TVV1…`), checked value by value on the way in; opened as a Game with `guest: true`, which never grows, finds or saves anything
  core/pace.js         sharpness that gives way when frames come late, and the frame meter behind the speed report
  tools/pacing.mjs     plays through every goal in real time and prints when each was reached (`npm run pacing`)
  data/buildings.js     FURNITURE: pieces with role `furniture`, one per floor tile (`ModuleIndex.furniture`)
  systems/shelf.js      things set out on tables and shelves (`piece.on`)
  systems/sleep.js      the night, passed in one go
  systems/greetings.js painted stones from guests (`state.greetings`); drawn by world/greetingView.js
  core/album.js        photo album in IndexedDB (never in the save); ui/postcard.js draws the postcard
  systems/news.js      which news is told and when, the “Lately” list (`state.lately`), and which dock buttons show
  data/wishes.js       ideas for after the goals; done ones are kept in `state.goalsDone` as `wish:<id>`
  data/seasonal.js, systems/seasonal.js  the season's plants and the tree in its glory (pure); drawn by world/seasonalView.js and, for the tree, by gloryGeometry in world/treeModels.js
  data/restoration.js, systems/restoration.js  worn places: where they lie, what heals them (pure); drawn by world/siteView.js in the terrain's own vertex colours
  data/people.js      the patrons: looks, lines and what they remember
  systems/visitors.js patrons walking to the board and home again; never saved (pure); drawn by world/visitorView.js
  world/foresterModel.js  the forester's parts, bones and tools; world/character.js holds the poses
  systems/rest.js     where the forester sits down to rest and sets down a carried log (looks only)
  data/foley.js       the synthesised voice of each timber when struck or sawn
  world/moduleView.js draws all free-build pieces as merged meshes
  world/yard.js       joins the still parts of finished buildings, per material and patch
  data/       content (pure data)
  core/       rng, events, worldgen, path, state (save format), storage, Game
  systems/    progress, forest, crafting, construction
  world/      materials (shader patch), terrainView, treeModels, buildingModels,
              forestView, buildingView, character, particles, wildlife, world
  audio/      audio.js (procedural)
  ui/         icons.js (SVG), ui.js (panels, HUD)
  main.js     controller: input, player actions, modes, loop
```

Data flow: input → `main.js` → systems mutate `game.state` → systems `emit` events → views, audio and UI react. Views never mutate the state.

## Extending content

- **A species**: add an entry in `data/species.js`. Items (log, plank, beam, seed, figured) and icons are generated. Give it a `shape` (`pine`, `cedar`, `birch`, `oak`, `silverwood`) or add a builder in `world/treeModels.js`. Set `inSlice` or a region.
- **A recipe**: one line in `data/recipes.js`. Use `unlock` to make it discoverable.
- **A building**: an entry in `data/buildings.js` plus a model function in `world/buildingModels.js` (`MODELS[id]`).
- **A region/biome (future)**: a new composition in `core/worldgen.js` keyed by region id; species already carry `region` and `habitat`.

`tests/data.test.js` checks every item reference and that every required item is obtainable, so content mistakes fail CI.

## Free building

Pieces are data entries in `data/buildings.js` with `module: 'tile' | 'edge'` and a `role`. `systems/modules.js` holds the rules: edges are stored canonically (the north or west edge of a tile) so the edge between two tiles has one slot; `ModuleIndex` maps slots and touched tiles; `supported()` says whether a piece is held up; `planModule()` picks the storey automatically and takes the base height from neighbouring pieces. Path finding takes an optional `edgeBlocked` callback, so walls block movement between tiles without blocking the tiles themselves.

House plans travel as `TV1.<name>.<five characters per piece>.<checksum>`. The order of `PIECES` and `WOODS` in `systems/blueprints.js` is part of that format: only add at the end. `decodePlan` treats the text as untrusted: every value is checked, and the house must hold itself up.

Stairs (0.7) make walking three-dimensional. The forester has a storey (`player.lv`). Once any stairs exist, `game.path()` runs `findPathLevels()`, an A* over (x, z, storey). `makeLevels()` supplies the rules for each storey and the stairs links between them:
- Storey 0 is the ground.
- Higher storeys are floors and stairs only.
- Stairs are entered from behind and left at their landing.

`standHeight()` gives the height along the run, so the climb is smooth. When the forester stands under or inside a house, the app hides that house's pieces above their storey (`ModuleView.setCut`), which works as a cutaway.

## Save format

- `state.version` (currently 8; v3 added `graded`, the timber set aside per species, and an optional `grade` on buildings; v4 added `modules`, the free-build pieces; v5 added `commissions`, the notice board; v6 added `sites`, the worn places, chosen when the world is loaded; v7 added `plans`, the house plans kept; v8 added `forage`, what has been picked this season) with a `MIGRATIONS` table; never delete a migration. Tests cover every step from v1.
- Only living state is stored (trees, buildings, inventory, jobs, journal, mastery...). Terrain is regenerated from the seed.
- `storage.js` keeps a rolling backup slot and three snapshots (earlier days, replaced worlds), and falls back to them in that order if the main slot is unreadable. Saves happen every 15 s, on hiding the app, and after significant events. Several worlds: the one being played is always in the main slot, the others in `timbervalley.world.0–5`; `openWorld` writes the present one to the shelf before it touches the main slot, so an interruption can leave a double but never a gap. `claim()` marks the window that saves; an older window stops saving. `world/titleScene.js` is the title picture, with a renderer of its own that is disposed on the way in.
- Offline time (capped at 6 h) is simulated on load: trees grow, jobs finish. Nothing is ever lost by being away.

## Performance budget (iPhone 12 class)

- Trees: one merged geometry per species/variant/stage, drawn as an `InstancedMesh` batch (`forestView.js`). Each tree keeps a lightweight proxy `Object3D` for its transform; growth, shake and pop animations edit the proxy and mark the batches dirty. A falling or sinking tree is swapped for a real mesh for its animation. Picking maps `instanceId` back to the tree.
- Buildings and landmarks: `Kit.flatten()` merges static parts that share a material into one mesh; animated parts are marked with `kit.live()` and stay separate.
- Ground detail is instanced (9 draw calls). Small parts of animals and the forester do not cast shadows.
- Measured in the starting view (seed 12345, desktop): 683 draw calls in 0.1, 202 in 0.2, shadow pass included.
- Lights: one shadowed sun, one hemisphere light and a fixed pool of 6 point lights assigned to the nearest lit buildings, so shaders never recompile when you build a lantern.
- Wind, seasons, snow and glow are one shared shader patch driven by uniforms.
- Quality setting: Low (no shadows, 1× pixel ratio), Medium (1024 shadows, 1.5×), High (2048, 2×).
- Next steps if needed: merge rigid animal parts using vertex colours, shadow-camera tightening, pausing rendering when idle and hidden.

## Testing

`npm test` (Node 20+). Visual and interaction checks are done with Playwright against `?autostart&fresh&seed=…` using `window.__timberValley` for setup.

## Hosting for playtests

https://stillwood-valley.netlify.app (Netlify project `stillwood-valley`) holds the game's own files only: `index.html`, `sw.js`, `manifest.webmanifest`, `css`, `src`, `vendor`, `icons`, plus a small `netlify.toml` with headers (`sw.js` is never cached; search engines are asked to stay away). It is uploaded by hand, not from GitHub, so a release reaches it only when somebody uploads it.

## Getting ready behind the title screen

`App.prepare()` grows the likeliest world (the one to continue, or a new one) while the title screen is up: game, scene, shader programs (`World.warm()`) and one unseen picture. `start()` takes it over. If another world is chosen, it is built with the same renderer, which keeps its programs. `index.html` lists every module as `modulepreload` (written by `tools/offline.mjs`), and the offline copy is fetched twelve seconds later, out of the way.

## The library, made small (2.09)

`vendor/` holds the official files of `three@0.188.0`, passed once through esbuild so that a phone has less to read: 2.2 MB became 0.8 MB, and about 430 kB over the network became 200. The game’s own files are still served as they are written, and nothing has to be built to run it. After a new version of the library, for each of `build/three.core.js`, `build/three.module.js` and `examples/jsm/utils/BufferGeometryUtils.js`:

```
npx esbuild FILE --minify --format=esm --target=es2022 --legal-comments=inline --outfile=vendor/…
```
