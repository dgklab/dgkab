# Kinwood

A cozy forestry and crafting game. You start in an untouched vale with a stone hatchet and slowly turn it into a place of your own: felling and replanting trees, milling timber, raising cabins, bridges and landmarks, and filling a journal with what you find.

This folder holds the first playable vertical slice. The release target is **iOS** (iPhone and iPad). The game runs in the browser during development, and the same build is what ships inside the iOS app shell (see `docs/ARCHITECTURE.md`).

## Play it

The local launcher uses Node.js 22 or later. No build step, Python or npm install
is needed to play. On Windows, double-click **Spela Kinwood.cmd**. On any
platform, run this from the game folder:

```sh
node tools/play.mjs
```

Open [Kinwood](http://localhost:8080/) on the computer. Leave the terminal
open while playing, then close it or press Ctrl+C. The local
[Swedish playtest form](http://localhost:8080/docs/playtest/) is for the
observer. Its answers stay in that browser.

In PowerShell you can also run `npm.cmd run serve` for the PC or
`npm.cmd run serve:iphone` for the phone from this folder. Both launchers
use port 8080, each on its own address. You can have the PC form and the
phone game open at the same time. Close each terminal when finished.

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

Runs Node's built-in test runner over the game model and the local test server. These tests need no DOM or WebGL. They cover content integrity, world generation for several seeds, the forest, crafting, construction, mastery, saves and migrations, a scripted player that completes every goal, and one that reaches the cabin by following only the in-world guidance.

The browser tests start their own local Node server. Install Playwright and its Chromium build once from the game folder.

```
npm install --no-save playwright
npx playwright install chromium
```

Run the same commands on Windows and Linux. Run one command at a time, as several tests already start multiple game worlds on the software renderer.

| Command | What it checks |
| --- | --- |
| `npm run playtest` | Swedish observer form with synthetic sessions. Checks the timer, the phone report, day two, storage and group export. No WebGL needed. |
| `npm run budget` | Draw calls and triangles in eight scenes. Animals and particles have a separate limit of 60 draw calls. |
| `npm run sound` | Offline audio levels, balance and harshness. Peaks must stay at or below -3 dBFS and at most 5% of the energy may be above 4 kHz. |
| `npm run a11y` | Text size, contrast, reduced motion, keyboard navigation and touch targets. |
| `npm run newcomer` | A new player follows the on-screen guidance to the cabin. `ALL=1` goes on to the last of the 31 goals. Both use a fixed clock and seeded randomness. See the options below. |
| `npm run restless` | Random interactions across several regions, followed by a save and reload check. |
| `npm run lived` | The same interactions in worlds that have seen hours of simulated play. |
| `npm run clear` | Goal labels and steps, hints, brambles, early notifications and copying the speed report. Eleven checks on four screens in two text sizes. |
| `npm run startup` | How long from the title to the valley, and how evenly the first 35 seconds run. Prints numbers and has no limit to pass. `GPU=1` uses the graphics card, `SLOW=4` a slower processor, `ROOT=folder` another copy to compare with. It says nothing about Safari. |
| `npm run title` | The title screen, switching worlds, saves and returning to play. |

CI also checks landscape orientation and the full goal sequence. In PowerShell, run each variant in a child process to keep the environment changes local.

```powershell
cmd.exe /c "set SIDEWAYS=1&& npm run a11y"
cmd.exe /c "set ALL=1&& npm run newcomer"
```

### Newcomer measurements

The short test checks the reader against a scrolling panel first. It counts each
word position in a normalized text once, when its midpoint is visible in the
viewport and inside clipping ancestors. A panel that scrolls can reveal additional
words. The test samples the UI as it plays, so these counts are a measure of text
exposure in the tested route, not how much a person actually reads.

Run these commands separately in PowerShell:

```powershell
cmd.exe /c "set REPEAT=3&& set LINES=1&& npm run newcomer"
cmd.exe /c "set VARIED=1&& npm run newcomer"
cmd.exe /c "set ALL=1&& set REPEAT=3&& npm run newcomer"
cmd.exe /c "set ALL=1&& set VARIED=1&& npm run newcomer"
```

- `REPEAT=3` opens fresh worlds for three rounds and compares each screen with its first run. A difference in goals, taps, texts, timing or totals prints the first differing event and fails the command. Event times are simulated milliseconds. `LINES=1` prints newly visible text with source and simulated minutes.
- `ALL=1` plays every goal with the same fixed clock. It compares goals and taps, with the time of day, position and number of trees at each new goal, but does not count words. `SIZE=820x1180 npm run newcomer -- 12` plays one screen, as CI does.
- `VARIED=1` keeps the live clock and random events, in the short test and with `ALL=1`. The long one also keeps CSS animations and takes several minutes. `VARIED=1` cannot be combined with `REPEAT` or `LUCK`.
- `LUCK=n` plays the same world with other chances, repeatably. The default is 0. With `ALL=1`, the woods shut in a neighbour in world 12 in 0, 1 and 6, which stopped the supper until 2.27.4 (backlog 172). `STUCK` names anybody who is shut in, and where.
- `FAIL` after reaching the cabin means a check failed. `STUCK` means the player did not finish. A repeatability pass can coexist with a reading-limit failure. The default limits remain 1,060 words on phones, 1,200 on larger screens, 450 in the first minute and four cards to close.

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

For a quick Safari test, connect both devices to the same **trusted private
network**. Double-click **Spela Kinwood iPhone.cmd** on Windows or run
`node tools/play.mjs --wifi`. If asked, select the computer's connection to
that network. Type the full printed HTTP address in Safari. The address
`localhost` only works on the computer. If Windows asks, allow private networks
only. Guest networks with device isolation may block the connection.

The Wi-Fi launcher shares only the game files, without encryption, on the
chosen interface. Anyone who can reach that address can open the game.
Close the terminal when you finish. No files are uploaded. Worlds stay
in the browser for that exact address. Export a copy before changing
addresses or devices. The local HTTP trial requires the computer to stay
connected and awake.

### A one-minute check in Safari

1. Note the iPhone model, iOS version and game version. Turn off Low Power
   Mode. Keep your existing world and use a new one for this check.
2. Notice the time from tapping **Walk in** until you see the valley and
   when you can first move. Walk, chop and look around for over a minute
   without switching apps. Note any stutter, and when it eases.
3. In **Settings › Speed on this device**, tap **Copy report**. If prompted,
   hold a finger on the selected text and copy it manually. You can also
   record the readings by hand.
4. On the computer, open the [form](http://localhost:8080/docs/playtest/),
   choose **Eget prov** and paste the text under **Teknik**. The first
   picture and the ability to move can happen at different times. Record
   what you noticed alongside the numbers.

For playtest 147, use **T1–T5**, one slot per person on the same computer,
browser profile and address. Use one tab. A slot keeps its own answers for
both days. Avoid names and save a text copy of the group after each session.
The group export leaves out **Eget prov**. A private window or clearing site
data can lose answers.

### Offline play

Put the folder on any static host that serves https. Open the page in Safari, tap Share, then Add to Home Screen. The game then runs in full screen, works without a network and keeps its saves apart from the browser's.

`sw.js` keeps every file of one build together; a new build is fetched while the old one is played and takes over the next time the game is opened. `node tools/offline.mjs` writes its list of files, and `npm test` fails if it is out of date. It is not used on localhost, unless the address contains `?offline`.
