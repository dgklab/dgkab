# Stillwood Valley – Creative direction and core systems

## Pillars

1. **Relaxation without boredom.** No timers, no fail states, no penalties for leaving. There is always a next small thing.
2. **Progression without an ending.** Goals are suggestions; the vale keeps growing whether or not you follow them.
3. **Depth without clutter.** Each system is legible in one sentence (a tree grows, falls, rots, resprouts). Depth comes from how they connect.
4. **Creativity with purpose.** Timber choice changes how buildings look. Rare species unlock different things, not just bigger numbers.
5. **Engagement without manipulation.** No daily missions, no streaks, no FOMO. Coming back after a month is rewarded with a grown forest.

## Keep a question open

What wears out is not the content but the questions. While the player wonders something, the same click is interesting; once the grammar (chop → craft → build → unlock) is known, a new recipe is only a new picture. So the simple clicking stays, and what a click *means* changes:

| Step | The player asks | What carries it |
|---|---|---|
| 1 | How do I do this? | Felling, sawing, the first bench |
| 2 | How do I make it work well? | Good neighbours: where things stand (`data/neighbours.js`), moving them freely |
| 3 | What do I want this place to become? | Open: choices that change the valley for good (backlog 71) |
| 4 | What has it become? | Timber remembers who planted it (`systems/grown.js`); worn places heal; friends come by. Open: things you made seen in use (backlog 72) |

New *relations* between old things come before new things.

### The game from the beginning, read this way (1.64)

| Goals | Before | Now |
|---|---|---|
| Fell a pine, workbench, planks | Everything is new; the question is how | Unchanged, but told at once that things can be moved |
| – | – | **Give the bench some company**: in the second minute, where things stand begins to matter |
| Plant a seed | An errand without consequence | **A tree of your own**: what is built of it says so, days later |
| Abandoned cabin, axe, oak | A place to find, and what it opens | Unchanged; works |
| Sawmill, beams, workshop, furniture, cabin | Five steps of making in a row: here the pattern shows | The stream and the forgotten workshop come in between. Saw, woodpile, rack and workshop affect each other, so each asks *where* |
| After the cabin | Four more things to make | **Look over the yard** first: now that you know the pieces, what would you do differently? |
| Moon Pavilion, notice board, commissions | Making, then people | Unchanged. The weakest stretch that is left: notes ask for goods and nothing in the valley changes (backlog 71) |
| Journal › Goals | A list of everything to come | Only what is next. What you have half of is put as a question |

## The feeling we design for

| Moment | Feeling | How |
|---|---|---|
| Entering | Calm | Soft light, wind, birds; no tutorial wall; the first goal is one sentence |
| Felling | Satisfaction | Rhythm, sound layered from thunk, crack and ring; a notch that deepens; the slow fall and thud; logs hopping home |
| Exploring | Curiosity | Landmarks hinted by shape and light; the pale glimmer across the stream |
| Building | Creativity | Material choice changes the look; ghost preview; buildings rise out of the ground |
| Finishing | Pride | Banners, a gentle chime, the forester's small cheer; it stays in the world |
| Returning | Attachment | "Welcome back" summary: what grew, what was finished |

## Visual identity

A handcrafted miniature seen from a slightly raised orthographic camera. Faceted low-poly forms with hand-painted colour jitter, restrained palettes drawn from Scandinavian forest light, and warm emissive windows and lanterns at night. The UI is warm paper and ink with serif headings, kept to the edges so the world fills the screen.

## Core loop

Explore → discover → harvest → process → craft → build → improve → unlock → explore further.

- **Short sessions (1–5 min):** fell a tree, plant seeds, start a batch at the sawmill, place a path.
- **Medium (15–60 min):** a workshop, a bridge, the cabin, a furniture set.
- **Long (days):** a village layout, every masterwork, ancient trees, the Moon Pavilion.
- **Lifetime:** new regions (see backlog), architectural styles, collections.

## Progression map of the slice

1. Fell pine → workbench → planks and cord.
2. Find the **Abandoned Cabin** → old axe head → **felling axe** → oak and cedar.
3. **Sawmill** (beams, veneer) → **Footbridge** and the far bank → **Carpenter's Workshop** (doors, chairs, furniture set).
4. **Forest Cabin**: pine/any planks, oak beams, cedar shingles, windows, door, birch furniture.
5. The saw blade from the **Forgotten Workshop** across the stream → **bow saw** → silverwood.
6. **Carving Studio** → masterworks from figured timber → **Moon Pavilion** landmark.

Exploration gates progress (the two relics), not grinding. The scripted playthrough test finishes all 18 goals felling about 40 trees.

## Systems

- **Species** are data (`src/data/species.js`): tier, hardness, growth time, yields, resin, habitat, colours, model shape and a figured variant.
- **Felling**: damage per swing = tool power (×2 on a clean strike). The clean window widens with Forestry mastery. Figured timber chance rises with mastery and with mostly-clean felling. Ancient trees always give figured timber and double logs.
- **Forest ecology**: sprout → sapling → young → mature (→ rarely ancient). Mature trees seed nearby open ground up to a density cap. Stumps rot in six minutes and often resprout. Growth is faster near a nursery (×2) and the Elder Oak (×1.5). Nothing withers.
- **Crafting**: background jobs per station; more stations of a type work in parallel. Hidden recipes are discovered when you first hold their key material.
- **Construction**: footprints, rotation, land/bridge/dock placement rules, full refunds on demolition. Architecture XP is full for the first three of each type, then a trickle, which rewards variety over spam.
- **Mastery**: five disciplines with gentle, near-linear XP curves. Perks change how you play (timing window, bonus logs, faster stations, faster growth, walking speed), not raw numbers alone.
- **Journal**: species, figured timber, ancient trees, places, wildlife, mastery and records.

## Monetisation principles (for the eventual iOS release)

A single premium purchase. Later, optional paid **expansions** (new regions with their species, architecture and recipes) and purely cosmetic collections. Never sold: resources, boosts, progression, or relief from friction we created.

## The legend

The family tells tall tales about Ember Stillwood; the valley remembers something smaller and kinder. Every part is that contrast, and each points towards the last two: Ember was no blood relation, and the next legend is you. No part is ever missed, timed or needed for anything else.
