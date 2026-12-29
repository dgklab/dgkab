# Kinwood – Creative direction and core systems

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
| 3 | What do I want this place to become? | Who moves in, and where they live (`data/settlers.js`). Room for three of five, for good |
| 4 | What has it become? | Paths wear where people walk (`systems/trodden.js`); homes gather boats, bees or lights round them; timber remembers who planted it; worn places heal. Open: things you made seen in use (backlog 72) |

New *relations* between old things come before new things.

**What is shown beforehand and what is not.** Buildings are what one works towards, so every one of them is in the Build panel from the first minute, with what it needs, how one comes to know it and what it opens up (`systems/buildbook.js`). What *happens* is not listed: who moves in, the family's story, what the water carries. The few buildings that belong to such a surprise have a hint and no name.

### The game from the beginning, read this way (1.64)

| Goals | Before | Now |
|---|---|---|
| Fell a pine, workbench, planks | Everything is new; the question is how | Unchanged, but told at once that things can be moved |
| – | – | **Give the bench some company**: in the second minute, where things stand begins to matter |
| Plant a seed | An errand without consequence | **A tree of your own**: what is built of it says so, days later |
| Abandoned cabin, axe, oak | A place to find, and what it opens | Unchanged; works |
| Sawmill, beams, workshop, furniture, cabin | Five steps of making in a row: here the pattern shows | The stream and the forgotten workshop come in between. Saw, woodpile, rack and workshop affect each other, so each asks *where* |
| After the cabin | Four more things to make | **Look over the yard** first: now that you know the pieces, what would you do differently? Then **letters**: somebody wants to live here, and you choose who (1.65) |
| Moon Pavilion, notice board, commissions | Making, then people | Unchanged. Notes ask for goods and nothing in the valley changes by them; since 1.65 the neighbours change it meanwhile |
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

## Somebody moves in

After the cabin come letters. Five of the people you know would like to live here and there is room for three, so there are ten valleys to have, and more by the order they come in and where you let them build. Halvard brings boats, Isa bees and flowers, Tobben kilns and lights, Raskin trees, Sölve carvings of animals you have met. Rules:

- Nobody is turned down. Whoever does not get a house goes on visiting, with all their stories. No choice is better than another, and the letters wait as long as you like.
- What it means is said before you choose, in one sentence. What exactly will stand there is for you to find out.
- Things appear by a home every five minutes of play, and at most two while you are away: something to come back to, nothing to miss.
- Whatever stands there has open ground on all sides, never closes a way, and gives way itself when you build.
- They live by the clock: at work in the morning, errands to *your* buildings, the fire at dusk, bed at night.
- Paths belong to nobody. They wear in where you and your neighbours walk, and grass comes back where nobody does.

## What do you think?

Neighbours ask (`data/moments.js`): twenty questions with three answers each, and an evening for everybody. Ten of them only exist when two particular people live here together, so nobody hears them all. Rules:

- Every answer is good. Nothing is won or lost by it, nobody is disappointed, and a question waits for ever. Never a fourth answer that is a joke at somebody’s expense.
- Every answer can be **seen** in the valley from that moment, and “Show me” looks over there. An answer that changes only a line of text is not enough.
- It comes back: whoever asked mentions it long after, and a tap on the thing itself says what you said and when.
- One question at a time, about seven minutes apart, and never while there is something else to celebrate.
- The evening for everybody is **tomorrow** when you have chosen what kind, waits if you sleep through it, and comes round once a year with a new choice.

## No two days alike

Once somebody lives here, nearly every morning has something small in it (`data/days.js`, `systems/days.js`): something lost, tracks that lead away, hats on stumps, a rope and a plank. Rules:

- It is **never** felling, making or building. That is the whole point: a different thing to do with the same hands.
- It takes a minute or two, and it is there until the next morning. Missing it costs nothing and is never mentioned; it comes back another day.
- New ones first, then at least eight days between two of the same. Several belong to one season or one neighbour, so two valleys do not get the same year.
- Every touch gets a line of its own. The reward is the line; the gift is small, and most have none.
- Neighbours want to see it as well, so one often finds somebody standing there.
- Some stay for good (a cairn, a swing, a very small door): small changes that nobody can order from the workbench.
- Reckoned with `AFTER=150 node tools/pacing.mjs SEED`: how long since something that was never seen before?

## Something large

Once two live here and have had their evening, everybody wants to build something together (`data/works.js`, `systems/works.js`): a balloon, a house in a tree, a light by the water, a boat, a mill. You choose one of three.

- **One part a day, for five days.** Whoever stops playing always leaves something half done, and knows what tomorrow brings. That is an invitation, not a deadline: nothing has to be finished by a certain time.
- **Nobody asks for timber.** One lends a hand, and two of the five times one decides something that shows for ever after.
- What needs no deciding they do themselves by evening. What does, waits for as long as it takes.
- It is **used** afterwards: one goes up, sits, listens. In the balloon one sees the whole valley, and everything one has done in it.
- Some days later comes the next. In the end all five stand there, in the order and the colours that were yours.

## Seen in use

What one makes for somebody must not vanish when it is handed over (`data/uses.js`, `systems/uses.js`). The morning after, it is out there in the valley, and usually in use for something one had not thought of: the window sits on a ferry without walls, the kindling became a fire for somebody who was cold.

- **One place for each of those who write**, which grows with every new kind of thing: six places, thirty parts. Maren's ferry goes over and back on the water.
- The game says only that something there looks familiar. What it is, one sees by going there.
- It comes with the very first errand, long before anybody has moved in, so step 4 (what has it become?) begins early.
- It gives nothing. It is there to be seen.

## Light between the trees
The forest grows by itself, and so it hides what has been built. The answer is not a limit but a question (`data/clearing.js`): let in the light, only what hides the houses, or let it grow. All three are good, all three are seen from far away, and it can be changed every year. Neighbours do the felling, with an axe and in daylight, and begin at your door. What the player planted, and golden trees, are never touched; an ancient tree only where it stands right in front of a house. Before anybody has asked, wild seeds only keep off the ground in front of houses.

**Look at it after three hours.** Everything that grows, gathers or is added must be looked at in a valley that is several hours old, on a phone, and not only on the day it was made.

## To be continued
Some things take several days (`data/arcs.js`). A neighbour tells a part, asks what you would do, and does it; the next part, tomorrow at the earliest, begins with what came of it. Rules: something small and a little odd, never a danger or a loss; never more than one part a day; always a choice between two good things; the end leaves something standing. A story may stop at a question, but never at something that hurts to leave: it waits as long as you like, nothing is missed, and nobody is disappointed. That is the difference between a cliffhanger and a hook in somebody's back.

## A note on the door
The pull to come back is curiosity about something one started oneself (`data/note.js`).
- What happens while one is away shall be seen in the valley, not only told.
- Never a word about how long it has been, no days in a row, no reminders, nothing that goes bad.
- Leaving is always in reach: “Main menu” stays above anything new in the menu.

## A valley, not a timetable
Whatever comes every day at the same hour becomes a chore list, however nice each thing is.
- New daily content gets its hour from `systems/rhythm.js`, never one of its own.
- At least 75 seconds between two things that want something of the player. If there is no room, it waits.
- Leave days empty. Rest is part of the pull.
- When something is added, look at `TOLD=1 AFTER=150 node tools/pacing.mjs 7` and read a few days as a player would live them.

## Days unlike the others
A steady stream of new things turns into a pattern of its own. So the pattern is broken: every third or fourth day the whole valley is something else for a few hours (`data/skies.js`).
- The evening before there is a sign, never an announcement. Nobody says “fog”.
- It changes the whole picture, not a corner of it. One should see it before one has read anything.
- What there is to do can only be done then, but missing it costs nothing: it comes back, first in the queue.
- Other news keeps quiet. A day should have one thing that it is about.

## You will know the door
Something that starts with you and is answered tomorrow (`data/door.js`).
- What you get follows from what you left. The same thing always gets the same answer: a conversation, not a lottery. No rare versions, no price, no clock.
- We never say who it was, in the game or outside it.
- The roles change in the end. A mystery that is solved is over; one that is handed on is yours.
- Threads meet: the star of the first night belongs on this roof. New things should rather answer something old than open one more.

## Water
A thing to play with (`data/brook.js`, `systems/brook.js`, `core/leading.js`), as opposed to a thing to get done.
- The same few parts give something different for everybody: where it goes, where it forks, what hangs over it. We never show an example of a good one.
- Nothing can go wrong. Every chime fits every other, everything can be undone, and nothing costs anything.
- It answers at once. The water follows the finger; the chime sounds as it is hung.
- No goal, no counter, no reward. If the brook ever asks for something, it has become a chore.
- What comes after must be an answer to what the player made, not a larger brook.
- Somebody downstream (`data/downstream.js`) is exactly that. They never judge the tune; they misunderstand it, turn it upside down and write on. Theirs can be hung with one tap and taken back with one.
- The question is planted before it is asked: a boat that sails *away* comes back *up out of the ground*. Whoever wonders has understood it before the letter says so. The answer changes what the spring has been all along.
- Who comes to the brook follows from its shape (`data/gathers.js`): where the water stops, goes round, parts, falls or is quiet. It is never explained. Each line says what the animal likes, and the rest is for the player to put together. The journal shows those one has met, and not that there are others.
- Whoever hangs a tune hears it again from others (`data/hums.js`), wrong in a way that is each person's own, and wronger second-hand. It is a sound first and words second. Every version can be hung, and what the player made is never lost for it.
- A tune is the only thing that can be carried between two valleys. It costs nothing, takes nothing from anyone, and cannot say anything unkind.
- The wheel (`data/turning.js`) gives old things a second life: what one has built already answers when it is turned. We never list what can be turned, and the journal shows only what one has seen. Help for workshops and beds is small and never asked for.
- Colour (`data/paint.js`, `systems/paint.js`): colours are mixed in OKLab, so that two always become a third one could see coming, but not name. There is no list of colours to complete, no best one, and one pot does for the whole valley. The others answer *between* yours and theirs: the valley ends up with a palette that is the player's, and that the player did not choose. A house one has painted for somebody is left as it is.
- Mornings: what the night has brought is told one thing at a time, 40 seconds apart (`BETWEEN` in `systems/folk.js`).
- The play (`data/play.js`, `systems/play.js`): the game tells the player what *they* have done, as others remember it. Everything in it is true in this valley; a scene without its facts is left out, never made up. The stage waits until one has the time, and may be played once more. The last line is the player's, and the neighbours quote it afterwards.
- The play on tour (`ui/tour.js`): what a player sends is something they have made, never an advertisement or a condition for anything. There is no reward for sending. Whoever opens it gets the whole play at once, without an account, a name or a wait, and is asked one question at the end.
- Who was it? (`data/traces.js`): a small thing to find out, by asking people one knows. Everything a neighbour says is true and can be seen on whoever it was (there is a test for it). A wrong guess is never a mistake: it is how one hears what the next one saw. Nobody has ever done anything bad. It lies there for three days, and if nobody asks, nothing is said about it.
- The forester (`data/look.js`): a figure is a build, a face and a way of standing, and never a difference in what one can do. The two in `FORESTERS` are only whole looks; every part of them can be chosen by anybody in Settings. New clothes and equipment go in as new choices in a list (never a new model), and new keys last in `CHOICES`, since looks travel in codes as a list. Whoever has a look keeps it. Nothing to wear is ever sold as an advantage.
- Reading a tree (`systems/reading.js`): the first meeting is discovery (the whole card), the next ones familiarity (one slim line), and what one masters is done at a tap or in a round. The same for anything new that is done often: a card may be shown until the thing is known, never after. Whatever is new or rare is shown all the same. What a card says must be true: no hint that is rolled afterwards.
- Materials come one at a time (`oneNewThing`), and `usesOf` reads their uses from the plans and recipes. Never write a list of uses by hand.
- One thing at a time (`BETWEEN`, `A_DAY` in `systems/folk.js`): whatever new thing waits for the morning goes into that queue, not beside it. If there is no room today, it keeps. When something new is added, count messages in three minutes (`TOLD=1` in `tools/pacing.mjs`): more than four after minute 25 is too many.
- The lathe (`data/lathe.js`, `core/turnery.js`) is the only place where the player gives a thing its form. We never suggest a form, never judge one, and keep no best. Nothing breaks. What it *is* gets decided by whoever receives it, and each neighbour sees what they always see: Sölve an owl, Raskin a home for a tree.
- Something between two (`data/pair.js`): a thing that neither can decide alone. Each part begins as wide as the one below ended, so the player always has a say in what comes back, but can never know it. It takes days, never hurries, and may be left standing after any round.
- What is it for? (`data/purposes.js`) The player builds something without a meaning, and is asked for one afterwards. The guesses come from what is really there. Then the neighbours take the answer seriously, twice, a little too far each time. There is no wrong answer, and “nothing at all” is one of the best.
- What repeats must fade. Everything the wheel turns keeps to the beat of the music, is heard only near by, and is turned down after half a minute.
- A boat waits as long as it likes. Nobody asks where one has been.

## The same view
What has it become? The answer is shown, not told: the valley takes a picture of itself from the same spot every season (`core/views.js`), and the player drags between then and now. Nothing to do for it and nothing to collect, no gaps to feel bad about.

## What they say about you

Ember’s legend is a story of how tales grow about somebody who only did ordinary things, one at a time. Now it happens to you (`data/tales.js`, `systems/tales.js`):

- A tale **begins with something you did**, and with the number it was then. Nothing is made up about what you have not done.
- It is told three times, on different days, by different neighbours. What you answer decides which way it goes: agree or smile, and it grows; protest, and it turns modest, which is worse. Neither is better.
- The third time it is finished and gets a picture on the story post by the fire. The post is the only counter there is, and it is made of pictures.
- The journal keeps what happened and what is said, side by side. The jokes are never at your expense, and never about how much or how little you play.

## Coming back

- After some hours it is **morning** when you return, with whatever that morning has in it, and one neighbour has done something while you were gone (`data/away.js`). After a short break the light is as you left it.
- The front page and the greeting mention **one** thing that is under way (`systems/underway.js`). It is an invitation, never a debt: nothing is late, nothing has been lost, nobody has been waiting.
- **At the most two things and one thread** (`systems/homecoming.js`, 2.08). What is yours comes first: the tree you planted, and the view rests on it. Never a number, and never how long you were away.
- **There is a thread at every step** (`data/threads.js`), one for each goal, mostly a question. A test keeps it so. After less than a quarter of an hour nobody is greeted.
- **Put away is away.** A phone does not close a game. When it is taken out again the time has passed here too.
- No streaks, no rewards for coming every day, no count of days missed. Whoever comes back after a year has missed nothing.

## The legend

The family tells tall tales about Ember Stillwood; the valley remembers something smaller and kinder. Every part is that contrast, and each points towards the last two: Ember was no blood relation, and the next legend is you. No part is ever missed, timed or needed for anything else.

## The way in

- **The opening is a place, not a menu.** The cabin is the brightest thing in it, everything else leads the eye there, and nothing moves more than it would on a still evening.
- **It is yours.** Whoever comes back sees their own valley as it stands: a ruin, then a cabin, then a village. Nothing is shown that they have not built.
- **No seam.** The picture goes up to the forester, and the game opens by the same forester. A tap is always enough to be there at once.
- **Do first, read later.** One line on the way in, then a tree in the light. Since 2.22 the letter comes on arrival, short, because it is what makes the cabin one's own (see “The first night”).
- **The start is shown whole.** A tree grows on the loading screen until the title, its picture and its lettering are all there (2.11.1).
- **Help is said when it is of use** (`systems/lessons.js`): one line, once, without a box to close, and never for what somebody has already done.

## Less to read (2.07)

- **One line for an everyday thing.** Bark, seeds, branches: a line under the label that goes by itself. A tap opens the journal, where the whole of it is. Only a rare find has a card one closes.
- **The first three trees have a small card**: what it gives, and the axe. Age, health and waiting are told to somebody who has used an axe.
- **What one can make now comes first.** The rest is folded, and stays as one leaves it.
- **It is counted.** `npm run newcomer` reads the screen as a newcomer does and fails above 1,060 words before the cabin (1,200 on screens wider than 700 px), 450 in the first minute, or four cards to close. The limits only go down.

## A place of its own (2.11)

- **A place grows from being used, not from being completed.** One building is enough. A spot, a yard, a place: each step shows on the ground, never as a number.
- **It asks, and there is more than one answer.** What lies there is a question about the place, not a list of what is missing. Every answer leaves something and has a name in it.
- **It gives life, not gain.** People, light and a name. No yard makes anything go faster (the six good neighbours keep their small gains).
- **Nothing is lost by moving, or by standing alone.** The yard follows its heart, and a step is never taken back.
- **What comes later stands last.** New things never push away what is already there. What one is to find gets room before what is only pretty.
- **A name is true.** It comes from something that happened in that world, and stays as it was given until the player changes it.

## What grows by the house (2.14)

- **Two more yards, by the same rules**: a garden round the kitchen beds, and a waterside round the dock. They too grow from being used, ask something, and get a true name.
- **The garden remembers.** What has been picked most often sows itself beside the beds. It is an answer to what the player likes, and nobody mentions it.
- **Every find has somebody behind it whom one does not see.** Who sowed in a straight line, whose teeth are so small, who came up out of the water and did not go back. None of it is answered.
- **Where one goes to and fro there comes a way, with flowers along it.** Only the shortest ways that tie the yards together: grass is a thing worth keeping.
- **The forester is always to be seen.** Where trees stand in front they open up softly, and close again when one has walked on. The dotted shape is left for roofs.
- **What one does most is seen best.** While the forester works the view leans in, slowly, and draws back a few seconds after. It never does with reduced motion, and never closer than one has chosen oneself.
- **A notebook, not a checklist.** The Journal holds what one has met, and since when. Of what is left there is at most one clue on a page, in pencil: a sign somebody has seen, never a name, a row of question marks or a number. It prefers who is about just now (`systems/clues.js`). What one has learned is said in words, with one thing coming, not a ladder of levels.
- **What one has saved up for is worth seeing.** A building comes together from the ground up, piece by piece, in one to five seconds, with a knock for each and the forester at it. News waits until it stands. With reduced motion it is just there.
- **Many hands (2.20).** When a house goes up, up to three neighbours who are near and free walk over, drive in the last nails and wave (`systems/helping.js`). The others look on. The house is the player’s to use from the first moment: help never delays, never costs and never gives a bonus. Nobody is taken from a fire, a talk, an errand or their bed.
- **Only what is new moves.** Something added to a house comes down into its place in half a second; what stood there stays put.
- **Gold is old (2.21).** Every ancient tree, and every planted one that grew golden, has golden leaves all year round. What is special can be seen from afar, not only read on a card.
- **Left to Tobben (2.21).** Once Tobben has come over, a tree can be theirs: soon, in its prime, old or ancient (`systems/waiting.js`). Until then nobody else touches it, and one tap never fells it. A tree waited for does become ancient: a promise is not left to chance. Tobben brings home all that is in it.
- **What gives me this? (2.21)** Whatever is needed, wherever it is written, can be tapped if a tree gives it: the trees light up, with a sign over each, until there is enough or it is put out (`systems/sources.js`). It works back through the recipes. A tree of a kind one has not met is not named.
- **The tree one fells is solid (2.21).** What stands in front of the forester still opens up, but never the tree under the axe.
- **In the margin (2.20).** Once a page of the old notebook is found, Ember’s hand turns up in one’s own Journal: one note on a page, a new one another day, only about what one has met. Pencil is what one wonders about, blue ink is Ember. They are never counted.
- **What one plants comes out of the hands.** First the soil, then the shoot, and it is drawn large enough to be found again.
- **The first page only.** Until the first thing stands, Build shows what can be built now and nothing else.
- **Water is a place, not a backdrop.** Green where one could wade, blue where one could not, and each kind of weather can be seen on it. In winter ice comes from the shores, never all the way out: boats and fishing go on. The ice sings when touched, deeper where there is more water; the rule is never told.
- **Animals are met quietly.** One line at the edge of the screen, not a sign across the view: one should be looking at the animal.
- **Winter is white from its first morning**, and the snow lies on one side of the spruces, so that their shape is still there.

## Ember’s cabin (2.13)

The ruin is mended a piece at a time: the roof, a door and a window, the hearth.

- **One thing at a time, never a list.** The card shows the piece one has come to. What comes after shows itself when it is done.
- **Two ways, and neither is better.** The old thing kept, or a new one made. They cost about the same, look different, and stay so.
- **Every repair brings something to light.** Under the roof the axe head and two cups; on the doorpost forty notches; in the second cup a note. The last answer is a question: who wove the ribbon?
- **It answers in the valley, not in numbers.** The first evening with a light in the window, somebody sees it.
- **It takes nothing away.** The workbench does not wait for it. One’s own cabin can be built anywhere, and is still a goal. Older worlds keep their ruin where it stood, and are told only what is true for them.

## Know your trees (2.12)

- **A kind is known by its outline.** Not by colour alone, which changes with season and light and is not seen alike by everybody. A check draws each kind as a shadow and compares them.
- **The wood answers, not a label.** When another kind is wanted, those close by light up one after another, once. No names over the trees.

## Ready to show (2.10)

- **What is not found yet is one line, never a row of empty cards.** Ten times “Unexplored” tells nothing except how much is left. The accessibility check fails when a page says the same thing three times.
- **Nothing is listed that is not in the game.**
- **You can be seen.** Where a tree would hide the forester when the game opens, the picture stays on the nearest side where it does not (`restTurn`).

## Light on the phone (2.09)

- **Nobody needs sixty pictures of a panel.** Behind one, and after twenty seconds without a touch, half as many are drawn. The first touch brings them all back. Never more than sixty.
- **What a tester’s pocket remembers** (`systems/notes.js`) is kept beside the worlds, on the device: the length of each sitting, the step one stopped at, and where one stood still. It goes nowhere unless the player reads it and sends it, under Menu › How it went.

## What am I working towards?

The goals say what to do next. A chapter (`data/chapters.js`) says why, and is a person or a place one can picture, never a category such as “Crafting”.

- The label shows the next step and how far one has come, no more. What it is for is there when one asks, by a tap.
- The steps of the chapter one is in are shown by short names. The chapters to come are not: the next is opened by somebody saying something.
- From the cabin on there is a choice, put as questions (“Where does the boat go?”). Nothing closes behind a choice, nothing is lost by changing one's mind, and nobody is reminded to choose.
- Every goal belongs to exactly one chapter, in the same order (a test holds this).

## The first night

What one is to do first, and why, has to be seen before it is read (2.22).

- **The world asks, the card says it, the label remembers it.** The view goes to the place, a ring of light stands round it, a card says what and why in one line, and folds up into the label.
- The why is never “for the next goal”. A roof because it rains in; a lamp because it is dark; a bridge because somebody answered.
- Only the first four chapters have cards, each once, when the hands are free. The very first dims the rest of the world; no other does.
- The label is quiet: a picture, the big goal, and how much there is of what is missing. It is ticked when a step is done, and glows a little when one has stood still for a while.
- What is done answers with something to see, and that leads on. The letter, the first card and all between them are fewer words than the letter alone used to be (a test holds this).
- Before there is a bed, a blanket is offered once. Nightfall is a mood, never a deadline.

## Clear from the start

One should know what to do, what it is for and what all of it is for, without opening anything. Clearer means better words and things to see, never a louder label.

- A goal's title says what to do and, in a word or two, what for. At most 32 letters (a test holds this).
- All of it is for one thing: the wish in Aunt Hedvig's first letter, that it becomes a place people come home to. A finished chapter is a line in one's answer (`wrote` in `data/chapters.js`), in Journal › Goals.
- When a chapter opens the view glides to what one is now working towards, waits a moment and comes back. It happens once, only when the hands are free, and a tap ends it. With reduced motion it is one cut there and one back.
- What the chapter will put up is seen as a faint outline where it could stand (`systems/standing.js`). It is a suggestion: nothing is kept free, and one can build anywhere. Building starts at that place. All of it goes away with the goals in Settings.

## A chapter begins and ends

- It begins with a person. Sölve and Maren come ashore by day, wait by the cabin with a small bubble over them, and ask (`call` in `data/chapters.js`). One can say yes or another day. They ask once; if nobody talks to them they come again, three times at most. The way is always on the leaf as well, so a missed visit costs nothing.
- It ends with something to see, not with a reward. The buttons step aside, the view goes to what has changed (`endAt`), and the line one writes home stands under it for about five seconds. Then the next chapter is told about, never both at once.

## Somebody across the water

A thing to build is better when somebody is waiting at the other end of it (`systems/across.js`). Before the bridge there is smoke, a wave and a voice; what the bridge gives is a person, and what the person gives is company at work.

- One can see and hear what a bridge would mean before it has a price.
- Whoever helps does only what one has asked for, a little a day, and leaves alone what one keeps (Two good hands, below). Nothing asked, no work, and no complaint.
- Nobody is in two places. Until there is a way, they do not turn up on this side by boat either.

## Two good hands

Help is a person one can talk to, not a machine to set up (`systems/hands.js`).

- Tobben asks, and one answers. Three jobs, all useful, none wrong: fell, gather, plant. The answer can be changed whenever one likes; what he has in his hands is finished first.
- He works only while one is there. Nothing piles up while the game is closed, so there is nothing to come back for in time.
- He helps, and does not take over: one ancient tree in five minutes and five a day, ten small things a day, six seedlings a day. A tree with a mark goes before the job.
- Hands off: a ribbon, a tree one planted or is waiting for, a golden one, the last two of a kind, the last two ancient ones in the valley, the last two seeds of a kind.
- What he plants belongs to the wood, not to the player: it grows old, gives way and may be felled like the rest. Otherwise the ancient trees would only become more.
- In the evening the axe is put down and there is a pot over a fire. The day is told in one line, once.
- Nobody is cut short. Finds, news and the next thing to look at wait while somebody is talking (`ui.talking`).
- The lamp that shows the way stays, above the card and beside the buttons. Only a question hides it.

## The rings

How far one has come is a tree one can look into (`data/rings.js`, `systems/rings.js`).

- A ring is something one can do, see or understand that one could not before. If it gives nothing it is not a ring.
- Each says what it gave, and the newest what one may wonder now.
- No numbers, no word for a level, and nowhere is it told how many there are. The trunk grows; it never shows empty rings.
- Worked out from what one has done, so nobody can miss one, and a world from before has them all at once. A ring never goes away.
- When one comes the picture on the goal label is the trunk for four seconds, without words. The words are in Journal › Goals.

## The fourth leg
The three-legged horse stands on the bench of the forgotten workshop. One plank gives it a fourth leg, in a wood one chooses, and it shows for good. No goal points to it and no text says who it is for: the card says only that its nose is worn already. Below Ember’s forty notches there is room for one’s own, the first whenever one likes and then one each spring (`src/systems/horse.js`, `src/systems/ember.js`).

## The timber stack
Trees do not fit in a bag. Logs, planks, beams and figured wood lie in a stack at home, in five sizes and in the colour of the wood there is most of. It is a way of showing the inventory and nothing more: no limit, no fetching, and one can build anywhere. **Nobody shall ever have to walk home for a log.** It lies by the place where one works, finds another spot if something is built there, and closes no way (`src/systems/stack.js`).

Tobben goes on while one is in another valley, by the rules in “Two good hands”. Only time that is played counts, never a closed game, and he tells in one line what he did.

## Supper for three

Only in worlds begun from 2.27 on (`state.supper`, null in every other). The first people one shares the valley with sit down together before the village grows.

- **The firmer order:** the yard, one neighbour, the notice board, a fire in Ember’s hearth. Nobody else writes until the three have eaten, and until the fire burns the people chapter is the only one offered. While the evening is waited for, the next step is always something one can do now.
- **It comes by itself, and comes again.** At dusk (0.72–0.93) a table stands outside the cabin and both walk there. Whoever is in the woods has missed nothing: next evening the bowls are out again. It is said once.
- **Three beats, and no more:** Tobben, the neighbour, the note in the second cup. The camera comes close and all news waits. Nothing follows the question, not even “Done”.
- **The note asks, nobody answers.** The weaver’s hut tells only of a child. Hedvig says who it was, when she comes with the cup, and she comes again until she has been heard. Older worlds keep the texts they had.
- **The table stays** in the grass.

## Ember’s old yard

Only in worlds begun from 2.26 on (`lay` 3, `state.old`, `terrain.yard`). A workbench, a log rack, a saw shed and a small house lie round Ember’s cabin, each under brambles. The player’s idea; run-down rather than burnt down, because a ruin raises questions and ash only answers one.

- **Two things to do at each:** clear the brambles, take it down. A few calm strokes, no waiting. The first shows what it is, the second leaves a question. What is sound goes on the stack, what is not on the pile.
- **The fire is for the evening.** The pile burns only when it is dark. The first evening the light stands by it, if one is close; nothing is lost by letting it be. A larger pile makes a larger fire, it burns until morning, and Tobben, the neighbours and friends on a visit sit down by it. Later four branches are enough for one any evening.
- **Say which.** The label names the wood and the thing: “0/2 Birch Planks”, “Build a Log Rack”, never “2 planks” or “Ready to build”. The stones name what can stand there, and count what they save.
- **Calm until the roof is up.** For the first goals, or eight minutes at most, only the next thing is marked (`quietStart` in `systems/news.js`): no dot on the journal, no NEW, and Photo is in the menu. Nothing is locked or lost, and what was new is marked once the roof is up.
- **One thing at a time.** While the goal is something else, Ember’s cabin says what one sees, and keeps what it needs behind “See door options”. Nothing is locked.
- **Old stones are an offer.** What stood there costs a third less there. Taken down again it gives back what it took. Everything can be built anywhere, as always.
- **The bench and the rack lie side by side**, as Ember had them: raise both where they stood and one finds out why.
- **Seen without being told.** Brambles have a colour no other bush has, bare earth round the foot, a stake with a rag on it, and a glint when one is near, whatever the goal is. The card still only says that something lies underneath. A tap on what one sees hits it, with at least 48 px to aim at.
- **One place.** Worn paths tie the fire to the cabin and to everything Ember had. In a new world no tree stands in them, and near the start and the cabin the trunks stand at least 2.2 tiles apart. A tree that would be too close is moved into the woods, never taken away, and nothing is moved in a world that has been saved. The wind sows by the same rule there.
- **Help while the hand is on it.** A bench, a rack or a saw starts on its own stones when they are near, and can be moved like anything else. Small lights show the tiles close enough to a partner, only for the first pair and those already found. Anywhere is still a good place.
- **Never how many.** No text counts them, and only the first is a step in a chapter.
- **The question:** why did everybody leave? Tools hung up, a beam half sawn, logs never burnt, a bed never slept in. Not answered here (DEVLOG 2.26).

## The two trades

Two ways to make a living from the same forest (`systems/trade.js`). They must differ in what the player *does*. The producer plans with everything in the open: room, racks, carts, terms. The artisan listens: people say what a thing is for, and the player works out what that means.

- Offered by two people once the basics are known; looked into before choosing; can be put off, changed, and in the end combined at a smaller scale. Nobody who says no misses anything they had.
- Coins come only from the trade and are asked for only by the trade.
- Time is never a threat. Late is paid, missed is skipped, away is fine.
- Steps are reached by doing different things, not by doing one thing many times, and each opens something one can use.
