# Kinwood – Backlog

Prioritised. Each item has acceptance criteria; an item is done when they all hold and `npm test` passes.

**What is left comes first, in the order it is to be done. Everything built, and every loose idea, is under “History” below, with its number kept.** The same plan with a picture: https://claude.ai/artifact/YatDA83YTAkQJncLfhSX7x

# What is left

As of 2.27.6 (29 December 2026). 31 of the forty rings are in the game, 9 are not. Six versions, three stops where real people play, and an iPhone app. A stop is a real stop: if the answer is no, what comes after it is planned again before anything new is built.

For every version: all ten checks pass here and on GitHub, worlds from every earlier version open, no text lists or counts what is to come, and it is looked at in pictures, upright and sideways.

## The game

145. **2.25 The fourth leg** – *done, 26 December 2026*. Levels 13 and 16: the horse, the notch, and the thirtieth ring.

165. **The timber stack** – *done in 2.25*. Timber lies at home and is seen to grow and shrink; the bag holds what fits in one. No limit and no fetching.

166. **Tobben goes on while one is in another valley** – *done in 2.25*. Same rules, only while one plays.

167. **2.26 Ember’s old yard** – *the player’s idea; done in 2.26*. In new worlds a workbench, a log rack, a saw shed and a small house lie under the brambles round Ember’s cabin. One clears them, keeps what is sound, burns the rest at dusk, and may raise each on its old stones for a third less. See DESIGN, “Ember’s old yard”. The question it leaves, why everybody left, is to be answered in What Ember knew.

147. **Stop 1: five people play 2.27 on two days** – *only the player can arrange it*. What are they trying to do after two minutes, and do they open it the next day without being asked?

148. **2.27 Supper for three** – *done in 2.27*. Levels 17–20: yard, first neighbour and notice board in a firmer order, the first supper at Ember’s hearth, the note in the second cup.

168. **2.27.1 Clear what to do next** – *done in 2.27.1*. Seven points from an outside picture review: the label names the wood and the thing, the old stones name the building and count the saving, no dot on a number, what is marked is in view, the goal can be read with every panel open, and one thing at a time at Ember’s cabin. Left from the review: the dot on the book, NEW and Photo in the first minutes (done in 174), and grouping what the house takes (see 169).

170. **2.27.2 The cabin and the bridge** – *K-05, verified locally in 2.27.2*. With the goal open, turn the phone either way. The entire ring stays on the cabin and clear of the card. In landscape the highlighted button says “Build Footbridge” without scrolling at both 100% and 130% text size. [Test report](TEST_REPORT.md#k-05).

171. **2.27.3 Less to read on the way home** – *K-07, verified locally on 28 December 2026*. Shorter instructions keep the story clues, controls and material requirements visible. All three screens reached the cabin within the existing limits, with identical results across three runs per screen. [Test report and pictures](TEST_REPORT.md#k-07).

174. **2.27.6 Calmer first minutes** – *done in 2.27.6*. What 168 left over: until the old cabin has its roof, or for eight minutes, the journal has no dot, nothing says NEW, and Photo is in the menu. What was new is marked afterwards. Copy report and the other copies work without https, as when a phone plays from a computer at home, and never say copied when they are not. `clear` checks both on four screens in two text sizes. [Checks](TEST_REPORT.md#174).

173. **2.27.5 Easier to see, easier to find** – *done locally in 2.27.5; the start is still to be measured on an iPhone*. Five things Daniel met while playing on an iPhone in Safari, his own playtest and not 147, which is still to come. (1) The start: no new shader programs and fewer long frames in the first ten seconds here, and Copy report tells the same on the phone. (2) Brambles: every tap on what one sees opens the card, at all four places, on four screens. (3) The open goal has one step to a row, told apart without colour, with its buttons within reach. (4) At least 2.2 tiles between trunks near the start and the cabin, open paths, as many trees, saved worlds untouched. (5) Placing shows what stands well together by the real rules in `data/neighbours.js`. [Checks](TEST_REPORT.md#173).

172. **A neighbour shut in by the woods** – *done in 2.27.4*. Trees could grow up around a neighbour until they reached only a tile or three. Then they never came to the first supper, and `g_supper` could not be done until one happened to fell the right tree. Now neighbours squeeze between the trunks when there is no other way, as the player and Tobben already did. Model tests shut a neighbour in and wait for the supper, and `ALL=1` with `LUCK=0`, `1` and `6` reaches every goal in world 12. [Checks](TEST_REPORT.md#172).

169. **A house in stages** – *looked into, not built; three decisions wait* (docs/HOUSE_IN_STAGES.md). Frame, walls, roof, home, at the same price as today.
   - Done when a new player eats with two others before the village grows, and the note asks without answering. Decision A taken: the hut tells of a child, Hedvig says who, in new worlds only.

149. **2.28 Three chimneys**. Levels 21–26: a quarrel settled in one’s own way, the brook with a dish that has a story, a thing with one’s own name in it, a green between the houses.
   - Done when the same quarrel ends differently in two worlds. New rings: the water, the name.

150. **2.29 The evening of all lights**. Levels 27–30: the dock, and one evening with every window lit and one dark.
   - Done when the evening stays within 380k triangles; the feast is at 368k since 2.26. New rings: the dock, the evening.

151. **Stop 2: people play the village.** Are two people’s villages unlike each other? What do they think the dark window is?

152. **2.30 What Ember knew**. Levels 31–34: the weaver’s hut, a wood planted with Tobben for somebody else, the great oak, the bucket with a hole.
   - Done when Tobben can be given several trees at once (left from 141 and 143). New rings: the wood, the bucket.

153. **2.31 Passing it on**. Levels 35–38: a child who learns from the player, the night the lamps go out, the willow, the horse given away.
   - Done when nothing breaks and nothing is lost that night. New rings: the child, the night, the horse goes on. Needs decision B.

154. **2.32 Two cups**. Levels 39–40: Hedvig and the second cup, a letter to whoever comes next, the valley from above. The two trades move to after the end in new worlds; whoever has one keeps it.
   - Done when the ending cannot be known before it, and when old worlds lose nothing. New ring: the letter. That is the fortieth.

155. **Stop 3: somebody plays to the end.** Who was the second cup for? They should be able to say it themselves.

156. **3.0 The years**. A wish in spring, one of three; something nobody asked for; a year ring in winter.
   - Done when there are 12 wishes and 12 happenings, and the first wish comes the same evening as the ending. Called endless only at about 30 of each.

## Only the player can do

157. **Ten minutes on a real iPhone, now**, best an older one: heat, stutter, sound, vibration, then Menu › How it went (10, 16, 122). Nothing has ever been measured on a phone.
158. **Is the name Kinwood free?** In the App Store and as a trademark (125).
159. **An Apple developer account and a Mac with Xcode.** The app cannot begin without them.
160. **A privacy page with an address, and a price.** The text can be written here.

## The iPhone app

161. **The shell** (2, docs/READY.md): serves the files, answers vibration, opens the share sheet, keeps the worlds, and comes back exactly after being interrupted. Needs 159.
162. **Tuned on a phone** (1, 84): iPhone 12 at 60 frames a second by day and 45 at night with ten lit houses. If not: simpler crowns far away first.
163. **VoiceOver and the largest text on a phone** (23, 43).
164. **TestFlight**, from 2.29 if decision C is taken so; then icon in 1024, pictures and text for the App Store.

## Decisions waiting

| | Before | Question | Recommended |
|---|---|---|---|
| B | 2.31 | Who is the child who learns? | A neighbour’s child. (Or: somebody by boat; or Tobben’s grandchild) |
| C | the app | When does it go to the App Store? | After 3.0, with TestFlight from 2.29. (Or: after 2.29, to be continued; or only the web) |
| D | after release | Accounts (69) | iCloud in the app. (Or: a service of one’s own; or files, as today) |

## Set aside, not planned

- **Wishes for the years:** a drawn map (119), somebody tells how a great work turned out (107), traces over two days (96), colours for roofs and doors (93), trees with a nest or carved letters (97, 99), what lies under the ice (135), a sketch beside each find (136), a house that remembers who helped (140), the friends by the fire on the title picture (123, 124).
- **Only if testers ask:** a fourth valley, more yards (131), several buildings tracked at once (100), clothes earned by what one does (98), more on the water wheel (89).
- **After the trades have moved (154):** carts that leave and visitors in the showroom (102, 103, 106), watching somebody choose a trade (105).
- **Not now:** sharing house plans with strangers, and real players’ valleys trading things (92); both need a server.

# History

What was built and what was thought of on the way. “Open” and “Next” in these entries are notes from their time; what is still planned is above.

## 0.2–0.3 – deepen the core

1. **Performance pass** – *partly done*
   - Done: instanced trees; static building parts merged, with plain colours baked into one vertex-coloured mesh per model; rigid parts of animals and the forester merged per joint; glow materials shared per model; small parts skip the shadow pass. Starting view (seed 12345): 683 → 141 draw calls, shadow pass included, so under the 150 target there.
   - Open: a built-up village with 21 buildings and a free-built house now costs about 150 draw calls (1.25), and one with 129 buildings about 200; 60 fps on iPhone 12 at Medium and 45+ at night with 10 lit buildings, measured on a real device.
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
   - Stairs – *done (0.7)*. House plans: keep, share as text and raise at once – *done (1.2)*; mark a house out and fill it in as the timber comes – *done (1.7)*.
5. **Timber quality** – *done*
   - Every fell is graded Common, Fine or Exquisite from the share of clean strikes (65%) and how long the tree had grown (35%); ancient trees are always Exquisite.
   - Fine and Exquisite timber is set aside per species and used by the next building made of that wood, which gets richer colour (and, for Exquisite, an occasional glint). Taking the building down returns it. Yields never change.
   - Shown in toasts, a first-Exquisite journal entry, build cards ("Exquisite pine will be used"), the building's card and a new Timber quality section in the journal.

## 0.4 – from the quality audit (docs/audit/index.html)

6. **Commissions (B05/B06)** – *prototype done (0.4)*
   - Notice board with up to three notes; six patrons; deliver for XP and gifts; rare figured timber every third; set aside freely; nothing expires.
   - Sinks for branches (kindling), bark (baskets) and seeds (the ridge forester).
   - Bot after six commissions: 53 branches, 26 bark, 19 oak and 4 pine seeds left (goal-18 bot: 72 / 36 / 19 / 11). The surplus no longer grows over 15 commissions, but the audit target (≤ 15 branches) is not met yet.
   - Patrons come in person and remember you – *done (1.0)*: they walk from the shore to the board, and speak of what you last made for them.
   - Keepsakes – *done (1.1)*: each patron leaves the plans for a building of their own after three commissions.
   - Second errands from the six regulars, and fewer repeats – *done (1.29)*.
   - Open: balance with real players.
7. **Unlock notification queue (B04)** – *done (0.4)*: unlocks, goals and level-ups that arrive together fold into one banner each.
8. **Masterworks you can see (B07)** – *done (0.4)*: owned masterworks stand on plinths in the Moon Pavilion.
9. **Moonlit night (B10)** – *done (0.4)*: median luminance at midnight 0.108 → 0.182 (target ≥ 0.12). Lanterns near the cabin are still to do.
10. **Playtests on iPhone (B01/B02)** – *not started*: needs real people and a real device.

## 0.5 – first-session quality

11. **Guidance to the cabin (B17)** – *done (0.5)*: goals 1–12 are guided in the world. A test bot that only follows the guide reaches the cabin in 74 steps without ever waiting.
12. **Strike feel (B12)** – *done (0.5)*: hit-stop and a view nudge on each strike; iOS haptics were already wired. Still to judge on a device with people.
13. **Local error log (B03)** – *done (0.5)*: last 20 faults kept on the device, copyable from Settings.
14. **Branch surplus** – *done (0.6)*: torches and woodpiles take branches and bark; a tidy bot ends six commissions with 3 branches (target ≤ 15). Whether real players build them is for the playtests to show. *1.54*: a player who builds no torches or woodpiles had 65–80 left; the notice board, workshop, bridge, studio and dock take some now, and a tree gives one or two. Five simulated worlds end with 2–24, four of them with 11 or fewer.

## 0.6 – evenings in the yard

15. **Night light you make yourself (B10, rest)** – *done (0.6)*: the Branch Torch, unlocked with the workbench, costs only forest leftovers.
16. **Performance budget in CI (B16)** – *done (0.6)*: `npm run budget`, 160 draw calls for the opening view and 260 for a built-up yard at night (now 141 and 234), counting the built world; animals and particles are reported apart (limit 60) because they vary with frame rate; run by `.github/workflows/timber-valley.yml` on pushes that touch the game. Frame time on a real iPhone is still to measure (B02): since 1.10 Settings › Speed on this device shows it and copies a report. JavaScript takes 0.6 ms a frame (median, 56 buildings, desktop), so the GPU decides.

## Later

- **Second region: the High Valley** (spruce, mountain lodge, watermill) – *done (1.5)*. Reached by boat from any dock; each place keeps its own forest, buildings and jobs, and both grow while you are in the other. Two worn places, Ylva at the refuge and a tune of its own – *done (1.6)*. Help on steep ground, “Find a place” – *done (1.8)*.
- **Third region: the Water Meadows** – *done (1.28)*. Low green land with a river, a mere and ponds; weeping willow and wild cherry (in flower all spring). You hear of it once you have seen the High Valley. Five landmarks, Linnea the basket weaver, two worn places (otter, kingfisher), herons and swans, withies and baskets, an arbour, a wattle fence, a house on stilts, and a tune.
- **Fourth region**: maple terraces, if players ask for more places to sail.
- **Seasonal plants and rare seasonal variants** – *done (1.3)*: a plant, a wreath and one tree in its glory for every season, and a pole for all four wreaths.
- **Forest restoration** – *done (1.1)*: up to four worn places a world, healed by planting several kinds of trees; each brings an animal back.
- **Character customisation** beyond hat and jacket – *done (1.8)*: braids, freckles, glasses, a scarf and trousers. Coats, packs and painted tools – *done (1.27)*.
- **Blueprints** – *done (1.2)* for keeping and sharing by code. Laying out a house first – *done (1.7)*. Open: browsing community plans (asynchronous, opt-in; needs a server and moderation).
- **Visits** – *done (1.9)*: send your valley as text, walk about in a friend’s. No server. Open: an invitation as a link or a QR code. A greeting for the host – *done (1.19)*: a painted stone and a short code back.
- **iCloud sync** across iPhone and iPad.

## From the pacing simulation (1.11)

27. **A bridge to nowhere** – *fixed (1.11)*: in one world out of five the suggested place for the bridge only crossed a pond.
28. **Pacing** – *measured (1.11)* with `npm run pacing`: a player who follows every suggestion without a detour is through all 23 goals in about 22 minutes, and never goes more than about 3 minutes without something new. *1.54*: waiting went from about 40 % of the time to 23–25 % (five worlds, same simulated player), and the way through takes about 17 minutes. Open: how long real people take. Something to do after the last goal – *done (1.12)*: fourteen wishes, one at a time, with “Another idea”. Thick woods that closed the way – *done (1.13)*: the tree in the way is pointed out. Timber from the other valley – *done (1.14)*: the lists say where it grows. The forest after many hours – *done (1.15)*: it renews itself, and ancient trees stay rare. The first evening – *done (1.16)*: one piece of news at a time, dock buttons that arrive when there is a use for them, and House plans and Friends as tabs of their own. Whether new players find it calm or empty is for playtests. Whether 36 ancient trees and 24 young ones feel right is for playtests.

## Known issues

- Point lights are capped at six; very large villages show only the nearest lights at night (by design; since 1.1 they fade over rather than blink).

## 0.7 – a home to live in

17. **Stairs to upper storeys** – *done (0.7)*: walking over several storeys, a cutaway inside houses and placement notes. A model test covers the climb, side entry and height; checked in the browser.
    - Stairs at a door – *done (1.0)*: pointed out before building, with a button for a better spot in the same room.
18. **Perks with real effects** – *done (0.7)*: all 27 perks now have an effect, and the 9 that had none are covered by tests. Whether players notice them is for the playtests to show.
19. **Foley per timber** – *done (0.7)*: five synthesised voices, testably distinct, with a comparison row in Settings. Judging the sound itself needs ears and headphones.
20. **Harsh felling sound and hissing ambience** – *fixed (0.7.1)*, from the first player report. Measured and guarded by `npm run sound` in CI.
21. **Import and New world were overwritten by the closing autosave** – *fixed (0.8)*.
22. **Snapshots of the save** – *done (0.8)*: three copies, restorable from Settings, tested with both save and backup damaged.
23. **Accessibility: text, colour, motion** – *first pass done (0.8)*, guarded by `npm run a11y`. Second pass – *done (1.4)*: an “Around you” list to play from, named controls, focus that stays put, events put into words, and a dark rim on text over the 3D world. Open: trying it with VoiceOver on a real iPhone, and with somebody who uses it daily.
24. **Forester carries and rests** – *done (0.8)*.
25. **Better design for the forester** – *done (0.9)*, asked for by the player; approval of the look is still open. Seen in close-ups before: the eyes are large dark spheres that read as sunglasses; the hat hides the brow; there is no nose, mouth or expression; arms and legs are single blocks without elbows or knees; the figure is very small and dark against the forest at the default zoom; the tool stays in the hand while resting.
26. **Music with a cozy ASMR loop instead of background noise** – *done (0.9)*, asked for by the player. Night and winter tunes – *done (1.0)*. Open: whether it holds up over a long session.
29. **Photo album** – *done (1.17)*: thirty pictures kept on the device, beside the save and not in it.
30. **Postcard with the invitation** – *done (1.17)*: a picture and the name of the valley go with the code. Open: whether the phone’s messaging apps keep picture and text together.
31. **Company in the evening** – *done (1.18)*: friends sit by the campfire at dusk and tell stories, and at your table (1.23). A tune for it – *done (1.24)*. Two at a time, who talk to each other – *done (1.26)*.
32. **Furniture for free-build houses** – *done (1.20)*: six pieces, on any storey, carried by plans and invitations. Things of your own on tables and shelves – *done (1.21)*. Guests who sit on your chairs – *done (1.23)*. A stove and a furnished plan – *done (1.24)*.
33. **Sleep until morning** – *done (1.22)*: in a bed of your own or the cabin, from dusk to dawn. The forester lying in bed – *done (1.24)*.
34. **Fishing** – *done (1.30)*: sit by any water and wait; sixteen fish by water, place, season and hour, all let go again; eight letters in bottles. Nothing can be lost, and a lift in time only gives a longer fish. Open: whether it is as restful as it is meant to be.
35. **Cooking** – *done (1.31)*: eight dishes at a campfire or stove, for eating, setting out or offering. Everyone has one favourite. No hunger, no bonuses, and the fish stay in the water. Commissions that ask for a dish – *done (1.34)*.
36. **A cat** – *done (1.32)*: moves in once there is a roof. Follows, sleeps in warm places, sits by whoever sits down. No needs, no upkeep, never gone. Cats in an invited valley, and a basket of its own – *done (1.38)*.
37. **Whoever lived here before** – *done (1.33)*: sixteen pages of a notebook, one at every landmark, signed like the letters in the bottles; the people of the vale remember them too. All sixteen bring a bench for two. Open: whether players put the pieces together.
38. **Kitchen beds** – *done (1.34)*: four crops, sown once, ripe for as long as you like, no watering and no withering; four more dishes. Beds go along with invitations.
39. **Saves from every earlier version** – *checked (1.34)*: saves made with the code of sixteen versions, from 0.2 to 1.30, open with every tree, building and item in place. Six of them are kept as tests, and so is the shape of the land.
40. **Only what you see** – *done (1.35)*: trees and undergrowth outside the picture are no longer sent to the graphics chip: 27–66 % fewer triangles, and not one pixel different in six compared views. Previews of buildings no longer leave anything behind in graphics memory. `npm run budget` now has a triangle limit too. Open: measuring on an iPhone.
41. **Asking friends over** – *done (1.36)*: one or two at a time, from Journal › People or face to face; they surely come the next evening there is somewhere to sit, and wait without a word until then.
42. **After the rain** – *done (1.37)*: puddles that dry slowly, a rainbow when the sun comes out, a snail. Fixed on the way: fireflies could never be written into the journal.
43. **Accessibility of the newer cards** – *done (1.39)*: cat, fishing, kitchen beds, offering food and asking over are part of `npm run a11y`, which now also finds words hidden under buttons. Open: VoiceOver on a real iPhone.
44. **Playing by the fire** – *done (1.40)*: a kantele with eight strings that fit whatever tune is in the air; the background music leaves the melody to the player. It can also play by itself. Open: how it sounds to people, and the feel of the strings on a real phone.
45. **The story so far** – *done (1.41)*: a chronicle under Journal › Your story, written from the days already in the save, so old games have one too. Quiet seasons are told kindly. Can be copied as text.
46. **The first quarter of an hour, by touch** – *done (1.42)*: `npm run newcomer` plays the first goals in a browser by touching only what is lit, and is part of CI. It found a light on trees out of reach, a light that went out, and taps that hit the tree in front. Open: real people (it never hesitates, misreads or gets bored).
47. **A phone on its side, and iPad** – *done (1.43)*: cards to the left, dock to the right, the middle free. `npm run newcomer` plays one world in each shape of screen, and `SIDEWAYS=1 npm run a11y` checks text and contrast. Open: real devices, with a notch and a home indicator.
48. **“Show me”** – *done (1.44)*: after the cabin the light comes back for any goal, but only when asked. `ALL=1 npm run newcomer` plays all 23 goals by touch with it. The wishes that come after: see 54.
49. **On the Home Screen** – *done (1.45)*: a manifest, an icon made from the game's own models, and every file kept for playing without a network. Checked with the server switched off, in Chromium. Open: a place to host it, and trying it on a real iPhone.
50. **The largest text on the smallest screens** – *done (1.46)*: all 23 goals played by touch at 130 % text on 320 × 568, 568 × 320 and 667 × 375. Cards to read can be put away with a corner button.
51. **A bird answers** – *done (1.47)*: it sings the last three notes back in a pause, an owl at night. Open: how it sounds to people.
52. **Whittled animals** – *done (1.48)*: nine of the neighbours, each unlocked by meeting the real one, for shelves and tables. A cosy use for spare branches (see 14). They can be given to friends, who keep them; everyone has one animal closest to heart.
53. **Nothing lost by accident** – *done (1.49)*: importing keeps a copy of the forest it replaces, every button is checked to have a listener, and a restless player presses everything at random in CI.
54. **“Show me” for wishes** – *done (1.50)*: all 23 wishes can be shown, or say in a sentence why there is nothing to do just now. Can be picked from Journal › Goals. A simulated player that only follows the light fulfils every one of them (`tests/wishing.test.js`). Open: whether people find it helpful or in the way.
55. **A title screen worth arriving at** – *done (1.51)*, asked for by the player: a cabin by a lake made of the game's own models, with a mirror in the water, in the season and light of the world you left. Open: how fast it draws on a real iPhone.
56. **Several worlds** – *done (1.51)*, asked for by the player: up to six, each with a small picture; play, copy, remove, bring one from elsewhere, save now. Checked for page loss half-way through a change, full storage, damaged saves and the same game in two windows (`tests/worlds.test.js`, `npm run title`). Open: worlds shared between devices (iCloud, needs the iOS app).
57. **A name of its own** – *done (1.52)*, decided by the player: Stillwood Valley, since other forest games are called Timber Valley. Saves, invitations and plans from before still work. Open: a search in the trademark registers; a free horror game on Steam is called just “Stillwood”.
58. **What the first tester said** – *done (1.53)*: a long wait after Begin, a sound like waves, no way back to the main menu, no story, no name for the forester. Open: ask the same person again; how long the start takes on a real phone.
59. **More of the legend** – *partly done (1.54)*: six neighbours each have their own version of one of the tales, told by the fire and kept in Journal › Story. Aunt Hedvig comes to see for herself (*done, 1.56*): the day after her last letter and every spring, with the second cup, and she has seen what you built. Open: the rest of the family.
60. **Walled in** – *done (1.55)*: tap where you want to go, and the game says that you have built yourself in, lights the cheapest thing in the way and opens its card.
61. **How it went** – *done (1.55)*: Menu › How it went shows playing time, goals with minutes, the longest stretch between goals, speed and errors, to share or copy. No names, no dates, nothing sent by itself. Open: whether testers use it.
62. **Easy to hit** – *done (1.57)*: every button takes a finger within 44 × 44 px (some forty kinds did not), and `npm run a11y` measures it from now on, upright and sideways, along with buttons that claim the same spot. Lists are shorter on a phone: designs are rows, and goals that are done are folded away. Open: the bag is still nine screens when it holds everything.
63. **Everything in its place** – *done (1.58)*, asked for by the player: every building photographed alone, landmarks, light, seasons and the title screen gone through. Open: free-build roofs over uneven outlines, very steep banks (tall stone feet), how it looks on a real iPhone screen.
64. **Pictures for the journal** – *done (1.59)*: animals and fish shown, shadows for those not met, plants thin out in front of what is placed. Open: pictures for places, and houses that stand hidden behind trees (*those: 1.71*).
65. **Evenings and water** – *done (1.60)*: the graphics review went on. Fences meet in corners and follow the ground, gables are boarded up, the water has glints instead of stripes, evenings go from gold to blue, stone feet are laid in courses. Open: how the evening light looks on a real iPhone screen.
66. **Roofs and fires** – *done (1.61)*: slopes go on over deep houses and are closed at the back and sides, crowns no longer come apart along their edges in the wind, flames look like flames, worn ground is calm. Open: valleys where two roofs meet at a corner.
67. **Looking in** – *done (1.62)*: trees in front of the house you are in thin out, walls keep the lamplight in, pictures in the build menu fill their frame and are lit. Open: ancient trees and other landmarks still stand in the way (the forester shows through them).
68. **What the testers said, again** – *done (1.63)*: the tree's card is one slim row, the goal is a small tag under the name of the valley, felling is calmer (no hit-stop, a sixth of the shaking, a slower fall), Enter or two taps build, and whoever orders something made walks to the bench and works there. Open: whether the testers agree.
69. **An account** – asked for by testers. Worlds are saved on the device today, up to six. Wanted: the same worlds on another device. Needs decisions first: the service and its cost, how to sign in, who answers for the personal data. Requirements whichever is chosen: the game stays playable without an account and without a network; a person reaches only their own worlds, enforced by the server and tested by trying to read somebody else's; two devices that disagree keep both worlds; an account can be deleted from inside the game together with everything in it.
70. **After the first twenty minutes** – *begun (1.64)*, asked for by the player, and from now on a rule for all development (CLAUDE.md, docs/DESIGN.md “Keep a question open”). The whole game read through from the first minute. Done: good neighbours, moving things freely, own timber remembered, a new order of goals, no list of what is to come. Goes on in 71–73. Open: whether people feel it.
71. **What shall this place become?** – *done (1.65–1.66): people who move in, and questions with several good answers.* – choices that change the valley for good, and make two valleys unlike: whom you help settle decides what grows there (a harbour, gardens …). Step 3 of “Keep a question open”.
72. **Seen in use** – *done (1.70) for the six who write to the valley; Ylva and Linnea remain, in their own places.* – what you made for somebody turns up where they are: Maren rows with the oars you made. Step 4.
73. **Somebody to carry** – *done (1.65): neighbours fetch from rack, woodpile and saw.* – a helper who moves in and is seen carrying between rack, saw and workshop. The forester does it for now (1.64).
74. **What comes after the goals** – *begun (1.66–1.72)*, measured with `AFTER=150 node tools/pacing.mjs SEED`: things never seen before for each half hour. Done: questions, small happenings of the day, tales, something large, things in use, stories over several days. Open: the fourth hour and on.
75. **Light between the trees** – *done (1.71)*: how much forest there is to be between the houses is yours to say, and the neighbours see to it. Open: whether people mind that somebody else fells wild trees.
76. **To be continued** – *done (1.72)*: nine stories told over several days, that turn out as you advise. Open: whether people remember how it began when a day of real time has gone by; ask testers “What were you waiting to hear?”
77. **The same view** – *done (1.73)*: a picture from the same spot every season, then and now side by side. Open: time it takes on a real iPhone; to send the pair as one picture.
78. **Not like other days** – *done (1.74)*: eight days when the whole valley is something else for a few hours, with a sign the evening before. Open: how they look and run on a real iPhone; ask testers which one they told somebody about.
79. **You will know the door** – *done (1.75)*: a house on a boat, somebody one never sees, things left on a step and answered the day after; in the end it is you who answer. Open: ask testers who they think lives there, and do not tell them.
80. **A valley, not a timetable** – *done (1.76)*: every day has its own shape, with room between things. `TOLD=1 AFTER=150 node tools/pacing.mjs SEED` lists what is told and when. Open: whether a day when nothing happens feels like rest or like a fault; ask testers.
81. **The first night** – *done (1.77)*: falling stars the first evening, a find the morning after. Open: does anybody who tests notice it, and do they go and look? Ask “did anything happen the first night?” without saying what.
82. **A note on the door** – *done (1.78)*: what one writes before leaving is answered while one is gone. Open: do testers find it, and do they write one more? Whether three hours is the right limit can only be told by how people really come back.
83. **Where the star belongs** – *done (1.79)*: the star of the first night can be given back. Open: whether anybody remembers the first night when they are asked, an hour or two later.
84. **Light enough** – *begun (1.79)*: far off the shadows are drawn every other frame. Late valleys at the usual distance are close to the limit (376k of 380k triangles). Next: simpler crowns for trees far away, and neighbours outside the picture left out. Wants a real iPhone to tell whether it is needed.
85. **The light goes out at “Put up a notice board”** – *done (1.81)*: two causes. Hemmed in by trees and own things no tree counted as reachable, so nothing was lit; and an empty way was taken for walking, for ever.
86. **Which way should it go** – *done (1.81, 1.82)*: a spring, a brook led by hand, boats and chimes; and somebody downstream who sends your tune back, a little changed.
87. **What gathers by water** – *done (1.83)*: seven who come depending on how the water was led. Neighbours who stop and hum your tune: *done (1.84)*. Kitchen beds that thrive beside it: *done (1.86)*.
88. **A tune in the post** – *done (1.85)*: brook and tune travel with invitations, a guest can launch a boat and take the tune home, and a greeting brings the guest's own tune back.
89. **The little wheel** – *done (1.86)*: a wheel in the brook, wooden cogs, and what each thing does when it is turned. Left: more things with an answer of their own; to be chosen after seeing what testers put beside it.
90. **What is it for?** – *done (1.87)*: a neighbour guesses from what is fastened to the wheel; your answer goes up on a sign, and they take you at your word.
91. **The lathe** – *done (1.88)*: shape a spinning log with a finger; whoever gets it uses it the next morning as what they took it for. Left: things from the lathe in houses and on shelves.
92. **Something between two** – *done (1.89)*: a turned part goes down the brook and is back the next morning with another on top. Left: the same with a real other player's valley (needs 69, accounts); a third ending in winter.
93. **Colour** – *done (1.90)*: a dye pot, eighteen things to boil, a brush, and neighbours who answer. Left: roofs and doors; the notice board, the sawmill and the dock do not take paint yet; bunting, boats and Halvard's hulls in the colours of the valley; a pattern (stripes, a border).
94. **The play about your valley** – *done (1.91)*: eleven scenes drawn from what has happened, one part for the player. Left: scenes for the large works, the green door and other valleys; neighbours who play a part of their own.
95. **The play on tour** – *done (1.92)*: sent as a link, played by somebody who has no valley. The last line can be sent back, and the link has a picture (1.94). Left: the greeting, the tune and the invitation as links too.
96. **Who was it?** – *done (1.93)*: eight traces, five neighbours and the cat. Left: one that takes two days; two who were in it together; somebody who thinks it was you; a trace from the person downstream.

97. **Reading a tree** – *done in 1.96*
   - Done: the card, the close look, ages and room, ribbons, the harvest, one new material at a time, Journal › Materials, quick felling by kind, marking and the round.
   - Open, after playtests: is the close look worth it the fourth time; do the ages show enough in the trees themselves (an old one could look old); a nest in some crowns; marks for thinning a crowded stand by itself; what a neighbour thinks of the tree with the ribbon.

98. **Two foresters** – *done in 1.97*
   - Done: the choice on the way in, two builds and faces, a way of standing each, Settings › Figure, looks in codes.
   - Open: clothes that are earned by what one does (a coat from the sheepfold, a hat from Hedvig), worn or not, and never better.

99. **The trees at twenty hours** – *not started*
   - Seen in the simulated fifty hours: new things settle at about six for each half hour after nine hours of play, and nearly all of it comes from people and buildings. The trees themselves have said what they have to say after four known kinds.
   - Wanted: an old tree that looks old from afar; a nest, a hollow or somebody's carved letters in some of them; a ribbon tree that people begin to use as a place. Accepted when a player with four known kinds still meets a tree now and then that they choose not to fell.

100. **The building book** – *done in 1.98*
   - Done: every building in sight with needs, counts, where from, what it opens; a page each; tracking; word when it is ready.
   - Open: the same for house plans and things for the house; more than one tracked, if anybody asks for it.

101. **Two ways to make a living** – *done in 1.99*
   - After the first works, two people come with an offer each: the timber trade and the craft trade. Both can be looked into before one chooses, both can be put off, and one can change. A career of ranks, and money that only the trade brings and only the trade uses.
   - Accepted when an old save is offered the choice too, when nothing one had is taken away or priced, and when a player who says no to both misses nothing they had.

102. **The timber producer** – *done in 1.99*: yard, sheds, customers, terms, roads, carts, agreements, thinning crew. Open: a great order now and then that takes the whole yard; seeing the carts leave.

103. **The artisan** – *done in 1.99*: pieces with a voice, a turn at the bench, designs, five places to sell, people who come back, pieces made for one person. Open: a collection shown together; visitors to the showroom at home.

104. **The place shows the trade** – *done in 2.00*: buildings that grow, great orders, exhibitions, a work each season, visitors at home, clothes that come with the steps, evaluation from 5 minutes to 100 hours (docs/THE_TWO_TRADES_EVALUATED.md).

105. **Watch somebody choose** – *next, with real people*: put the chapters and the trades in front of real players, and mend what they stumble on. Do the letters feel like an invitation; does the cart plan make sense the first time; are the visitors' hints readable.

106. **The trade is seen outdoors** – the cart leaves along the road and comes back, visitors walk up to the showroom, boards stand in the yard in the amount one really has.

107. **What the works lead to** – somebody comes by from the school, the ship or an exhibition and tells how it went. A year later.

108. **Smoke across the water** – *done in 2.01*: a camp with a pillar of smoke on the far bank, a fire at night, a wave and a voice that carries over the stream.

109. **A bridge to somebody** – *done in 2.01*: the bridge is built to Tobben, who walks over it the moment there is a way. A bridge that comes ashore on one's own side is noticed and told.

110. **Four hands** – *done in 2.01*: Tobben sees to a few marked trees a day and carries the logs home. Marking opens with the bridge. Open: planting where they have felled, together.

111. **They remember the bridge** – *done in 2.01*: a line when they have moved in, and a ring of stones where the kiln was.

112. **Chapters with a purpose** – *done in 2.02*: the goals are steps towards something one can picture. The small label shows the step and how far one has come, the opened card what it is for.

113. **Which way now?** – *done in 2.02*: after the cabin the way divides. The others wait, one can change at any time, and what is done elsewhere counts. Open: a way that comes from the trade one has taken up.

114. **People open the chapters** – *done in 2.02 (in words) and 2.04 (in person)*: Tobben calls across the stream, Sölve and Maren come ashore and ask.

115. **What for, in the goal itself** – *done in 2.03*: “Fell an oak for the bridge” instead of “Fell an oak”, in at most 32 letters, so that the label stays small.

116. **What it is all for** – *done in 2.03*: Aunt Hedvig wishes for a place people come home to, and every chapter one finishes is a line in the answer. Open: Hedvig answering a line now and then.

117. **The goal seen in the valley** – *done in 2.03*: a look at the smoke, the grove or the shore when a chapter opens, and a faint outline of the bridge, the cabin and the dock where they could stand.

118. **A chapter that begins and ends** – *done in 2.04*: somebody asks at the start, and at the end there is a quiet moment to see what has changed.

119. **A drawn map** – *proposed*: the valley as a sketch in the Journal, inked in chapter by chapter, with what comes later left blank.

120. **Notes from a tester** – *done in 2.09*: which goal, where one stood still and when one stopped, kept on the device and sent only by the tester (Menu › How it went has the beginning of it).

121. **The way in** – *done in 2.05*: a new opening, one’s own valley on the title picture, no break into the game, help when it is of use.

122. **The opening on real phones** – *proposed*: frame rate, heat and battery measured on an older and a newer iPhone, and the picture tuned to that.

123. **The choice of forester in the picture** – *proposed*: the two stand by the fire in the scene itself, instead of on two cards over it.

124. **The friends one has made, by the fire** – *proposed*: whoever has moved in may sit there on the title picture.

125. **Kinwood** – *done in 2.06*, decided by the player: the new name of the game. The valley in the story is still Stillwood Valley, and Ember is still a Stillwood. The address stillwood-valley.netlify.app is kept, since worlds are saved in the browser for that address. Left to do: check that the name is free, and choose an address.

126. **Less to read** – *done in 2.07*: one-line finds, a small card for the first trees, recipes folded, and a limit that the newcomer check keeps.

127. **Something of yours is waiting** – *done in 2.08*: a true and personal greeting, and one thread to pick up at every stage of the game, before the first neighbour too.

128. **Light on the phone** – *done in 2.09* (what a real iPhone says is 122): a quicker start, less work while nothing moves, and 120, the notes a tester can choose to send.

129. **Ready to show** – *done in 2.10* (docs/READY.md): the whole game looked through at all sizes, every point from testers answered, and a list for TestFlight.

130. **A place of its own** – *done in 2.11*: a timber yard and a homestead that grow from being used, in three steps one can see, with three traces that ask something and a name from what happened there.

131. **More yards, and where they meet** – *proposed*: the garden, the yard by the water, and a green that comes by itself between two yards. Also: yards in the other valleys, and guests who see them.

132. **Know your trees** – *done in 2.12*: pine, oak and birch have outlines of their own, and the kind that is wanted lights up close by, once.

133. **Ember’s cabin** – *done in 2.13*: the ruin is mended in three repairs (roof, door and window, hearth), each with a choice, and each showing something of Ember. One’s own cabin can still be built anywhere.

134. **What grows by the house** – *done in 2.14*, with the waterside yard from 131: a garden beside the homestead that remembers what one liked to grow, and green between the yards. Waterside yard: 131.

135. **Water and ice** – *done in 2.15*: a lake with green shallows and waves along the shore, rings where it rains, ice from the shores in winter that sings when it is touched, and light that comes up from the snow. Next: what lies under the ice, and who walks on it; the light of the northern sky in the water.

136. **A notebook, not a checklist** – *done in 2.16*: the Journal shows what one has met and one clue in pencil, instead of rows of question marks. Next: a sketch of one’s own beside each find, and clues that Ember has written in the margin.

137. **Raised by hand** – *done in 2.17*: buildings are put together piece by piece. Next: the same for the houses one builds from one’s own pieces and for Ember’s cabin, and those who live here coming to lend a hand with a big one.

138. **The evening on the water** – *done in 2.18*: the sky’s colour lies on the lakes at sunrise and sunset, and neighbours look on when a house goes up. Next: those who look on lending a hand with the big ones.

139. **Out of the hands** – *done in 2.19*: planting is seen: turned soil, then the shoot. Next: soil that is darker after rain, and a stick with the name of who planted it, if the player wants one.

140. **Many hands** – *done in 2.20*: neighbours lend a hand, houses of one’s own pieces and Ember’s cabin go up piece by piece, and Ember writes in the margins. Next: a house that remembers who helped (that would be saved with the world, so ask first).

141. **Gold, Tobben’s trees and what gives me this** – *done in 2.21*, all from a player’s wishes. Perhaps later: leaving several trees to Tobben at once, and planted trees before they are grown.

142. **The first night** – *done in 2.22*: the cabin first, goals as cards and a label that counts, a lamp of resin, a blanket by the fire. To ask testers after two minutes: what are you trying to do, and why?

143. **Two good hands** – *done in 2.23*. Open: is ten small things a day the right amount; Tobben’s grove and several trees at once (152). As decided: when Tobben has come across he asks what one needs most. Fell timber (one ancient tree every five minutes of play, five a day at the most, no mark needed; ribbons and the last two of a kind are left alone), gather in the forest (about ten small things a day, what the goal needs first) or plant one's seeds. Tap him to change it. In the evening he cooks by the fire. He is “he” in the texts from then on. The choice is saved with the world.

144. **The rings** – *done in 2.24; seen on every label since 2.24.2*: progress is a cross-section of one’s own trunk, a ring for each new thing one can do, see or understand. First step of the plan with forty levels, decided with the player: rings and no numbers; a clear end at the fortieth, with the years after opening the same evening; one dark, windy night when the lamps go out and nothing breaks; the two trades come after the end in new worlds (to be moved when there is an end, 2.31), and whoever has one keeps it.

145 and on: see “What is left” at the top.
