# A house in stages: design study

Written after 2.27.1. Nothing of it is built. The full text, in Swedish and with a picture, is the doc “Kinwood: ett hus i etapper”.

**Why.** Today five kinds of parts are gathered in menus and then the Forest Cabin stands there at once. Between the carpenter’s workshop and the house nothing new is seen on the spot: about two minutes for the simulated newcomer, longer for a person, how much is not known.

| Stage | Takes | On old stones |
| --- | --- | --- |
| Frame | 6 oak beams | 4 |
| Walls | 14 planks, the wood chosen here | 10 |
| Roof | 12 cedar shingles | 8 |
| Home | door, 2 window frames, furniture set | the same |

Every material belongs to one stage, so the sum is today’s price, also with the saving (`less` counts per material).

**Three ways.** A: the card groups what it takes, the house still comes at once (small, nothing saved). B: the house rises in four stages (medium, one new optional field). C: everything from loose pieces (large, changes prices and removes today’s cabin). **Recommended: B.**

**Rules for B.** No decay, no time limit. Taken down, it gives everything back. One house begun per valley. The goal stays one goal. XP comes once, when it is done.

**In the code.** About twenty places ask whether a `cabin` stands; half a house must not count there, so it lives in a field of its own (as `state.supper` does: it may be missing) until it is finished. A begun house opened by an older version of the game may be lost with its timber: to be tried. The model is already drawn as frame, walls, roof and door; only the trusses are new. `world/raising.js` already lets down only what is new. Ember’s cabin is the example, and must not feel like the same chore twice.

**To pass.** The stages add up to today’s price for every wood, with and without stones. A world can be saved and opened after every stage. The simulated newcomer has the house in the same time as today, with at most three making steps in a row. `npm run clear` holds. Five people are asked what they think the frame will be, and whether the stages felt like progress or chores; two who say chores means fewer stages.

**Decisions waiting.** Which way. Whether a new optional field may be saved. Which houses (recommended: the Forest Cabin first, neighbours’ houses perhaps in 2.28, never the workshops). Any line of text for a stage is story and is shown first.
