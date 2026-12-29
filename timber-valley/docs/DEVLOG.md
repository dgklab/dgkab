# Kinwood development log

Each entry has these parts:

- date and version
- what changed
- measurements: tests, draw calls (start view, seed 12345), bot time to goal 18, leftovers
- playtest findings (marked as observed, or "none")
- GQI delta and the evidence behind it
- next steps

Scores may only go up when there is new evidence.

## 2026-12-29 · 2.27.6 · 174 · Lugnare första minuter
**Question:** Vem bodde i stugan? Frågan finns redan. Färre markeringar gör att den inte konkurrerar med pricken på boken, NEW och Photo. Inget gammalt får ny betydelse. Ändringen hör till steget ”hur gör jag?”. Allt går fortfarande att öppna, och den som hellre hugger ved förlorar inget.
**Ändrat** · Fram till att taket är lagat, eller högst åtta minuter, är bara nästa handling markerad. Pricken och NEW sparas och visas efteråt. Photo ligger i menyn tills dess. Kopiering av rapporter, sparfiler och koder fungerar utan https. Går det inte ligger texten markerad, och spelet påstår inte längre att den är kopierad. Små fyndkort läggs inte över målet eller ett meddelande.
**Val** · Åtta minuter är samma gräns som övriga knappar redan har. Markeringarna styrs av taket och inte av tiden till stugan, eftersom boken är till nytta när spelaren har klarat sina första mål.
**Mätningar** · 639 av 639 Node-tester passerade. Startvyn hade 137 av 160 tillåtna ritanrop. Med startvärde 12345 nådde modellen mål 18 efter 10 simulerade minuter. Uppdragstestet lämnade 6 grenar, 7 bark, 16 ekfrön och 0 tallfrön. Se [testrapporten](TEST_REPORT.md#174).
**Speltest och GQI** · Inget nytt speltest med människor. Oförändrad GQI.
**Nästa steg** · Daniel mäter starten på sin iPhone. Speltest 147 återstår innan beslut om 2.28.

## 2026-12-29 · 2.27.5 · 173 · Lättare att se, lättare att hitta
**Question:** Vad ligger under snåren, och hur hängde Embers gård ihop? Frågorna fanns redan men var svåra att upptäcka. Stigarna ger de gamla platserna ny betydelse: de hörde till samma gård. Ändringarna hör till stegen ”hur gör jag?” och ”hur får jag det att fungera bra?”. Den som bara vill hugga ved kan gå förbi snåren, strunta i ljusen vid placeringen och bygga var som helst utan att förlora något.
**Ändrat** · **Starten:** mer görs klart innan titelskärmen visas och panelernas bilder ritas när spelaren inte rör skärmen. **Snåren:** egen färg, bar jord, en stör med tygbit och ett glimt när man är nära. Tryck på det man ser räknas. **Målkortet:** delmålen står under varandra med tre olika markeringar, i liggande läge bredvid texten. Journalen visar samma lista. **Träden:** minst 2,2 rutor mellan stammarna nära start och stuga och fria stigar i nya världar. **Sambanden:** bänk, vedställ och såg börjar på sina gamla stenar när de är nära, och små ljus visar vad som är tillräckligt nära. **Knapparna:** Craft täcks inte längre av stenkortet på liggande mobil när Trade har tillkommit.
**Val** · Träd som stod för tätt flyttas längre in i skogen i stället för att tas bort. Sparade världar rörs inte. Ljusen visar bara första paret och par som spelaren redan hittat, så de andra förblir hemligheter. Husets byggsteg i 169 är oförändrade.
**Mätningar** · 635 av 635 Node-tester passerade. Startvyn hade 134 av 160 tillåtna ritanrop, tidigare 144. Med startvärde 12345 nådde modellen mål 18 efter 10 simulerade minuter. Uppdragstestet lämnade 6 grenar, 7 bark, 16 ekfrön och 0 tallfrön. Se [testrapporten](TEST_REPORT.md#173) för starttider, bilder och omkörningar.
**Speltest och GQI** · Daniels eget speltest i Safari på iPhone gav fem observationer: trög start i ungefär 30 sekunder, svårt att se de klickbara snåren, delmål på samma rad, träd som står tätt och svårt att se hur gårdens byggnader hänger ihop. Det är en erfaren spelares iakttagelser och ersätter inte speltest 147. Oförändrad GQI.
**Nästa steg** · Daniel mäter starten på sin iPhone. Speltest 147 återstår innan beslut om 2.28.

## 2026-12-28 · 2.27.4 · 172 · Alla kommer till bordet
**Question:** Vem bodde i stugan? Frågan finns redan och ställs vid kvällsmaten hos Ember. En spelare vars granne var instängd av träd fick aldrig höra den. Inget nytt läggs till och inget gammalt byter betydelse. Rättningen hör till steget ”hur gör jag?”: ett mål som såg nåbart ut gick inte att nå. Den som hellre hugger ved märker ingen skillnad.
**Ändrat** · En granne som är väntad vid bordet, eller som når färre än tolv rutor, tar sig mellan stammarna när ingen vanlig väg finns. Tobben gör likadant på väg till bordet. Den vanliga vägen prövas alltid först. Hus, vatten, väggar och grannarnas egna saker stänger fortfarande vägen. Träden står kvar.
**Bakgrund** · [K-09](TEST_REPORT.md#k-09) visade felet i värld 12. Spelaren och Tobben kunde redan tränga sig mellan träd i andra lägen, men inte grannarna.
**Mätningar** · 629 av 629 Node-tester passerade. De två nya testen med en instängd granne föll på den gamla koden. Alla 31 mål nåddes i värld 12 med `LUCK=0`, `1` och `6`, där alla tre tidigare fastnade. Startvyn hade 144 av 160 tillåtna ritanrop. Med startvärde 12345 nådde modellen mål 18 efter 10 simulerade minuter. Uppdragstestet lämnade 10 grenar, 8 bark, 18 ekfrön och 0 tallfrön. Se [testrapporten](TEST_REPORT.md#172) för omkörningar.
**Speltest och GQI** · Inget nytt speltest med människor. Oförändrad GQI. Hur ofta riktiga spelare drabbades är okänt.
**Nästa steg** · Daniel ordnar speltest 147 innan beslut om 2.28.

## 2026-12-27 · 2.27.3 · K-07 · Mindre att läsa på vägen till stugan
**Question:** Vem bodde här, och vem står på andra sidan bron? Frågorna finns redan. Kortare instruktioner ska ge ledtrådarna mer plats i steget ”hur gör jag?”. Gamla platser behåller sin betydelse och den som hellre hugger ved kan fortfarande avstå från berättelsen utan att förlora något.
**Ändrat** · Claude kortade de engelska nybörjartexterna. Codex granskade ordval och spelregler, förtydligade bland annat hur mycket arbetstid vedstället sparar och behöll Embers anteckning om eken i sin helhet. Kostnader, målordning och sparformat är oförändrade.
**Mätningar** · Alla nio fasta spelvägar nådde stugan inom ordgränserna. Minskningen var 135 ord på stående mobil, 141 på liggande mobil och 137 på surfplatta jämfört med K-06. 626 av 626 Node-tester passerade. Startvyn hade 144 av 160 tillåtna ritanrop. Med startvärde 12345 nådde modellen mål 18 efter 10 simulerade minuter. Uppdragstestet lämnade 10 grenar, 8 bark, 18 ekfrön och 0 tallfrön. Se [testrapporten](TEST_REPORT.md#k-07) för bilder, tidsgränser och omkörningar.
**Speltest och GQI** · Inget nytt speltest med människor. Oförändrad GQI. På bilden av arbetsbänken i stående läge skymmer kortet delvis en tillfällig resursnotis.
**Nästa steg** · Daniel ordnar speltest 147 innan beslut om 2.28. Följ vad spelarna försöker göra efter två minuter och vilka som kommer tillbaka nästa dag utan påminnelse.

## 2026-12-27 · 2.27.2 · K-05 · Stugan och bron
**Question:** Vad finns på andra sidan bron? Det är en befintlig fråga som vi vill behålla. Stugan och bron betyder samma sak som förut. I steget ”hur gör jag?” ska spelaren kunna hitta stugan och se vad byggknappen avser. Den som bara vill hugga ved kan fortfarande avstå utan att förlora något.
**Ändrat** · Kameran räknar om målets läge när skärmen ändrar storlek. På låga skärmar centreras målet i utrymmet till vänster om kortet. Spelarens tidigare zoom sparas genom hela vridningen. Den markerade byggknappen visar byggnadens namn i liggande läge. Namnet hämtas från samma källa som kortets rubrik.
**Bakgrund** · [K-02](audit/k-02/index.html) visade att stugans ljusring hamnade utanför skärmen och att rubriken för bron försvann ovanför panelen. De nya kontrollerna i `title` och `clear` fångade båda problemen innan respektive rättning.
**Mätningar** · 626 av 626 Node-tester passerade. Startvyn hade 138 av 160 tillåtna ritanrop. Med startvärde 12345 nådde simuleringen mål 18 efter 10 minuter. Uppdragstestet lämnade 10 grenar, 8 bark, 18 ekfrön och 0 tallfrön. Se [testrapporten](TEST_REPORT.md#k-05) för övriga mätningar och omkörningar.
**Speltest och GQI** · Inget nytt speltest med människor. Oförändrad GQI. Inga ändringar av kostnader, målordning eller sparformat. De två övriga observationerna från K-02 om namnfältet och husets material återstår.
**Nästa steg** · Utred variationen i nybörjartestets ordantal i K-01 om Daniel prioriterar det. Speltest 147 återstår före nästa innehållsetapp.

## 2026-12-27 · 2.27.1 · Clear what to do next
**Question:** none new; the ones there are kept. A player who does not know what to build wonders about the wrong thing. No text of the story, no price and nothing in the save has changed, and the order of the goals is the same.
**From:** a picture review from outside, 13 pictures of 2.27.0. Every one of its seven points was found again in the untouched 2.27.0 before anything was changed: 140 remarks on four screens and in two text sizes, by the new `npm run clear`. Now none.
**Changed:** the label names the wood and the thing. The stones name the building and count the saving from the real costs. The dot stands to the left of numbers, on seeds, tabs and the dock. Panels stop under the label, or leave room beside it. The cabin folds what it needs next while the goal is something else.
**Why the marked card was out of sight:** `hintScrolled` was set the first time and never cleared, so only the first marked card of a whole session was brought into view; and the smooth scroll stopped half way when the panel was drawn again. Now each time a panel or a tab opens, at once.
**Found on the way:** the lamp at the edge was switched off while one plants, which stopped GitHub’s run of 2.27.0. Reaching the light on the stones of a workbench, the label said one could build while Build asked for one log more: it now says “on the stones”.
**Longer labels, fewer words elsewhere:** naming things took the newcomer from about 960 to 1,047 words, and the card of the bridge, which nobody used to see, is now read. The limit stays at 1,060, so three texts were made shorter.
**Not done, and why:** the review also proposes calmer first moments (the dot on the book, NEW, Photo) and grouping what the house takes. Those were not asked for here. The house in stages is looked into separately and not built.
**Checks:** 625/625 pass, clear, a11y both ways, budget, sound, newcomers, restless, title, lived.
**Not known:** whether people understand it better. The checks say that the words are there and can be seen, not that anybody reads them. Never tried on a real iPhone.

## 2026-12-26 · 2.27.0 · Supper for three
**Question:** whose are the small hands that wove the ribbon? It changes what the lone cabin means: somebody was expected there. The weaver’s hut now tells only of a child, and Hedvig says who it was when she comes with the cup. Not answered here.
**Changed:** decision A, taken by the player, for new worlds only. A firmer order in the people chapter: the yard, a neighbour, the board, a fire in Ember’s hearth, supper, and only then more letters. A table in the grass at dusk, three beats, and the note. Whoever misses it finds it laid the next evening. The table stays.
**Kept as it was:** every world begun earlier (`state.supper` is null there: the texts, the order and the letters are the old ones), and the save format. `state.supper` is new and may be missing.
**Found on the way:** played by tapping, a tap on a guest gave small talk about bees and no supper; now whoever speaks to them has come to the table. News about levels and stars covered what Tobben said: all news waits while one sits there, and no “Done” follows the question. Hedvig said the thing that matters third, and whoever walked off before that never heard it: she comes again until she has.
The simulated player carries on with other things until evening, as the game tells it to. Longest time with nothing new in its first half hour: about two and a half minutes. Supper comes after about 18 minutes of its play.
One newcomer in one run had 1,096 words to read before the cabin; the limit is 1,060 and only goes down. The tree card said the same thing in up to eight wordings. Those and four other texts are shorter: about 45 words fewer each time. The simulated newcomer also looked for the light in the half second it takes to move; it now looks for a second and a half, and still fails if no lamp comes.
**Checks:** 621/621 pass, a11y both ways with six new views, budget, sound, newcomers, restless, title, lived.
**Not known:** whether anybody wonders whose hands they were, whether an evening waited for feels like looking forward or like waiting, and how it runs on a real iPhone. No playtest yet.

## 2026-12-26 · 2.26.0 · Ember’s old yard
**Question:** why did everybody leave? The tools are hung up with care, a beam is half sawn, the logs were cut for a winter and never burnt, and the bed in the small house was never slept in. That changes what Ember’s cabin means: it was not one person who went away. Not answered here.
**Changed:** the player’s idea, in the form decided with them (run-down and overgrown, new worlds only, before five people play). Four ruins under brambles; two times a few strokes each; a pile, and a fire at dusk; old stones that make a building a third cheaper. One new step, after the first pine: “See what the brambles hide”. Only the first is asked for, and no text says how many there are.
**Kept as it was:** the first pine first, the roof before nightfall, every world begun earlier (`lay` below 3, no yard, the step not counted), the save format. `state.old` is new and may be missing.
**Found on the way:** friends left the fire at once, because it was no building. The rack stood four steps from the bench although the next step asks for them side by side; now they lie together. A tap in the light over a ruin counted as the ground beneath it. The simulated player counted steps as announced that are only ticked off: the limit before the cabin is now 13 announcements, not 20.
Seedlings came up on the old stones, and then “Raise it here” did nothing: nobody but the player plants there now, and the offer waits while a tree stands on them. While building, a new file took the name of an old one and the yards lost their things; the long newcomer found it, and `tests/models.test.js` now checks that every shape asked for exists.
**Lighter:** a bush had 60 triangles in three berries and as many again underneath. Bushes, stones and flowers have lost what nobody can see: 251k at the start (was 279k), 368k at the feast (was 378k), brambles included.
**Checks:** 612/612 pass, a11y both ways with six new views, budget, sound, newcomers, restless, title, lived.
**Not known:** whether anybody lights the fire the first evening without being told how (the simulated newcomer does, in the light), whether four ruins feel like finds or like chores, and how it runs on a real iPhone. No playtest yet.

## 2026-12-26 · 2.25.0 · The fourth leg
**Question:** who shall have the horse now? Its nose is worn already, though Ember never finished it. The notch asks a second one: what happened after the fortieth spring? Neither is answered here.
**Changed:** the horse of the forgotten workshop gets a fourth leg in a wood one chooses (one plank) and stands at home. A notch of one’s own below the forty, then one each spring. Timber lies in a stack at home in five sizes, coloured by the wood there is most of; the bag has “In the bag” and “At home”, and build cards say “You have 6 pine logs at home”. Tobben goes on while one is in another valley. The thirtieth ring.
**Kept as it was:** the inventory and the save format. The stack is only another way of showing the same numbers. `state.horse`, `mend.notch` and `across.away` are new and may be missing.
**Found on the way:** the time a valley has been left alone includes the time the game was closed. Tobben’s time away is therefore counted on its own, only while one plays.
**Checks:** 602/602 pass, a11y both ways with five new views, budget, sound, newcomers, restless, title, lived.
**Not known:** whether anybody goes back to the workshop to find the horse, whether “At home” is understood at first sight, and how it runs on a real iPhone. No playtest yet.

## 2026-12-25 · 2.24.2 · The ring is seen
**Question:** the same as in 2.24.0: what will the next ring be for? Before this it was often never asked, because the ring was not there to see.
**What was wrong:** on a goal without a picture of its own the ring stayed hidden unless something else redrew the label within four seconds. 2.24.1 made it fit but did not see that it was missing: its check switched the picture on by itself. Found by looking at a picture of it.
**Changed:** the ring is always shown, 26 × 26 in the leaf's place, and the label keeps its height. The a11y check now lets the game show the ring itself; it fails on 2.24.1.
**Checks:** 596/596 pass, a11y both ways, budget, sound, newcomers, restless, title, lived.
**Not known:** whether a ring this small is noticed or understood. No playtest yet.

## 2026-12-25 · 2.24.1 · A ring that fits
**Question:** the same as in 2.24.0: what will the next ring be for? Nothing new is asked here.
**What was wrong:** on a goal without a picture of its own, a new ring made the label 53 wider and 13 taller for four seconds. Found by GitHub's machine, which happened to measure the label just then.
**Changed:** the ring is 26 × 26 on a plain label, and the label keeps its height. The a11y check now puts a ring there on purpose, upright and sideways, so it no longer depends on chance.
**Checks:** 596/596 pass, a11y both ways, budget, sound, newcomers, restless, title, lived.
**Not known:** whether a ring this small is noticed on a plain label. No playtest yet.

## 2026-12-25 · 2.24.0 · The rings
**Why:** the player who commissions the game asked for levels that lead on to each other and could go on. Decided together: forty hand-made ones with a story that ends, shown as rings in a trunk and not as numbers, and then the years. This is the first step.
**Question:** each ring asks its own, and the newest is shown: “Who was the horse for?” It changes what an older thing means: what was a list of things done is now something that grows.
**How:** `data/rings.js` says what each ring is, what it gives and what it asks; `systems/rings.js` works out which have come and draws the trunk. The label shows it for four seconds once it can be seen, so not in the middle of a chapter’s end or behind a panel.
**Saved worlds:** `rings` is new: which, and on what day. A world from before has its rings at once and in silence, on the right day where that is known. Nothing else is touched.
**Kept calm:** no numbers, no “level”, and nowhere is it told how many there are. A ring never goes away and there is nothing to do for it but play.
**Found on the way:** a ring earned just before the game was closed was added in silence at the next start, and never seen to grow. The restless player found it. The first release run was stopped by the a11y check: with large text the two buttons by the trunk stood on two rows, and their tap areas overlapped.
**The check that stood still:** two release runs stopped for ever in the a11y check as it opened the rings. The game was never stuck. The check waited for the glow on the goal label to end; the glow and the endless soft pulse for whoever has come to a stop are one and the same animation, and when the pulse took over there was no end to wait for. It now looks again each second, and says what the page was doing if a view takes more than a minute and a half.
**Not known:** whether anybody notices the ring on the label, or understands what it is without having opened the journal. To ask testers.
**Limits:** twenty-nine rings so far, all for things that are in the game already. The two trades stay where they are until there is an end for them to come after.
**Tests:** 596/596 pass, five of them new; a new view in the a11y checks. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.23.0 · Two good hands
**Why:** the player who commissions the game wanted three things to choose between when Tobben comes across, and to be able to point him in another direction later. Until now he did nothing unless trees were marked.
**Question:** “What is in the pot tonight, and what has he been up to?” It changes what an older thing means: the campfire was a thing one had built, and is now where the day ends together.
**How:** `systems/hands.js` holds the rules and gives Tobben one task at a time; `systems/across.js` lets him walk there, do it and carry it home. Evenings begin at 0.76 of the day. The pot hangs over the campfire, else by Ember’s hearth, else by his own camp.
**Saved worlds:** `across.job` and the day’s counts are new. A world where Tobben had already come over goes on with felling, as before; a new one waits for an answer.
**Kept calm:** the clock for ancient trees runs only while one plays. Nothing waits on return. No job is wrong and changing costs nothing.
**Measured (simulated, not played):** six hours in five valleys. Trees level out at about 520 to 560 and ancient ones at 36 whatever he does; felling gives about ten ancient trees and 82 logs an hour, which is two a day, not five: a day is twelve minutes, and he stops at dusk. Gathering gives ten things a day.
**Found on the way:** his seedlings counted as the player’s own, so ancient trees only became more (87 after six hours); they now belong to the wood. Finds, news and the end of a chapter could take the card away in the middle of a conversation. The lamp at the edge was hidden by tree cards, and lay on the zoom buttons sideways. The newcomer check found the first of these by chance, two times in nine; it now says what was on the screen.
**Not known:** whether anybody notices that he can be asked again, whether ten small things a day is too much, and whether the evening is seen at all by somebody who plays for ten minutes.
**Limits:** the bowl is told, not eaten. Tobben is alone with the pot unless a neighbour is free.
**Tests:** 591/591 pass, nine of them new; three new cards in the a11y checks. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.22.0 · The first night
**Why:** the player who commissions the game felt that it was not connected to its mission: what is the first goal, and what does it lead to? The letter said “make the cabin a place people come home to”, and the first goal said “fell a pine for a bench”; the cabin was number six.
**Question:** “Who is over there?” It is asked by a lamp that answers one’s own. It changes what an older thing means: the light in the window used to come after glass and a door, and is now the first thing one says to anybody.
**How:** the chapters are the big goals. The first is the cabin’s roof, with going there, the pine, the bench and the planks as steps in it; the second is new, a lamp, with company for the bench and a tree of one’s own to do until dusk. `systems/steps.js` says which card is due and how much there is of what is missing; `ui/goalCard.js` draws the ring and the card and folds it into the label. Steps are ticked off on the label and no longer told in a message. The next pine always has resin while the lamp waits for it.
**Saved worlds:** `shown` (which cards have been) and `mend.lamp` are new. A world past the roof counts the lamp as done; one in the middle of a chapter gets no card for it. Visits keep their old order, with the lamp last.
**Kept calm:** one card at a time and only when the hands are free; all but the first fold up by themselves; “Later” costs nothing. Nothing is lost if it gets dark. Goals can still be switched off.
**Found on the way:** the light was said to be on a tree when it was on the cabin. “Abandoned Cabin” is now “Ember’s cabin” from the start, as in the letter.
The first version had forty words too many; the limit stands and the label got a picture instead of the name of the wood. The newcomer check counts only cards that must be closed: the later goal cards fold up by themselves.
The card about what lay under the roof stayed up and hid the lamp at the edge that shows the way; it now goes by itself.
**Not known:** whether anybody new understands it better. Ask after two minutes: what are you trying to do, and why? Whether sleeping by the fire is noticed as a choice.
**Limits:** the lamp across the stream is told, and the view goes there, but no lamp is seen to move.
**Tests:** 582/582 pass, five of them new; the way in, the card and the label are in the title and a11y checks. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.21.0 · Golden trees
**Why:** four wishes from a player: ancient trees should be golden; a tree should be possible to leave to Tobben until it is ancient; a tap on something needed should show the trees that give it; and trees should not be see-through while one fells them.
**Question:** “What will this one be, if I leave it?” It changes what an older thing means: a mark for Tobben used to say “take it”, and can now say “wait for it”.
**How:** ancient and golden trees wear the leaves of `gloryGeometry` in gold. `tree.wait` says what age Tobben waits for; then it becomes an ordinary mark. `systems/sources.js` goes from anything needed back through the recipes to the kinds of tree. The lit trees are tinted in the batches they are drawn in already, and the signs over them are one more thing to draw. The shader that thins out what hides the forester leaves out the tree at work.
**Saved worlds:** a tree may carry `wait`, and Tobben’s load whether there is a rare grain in it. Old worlds load as before.
**Kept calm:** no time limit, and it can be taken back. Tobben still takes three a day at the most and never the last of a kind.
**Found on the way:** opening a plan crashed while this was being made; the newcomer and the a11y check both saw it. Marked trees with a rare grain used to lose it when somebody else felled them; now it comes home.
**Not known:** whether so much gold is too much where many ancient trees stand together. What the lit trees cost on a phone.
**Limits:** one tree at a time can be left to grow old, and only one that is grown. Trees in front of the forester still open up.
**Tests:** 577/577 pass, four of them new, and three new lines in the a11y check. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.20.0 · Many hands
**Why:** in 2.18 the neighbours stopped to look when a house went up. Then one asks oneself why they only look. Houses of one’s own pieces and Ember’s cabin still came all at once. And GitHub’s check failed for a change that only touched the guide: 1071 words before the first cabin, where 1060 is the limit. The number moves a little from run to run, so the margin was too small.
**Question:** “What did Ember write about the things I have seen?” It changes what an older thing means: the notebook one has been keeping has had somebody else in it all along.
**How:** `systems/helping.js` chooses who comes and gives each a place of their own. `Raising` compares with what stood before and moves only what is new. `systems/margins.js` picks a note a day. The texts for how long a tree has left and for a rare find are shorter, a place with a page shows the page alone, and the first time one marks trees the choice of age waits.
**Saved worlds:** nothing new is saved.
**Kept calm:** the house can be used at once. No bonus for company, and nothing is said about those who did not come. Tobben is not held while waiting for the bridge.
**Not known:** whether people notice that the blue notes are somebody else’s. What it costs an old phone to compare a very large house each time a piece is added.
**Limits:** Ember’s ruin and Ember’s mended cabin are two different models, so the first repair, the roof, puts the whole cabin up; the later ones move only what is new.
**Tests:** 573/573 pass, five of them new; the a11y check sees that what stands stays put. The newcomer reads 896 to 1020 words before the cabin now. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.19.0 · Out of your hands
**Why:** felling, building and planting are the three things one does most. The first two had been looked at up close; planting had not. The shoot was there before the forester had bent down, and so small that one could hardly find it in the pictures.
**Question:** “What will stand here when I come back?” One can see the place now, and find it again.
**How:** `forestView.fromHand` holds the shoot back for half a second, the sound comes with it, and `world/soil.js` lays turned soil: sixteen places at most in one draw call, gone after a minute and a half. A sprout is drawn half as large again.
**Saved worlds:** nothing new is saved. The sprouts in old worlds are larger too.
**Kept calm:** one can plant on without waiting; nothing holds the hands. With reduced motion the shoot is just there.
**Not known:** whether half a second feels slow to somebody who plants many in a row.
**Tests:** 568/568 pass; the a11y check has a new line about the soil. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.18.0 · Evening on the water
**Why:** a settled valley was photographed through a whole day and night, since that is where one who comes back spends the time. The land turned gold at sunset while the lake stayed the dark blue of any other hour. And with the buildings now going up before one’s eyes, it showed that the neighbours walked past without a look.
**Question:** “What will they say about the next one?” What one builds is seen by somebody. And the lake is worth being by at a certain hour.
**How:** the water shader takes the colour low down in the sky (`uEve`), strongest at sunset and a little weaker at sunrise, less with cloud. `lookOn` in `systems/raising.js` chooses who stops; `folk` and `visitors` turn them towards the house instead of the forester.
**Also mended:** a message with a long line reached outside a narrow screen. The budget check now measures buildings as they stand, not while they are being put together.
**Caught before release:** the newcomer check got stuck. Tobben, who waits for a bridge, stopped to look on while it was built, and a talk in that moment froze the pause for good: they never crossed. The one who waits is not held now, and a talk ends a pause.
**Saved worlds:** nothing new is saved.
**Kept calm:** nobody has to look on, nothing is given for it, and nobody is taken from the fire or from a talk.
**Not known:** what a building costs to draw while it goes up: the budget check does not measure those seconds. Whether the colours look as warm on a real phone as in these pictures.
**Tests:** 568/568 pass, two of them new. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.17.0 · Raised by hand
**Why:** the building was filmed as the felling had been. What one has saved up for longest was over in 0.7 seconds: a finished model stretched upwards in a cloud of dust, seen from far away and half behind a sign. And GitHub’s check of 2.15.0 failed: its newcomer read 486 words in the first minute, where 450 is the limit. Here it was 438 to 443, which was too close.
**Question:** “What does it look like inside, before the roof is on?” For a moment one sees the frame of what one is making, and the next building is something to look forward to for its own sake.
**How:** models already knew their parts before they were joined; now `flatten` notes how many corners each has, and `world/raising.js` moves them in a copy that is thrown away when the building stands. `systems/raising.js` decides the order and the time. `App.handsOn` lends the view, `audio.knock` the sound, and news waits on `app.raising`.
**The first minute:** Build shows only what can be built until the first thing stands. The newcomer reads 289 to 380 words in the first minute now.
**Saved worlds:** nothing new is saved. A building counts from the moment it is placed, as before.
**Kept calm:** one can walk away in the middle; it finishes by itself. With reduced motion it is just there.
**Not known:** what it costs an old phone to move the corners of a big building for four seconds. How the knocks sound to somebody: they have not been heard by anybody.
**Limits:** Ember’s cabin and the houses one builds from one’s own pieces still come as before.
**Tests:** 566/566 pass, one of them new; the a11y check raises a cabin and sees that it is itself again. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.16.0 · A notebook, not a checklist
**Why:** every panel was photographed on an iPad and sideways. The layout held, but the Journal broke the lasting rule: rows of “???”, “Undiscovered · Common”, “1 of 11”, and every level’s reward laid out at once. After a minute there one knew what the whole game would be like.
**Question:** “Who asks the same question every night?” Each page has at most one clue, a sign that somebody has seen. The Journal changes from a list to fill in to a place one goes to when one wonders.
**How:** `data/clues.js` has a clue for every animal, tree and fish; `systems/clues.js` picks one that fits the hour, the weather and the valley, and keeps it until something changes. The pages draw what has been met, with the season it was. A test forbids “???” and counts of what is left.
**Saved worlds:** nothing new is saved; when something was met has always been in the journal.
**Taken away:** silhouettes and hints for everything at once. Somebody who likes to collect may miss seeing how much is left.
**Not known:** whether a clue is enough to go looking for. That is a question for testers.
**Limits:** seasons that are not now say nothing until something from them has been met.
**Tests:** 565/565 pass, four of them new. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.15.0 · Water and ice
**Why:** the other acts were filmed as the felling had been, and every weather was photographed by the lake. The lake was the weakest picture there was: the same flat grey in all seasons, rain that could not be seen on it, and open water in midwinter.
**Question:** “Why does it sound deeper here?” The ice answers when it is touched, and the water one has walked past for two years is suddenly something with a depth. The rule (the more water, the deeper) is never told.
**How:** the water knows how far it is to land (`aShore`, worked out once), and colour, waves and ice follow that instead of the bottom, which falls too steeply. Rings, ice and the light that runs along it are drawn in the same shader: no new draw calls. `systems/ice.js` says where there is ice and which note. Snow lifts the light from below (`hemi.groundColor`), which was why birches looked like ash. `App.handsOn` says what one is close to, and `updateLean` does the rest.
**Saved worlds:** `journal['ice:sings']` remembers that it has been told once. Nothing else is saved.
**Kept calm:** nothing is counted and nothing is won by touching the ice. It never closes the lake: boats and fishing go on. The first meeting with an animal used to put a sign across the view, now it is one line.
**Not known:** what the lake costs a real phone: there is more to work out for each point of water. How the ice sounds on a phone: it has been checked as numbers, not heard by anybody.
**Limits:** the ice does not carry anybody, and no one has asked why not.
**Tests:** 561/561 pass, one of them new; the a11y check leans in over the work and back. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.14.0 · What grows by the house
**Why:** Three hours to make the game better. Coming back to an older world in the thick of the woods one could not find oneself, and winter was only a paler green for its first day. The garden, the green and the waterside were next in the backlog.
**Question:** “Who sowed these, in such a straight line?” and, by the water, “Why did nobody go back?” They change what a kitchen bed and a dock mean: from things one owns to places where somebody else has been too. None of it is answered.
**How:** two more entries in `data/yards.js`, with `by`, `seen`, `wide` and `soon` as data instead of `if (kind === 'home')`; `favourite` and `lanesOf` in `systems/yards.js`; 21 small models. `world.seen` opens the woods with the same grain as when something is placed, and only while something is in the way.
**The act itself:** felling was filmed frame by frame on a phone screen. What one does most was seen from furthest away: a forester of some twenty points, behind other trees. Now `updateLean` brings the view closer while one works, and the woods open round the forester and the tree. A tree that is too hard said so twice, in a banner and on a tall card; now once, on a slim one. The newcomer counted folded text as read; it no longer does, and the limits went down (words 1060, wide 1200, first minute 450).
**Saved worlds:** `state.yards` may hold `garden` and `shore`. An older world gets them from what it has already picked and caught.
**Kept calm:** the questions still come one at a time, and never while something else is going on. Nothing is asked of who has no garden.
**Result:** an older world with a cabin, a bed and a dock gets four places with names of their own and two paths, and there is still grass between them.
**Not known:** what the open woods cost a real phone: leaving out pixels is dearer there than here. Whether anybody notices that the garden remembers. Whether the view leaning in is pleasant or tiresome after the hundredth tree: with reduced motion it stays where it is.
**Limits:** the paths are worked out when something is built or done, not when a tree grows.
**Tests:** 560/560 pass, three of them new; the a11y check walks into the thick of the woods and out again. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.13.0 · Ember’s cabin
**Why:** An idea from the player: let the abandoned cabin be restored. It was a place one visited once, for an axe head.
**Question:** “Who was the second cup for?” It is half answered at the hearth (“For company”), and becomes another: who wove the ribbon? It changes what the ruin means: from a place where one finds a tool to a home one takes over. It also changes the light across the stream: somebody there has seen yours.
**How:** `data/ember.js` (texts, ways, costs), `systems/ember.js` (pure rules), `emberCabin` in `world/buildingModels.js` (a ruin and 2 × 2 × 2 looks), a card with two ways, and a few strokes of the hammer. New goal `g_roof`; finding the ruin now ends the first chapter. The cabin can be the heart of the homestead (`EMBER` in `systems/yards.js`).
**Saved worlds:** two optional fields, `mend` and `lay`. A world without `lay` keeps its old map; new ones have the ruin about eleven steps from the start instead of about twenty.
**Kept calm:** one thing at a time, no list and no count. Walking away in the middle of it costs nothing. The closing scene of the chapter waits until one has put the card away.
**Result:** the fullest picture draws 368k of 380k triangles, less than before: birch trunks were full of lids nobody could see. The newcomer that follows only the light raises the roof after the first planted tree and before the axe, in both worlds.
**Not known:** whether a person understands without help that the planks are for the roof, and whether the choice is felt as one. How long it takes for people.
**Limits:** one cannot go inside. The cabin cannot be moved.
**Tests:** 556/556 pass, six of them new; the a11y check looks at the card both ways round. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.12.0 · Know your trees
**Why:** From the player: it is hard to tell the trees apart. Seen without colour, pine and oak were both a ball on a stick.
**Question:** “Which of them is an oak?” It is answered by the wood itself. It changes what the forest is: not a green mass any more, but kinds one can look for.
**How:** New `pine`, `birch` and `oak` in `world/treeModels.js`. `someOf` in `systems/guide.js` (pure) picks up to seven of the kind, `ForestView.stir` gives each a coat of light for 2.6 seconds, and `pointAtKind` in `main.js` asks for it when the kind that is wanted changes.
**Kept calm:** once for each change, never while one is chopping, reading or choosing. With less motion they light up without swaying.
**Result:** drawn as shadows, the most alike pair went from 56 % (pine and birch) to 48 % (birch and cedar); pine and oak from 38 % to 17 %. No more triangles in the fullest picture (376k of 380k).
**Not known:** whether a new player learns the names this way, and whether the light is noticed. Ask testers to point at an oak.
**Limits:** nothing lights up if none of the kind stands within thirteen steps; then the light at the edge shows the way, as before.
**Tests:** 550/550 pass, one of them new; the a11y check compares the outlines. **Playtests:** none. **GQI:** unchanged.

## 2026-12-25 · 2.11.2 · Whose tree was that?
**Why:** On GitHub one of three simulated newcomers pressed Fell for fifteen minutes and nothing happened.
**Question:** none new; one that should not be asked is gone (“Why does nothing happen?”).
**How:** The card of a tree was closed only when the player felled it. `updateContext` in `ui/ui.js` now looks every time whether the tree still stands as it did when the card was opened.
**Result:** reproduced before (the card stayed in all cases), gone after. It is the likely cause on GitHub, not a proven one: six runs of the same world here did not get stuck.
**Tests:** 549/549 pass; one more in the a11y check. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.11.1 · All at once
**Why:** From the player: started from the Home Screen, the title came in pieces (sign, then buttons, then the picture), and Aunt Hedvig’s letter came so late that they asked whether it was meant to.
**Question:** “What is this place to me?” The letter asks it, and now it does so while the first tree is still in one’s hands. It changes what that tree means: it was Ember’s.
**How:** `#loading` lies in `index.html` with its own few styles, before the style sheet, so that it is the first thing drawn. A few lines there count the files as they come; `ui/loading.js` does the rest. `TitleScene.ready` makes the picture ready a few pieces at a time, so that the bar can move, and draws it once before the screen is taken away. After 15 seconds one is let in without the picture. The letter: `updatePost` in `main.js`; the cards for new things wait for it instead of the other way round.
**Found on the way:** the letter waited for hands that were free *and* for every card about a new thing, one after another, about five seconds each.
**Result:** a player who never stands still has the letter 5.8 s after the first tree. The start is not faster: the picture is there after about as long as before (warm, on a slowed processor without a graphics card: 5.7–6.0 s).
**Not known:** how long it takes on a real phone, and what iOS itself shows in the moment before the page begins.
**Tests:** 549/549 pass; the title check has three more. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.11.0 · A place of its own
**Why:** One could build everything anywhere, so where something stood said nothing. The player chose “yards that grow” out of three proposals, and then the timber yard and the homestead to begin with.
**Question:** “Whose hat is that?” And later: what will this place be called? It changes what the workbench means, the very first thing one builds.
**How:** `data/yards.js` (what belongs, what is asked) and `systems/yards.js` (pure). A yard has a heart, the bench or the cabin, and all else is worked out from where things stand; `state.yards` keeps only the heart, the work done, the answers and the name. It is optional in the save, so the format stays at v10. What stands there goes through the same layout as the neighbours’ things, last in line, so that nothing has to make room and no way is shut. The ground is drawn with the worn paths.
**Kept calm:** no bar, no number, no list of what is missing, no gain. A step is never lost. The next question needs another day and somebody who has come by.
**Result:** the simulated newcomer has a yard after 1.7–2.0 minutes, long before the cabin (now part of the newcomer check). All 14 saved far-played worlds have a timber yard at once without moving anything. In six of them somebody works there 14–56 % of the day. In the same worlds every sign and every answer finds room, also among eleven houses (at first four signs did not). In 30 new worlds no tree stood before the logs that ask. Words to read for a newcomer upright: 929–1034 (959–1041 before); three descriptions were cut to make room.
**Not known:** whether people notice the ground changing by themselves, and whether they read the three steps as one thing that grows. Only testers can say.
**Limits:** only in the home valley, one yard of each kind; guests do not see them.
**Tests:** 549/549 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.10.2 · And on its side
**Why:** The mistake from 2.10.1 was left in one more place. On a phone on its side the card by a tree is not centred, but kept the animation for something that is.
**Question:** none new.
**How:** its own animation name there; the find card says its own out loud too, instead of redefining a shared one.
**Result:** measured in the browser at 667 × 375 and 390 × 760: cards, the thing card, finds, news and the build bar all begin within 4 px of where they end.
**Tests:** 540/540 pass. `tests/motion.test.js` now also finds a rule that takes the centring away and keeps the animation. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.10.1 · Letters come up where they stand
**Why:** GitHub’s slower machine failed the title check for 2.09.0: the greeting was measured while it was still partly outside the picture. That was not the machine’s fault: every card used the animation of the news banner, which begins half its own width to the left.
**Question:** none new.
**How:** `cardIn` instead of `bannerIn` for `.modal-card`.
**Tests:** 540/540 pass. `tests/motion.test.js` goes through every animation in the stylesheet for the same mistake, and fails on the old one. The title check waits until the card has come to rest. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.10.0 · Ready to show
**Why:** The last step of 2.06 → 2.10: the whole game looked through in pictures, upright, sideways and on an iPad, from the title to a valley in its twenty-second day.
**Question:** “Who is the someone beyond the vale?” One line that asks, instead of eight that count.
**How:** `restTurn` and `hides` in `core/yard.js` (pure); `showToward` steps below the news where the two would meet; the journal gathers what is not found.
**Kept calm:** nobody is told how much is left.
**Result:** hidden behind a tree when the game opens: 34 of 100 new worlds before, 5 after; 8 of 14 grown valleys before, 6 after, since the woods there are thick on all sides. The dotted outline still shows you there.
**Not known:** whether anybody notices that the picture begins from another side. Everything in docs/READY.md that needs a real phone or a real player.
**Tests:** 539/539 pass. New checks: no page says the same thing three times; the newcomer fails when the light is outside the picture and nothing shows the way. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.09.0 · Light on the phone
**Why:** Testers have said that it takes long to load. And the next test should tell where people stop, without anybody having to remember it.
**Question:** none new for the player. For us: “Where do they stop, and what did they want to do next?”
**How:** the library in `vendor/` is the official one without comments and spaces (docs/ARCHITECTURE.md); `restful` in `main.js`; trees take longer steps in `Game.catchUp`; `systems/notes.js`, kept under its own key and not in the saved world.
**Kept calm:** the notes have no names and no dates, and are not sent.
**Result:** to read 4405 → 3024 kB, over the network 1235 → 1008 kB (gzip). Catching up nine hours 0.7 → 0.24 s in node. The first picture 7.6 → 6.9 s and a frame 120 → 111 ms here, drawn by the processor: within what differs from run to run.
**Not known:** all of this on a real iPhone: seconds, frames, heat and battery. Whether anybody notices the calmer picture.
**Tests:** 539/539 pass. The size of the library has a limit, and `npm run title` counts the pictures. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.08.0 · Something of yours is waiting
**Why:** Played as somebody who comes back after 14 hours, at five stages. The greeting said “6 hours” (the time that is counted, not the time that went) and “218 young trees, 184 seedlings”; before the first neighbour nothing said what one was in the middle of; news lay on top of the greeting. And a game that was put away without being closed, which is what one does with a phone, had no night at all.
**Question:** one for each of the 27 steps, such as “Two chairs make a home. Who is the other one for?”
**How:** `systems/homecoming.js` (pure) and `data/threads.js`; `comeBack` in `main.js` when the page is seen again; news waits for every letter and greeting.
**Kept calm:** no gift for coming back, no number, no word about how long it was. Nothing is lost by not coming.
**Result:** a thread at 27 of 27 steps (before: from the first letters on). Catching up nine hours takes 0.8 s here, on a slow processor without a graphics card.
**Not known:** whether anybody comes back because of it. Only a test over two days can tell. How long catching up takes on an old iPhone.
**Tests:** 534/534 pass, and `npm run title` plays the day after and a phone that was put away. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.07.0 · Less to read
**Why:** Played as a new player: about 1300 words and 8 to 10 cards to close before the cabin, 420 to 530 words of it in the first minute. Most of the cards were about bark, seeds and branches.
**Question:** “What is this good for?” An everyday find says one thing about itself and leaves the rest to be looked up or found out.
**How:** `short` in `data/materials.js` and a small line in `ui/materialsView.js`, dropped if it has waited 40 s; `FIRST` in `ui/treeCard.js`; recipes that cannot be made are in a fold. `tools/newcomer.mjs` counts every line the first time it is on the screen.
**Kept calm:** the line lies under the label, never over a button. The newcomer found that mistake in the first try, when it covered “Fell”.
**Found on the way:** the line said on the way in was counted in frames, so a very slow device could miss it. It now comes by the clock too.
**Result:** on an upright phone 1292 → 997 words, first minute 422 → 362; sideways 1206 → 826, 475 → 315; on an iPad 1375 → 1098, 534 → 423. Cards to close 8–10 → 0–3. A game differs a little from the next, up to a hundred words. Limits: 1100 on a phone, 1300 on an iPad, 460 in the first minute and 4 cards.
**Not known:** whether a person reads less, or misses something that the cards said. The count is of words shown, not of words read.
**Tests:** 528/528 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.06.0 · Kinwood
**Why:** Decided by the player: the game is called Kinwood.
**Question:** “Whose kin?” The name points at the family and at Ember before the first letter has come.
**How:** The name of the game is changed on the sign, in the title, the app name, the share picture, Settings and the reports. The place `vale` is still Stillwood Valley and Ember is still a Stillwood: that is the story. Storage keys and the address are untouched, so every saved world is found again.
**Not known:** whether the name is free as a trademark and in the App Store.
**Tests:** 526/526 pass, and `npm run title` checks the name. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.05.2 · Your name stays
**Why:** GitHub’s slower machine failed the title check for 2.05.0 and 2.05.1: a written name was overwritten by the suggestion that was still on its way in. The fast machine here never saw it.
**Question:** as in 2.05.0.
**How:** writing in the field stops the change of name. The check in `npm run title` writes in the middle of the change, so it fails on any machine without the fix.
**Tests:** 526/526 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.05.1 · A clear view on the way in
**Why:** The last pictures of 2.05.0 showed a world where an oak hid the forester at the very moment the game opens.
**Question:** as in 2.05.0; it only has to be seen.
**How:** `clearTurn` in `core/yard.js` (pure) chooses the side the camera begins from; `World.makeWay` thins what is left and lets it close again as the view opens.
**Result:** a tree in front of the forester in 31 of 200 new worlds before, in 7 after, and there it thins out.
**Tests:** 526/526 pass, one of them new. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.05.0 · The way in
**Why:** From the player: the opening should feel like the start of a short animated film, with the cabin at its heart, and lead into the game without a break.
**Question:** “Whose cabin is that, and could mine look like it?” The first visit shows a cabin that is lived in; the game opens in a wood without one. It changes what an older thing means: the title picture is no longer decoration but one’s own valley, ruin first.
**How:** `core/yard.js` (pure) says what stands in the picture and in which light; the summary of a world carries it, so older saves have it at once. `TitleScene.enter` goes up to the forester, `World.arrive` opens close to the same forester and draws back. `systems/lessons.js` (pure) holds the six hints; what has been learnt is kept with the settings on the device. The letter waits for the first felled tree, or for the next visit.
**Kept calm:** about 31 pictures a second while the title waits; what is far off is not mirrored; the pixel ratio follows the load. With less motion there is no camera move. Help is one line, never over a button, and lets taps through.
**Found on the way:** an opaque sticky row in a scrolling card made Chromium leave a hole in the picture above it (the find card, sideways). `World.warm` failed for every world with buildings. A field called `then` made an object look like a promise.
**Measured** (software drawing, so only for comparison): menu 235 → 255 ms, first picture 4.3 → 4.7 s, one picture 86 → 87 ms, draw calls 96 → 154, triangles 161k → 211k, download 2410 → 2478 kB. From tap to world 0.9 → 3.2 s, on purpose, and then about 6 s until the buttons come; a tap ends both.
**Not known:** the frame rate and battery on a real phone, whether anybody taps through the way in, and whether a letter after the first tree is read more or less. Asked of testers.
**Tests:** 525/525 pass, six of them new, and eleven new steps in `npm run title`. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.04.0 · A chapter begins and ends
**Why:** From the player: Sölve and Maren should ask in person when their chapter opens (114), and a chapter should end with a quiet moment that shows what has changed (118).
**Question:** “What would one make of a whole tree?” and “Where does the boat go?” were lines in a list. Now somebody has rowed over to ask. It changes what an older thing means: those who bring notes to the board turn out to have questions of their own.
**How:** `systems/callers.js` (pure) says who comes, how often and what is answered; the visit is the one Aunt Hedvig makes (`Visitors.callOn`). `state.callers` is optional in the save. `endAt` in `systems/standing.js` says what to look at, `App.showEnd` waits for free hands, shows it and then lets the next chapter be told about.
**Kept calm:** three visits at most, by day, never twice the same question. Whoever has already set out is cheered on instead. The end comes once for each chapter, a tap ends it, and it is skipped when the hands have been busy for 25 seconds.
**Result:** played in two valleys, upright and sideways: the cabin, its smoke, the line, Sölve by the porch, the answer and the glide to the grove.
**Not known:** whether anybody remembers who asked them, and what changed. Both are asked of testers.
**Tests:** 519/519 pass, eight of them new. **Playtests:** none. **GQI:** unchanged.

## 2026-12-24 · 2.03.0 · Clear from the start
**Why:** From the player: make the goals clearer. A step did not say what it was for, the reason was only there after a tap, and nothing said what the whole of it was about.
**Question:** “What would it take for somebody to want to come home here?” It belongs to the first letter and is answered a line at a time. It changes what an older thing means: a finished chapter is something to tell, not a tick.
**How:** New titles in `data/goals.js`. `wrote` in `data/chapters.js` and `letterHome` in `systems/chapters.js`, worked out from the goals, so nothing new is saved and older worlds have their lines at once. `systems/standing.js` (pure) says where to look and what could stand where; `World.glide` and `BuildingView.showOutline` show it.
**Kept calm:** once for each chapter, only when the hands are free, ended by a tap. The outline is one pale shape, and shines faintly through a tree in front of it.
**Not known:** whether anybody can tell what the game is about after ten minutes, and whether the outline is taken for something that is already there. Both are asked of testers.
**Tests:** 511/511 pass, three of them new. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 2.02.3 · Room for the words
**Why:** The tree card still failed on GitHub after 2.02.1. The words were not the cause: each system has a serif of its own, and with a wide one more than half of the trees got a taller card. An iPhone has its own too.
**Question:** none new.
**How:** The slim card has no picture. The check measures with a wide typeface as well.
**Result:** at most 55 px, and 68 px with the largest text, for all 736 trees and with both kinds of typeface.
**Lesson:** GitHub had been red since 2.01.0. Look at its answer before the next version, not after.
**Tests:** 508/508 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 2.02.2 · Tuva and Birk
**Why:** From the player: Nordic names instead of “Female” and “Male”.
**Question:** “Who is coming home?” is now answered with somebody, not with a box in a form.
**How:** `FORESTERS` in `data/look.js`. Whoever writes no name gets the one they see, so the letter from Hedvig always has somebody to greet. A name of one's own is never changed. The ids (`woman`, `man`) are kept, so saves and codes are read as before.
**Tests:** 508/508 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 2.02.1 · A slim card for every tree
**Why:** GitHub's run of the checks failed on the tree card for 2.01.0 (86 px instead of at most 76), though it passed here. Testers have said that this card was too large.
**Question:** none new. The card is to say “what is special about this one?” at a glance.
**How:** What is special takes the place of the age. An ancient tree is called so once. The check measured whichever pine stood first; it now measures the largest card of all pines and birches.
**Result:** all 736 trees in a valley: at most 55 px, and 68 px with the largest text.
**Tests:** 508/508 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 2.02.0 · What am I working towards?
**Why:** From the player: we need guidance so that players know what to focus on next. The label said *what* (“Square some beams”) but not *why*, gave no choice, and showed no way travelled. Testers had also found it too dominant, so it was not to grow.
**Question:** “What am I doing this for, and where do I want to go from here?” It changes what an older thing means: a beam is not the tenth goal but a piece of the way to somebody. It belongs to every step, and the choice to *what do I want this place to become*.
**How:** `data/chapters.js` (the reason, who opens it, short names for the steps) and `systems/chapters.js` (which one is in, how far, the choice). `state.focus` keeps the choice. `game.aim()` can now be a crossroads. The notice board has moved before the bow saw, since it belongs with the neighbours.
**Kept calm:** the label is as small as before, apart from “3/7”. Nothing asks one to choose.
**Found on the way:** choices in the Journal would have done nothing (a test for dead buttons found it), and a tree before the landing was taken for a bridge that misses. Tapping Tobben meanwhile also kept them from looking for a way. Now the light is on the tree, and after a while they squeeze between the trunks: tried with 360 bridges in 90 valleys, and they always come.
**Result:** the simulated newcomer takes all 27 steps by either way, in about 16 to 20 minutes. It never hesitates, so a person will need far longer.
**Not known:** whether a person can say what they are working towards. That is asked of testers after ten minutes.
**Tests:** 508/508 pass, six of them new or rewritten. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 2.01.0 · Smoke across the water
**Why:** From the player: somebody should be on the far side, so that one understands that the bridge leads to a friend who can help with the logging. Until now the bridge led to “something pale”, and Tobben arrived by boat.
**Question:** “Who else is out there, and what could we do together?” It changes what an older thing means: the bridge is no longer a way to a place but to a person, and a mark on a tree is no longer a note to oneself. It belongs to *who lives here*, long before the first house for a neighbour.
**How:** `systems/across.js` chooses a camp by the best landing nearest the start, on ground that trees do not hide, and keeps it in `state.across`. The same actor waves, calls, crosses, fells, carries and sits by the kiln. `world/acrossModels.js` has the camp, `data/across.js` what is said.
**Found on the way:** a bridge can be built that never reaches the other side, and the new step would then have had no end. Tobben says so, and the guide leads to one that does. Notes before the bridge now come from people who can get here, or the first visit would have been lost.
**What the simulated newcomer caught:** nothing was lit inside the marking view, so somebody who only follows the light stopped there; and tapping Tobben on the way held them on the bridge for ever. With that mended it found two more: tapping the kiln raised an error, and an open Craft panel did not count logs that Tobben brought. A slow valley showed a fifth: for a moment after the bridge was built the light led to a second one. All are mended, and the newcomer now goes through marking too.
**Kept calm:** at most three trees a day, only marked ones, two of each kind always left, nothing said if there are none.
**Result:** in forty valleys the camp is there, one can call to it from the bank, and only a bridge leads to it. Three trees are felled and carried home within a day in the three valleys tried.
**Not known:** whether a person understands from the smoke that somebody is there. Ask testers: “Why did you build the bridge?”
**Tests:** 502/502 pass, eleven of them new. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 2.00.0 · The place shows the trade
**Why:** In 1.99 coins had nowhere to go and the last step gave only its name. The development iteration asks that the property reflects what one has chosen, and that there is something left after the first hours.
**Question:** “What have I put into the world?” It changes what an older thing means: a building one has is no longer finished, and a piece on the shelf may belong with four others. It belongs to *what do I want this place to become*.
**How:** `data/great.js` and `systems/great.js` (building out, great orders, exhibitions, seasonal works, clothes). `b.up` on a building is drawn by `world/tradeModels.js` and read by the rules of both trades. A new tab, Works, in the Trade panel.
**What the simulation changed:** the first version ended after about five hours with 600 000 coins and nothing to do at a hundred. Seasonal works were added because of that, and written down honestly in `docs/THE_TWO_TRADES_EVALUATED.md`: after some twenty hours the trade is a rhythm, not a story.
**Kept calm:** a seasonal work never leaves. The next one comes only when the last is done and the season has turned, so nobody can fall behind.
**Tests:** 491/491 pass, nine of them new, among them that every work can be done with woods from home. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 1.99.0 · Two ways to make a living
**Why:** From the player's development iteration: two careers from the same forest that differ in what one does, not in percentages.
**Question:** “Who do I want to be to other people?” It changes what an older thing means: a log is now an answer to somebody's need, or the beginning of something with a voice. It belongs to *what do I want this place to become*, and comes right after *how do I make it work well*.
**How:** `data/wood.js` (five traits and two voices for each wood) carries both. `systems/trade.js`: the letters, the way, the steps, the coins, both at once. `systems/producer.js`: yard, sheds, customers, terms, roads, carts, agreements. `systems/artisan.js`: pieces and their voices, designs, fairs, people who come back. `ui/tradeView.js`, `ui/fairView.js`, `world/fairScene.js`, `world/pieceModels.js`, `world/tradeModels.js`.
**What makes them different:** the producer weighs room, racks, carts and terms, all of which are shown. The artisan has to listen: a visitor says what it is for, never which voices they like, and two tries are all there are.
**Kept calm:** no timer ends anything. A late order is paid in full and only leaves the trust where it was. An agreement that cannot be met is skipped that day. Coins buy nothing that was free before (a test holds this).
**Balance (simulated, a player who never hesitates and has all the wood they need nearby):** the timber steps come after about 3, 8, 22, 50 and 160 minutes, the maker's after 3, 6, 9, 36 and 107. The first draft had the whole timber way done in 33 minutes. A person will need several times as long; how many is not known.
**Known weaknesses:** coins pile up at the end of the timber way with nothing to spend them on, the last step of each gives only its name, and buildings do not yet change as the trade grows. That is 2.00.
**Tests:** 482/482 pass, ten of them new. The new screens are in the check for contrast and size. **Playtests:** none. **GQI:** unchanged.

## 2026-12-23 · 1.98.0 · The building book
**Why:** A tester had what a sawmill takes and could not find out how to build one. The sawmill was in the Build panel all along, but the panel said little: small pictures of materials without names, one grey button that named one missing thing, no way to keep the building in mind, and no word when it could be raised. Buildings that waited for something were only a number (“4 more designs are still out there”).
**Question:** “Which one do I want next, and what will it give me?” It belongs to *how do I do this* and *how do I make it work well*. It changes what an older thing means: a log is now a third of a sawmill.
**Against an earlier rule:** the design document says not to list what is to come. That still holds for what happens (people, the family's story, what the water does). It was wrong for buildings, which are what one works towards. The rule is now written so.
**How:** `systems/buildbook.js` (pure): how one comes to know a building, where each material comes from, what a building opens up, and the one that is tracked (`state.track`). `ui/buildPage.js`: cards, later cards and the page. A tracked building has the shape of a goal (`game.aim()`), so the tag at the top, “Show me” and the light in the forest work for it without anything new. The announcement is made once for each time everything is there.
**What the numbers do not say:** whether the tester would have found it now. Ask: “Build a sawmill”, say nothing else, and watch where the thumb goes first.
**Tests:** 473/473 pass; new ones go through every building in a new world. **Playtests:** the tester's remark above, which this answers; the answer itself is not tested on anybody. **GQI:** unchanged.

## 2026-12-23 · 1.97.0 · Who is coming home?
**Why:** From the player's development iteration: begin as a female or a male forester, equally detailed, with no difference in play, and a choice one feels something for.
**Question:** “Who am I here?” It changes what an older thing means: the letter from the family is now read by somebody you have picked. It belongs to *what do I want this place to become*, and comes before the first tree.
**How:** `figure` is one more key in `data/look.js`, last in the list, with three builds in `world/foresterModel.js` (`BUILDS`): shoulders, waist and hem of the coat, limbs, brows, jaw or lashes. The clothes are laid out from the coat's outline, so all of them fit all builds. Standing still, one rests on one leg and runs a hand down the plait; the other stands broad and rubs the chin. `world/choosing.js` shows them on the way in, live. Naming the forest and choosing the forester are now two steps with one thing in each. The one in front at first is picked by chance.
**Also:** the simulated player found a rare grain within the first minute, before it was known what a log is. The first six trees hide none. A tree that would have says that something is beginning to turn in there, which is true.
**The game at 5 minutes, 20 minutes, 1, 5, 20 and 50 hours (simulated; not people):** things never seen before for each half hour after the goals, seed 77: 68, 40, 37, 30, 26, 22, 20, 21 in the first four hours, about 15 until the ninth, then 4–10 all the way to the fiftieth, never more than 14 minutes without one. Pine is known after 4 minutes, two kinds after 8, birch at half an hour to 50 minutes, and four kinds, when marking opens, at 1 to 2½ hours. So the slow way of felling is over where it would have begun to grate. The weak place is the trees after some ten hours: what is new then is nearly all people and buildings (backlog 99). At most seven things are told within a minute and a half: more than is calm, and to be looked at. The numbers were measured on 1.96, before the rare grain was held back.
**What the numbers do not say:** whether the two are liked, and whether anybody misses a third in the first choice (Settings has “Neither”).
**Tests:** 471/471 pass. `npm run title` goes through the choice, back and forth, at five sizes. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-23 · 1.96.0 · Reading a tree
**Why:** From the player's development iteration: a tap on a tree felled it, so a tree was only a tap. Nothing was decided, five new materials came out of the first pine at once, and after some hours each tree was still one tap.
**Question:** “What is in this one, and what would it become if I left it?” It changes what an older thing means: every tree in the valley. It begins at *how do I do this* (what is this tree), goes on to *how do I make it work well* (marking), and the ribbon belongs to *what do I want this place to become*.
**How:** `systems/reading.js`: age, room, grain. The grain was rolled when the tree fell; now it is a number made from where the tree grew, so a close look can tell the truth and age can bring it out. `systems/materials.js`: one new material a tree at most, uses read from the plans and recipes. `ui/treeCard.js` in three sizes, `ui/harvest.js`, `ui/materialsView.js`. `systems/marking.js` and `core/marking.js` for the round. Known after 4 felled and one close look, or 8.
**Against the grain of the request:** testers have said that the tree card was too large and the felling too rough. So the whole card is only for a kind you do not know; then it is one slim line, and in the end none at all. The felling is slower and softer, not louder. Automation is never required: Settings › Felling keeps the slow way for good.
**Seen on the way:** the card about something new stayed on top of panels. It now gives way to whatever one goes on with.
**Result (simulated, seeds 7, 77, 2024):** things never seen before, per half hour after the goals: 81/53/12, 68/40/9, 67/48/12. Measured halfway through this version, before new materials came one at a time: 81/55/14, 68/47/16, 70/48/16. So the first half hour is as rich as it was and the later ones a little thinner. (Corrected after the release: this first said “as many”, from the earlier measurement.) Seed 77 goes 21 minutes without news once, late on: worth a look.
**What the numbers do not say:** whether looking at a tree is a pleasure or a hurdle the fourth time. Watch for it: does the tester look closer without being asked? Do they ever leave one standing?
**Tests:** 470/470 pass. New: `tests/reading.test.js`. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-23 · 1.95.0 · One thing at a time
**Why:** Every new thing of the last days was given a morning of its own, and they had all been given the same one. Around minute 28–31 the simulated player got six or seven messages in three minutes. That is not a rich morning, it is a queue.
**Question:** “What will it be tomorrow?” is only a question if today does not answer everything.
**How:** In `systems/folk.js`: 95 seconds between two things that wait in the morning (it was 40), and at the most three in a day (`A_DAY`). Nothing is lost: each of them keeps until it has been told.
**Result (simulated, seeds 7, 77, 2024):** The most in three minutes after minute 25 went from 7 to 4 in two valleys. In the third it was 5 and still is, late, from things that do not go through this queue. Things never seen before are almost as many: 78/49/19, 78/40/17 and 71/48/14 for each half hour after the goals.
**What the numbers do not say:** Whether it is still too much. A person reads slower than the simulated player, and that question is now the most important one in the new part of the test guide.
**Tests:** 462/462 pass. New in `tests/folk.test.js`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.94.0 · Word gets round
**Why:** A play that is sent away asks a question of whoever sent it: “What did they answer?” There was no way to hear. And eleven new things in a day had only been tried by a restless player in new valleys, where few of them exist.
**Question:** “What did they say, over there?” Step: *what has it become*, for two.
**How:** A button at the end of a play on tour, with a sentence one could have written oneself; nothing is sent unless the player sends it. Tags and a picture (`icons/share.jpg`) for links in messages; the picture is the title screen itself, without the menu. `npm run lived`: the restless player in three valleys that the simulated player has lived in for an hour after the goals. It goes to people, stands and signs, draws on the lathe, the pot and the stage, and asks everybody if it was them. It runs before every release and in CI.
**Result:** More than four hours of play and 5500 presses in old valleys before this release, without an error.
**Honest limits:** Whether a link shows its picture can only be seen once this version is uploaded, and differs between message apps.
**Tests:** 461/461 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.93.0 · Somebody has been here
**Why:** The words that greet somebody who comes back were the driest in the game: how many trees had grown. And the neighbours could be talked to, helped and given things, but there was never a reason to *look* at them.
**Question:** “Who was it?” It is the first question in the game that one can work out. Step: *what has happened*. It changes what an older thing means: a red cap or a basket on somebody's back has been decoration until now.
**How:** `systems/traces.js`: a thing outside the cabin, one of eight; a mark beside it that is true of two; then four things seen, from vague to plain, told by those who are asked in vain. The third settles it. A test compares what is said with how they look, so the two cannot drift apart. Never the same person twice running, and never the cat the first time.
**Changed on the way:** In the first version there was nothing to go on before the first question, so it was only guessing. The mark beside it is there for that.
**Found on the way:** The stage and the piece made by two could only be reached by tapping them. They are in “Around you” now, for those who play with a keyboard or a screen reader.
**After:** Do players look at the neighbours before they ask, or do they ask everybody in turn? Both are allowed, but the first is what I hope for.
**Tests:** 460/460 pass. New: `tests/traces.test.js`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.92.0 · On tour
**Why:** The play is the first thing here that is worth showing to somebody. Until now there was nothing one could send that worked without already having the game.
**Question:** For whoever receives it: “What would a play about me be about?” For whoever sent it: “What did they answer?” Step: *what has it become*, seen by somebody else.
**How:** `writePlay` keeps only which scenes and the few facts in them (about 300 characters); `openPlay` checks every value and knows only lines that are in the game, apart from the names of the forest and the cat, which are shown as text. The link has it after `#`, so no server ever sees it, and it is taken out of the address at once. `curtainUp`, `setScene` and `act` are now shared by the stage in the valley and the one on tour. Where the page is shown inside another one, the text itself is copied instead of a link.
**Found on the way:** The stage used the same field as the title screen does for getting a world ready. It had not collided, but it could have; it has its own name now. In one simulated valley the stage stood across the creek behind the trees; it now takes the nearest place on foot.
**Honest limits:** Links lead to the page they were made on, so testers can only send them once this version is uploaded there. Real phones have not tried it.
**After:** Does anybody send one without being asked to?
**Tests:** 455/455 pass. New in `tests/play.test.js` and `npm run title`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.91.0 · The leading part
**Why:** Two things showed in the simulated long sessions: three toys within five minutes around minute 15, and little that was new after an hour. And everything a player has done lay in the journal, where few look.
**Question:** “What have they put in about me, and who is to say the last line?” Step: *what has it become* – for the whole valley at once. It changes what an older thing means: a felled tree, a cat's name, a colour, an answer given days ago, all come back as somebody else's story.
**How:** `systems/play.js` picks four of eleven scenes that are true right now, those not seen before first. The facts are looked up when it is played, so nothing can be wrong or empty. `ui/stageDraw.js` draws the puppets; what plays the forester is the shape from the lathe. The scene answers when the puppet gets there; there is no way to do it wrong. In the first pictures the puppet hid what it had walked up to, and the stage had its back to us; both are changed. The dye pot now waits for the third neighbour.
**After:** Do testers laugh? Do they show it to somebody? This is the first thing in the game that I would guess is worth showing to somebody else.
**Tests:** 452/452 pass. New: `tests/play.test.js`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.90.0 · Colour
**Why:** After an hour every valley had the same shades: those of its timber. Nothing one did could be *seen* from the far end of the lake. Colour is the largest change a player can make with one finger, and the pot is nice in itself.
**Question:** “What will the others make of it?” and, at the pot, “what happens if I put in this as well?” Step: *how → what has it become*. It changes what an older thing means: bark, acorns and blueberries, picked up for something else, all turn out to be colours.
**How:** `systems/paint.js` mixes in OKLab (`data/paint.js`: 18 dyes). A painted thing asks its model for the timber `~#rrggbb`, so painting costs no extra draw calls. Each morning one neighbour answers, 45 % of the way from yours to theirs. Paint on the wall looked darker than in the pot in the first pictures, so it is laid on a little lighter. Five models that do not use their own timber were on the list; found by comparing models with and without paint, and taken off. Simulated long sessions showed two or three morning surprises in the same second: they now wait for one another. In one simulated world the lathe never came, because the third thing by the wheel stood one square out of reach; two are enough now.
**After:** Which colour do testers begin with? Do they notice the neighbours before they are told? Do they go back for a second pot?
**Tests:** 448/448 pass. New: `tests/paint.test.js`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.89.0 · Something between two
**Why:** What is missing most in the second and third hour is a reason to wonder about *tomorrow*. A thing that is being made by two, one part a day, has that built in.
**Question:** “What will be on top of it in the morning, and what is it going to be?” Step: *what shall it become → what has it become*. It changes what an older thing means: the brook carried tunes, and now carries things; the lathe made something finished, and now half of something.
**How:** `systems/pair.js` (state.pairs). Her part begins as wide as yours ended and then does what yours did not. The first version answered three times with nearly the same maple part, which showed when I printed the data; now an idea and a wood are used once per thing, with a test. Ends in one of three ways, by the width at the top. Nothing is lost by leaving it for weeks.
**After:** Do testers go to the spring first thing in the morning? Do they say “we” about it?
**Tests:** 441/441 pass. New: `tests/pair.test.js`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.88.0 · The lathe
**Why:** Almost everything one makes here is chosen from a list. After an hour that shows. This is the first thing whose form is the player's own, and it is nice for the finger from the first second.
**Question:** “What will Tobben think this is?” Step: *how → what has it become*. It changes what an older thing means: a log, the first thing one ever picked up, turns out to have had something in it.
**How:** I had first meant to let the player lend a hand at the workbench, because the simulated player waits 36–46 % of the time. A look at the recipes showed that most take 2–5 seconds; the waiting is the bot's own idling and not the player's. So that idea was dropped. A shape is sixteen thicknesses (`systems/lathe.js`), drawn on a canvas while it spins (`ui/latheDraw.js`) and as a turned solid in the valley (`world/latheModels.js`). Five kinds of shape and five neighbours make 25 answers. The two newest with each neighbour stand out, and four by the cabin.
**After:** Let testers find it by themselves. How long do they stay at it, and do they make a second one?
**Tests:** 435/435 pass. New: `tests/lathe.test.js`. **Playtests:** simulated only, and a bot cannot tell whether it is nice to cut. **GQI:** unchanged.

## 2026-12-23 · 1.87.0 · What is it for?
**Why:** The wheel lets one build something odd, but an odd thing nobody mentions is soon forgotten. Being asked about it, and taken seriously, is what makes it yours.
**Question:** “What will they have done with it by tomorrow?” Step: *what has it become*. It changes what an older thing means: the machine was a heap of parts, and is now a school for owls.
**How:** `data/purposes.js` holds twelve purposes with what they need; the guesses are drawn from what is turning at the moment. It uses the same way of asking as the evening and the wood by the houses (`systems/moments.js`), and waits at most 45 seconds the first time, so that the question comes while one still looks at the machine. The sign and the rest stand near the wheel, also where it is crowded, as long as one can walk round them.
**After:** Ask testers what they answered, and whether they went to look the next day.
**Tests:** 431/431 pass. New: `tests/purposes.test.js`. CI had found a crash that the checks before a release did not cover (fishing from the spot one stands on, since 1.81.0); it is mended, and a release now runs everything CI runs. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.86.0 · The little wheel
**Why:** After an hour the valley is full of things that have been built and are finished. A new thing to build would be finished as well. A wheel makes the old ones worth another look.
**Question:** “What happens if I put *that* beside it?” Step: *what has it become*. It changes what an older thing means: everything built so far is now something that might move.
**How:** Nothing about the machine is saved; it is worked out from where things stand and how the water runs (`systems/turning.js`). Wheels and cogs are one draw call each (`world/turningView.js`). At most five things move at once, near the player, and none during the feast. A first sighting is told one at a time, with a few seconds between.
The machines did not fit the drawing budget, so other things had to give: all flames are now one mesh for each kind (`world/flameView.js`), the shadows of buildings fall from one mesh for each patch, and what is outside the picture is skipped. A big town went from 234 draw calls to about 198 and the feast from 254 to about 220, wheels included.
**After:** Watch what testers put beside the wheel first, and whether they rebuild anything to reach it. Listen for whether the sounds annoy anybody.
**Tests:** 427/427 pass. New: `tests/turning.test.js`; the restless player now digs, hangs chimes and builds wheels, which found a crash in planting between two houses. The big town in the budget has three machines of ordinary size. Simulated players see the first thing turn after 15–16 minutes. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.85.0 · A tune in the post
**Why:** The best reason to come back is another person, and all they could leave so far was one of ten lines on a stone. A tune is small, one's own, and cannot be unkind.
**Question:** “What have they hung over theirs?” Afterwards: “What will Sölve make of a tune from another valley?” Step: *what has it become*. It changes what an older thing means: the greeting is now a gift too.
**How:** The invitation has the spring, the links and the chimes (`systems/visits.js`), and every link is checked on the way in: it has to hang together from the spring, on dry land, once. The code of a greeting has the guest's tune last, so older versions simply do not see it. At most eight tunes are kept, one from each valley.
**After:** Try it between two people. Ask the one who was visited: “Did you hang it?”
**Tests:** 422/422 pass. New in `tests/hums.test.js`: there and back, and made-up codes. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.84.0 · Somebody is humming
**Why:** The tune over the brook was answered by one stranger, once a day. Those who live next door said nothing. What one makes should be met again in places where one was not looking for it.
**Question:** “Is that mine? Who has changed it?” And for whoever hangs the changed one: “What will they do with that?” Step: *what has it become*. It changes what an older thing means: neighbours at work are now worth walking past slowly.
**How:** Each of the five has one way of getting a tune wrong (`data/hums.js`): slow, everything twice, without its end, higher, or beginning again. They get it by the brook, or of a morning from each other, and then it has been changed twice. One at a time, within eight tiles, half a minute to a minute apart, and never at the feast. All versions can be hung; your own is kept.
**After:** Measured with simulated players: first humming about a minute after the chimes, then 3–5 versions over the first hour. Ask: “Did you hear anybody? Whose was it?” If nobody notices that it is their tune, the changes are too large.
**Tests:** 420/420 pass. New: `tests/hums.test.js`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.83.0 · What gathers by water
**Why:** The brook could be led again as often as one liked, but nothing answered if one did. Now the shape itself has an answer, and an odd shape a different one.
**Question:** “Why did that one come here, and not over there?” Each line holds the reason; nobody says that there is a rule. Step: *what has it become*, and for whoever sees through it, *how does it work*.
**How:** Seven guests (`data/gathers.js`), each with something it likes: water that stops, goes round, parts, falls, is quiet, has flowers, or is ice. Worked out from the links that lay there when the day began (`systems/gathers.js`), so a new shape is answered the morning after. At most two at a time, those not yet met first. Nothing is saved but who has been met. The brook is now drawn straight after the ground, a little nearer, without depth: that is why the grass cannot cut through it.
**After:** Ask: “Did you change the brook? What for?” If nobody leads it again, the animals have to come sooner.
**Tests:** 416/416 pass. New: `tests/gathers.test.js`. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.82.0 · Somebody downstream
**Why:** A toy is fun once more if somebody else picks it up. There should be a reason to look out in the morning that is about what *you* made yesterday, not about what is ready to collect.
**Question:** “How can it come up out of the ground?” It is planted in the first letter and asked aloud in the seventh, by the other one. The answer means that the spring which opened the day after the cabin was somebody’s doing. Step: *what has it become*.
**How:** The tune is what the boat really passed under: steps, tiles, notes. Eight ways to change one (`systems/downstream.js`), each always gives something different from what was sent. Eight letters in order, then eight that go round with two days between. Kept in `state.brook`; old saves are untouched.
**After:** Ask testers what they thought when the boat came up. Watch for whether they hang the other tune, and whether they send a second boat without being told.
**Tests:** 413/413 pass. New: `tests/downstream.test.js` (the whole correspondence in three ways, every change on seven tunes, odd saves), three new views in `a11y`, both ways round. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.81.0 · Which way should it go
**Why:** Everything one could do after the first evening was still fell, make, build. What was missing was a thing to play *with*, one that has no right answer and sounds different for everybody. Also, valleys 23 and 12345 stopped being playable at all for some, because the guide fell silent.
**Question:** “Which way should it go?”, and a moment later “What would it sound like if I moved that one?” The spring is told as a thing that wonders, not as a task. It changes what the lake, the cabin and the garden mean: they are now places a brook can go past. Step: *what shall it become*.
**How:** The brook is a graph of links from the spring (`systems/brook.js`), drawn tile by tile along the way one's finger goes, uphill never more than a little. Boats move at the pace of the music, so chimes fall on its beat. All chimes are in one pentatonic scale, so nothing can sound wrong. The bed, stones and frames are one mesh. For the guide: `ground()` counts what can be felled or climbed when there is hardly any room (`hemmedIn`), and the light then goes to the first tree in the way. `setPath` gives null instead of an empty way.
**After:** Look for whether anybody leads the water a second time without being told that they can. If nobody does, the first card says too little.
**Tests:** 409/409 pass. New: `tests/brook.test.js`, hemmed in (`tests/thicket.test.js`), four new views in `a11y`, a brook of 107 tiles through the big village in `budget`. Valleys 12, 23, 31 and 12345 reach every goal. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.80.1 · Over the fence
- **Why:** the check that plays the game from the start got stuck on GitHub’s machine for the second time (1.71 and 1.80), at the notice board. In 1.73 it was taken to be a ring of trees. That was one way for it to happen, but not the only one: this time there was no tree to blame.
- **Question:** none; this is a repair.
- **How:** one could already squeeze between trunks, and climb over one’s own things when shut in oneself. Now one can also climb when it is the goal that is shut in, over furniture too. `Game.roundabout`, `Game.climb`, `walkNear`. Water and walls still stop you.
- **Honestly:** the very situation has not been repeated here; the same seed goes through on this machine. What is tested is a goal with buildings on all sides, one behind a closed ring of them, and one behind buildings and trees. If the check sticks again, the log says where.
- **Tests:** 401/401 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.80.0 · Something glints
- **Why:** a look at the first morning the way a new player sees it. The star was there and could be touched, but by daylight it was a small grey dot in a wood full of small grey dots, and “behind the trees somewhere” was all one had to go by. A wonder that nobody finds is not one.
- **Question:** what is that, over there? A little light rises between the trees. It is a hint and not a mark: nothing at the edge of the screen, nothing on the list of goals.
- **How:** `Particles.glint`, slower with reduced motion, until the find has been touched. The star now lies as near as open ground allows: 7, 7 and 11 steps away in three new valleys (before 7, 9 and 11).
- **Playtest guide:** brought up from 0.5 to 1.79: when testers knew how the rest of the game would be, what they were going to do next, what they were waiting to find out, the first night, the note on the door, and who lives behind the green one.
- **Tests:** 399/399 pass; walked to the star by the game's own path in three new valleys. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.79.0 · Where the star belongs
- **Why:** the last releases each opened something new. This one closes a ring instead: what happened the first night, before one knew anybody, turns out to have been meant for one.
- **Question:** do I give it back? It has lain by the cabin since the second day. It is also the kind of answer that changes what an older thing means, which is what the rule about open questions asks for.
- **How:** `STAR` in `data/door.js`. Asked for once, from the second knock; the star can then be left on the step, and hangs lit on the roof of the boat from the day after. Whoever keeps it gets a postscript when the door opens. Saves where the star was found later get other words.
- **Lighter:** measured on simulated valleys after two and four hours, zoomed out: at most 422k triangles a frame, above our own limit of 380k, which the test scenes had not shown. The shadows were almost half of it, and are now drawn every other frame from further off than one usually plays: at most 335k on average. At the usual distance it is as before, at most 376k. `npm run budget` has a scene for it (`wide`).
- **Eight hours:** simulated for the first time (seeds 7 and 77): something never seen before in every half hour, 58/31/23/19/16/14/12/13/8/11/11/5/5/12/5/9 and 50/22/27/16/19/10/16/9/11/14/14/4/13/6/6/8; longest without 12 and 16 minutes.
- **Not measured:** the simulated player does not pick up the star, so how often real players will have it with them is unknown.
- **Tests:** 399/399 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.78.0 · A note on the door
- **Why:** coming back was a list: so many trees have grown, and a line about what somebody has done. The line was good, but nothing in the valley showed it, and one had no part in it. The last thing one does before leaving ought to be something one is curious about.
- **Question:** what will they make of it? One writes four words and somebody else decides what they mean. And what would the other notes have led to?
- **How:** `data/note.js`, `systems/note.js`. The same limit as before for when anybody has had time (`LONG_AWAY`), and the thing stands there for two days in the game, which only pass while one plays. New answers come before old ones. The gifts are small, and half of the answers have none.
- **What it must not become:** a reason to feel guilty. No word about how long one was gone, no counting of days in a row, no reminder, nothing lost if one never writes a note. A test looks for such words.
- **Found on the way:** the note first pushed “Main menu” out of the picture, which testers have had trouble finding before. And on the day of the feast the thing landed ten steps from the door, since the decorations keep a wide margin.
- **Tests:** 398/398 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.77.0 · The first night
- **Why:** everything that makes the valley more than a place to fell trees came after the goals. Whoever stops after twenty minutes has never seen it. The first evening falls about six minutes in, and that is where the game now shows for the first time that it has something of its own going on.
- **Question:** what was that? And where did it come down? It is not asked of anybody: no goal, no mark, just a line and something shining in the grass. It also says, before one has learnt how to do anything well, that nights here may be worth staying up for.
- **How:** `updateSkies` gives day 0 the falling stars without a sign beforehand; the find is laid out though nobody lives here yet, and does not take the place of a wish. The green door counts the first night as one of its two days.
- **Found on the way:** the star lay half behind a pine and was brown in daylight. It now looks for open ground and is half as large again.
- **After:** the green door 28–40 minutes after the goals (before 53–65), open after 97–109. New things for each half hour over 150 minutes: 58/31/23/19/16, 50/22/27/16/19 and 45/33/20/22/13 (seeds 7, 77, 31337).
- **Tests:** 393/393 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.76.0 · A valley, not a timetable
- **Why:** after four releases with something new in each, the question was whether it had become too much. Written out hour by hour it was worse than that: every day had the same timetable. Half past six, what goes on today; twenty to eight, a story; noon, a tale. Half of what was told came within 45 seconds of the last thing. Nobody recognizes a timetable in words, but one feels it in the third hour: there we go again.
- **Question:** what kind of day will it be? One can only ask that if days can be different. Some have three things in them, some none.
- **How:** `systems/rhythm.js`: five hours of the day dealt out anew every morning to happening, story, tale and question, from the valley’s own seed; one day in eight has no happening, one in three no tale; at least 75 seconds between two things that want something of you. The functions themselves are as before; only when they get to speak has changed.
- **After:** told each day 9.3 → 7.4 and 8.7 → 6.7 (seeds 7 and 77), within 45 seconds of the last 49 → 37 % and 46 → 36 %. New things for each half hour, four hours: 50/35/21/22/16/16/11/14 and 41/27/22/20/18/13/17/14 (1.73: 50/37/29/16/13/13/13/9 and 46/38/24/13/15/14/14/11). A little less in the second half hour, a little more in the last two hours.
- **Tests:** 392/392 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.75.0 · You will know the door
- **Why:** 1.74 left two loose threads on purpose: a stranger out of the fog, and a letter that said “You will know the door”. A thread that is never picked up teaches people not to ask. Besides, what had been missing was something that begins when you do something and is answered tomorrow: reason enough to come back, without anything being lost if you do not.
- **Question:** who lives there? What will I get for a pine cone? And, when the door is open: what do I put back? The last one changes what the first part meant. You were the one who knocked, and now you are the one who is not at home.
- **How:** `data/door.js`, `systems/door.js`, a card of its own, `t_door`. The boat takes a place with open water round it and no trees in front (`Folk.hidden`). It is not a lottery: what you get follows from what you leave, always the same, never a rare version, nothing for sale. Tools and things there are only one of cannot be left.
- **Found on the way:** the boat first lay on top of Maren’s ferry, then behind two trees; and whoever went on leaving things would never have had a caller. Now you take turns.
- **After:** the door comes 53–65 minutes after the goals and opens after about two hours. New things for each half hour with four hours of play (seed 7): 53/37/30/17/18/14/13/12 (1.73: 50/37/29/16/13/13/13/9).
- **Tests:** 389/389 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.74.0 · Not like other days
- **Why:** four hours after the goals there was still something new every day, but it always came in the same shape: one happening, one part of a story, one tale. Recognizing the shape is what testers have described as the moment the pull goes. New things in the same shape do not help; the shape has to break.
- **Question:** the evening before: what did they mean by that? Meanwhile: what can one do today that one cannot tomorrow? Afterwards: what else can this place turn into?
- **How:** `data/skies.js` (eight: fog, wind, fluff, geese, falling stars, northern lights, deep snow, a near moon), `systems/skies.js` (when, a sign the evening before, what people say), `world/skyView.js` (light, fog, flock, curtains of light, falling stars; one or two draw calls while they last, none otherwise). What there is to do uses the days of 1.66 (`sky: true`). Stories and tales rest on such a day. None on a day with a feast. Whoever sleeps through one has missed nothing: it comes back first of all.
- **After:** the number of new things in each half hour is about the same (53/37/25/15/17, 45/37/23/17/15, 47/37/23/14/14): this was never about more. In three simulated valleys the first such day came 4–6 minutes after the goals, and the next ones 30–50 minutes apart.
- **Tests:** 384/384 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.73.0 · The same view
- **Why:** a valley changes so slowly while one is in it that nobody sees it happen. The saved games from minute 20 to hour 4 were a revelation to look at side by side, and only the developer got to see them.
- **Question:** what did it look like when you came? And, the first time one drags the line: what will it look like next year? It gives all earlier work a new meaning without adding one more thing to do. Step four, what has it become.
- **How:** `core/views.js` (when, which ones are kept, never in the rain), `world.view()` draws one frame at the same place, side and hour, before the screen is drawn. Pictures of 640 px in IndexedDB, 14 for each valley: the first one always stays. An ordinary range input under the picture, so it works with keys and a screen reader.
- **Found by CI:** 1.71 stopped at the goal about errands with seed 12345: the notice board had trees on all eight sides. `walkNear` only looked for free tiles, found none, and never got as far as squeezing through. `game.roundabout` now gives the tiles between the trees as well. Not reproduced in three more plays of the same seed; covered by a test that builds the situation by hand.
- **Tests:** 378/378 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.72.0 · To be continued
- **Why:** hours three and four were the thinnest in every measurement, and what there was came in single pieces: an answer, a sight, done. Nothing was left open from one evening to the next, so there was nothing in particular to come back for.
- **Question:** who bakes the pies? Who whistles, and why does it stop there? One is asked by a person, and the answer comes tomorrow at the earliest. Two of the stories lead back to Ember, and so give the old legend another side.
- **How:** `data/arcs.js` (nine stories, five of which need a certain neighbour), `systems/arcs.js` (one part a day at most, two under way at most, the one that has waited longest first), `world/arcModels.js` (seven new things). Part k is written for each answer to part k−1, so what you said always comes back at once. The same card, bubble and suggestion as for the tales.
- **After:** a valley sees seven of the nine: 28 parts, more than five hours at one a day. New things per half hour after the goals: 53/37/28/16/13 (seed 7), 45/31/26/14/16 (77), 47/34/23/13/14 (31337); before 52/37/24/16/10, 44/31/22/15/11 and 43/27/20/14/11. A small rise in number. What is meant to matter, that one wants to know how it goes on, cannot be measured by the simulator.
- **Tests:** 375/375 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.71.0 · Light between the trees
- **Why:** whole games played by the simulator were saved at seven points between minute 20 and hour 4 and opened on a phone screen. The valley filled up (411 trees at the last goal, 520 at the ceiling half an hour later), and the cabin and the neighbours' houses, which are the reward for everything done, could not be seen for leaves. Hour three looked like hour one, only denser.
- **Question:** how much forest do you want to live in? It gives an old thing a new meaning: the trees that were timber, and then something to plant, are now also what stands between you and the others.
- **How:** `data/clearing.js`, `systems/clearing.js`: a question among the others (`folk.ask = 'clear'`), asked when eight trees or more stand in front of houses. `inTheWay` measures from the camera's side. Neighbours walk there and fell; what is left of the day's work is done at nightfall, out of sight. The first version only took trees within three tiles and spared the ancient ones: photographed side by side the three answers looked the same, so it was widened.
- **Also:** frost on leaves in winter (`materials.js`).
- **Tests changed:** the limit for branches left lying in `pacing.test.js` went from 15 to 25. It had held for the three seeds of the test only; over eight seeds the number is 2–24 before this change (mean 14.6) and 3–22 after (mean 15.1).
- **After:** new things per half hour after the goals 52/37/24/16/10 (seed 7), 44/31/22/15/11 (77), 43/27/20/14/11 (31337): about as before. This is a change to how the valley looks, not a new store of things.
- **Tests:** 370/370 pass. **Playtests:** simulated only. **GQI:** unchanged.

## 2026-12-23 · 1.70.0 · Seen in use
- **Why:** an errand ended in a number and a small gift. Then all errands are the same errand.
- **Question:** “What did they do with it?” That turns the note on the board from a list of goods into a question, already with the first one. Step 4, and it changes what an older thing (the notice board, 0.8) means.
- **How:** `data/uses.js` (six places, thirty parts), `systems/uses.js`, `world/useModels.js`; the ferry finds the longest straight water through its place. Older games remember the last thing that each of them got.
- **After:** the strolling player of `tools/pacing.mjs` now does an errand every now and then, as its comment had claimed all along. Things never seen before for each half hour after the goals: 53, 31, 25, 9, 13 (seed 7); 48, 37, 18, 12, 12 (12345); 39, 25, 22, 8, 14 (77); 42, 27, 19, 9, 10 (31337). Longest without any: 6 to 9 minutes. Not quite comparable with 1.69, where nobody did errands: 35, 20, 15, 9, 8 (seed 7).
- **Drawing:** the water no longer lies under dry land, and the open sea is a few large squares: 12,000 triangles fewer in every scene.
- **Tests:** 364/364 pass (5 new in tests/uses.test.js: whatever the six can ask for has a use, and every part can come up).
- **Playtests:** simulated only.
- **GQI:** unchanged.

## 2026-12-23 · 1.69.0 · Something large
- **Why:** the wish to come back has to rest on something that is under way. Until now nearly everything could be finished at one sitting.
- **Question:** “What does it look like tomorrow?”, five days running, and then “What shall we build next?” Step 3 (which one? what colour?) and step 4 (one sees one’s own valley from above).
- **How:** `data/works.js`, `systems/works.js`, `world/workModels.js` (thirty stages), `Folk.stands` for what takes 3 × 3 tiles, `world.perch` for whoever is up in it.
- **After:** things never seen before for each half hour after the goals: 35, 20, 15, 9, 8 in one world and 27, 24, 12, 7, 8 in the other (1.66: 29, 15, 4, 3, 3 and 22, 13, 3, 1, 4). Longest without any: 9 minutes.
- **Found on the way:** CI’s newcomer got stuck with a phone on its side: a card to read lay on top of the suggestion. Cards now end below it.
- **Tests:** 359/359 pass (7 new in tests/works.test.js: all five are built and used in three worlds). The view from the balloon has a drawing budget of its own.
- **Playtests:** simulated only.
- **GQI:** unchanged.

## 2026-12-23 · 1.68.0 · What they say about you
- **Why:** something to come back to that is neither a reward for coming nor a debt for having been away. And the legend of Ember had no counterpart in one’s own life in the valley.
- **Question:** “What will they have made of that by the next time?” Step 4: what has it become? What one did in the first hour returns, larger, in the fifth.
- **How:** `data/tales.js` (fourteen, five versions of each), `systems/tales.js`, `t_storypost`; `data/away.js`, `systems/underway.js`; `catchUp` lets it be morning after three hours.
- **After:** the longest time without anything never seen before is 9 minutes in both worlds measured (12 in 1.67; 25 and 28 in 1.66).
- **Limits:** in the third hour after the goals new things become few again. That is where the next work lies.
- **Tests:** 352/352 pass (9 new in tests/tales.test.js).
- **Playtests:** simulated only.
- **GQI:** unchanged.

## 2026-12-22 · 1.67.0 · No two days alike
- **Why:** measured for the first time what comes *after* the goals (`AFTER=150 node tools/pacing.mjs`): a simulated player who lets people move in and answers them saw 29 new things in the first half hour, 15 in the second, and then three or four, with up to 28 minutes without anything new. And when it came, it was mostly a new grade of the same tree.
- **Question:** “What is it this morning?” Small, and it returns by itself. Step 3–4: the swing and the very small door change what the place is, without anybody having ordered them.
- **How:** `data/days.js` (26, of six kinds: find, trail, collect, steps, one, swap), `systems/days.js`, places through `Folk.seek`, `world/dayModels.js`. Neighbours go and look as well.
- **After:** the longest time without anything new is now 12 minutes (one day) in both worlds measured, down from 25 and 28.
- **Found on the way:** two suggestions could take turns for ever when one asked for something else.
- **Tests:** 343/343 pass (8 new in tests/days.test.js: each is found, done and spoken in two worlds). All were looked at in pictures, and hats, tracks and the table were played by tapping on a phone-sized screen.
- **Playtests:** simulated only.
- **GQI:** unchanged.

## 2026-12-22 · 1.66.0 · What do you think?
- **Why:** more recipes do not help when it is the *doing* that has become familiar. Here one is asked for an opinion instead of for goods.
- **Question:** “What will come of it if I say that?”, and once a year “What kind of evening shall it be?” Step 3. The answers give older things a new meaning: the path you wore gets potatoes with faces, the fire you built becomes the place where everybody dances, the shore becomes somewhere to sit. Whoever does not care leaves the question where it is.
- **How:** `data/moments.js`, `systems/moments.js`, marks placed by `Folk.seek` where one can see them, `t_*` models, `data-ctx="say"` on the card of whoever asks, a speech bubble over them, and “Hear what … has to ask” as the first wish.
- **Found on the way:** CI’s simulated newcomer had been shut in by their own sawmill for half an hour: one now climbs over what stands in the yard. Neighbours changed order when a world was loaded, so that things moved; they now keep the order they came in.
- **Lighter:** everybody but the forester is drawn with 38 % fewer triangles; nobody can see it, and an evening with eight people fits the budget.
- **Tests:** 335/335 pass (24 new in tests/moments.test.js). All sixty answers were also looked at in pictures.
- **Playtests:** simulated only.
- **GQI:** unchanged.

## 2026-12-22 · 1.65.0 · Somebody moves in
- **Why:** the player asked for a game that is still fun after twenty minutes and that one wants to come back to. Until now nothing one did decided what the valley became.
- **Question:** “Who shall live here, and what will it be like then?” and then, every time one passes, “What has happened over there?” Step 3 and 4. It gives rack, saw, campfire and garden beds a new meaning: they are places other people come to. Whoever does not care leaves the letters unopened.
- **How:** `data/settlers.js`, `systems/folk.js` (letters, homes, growth, days), `systems/trodden.js` (paths), `world/folkModels.js` and `folkView.js` (one mesh a home), `renderLetters` in ui.js, goal `g_settler`.
- **Found on the way:** a new board lacked its list of recent notes until the first note; the soak test found it when there were more buildings to choose from.
- **Tests:** 309/309 pass (15 new in tests/folk.test.js). The soak test invites people too, and the simulated newcomer reads letters and builds a house.
- **Playtests:** simulated only.
- **GQI:** unchanged.

## 2026-12-22 · 1.64.0 · Good neighbours
- **Why:** the player asked that the thought about the first twenty minutes be a rule from now on, and that everything already built be gone through from the beginning with it in mind. The rule is in CLAUDE.md, the walk-through in docs/DESIGN.md, “Keep a question open”.
- **Question:** “What happens if I put this next to that?” It gives the bench, rack, woodpile, saw, workshops, campfire, benches, beds, planters and birdhouse a second meaning, and adds one new thing to make: none. Step 2, how do I make it work well. Whoever does not care loses nothing: every building works as before.
- **How:** `data/neighbours.js` (six pairs), `systems/neighbours.js` (worked out from positions, only the day of discovery is saved), effects where they belong (`crafting.js` `needs`, `garden.js`, `visitors.js`, a seed each morning), `moveBuilding`, `systems/grown.js` for own timber, `fetchLog` in main.js, goals `g_near` and `g_yard` and a new order.
- **Found on the way:** the first version of the new order had four steps of making after the workshop; the test for the rule caught it, and `g_yard` came of it.
- **Tests:** 294/294 pass (8 new in tests/neighbours.test.js). `npm run a11y` also checks fetching and moving.
- **Playtests:** simulated only. The simulated player needs about as long as before (17–18 min for every goal): this is not more to do but more to wonder about, and only people can say whether it works.
- **GQI:** unchanged.

## 2026-12-22 · 1.63.0 · At the bench
- **Why:** testers found the tree card too large, the felling animation too aggressive and the goal box too dominant, wanted to build with Enter or a double click, and saw the forester hop once and then stand still while something was being made.
- **How:** `.ctx.mini`; `.goal` hangs under the valley's name (`--tl`, measured); hit-stop removed, camera nudge only on clean strikes at a quarter, tree shake slower and smaller, fall 1.5 → 2.1 s, no jump after every tree; `goWork`/`updateWork` in main.js with the poses `bench`, `stir` and `hands` in character.js. A job is never held up by the forester being elsewhere: standing at the bench is for the look of it. Strike timing is untouched.
- **Found by CI:** 1.62.0 failed there: “Open in another window” had passed before the check looked, as it could for a player. It now stays (`toastStays`).
- **Tests:** 286/286 pass. New in `npm run a11y`: Enter builds, one tap moves and two build, the forester works at the bench, work goes on without them, the size of the tree card and the goal.
- **Playtests:** simulated only; the testers have not seen it yet.
- **GQI:** unchanged.

## 2026-12-22 · 1.62.0 · Looking in

- **Why:** The graphics review, asked for by the player, went on with furnished rooms by day and night, every icon and every picture in the build menu.
- **How:** `World.room` (set where the roof is taken off) uses the same thinning as the placement ghost, but leaves alone what grows lower than a wall. `seenFrom` measures a model as the camera sees it, so that each picture is as large as it can be. Boards in walls and gables lie flush, told apart by shade.
- **Tests:** 286/286 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.61.0 · Roofs and fires

- **Why:** The graphics review, asked for by the player, went on with houses as players build them, worn places, and evenings by the fire.
- **How:** `roofShape` in `systems/modules.js` works out from the neighbours how high a slope begins and which sides are open; only the drawing changes, not saves or plans. The flutter of leaves pushed every face along its own normal, which pulled flat-shaded crowns apart; it now depends on position alone. Glow was so strong that tone mapping turned orange to pale pink. Embers from a torch rose from the middle of its pole.
- **Tests:** 286/286 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.60.0 · Evenings and water

- **Why:** The graphics review, asked for by the player, went on with fences, houses built piece by piece, water and the light over the day.
- **How:** `armsOf` in `buildingView.js` tells a fence which neighbours it meets and how high they stand. `m_roof` closes the gable with boards flush with the wall. The water shader draws one short glint per cell, at its own place and pace, turned to the camera; squares of the water are folded along the most level diagonal, as the ground is. `KEYS` has two more steps for the evening; midnight had two different brightnesses and jumped. The foot of the watermill had counted in the race and covered its water.
- **Tests:** 285/285 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.59.0 · Pictures for the journal

- **Why:** The graphics review went on from the world to what lies over it: every panel, sideways and on a tablet, and placing things among trees.
- **How:** `animalPortrait` in `wildlife.js` uses the animals of the forest, with birds and butterflies made anew for close up; `thumbnail('animal' | 'fish')`. `treeMaterialThin` leaves out pixels of plants rooted in front of the ghost and is worn only while something is being placed, since leaving pixels out costs a phone something in every picture. `npm run a11y` now fails if one part of the HUD covers another; it found the name of the valley under the buttons at 130 % text.
- **Tests:** 285/285 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.58.0 · Everything in its place

- **Why:** The user asked for two hours spent on graphics alone: does everything fit, and is it where it should be? Every building was photographed alone from four sides and on a slope, every landmark, the light over a day, the seasons, the four ready houses and the title screen in six sizes.
- **How:** Found in the pictures, not in the code: snow and autumn left over on day one (`world.js`, `first`), windows hidden inside walls, posts through roofs, a grey pane for a waterfall, white hexagons for mist, saw-toothed shores (each square is now folded along its most level diagonal and the water has one-metre squares near land), black metal (nothing to reflect). `buildingView.foot` puts stone under buildings on slopes. `TitleScene.clear` lifts the picture until the forester's feet are above the first label.
- **Tests:** 285/285 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.57.0 · Easy to hit

- **Why:** measured on a 375 × 667 screen, about forty kinds of button were smaller than 44 × 44 px, some of them 25. Build › Garden was nineteen screens long, and the goals ten.
- **How:** small buttons have an invisible margin that counts as the button. Garden is now twelve screens with everything known, the goals six.
- **Guarded:** `npm run a11y` fails when a button is too small or two claim the same spot. The strings of the kantele are left out: eight of them have to fit side by side.
- **Tests:** 285/285 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.56.0 · Aunt Hedvig comes to see

- **Why:** the last letter said that somebody was coming, and nobody did.
- **How:** `data/hedvig.js` has who she is, when she is due and what she has seen: nine things she can notice, from the pavilion to the cat. She uses the same boat and walk as the neighbours, but is not one of them: no commissions, no friendship to earn.
- **Seen in a picture:** the note about the cup came up behind her own words. It is told at the top now.
- **Tests:** 285/285 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.55.0 · Easier to tell

- **Why:** testers are about to play, and nobody remembers how many minutes something took. The simulated player's 17 minutes are close to the shortest possible way, not a guess at what people need.
- **How it went:** `systems/diary.js` keeps when each goal was reached, sittings and days, in the save. Menu, How it went, Share: three taps. The longest stretch between goals points at where it dragged. Worlds from before count from now on.
- **Built in:** `systems/shutin.js` looks for the cheapest thing to take down, buildings, walls and furniture alike, through several rings if need be. It only speaks up when you try to go somewhere.
- **Tests:** 282/282 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.54.2 · Smaller lettering

- **Why:** the player found the text in the name fields large beside the rest. The letters of the new typeface are wider, so the same size looked bigger. Fields went from 20 to 16.5 px, Begin from 20 to 17, labels from 16 to 14. Never under 16 px in a field, or an iPhone zooms in when one begins to write.
- **Tests:** 278/278 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.54.1 · A sign over the valley

- **Why:** the player found that the title looked wrong for a game about wood. Three designs were drawn on the real title screen; the player chose the sign and asked for the same lettering in the name fields.
- **How:** the sign is an SVG in `index.html`, so it is there before anything else has loaded. The lettering is Chelsea Market (SIL Open Font License, text in `css/fonts`), 60 kB, kept for playing without a network. Letters it does not have fall back to the old serif.
- **Found by the check of sizes:** the menu no longer fitted under the sign on a phone held sideways, and long names were cut off at 130 % text.
- **Tests:** 278/278 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.54.0 · Less waiting

- **Measured first:** the simulated player of `npm run pacing` waited 37–41 % of the time. Over three quarters of that was for the workshops, the rest for new notes.
- **Result, same simulated player, five worlds:** 23–25 % waiting, and about 17 minutes through all goals instead of 21–23. Real people do other things while a saw runs, so their share will differ.
- **Branches:** left over at the end went from 65–80 to 2–24. One world of five is still above the target of 15.
- **More at once:** goals come sooner, so more news falls in the first ten minutes (27–30 banners instead of 16–18), still at least six seconds apart. The pacing test now counts until the cabin stands, at about 7 minutes instead of 9, where the number is about the same as before. Whether it feels like too much is for testers to say.
- **Found on the way:** the light could not help with Halvard's request for graded timber, and could wait for him for ever.
- **Tests:** 278/278 pass. **Playtests:** none of this version. **GQI:** unchanged.

## 2026-12-22 · 1.53.0 · The legend of Ember Stillwood

- **Why:** five remarks from the first tester.
- **Loading:** profiling showed over two seconds frozen while the browser made its shader programs, after Begin. Now done unseen beforehand (`App.prepare`). In the test browser, which draws without a graphics card, 4.5 s became about 1.5 s.
- **Waves:** nature sounds were off already. It was the “palm on cloth” in the music, brown noise that swelled and faded every bar. With only the noise left in, it was heard 14 % of the time before and 1 % now.
- **Main menu:** it was there, as a small button in Settings, and was not found. It has a button of its own now.
- **Story:** `data/legend.js`. Ember is the E. of the notebook and the bottles, so what was there already belongs to it.
- **Tests:** 275/275 pass. **Playtests:** one person, remarks only. **GQI:** unchanged until somebody has played this version.

## 2026-12-22 · 1.52.0 · Stillwood Valley

- **Why:** at least three other forest games are called Timber Valley, one of them in the App Store. The new name was chosen by the player.
- **How:** changed wherever it is seen. Storage keys, the folder and the code prefix of house plans keep the old one, so that nothing is left behind.
- **Tests:** 271/271 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.51.1 · Smoke from the chimney

- **What:** small changes to the title picture after seeing it at full size.
- **Tests:** 270/270 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.51.0 · Coming home

- **Why:** the player found the title screen plain, and asked for a way to save and to have several games.
- **How:** `world/titleScene.js` stages the game's own models by a lake; the bank is drawn a second time from below the surface for the mirror. About 110 draw calls at 30 pictures a second, still with reduced motion. `core/storage.js` keeps the other worlds on a shelf, `ui/title.js` shows them.
- **Found on the way:** with two windows open, an older one could write its world over a newer one. It now stops saving. This was possible before several worlds too.
- **Checked:** changes interrupted after every single write, full storage, damaged saves, sixty changes in a row; and the whole way through in a browser with `npm run title`, on five screens.
- **Not known:** how fast the picture draws on a real phone.
- **Tests:** 270/270 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.50.0 · The way there

- **Why:** the help ended with the last goal, just where the game becomes widest.
- **How:** `systems/wishing.js` holds one small rule per wish, giving steps the guide can light, best first, and last an honest sentence. Nothing is lit unless it is asked for.
- **Found by a simulated player that only does what is lit:** a masterwork that sent one back and forth over the water, a dish with nowhere to take it, and a light that flickered over planting places since 1.44. All fixed.
- **What the simulation does not show:** it is placed next to what is lit instead of walking there, meets animals and casts a line without trying, and never misunderstands. In a browser, each wish was started from the journal and its first step checked.
- **Tests:** 260/260 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.49.0 · Nothing lost by accident

- **Why:** the dead copy button in 1.48's notes had been there for seven versions, with every test passing. Nobody had pressed it.
- **How:** `tests/buttons.test.js` compares what buttons say they do with what the handlers listen for; run on 1.47 it finds that button and nothing else. `npm run restless` presses and taps at random with a full bag, and checks that the world left behind loads again.
- **Found by it:** a reload that turned out to be Import, working as meant. Reading that code showed the real gap: Import was the only way to swap worlds that did not keep a copy first. Fixed, tested, and tried in a browser.
- **Afterwards, tools only:** the restless player now also starts in a finished village, the High Valley and the Water Meadows, and says so if a scene was not set up as meant (the first attempt never left the harbour, and still said ok). Twelve longer runs, about 7,150 presses: no errors.
- **Known limit:** there is one copy per forest and day, so importing twice on the same day keeps the world from just before the second.
- **Tests:** 236/236 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.48.0 · Neighbours on the shelf

- **Why:** meeting an animal left one line in a list, and most valleys have more branches than they know what to do with.
- **How:** nine small models and pictures; each recipe is known once the real animal has been met and there is a home to put it in, so the first quarter of an hour is as calm as before. Gifts work like offering food: one a day, never two of the same, and nothing in return but what they say.
- **A mistake of ours:** the button for copying the story, new in 1.41, was wired to the wrong place and never worked. Found by reading, fixed, and tried in a browser.
- **Tests:** 233/233 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.47.0 · A bird answers

- **Why:** an instrument nobody hears is only half an instrument, and most of the time the forester plays alone.
- **How:** in a pause of about a second, and at most every eleven seconds, a bird sings the last three strings an octave or two up, in the key of the tune in the air. Not in the rain.
- **CI:** the run for 1.44 failed once: the newcomer stood still on the way to the forgotten workshop. It could not be made to happen again in sixteen tries, so the cause is not proven. The likeliest is trees that had grown up around the workshop, where the light stayed on the goal although the game asked for a tree to be felled. That is fixed and has a test, and the check now prints its last steps if it ever stops again.
- **Tests:** 229/229 pass. **Playtests:** none, and nobody has listened to it. **GQI:** unchanged.

## 2026-12-22 · 1.46.0 · Room to read

- **Why:** the newcomer was given the largest text on the smallest screens, and got stuck on two of three.
- **What was wrong:** the card of a landmark could only be dismissed by tapping something else, and at 320 × 568 it covered almost everything there was to tap. At 568 × 320 the goal card lay under other cards.
- **Checked:** all 23 goals by touch at 130 % text on 320 × 568, 568 × 320, 667 × 375 and 844 × 390; the accessibility check, upright and sideways.
- **Tests:** 227/227 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.45.0 · On your Home Screen

- **Why:** most of what is still unknown can only be found out on a real iPhone, and that has waited for a Mac and Xcode. A web app on the Home Screen needs neither. Nobody should lose a valley to a browser tidying up, either.
- **How:** a manifest and a small service worker that keeps each build whole, so files of two versions are never mixed. It stays out of the way inside other pages and on a developer's machine.
- **Icon:** a cabin among firs in evening light, drawn with the game's own models.
- **Checked:** loaded once, server switched off, opened again: same valley. A test compares the kept list with the files on disk and with what the modules ask for.
- **Tests:** 227/227 pass. **Playtests:** none; not yet tried in Safari. **GQI:** unchanged.

## 2026-12-22 · 1.44.0 · Show me

- **Why:** the first twelve goals were lit and the last eleven had one line of text each. Whoever got stuck there had nowhere to turn.
- **How:** the guide knows all 23 goals now, but says nothing about the later ones until asked, one goal at a time. For a worn place it also shows where to plant, and which kind of tree is missing.
- **Checked:** `ALL=1 npm run newcomer` asks “Show me” every time and plays all 23 goals by touch: twelve worlds of twelve, in 18 to 23 minutes of play without pauses for thought. On the way it found a lit dock hidden behind a pavilion, a neighbour standing in front of the notice board, and a recipe under a tab that was not open.
- **Correction:** the first half of this work slipped into 1.43, whose release was under way while it was being written. It did no harm that the tests could find, and is complete here.
- **Tests:** 225/225 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.43.0 · On its side

- **Why:** the newcomer of 1.42 was handed a phone held sideways, and got stuck at the felling axe in both worlds: a long card covered the light. iPads were fine, standing and lying.
- **How:** one block of CSS for screens that are wide and low. The newcomer now plays one world each on a small phone, the same phone sideways, and an iPad.
- **Checked:** 667 × 375, 568 × 320 and 844 × 390, two worlds each, all the way to the cabin; the accessibility check passes sideways with the largest text.
- **Tests:** 223/223 pass. **Playtests:** none; no real device either. **GQI:** unchanged.

## 2026-12-22 · 1.42.0 · Follow the light

- **Why:** early on somebody could not build a workbench. The tests that play the opening have always gone by the rules of the game; none went by the screen.
- **How:** `npm run newcomer` opens the game in a phone-sized browser, with time running as fast as it can, and only touches what is lit, checking that a finger could reach it. At first it got stuck in all three worlds it tried, sometimes through mistakes of its own, but three times because of the game: see the changelog.
- **After:** nineteen worlds of nineteen reach the cabin, in five to six minutes of play. That is a newcomer who never stops to look; `npm run pacing` allows for thinking.
- **Now part of CI**, with three worlds.
- **Tests:** 223/223 pass. **Playtests:** none. This is no substitute: it finds what cannot be done, not what is hard to understand. **GQI:** unchanged.

## 2026-12-22 · 1.41.0 · The story so far

- **Why:** the journal was a collection of lists. What one remembers of a place is the order things happened in.
- **How:** every “first” in the journal has always been stored with its day. `systems/chronicle.js` sorts them by season and gives each kind a sentence. Nothing new is saved. Seasons in which nothing new happened are told as “and the trees grew”, never as something missed.
- **Checked:** the saves from six earlier versions all have a story, and so does a save with every single thing in the game in it.
- **Tests:** 221/221 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.40.0 · A tune by the fire

- **Why:** the player asked for cozy, close music rather than background noise (0.9). This lets them make it.
- **How:** eight strings of a pentatonic scale over the key of the tune being played, so no two of them grate; a test says so. While you play, the tune in the background stays put and drops its lead voice. The sound is made on the spot like all the others: a fingertip, a bright edge that is gone at once, a long warm ring.
- **By itself:** short wandering phrases that come home and then take a breath, counted in the time of the background tune.
- **Nothing to master:** no score, no notes to hit, no reward. Twelve notes grant a wish in the journal.
- **Checked:** strings by touch, by dragging, by keyboard and as named buttons for a screen reader; little energy above 4 kHz.
- **Tests:** 218/218 pass. **Playtests:** none, and nobody has listened to it yet. **GQI:** unchanged.

## 2026-12-22 · 1.39.0 · Room for the words

- **Why:** the cat, the fishing, the kitchen beds and the food came after the accessibility check was written, and nobody had told it about them.
- **Found:** fourteen more cards are now measured at 130 % text on the smallest iPhone. All had contrast enough. On one, “Potatoes, ripe” lay under the Pick button. The check could not see that kind of fault; it can now, and was shown to fail on the old layout before the new one passed.
- **Simulated players:** one in sixty got stuck, wanting spruce seeds in a valley without spruce. The game kept quiet about where they grow because there were spruce logs in the bag. With that mended, 210 more worlds were played through with nobody stuck, 20 to 23 minutes each, and never more than 3.6 minutes without news.
- **Tests:** 213/213 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.38.0 · A basket by the door

- **Why:** the two things left open when the cat moved in (backlog 36).
- **How:** the basket is one more warm place in the cat’s own list, entered three times over, so habit does the rest. An invitation carries the coat and the name; the name is cleaned the same way as the name of the valley, and cut at twenty letters. A visit never makes a cat of its own.
- **Older versions** open the new invitations as before, and simply do not see the cat.
- **Tests:** 212/212 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.37.0 · After the rain

- **Why:** weather came and went without leaving anything behind. Rain ought to be something to look forward to.
- **How:** `world/rainView.js` lays up to 110 puddles in level hollows, the same ones every time, in one draw call; the rainbow is one more, and only while it is there. The ground now takes two minutes to dry rather than twenty seconds.
- **Found by reading:** in the firefly code the list of nearby water had the same name as the distance at which animals are noticed, so the comparison was never true. A test now keeps the name single, and checks that every animal in the journal can be shown by the world.
- **Tests:** 210/210 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.36.0 · Ask them over

- **Why:** evenings by the fire, food, and lines two patrons have for each other were all left to chance. Somebody who has cooked for Halvard wants to choose the evening.
- **How:** `state.asked` holds up to two names. At dusk they go before chance, by the same code that seats everybody else. With nowhere to sit, or the forester in another valley, the name simply stays on the list.
- **Not a duty:** no date, no countdown, no disappointed guest. “Another time” takes it back.
- **Tests:** 208/208 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.35.0 · Only what you see

- **Why:** a relaxing game should not warm the phone. The whole forest, 64 by 64 tiles, was sent to the graphics chip every frame, twice with shadows, though the picture shows a small part of it.
- **How:** `world/sight.js` answers whether something of a given height is in the picture, or may throw a shadow into it, and is asked again only when the camera has moved a tile, turned or zoomed. Trees and undergrowth keep their batches, so the number of draw calls is as before or lower.
- **Measured:** 431k triangles a frame became 146–315k in six views across the map, with 0 of 273,000 pixels different in each. Graphics memory after 25 building previews: 206 geometries became 89.
- **Guard:** the performance budget now also limits triangles, to 380k a frame.
- **Not measured:** battery and frame rate on a real iPhone. Settings › Speed on this device shows them.
- **Tests:** 204/204 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.34.0 · Something growing by the door

- **Why:** the pot needed something to put in it all year round, and a home looks lived in when something grows beside it.
- **How:** `systems/garden.js` counts seconds up to ripe and stops there, also while the game is closed or you are in another valley. A bed is an ordinary building with a crop, redrawn only when its stage changes, so a garden costs no extra draw calls to speak of.
- **Old saves:** sixteen earlier versions of the game each played half an hour and wrote a save; today’s version opened them all with the same trees, buildings, bag and journal. Six are kept, cut down, in `tests/fixtures`, together with a checksum of the land for three seeds.
- **Random play:** three browser sessions of clicking everywhere, with fishing, the cat, sailing and visits mixed in, gave no errors.
- **Tests:** 202/202 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.33.0 · Whoever lived here before

- **Why:** the ruined cabin, the oiled saw blade, the tiny door in the willow and the bottles were loose ends that all pointed at one person. Now they are one quiet story, found in any order and never required.
- **How:** `data/notebook.js` ties a page to each landmark, so nothing new is saved and old worlds have their pages at once. A new unlock condition, `notebook`, brings the bench. Six patrons have one more evening story each.
- **Held by tests:** a page at every landmark, short enough for the card; the bench comes with the last page and not before.
- **Checked in the browser:** landmark card, journal, the bench by lantern light.
- **Tests:** 191/191 pass. **Playtests:** none; whether the story comes across needs readers. **GQI:** unchanged.

## 2026-12-22 · 1.32.0 · Somebody by the door

- **Why:** a home with nobody in it is a building. The rule from the start is that nothing here may use guilt, so the cat has no needs, no meter and no way to be lost.
- **How:** `systems/cat.js` is a pure simulation with its own tests; only coat, day and name are saved. `world/catView.js` holds three merged figures (walking, sitting, curled up), one visible at a time. “Around you” lists it, so it can be stroked with VoiceOver.
- **Held by tests:** no cat without a roof; an hour in three valleys without walking into water or walls, or more than 16 steps from home; it comes to whoever sits down and leaves when they get up.
- **Sound:** the purr is a low, filtered tone with no hiss, and is part of the sound check.
- **Tests:** 189/189 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.31.0 · Something in the pot

- **Why:** seasonal plants and seeds had few uses, tables stood mostly empty, and friends who sat down by the fire could only be spoken to.
- **How:** `data/dishes.js` holds the dishes, `systems/table.js` eating and offering. The new station `cooking` is found at campfires and stoves, so stations can now be furniture. A recipe appears once there is both a fire and the ingredient. Cooking gives no carpentry experience and dishes give no bonus of any kind.
- **Found on the way:** the guidance light was close to opaque white, day and night, and the goal about planks was met by any craft at all. Both are fixed.
- **Checked in the browser:** the pot over the fire, offering to a guest, the bag, and six dishes on tables.
- **Tests:** 184/184 pass. **Playtests:** none. **GQI:** unchanged.

## 2026-12-22 · 1.30.0 · A line in the water

- **Why:** everything to do in the valley moves you forward. This is the first thing that is only for sitting still, and three places now have a lot of water.
- **How:** `systems/fishing.js` is pure: cast, wait 5–13 s, bite 3.2 s, show, let go, and again. No tap is needed at any point. The fish is never an item, so there is nothing to hoard or sell. The view is one line, a float, three rings and a hanging fish.
- **Held by tests:** every fish can be met somewhere you can sit; every water has fish in every season, day and night; the float always lands on water; a tap in time gives a longer fish on average; all eight letters come, in order.
- **Checked in the browser:** cast, bite, tap, fish, letter, journal, and the axe back in hand afterwards.
- **Tests:** 180/180 pass. **Playtests:** none; whether it is restful needs people. **GQI:** unchanged.

## 2026-12-22 · 1.29.0 · More to write about

- **Why:** six regulars shared seven kinds of notes, so the board repeated itself within an evening. Commissions are what there is to do after the goals.
- **How:** a second template for each of the six, with three or four errands each, opened by one finished commission. `commissions.recent` remembers the last six errands and a new note avoids them. A test plays 360 notes in a filling valley: at least 30 different errands, under 2% the same as the one before, and never a timber or workshop you have not met.
- **Fixed:** the river in the meadows could step from corner to corner. In 1500 worlds, 35 could be walked through before; now none. The High Valley was checked the same way: none of 1500.
- **Tests:** 174/174 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.28.0 · The Water Meadows

- **Why:** the largest open wish in the backlog, a third place to sail to. Willow and cherry had been described since 0.1 but grew nowhere.
- **How:** a third composition in worldgen with ponds and green banks. You hear of it only after the High Valley. Cherry leaves have a material code of their own, and one uniform turns them pink in spring.
- **Fixed:** healed places in the High Valley did not get their animal back after sailing or loading; only the vale did.
- **Measured:** in eight worlds every landmark on the near side can be reached, the river can be bridged to the other half, and there are 180–600 trees, at least 30% of them willow. The budget check has a `meadow` scene (97 draw calls, limit 160).
- **Tests:** 173/173 pass. **Playtests:** none; how it looks and sounds has only been judged from pictures and measurements. **GQI:** unchanged.

## 2026-12-22 · 1.27.0 · Something else to wear

- **Why:** the last open part of character customisation (1.8). It also makes the visitors easier to tell apart from a distance.
- **How:** new parts in the one skinned mesh, so still one draw call. Looks travel in codes as an ordered list; the three new choices sit at the end, and a test now holds the order.
- **Tests:** 168/168 pass. **Playtests:** none yet; whether the player likes the look is theirs to say. **GQI:** unchanged.

## 2026-12-22 · 1.26.0 · Two by the fire

- **Why:** the patrons mentioned one another in their lines but had never met. Company is warmer when it is not only about you.
- **How:** `Visitors` now tends a list of people (`people()`), at most two, and the second only in the evening. A guest never sits closer than 1.2 tiles to another. With two or more friends, a visit is a pair 45 % of the time.
- Fifteen short exchanges, one per pair. No reward beyond the evening itself, and it counts as one evening however many come.
- **Tests:** 167/167 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.25.0 · Room for a bigger village

- **Why:** each building cost two to five draw calls twice over (picture and shadow), so the reward for playing long was a slower game.
- **How:** `world/yard.js` merges the still parts of finished buildings per material and 24 × 24-tile patch. The buildings keep their own meshes, unseen, for picking. Flames and whatever else moves stay separate.
- **Measured** (software GL, same seed): village of the budget check 225 → 149 draw calls; 48 buildings 345 → 154; 129 buildings about 200. Joining everything again takes about 17 ms here, once per building placed. Frame rate on an iPhone is still unmeasured.
- The budget check has a new scene, `town` (129 buildings, limit 230), and `village` is held to 200 instead of 260.
- **Tests:** 165/165 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.24.0 · At home in the evening

- **Why:** the pieces from 1.18–1.23 were there, but the evening had no middle: nothing warm in the room, no sound of its own, and bed was a black screen.
- **The tune** is in F at 60 beats a minute, with a new hummed voice. Measured: no energy above 4 kHz, and the change from the night tune has no jump over 3.2 dB. Whether it is pleasant needs ears.
- **Tests:** 165/165 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.23.0 · Come in

- **Why:** the furniture and the evening guests were made the same day and did not know about each other.
- **How:** a chair next to a table counts as somewhere to spend the evening, like a campfire. The guest walks to it through the door, and needs a free tile beside the chair.
- **Tests:** 164/164 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.22.1 · Loose ends

- **Found by** going through the day’s new parts once more, looking for what they do to each other.
- **Tests:** 163/163 pass. **GQI:** unchanged.

## 2026-12-22 · 1.22.0 · Good night

- **Why:** nights are pretty, but dark, and three and a half minutes long. The bed was there; now it is of use.
- **How:** the clock, the woods, the workshops and the board run through the hours that are left, in one go behind a dark screen. Only from dusk to dawn, so it cannot be used to skip whole days.
- **Tests:** 160/160 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.21.0 · Something you are proud of

- **Why:** a carved owl, a wreath or an Amber Fox was a picture in the bag. Now it has somewhere to be.
- **How:** one item for each table or shelf (`piece.on`), sixteen small models, all drawn together with the house.
- **Checked:** nothing is lost however things are swapped, put away, saved or taken down.
- **Tests:** 156/156 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.20.0 · Make yourself at home

- **Why:** free building made fine shells with nothing in them. The cabin came furnished; your own house did not.
- **How:** furniture is a building piece of its own kind, standing on a floor on the storey you are on, so plans, invitations, saves and the merged drawing all carry it. A furnished house adds no draw calls of its own beyond the materials it uses.
- **To watch in playtests:** whether it is clear that furniture goes on the storey you are on, and whether people find it.
- **Tests:** 155/155 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.19.0 · A painted stone

- **Why:** a visit went one way. Now something small comes back, still without a server or an account.
- **On purpose:** the lines are chosen, not written, so nothing unkind can be sent. The only free text is the name of the guest’s forest.
- **Checked:** the whole way in one browser: invitation, visit, greeting (193 characters), home again, stone in place. Damaged and made-up codes are turned away.
- **Tests:** 150/150 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.18.0 · Company by the fire

- **Why:** friendship gave a keepsake and new lines at the board, but nobody ever came for the sake of coming.
- **How:** at most one guest an evening, about three evenings in five; they use the same walking, talking and landing as the patrons with notes. New notes wait while somebody sits by the fire.
- **To listen for in playtests:** whether the stories sound like the people who tell them.
- **Tests:** 147/147 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.17.0 · Something to look at

- **Change:** photo mode handed over a file and forgot the picture. Now there is something to come back to.
- **Checked:** three pictures survive a reload; about 250 kB each, and the save stays at 48 kB. Saving a picture and sending a postcard were tried in desktop Chromium, where there is no share sheet and it falls back to a file and the clipboard.
- **Not checked:** the share sheet on an iPhone.
- **Tests:** 143/143 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.16.0 · First evening

- **Measured before:** the simulated player was given 44–54 pieces of news in the first ten minutes, up to six within half a minute, each with its own banner or folded together.
- **Now:** 16–19 are told in the same time, never less than 6 seconds apart. The rest is in the list.
- **Checked in CI:** at most 20 told in ten minutes and at least 6 seconds apart, over three worlds (tests/pacing.test.js).
- **Not done:** the planned item “fix what the playtests show”. There have been none yet.
- **Tests:** 139/139 pass. **GQI:** unchanged.

## 2026-12-22 · 1.15.0 · Old woods, young woods

- **Found by:** simulating sixty hours in one valley. After five hours 507 of 520 trees were ancient and none were young, and nothing changed after that.
- **Now:** at 5, 20 and 60 hours alike: 36 ancient, about 460 grown, 24 young. The save stays at 73 kB and the share of open ground that can be reached at 70 %.
- **Tests:** 135/135 pass. All 200 worlds are still played to the end. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.14.0 · Where it grows

- **Change:** a commission could ask for spruce in a valley without spruce, and nothing said where to find it. The simulated player had given up at exactly that point.
- **Simulation:** it now follows the same note and sails back for the logs. All 200 worlds tried are played to the end, in 20–23 minutes, with at most 3.6 minutes between new things.
- **Tests:** 133/133 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.13.0 · Through the thicket

- **Found by:** letting the simulated player go through a hundred worlds. In 13 of them it got stuck, in most because trees had closed the way to a landmark.
- **Now:** 96 of the 100 are played to the end. In the other 4 it stops in the home valley when a commission asks for spruce, which grows only in the High Valley. The simulation does not sail back for it; a player can.
- **Tests:** 131/131 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.12.0 · Whenever you like

- **Change:** the pacing simulation reaches the last goal after about 22 minutes, and after that the game had nothing to suggest.
- **Kept out on purpose:** rewards, percentages of completion, daily anything. Goals can be hidden in Settings, and so can these.
- **Checked:** every wish can be granted in the worlds tried, and an old save is not flooded with congratulations.
- **Tests:** 128/128 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.11.0 · The right bank

- **How it was found:** a simulated player with real walking, chopping and workshop times (`npm run pacing`) got stuck in one world of five. A count over 40 worlds: 8 had a bridge to nowhere as the first suggestion.
- **Measured after the fix:** 24 worlds of 24 have a suggested bridge that leads across. The longest stretch without anything new fell from 4.8 to 3.1 minutes over five worlds.
- **Worth knowing:** without detours, everything the goals suggest takes about 22 minutes. The simulation never stops to look at anything, so real players will take longer, but how much longer only playtests can tell.
- **Tests:** 125/125 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.10.0 · Light on its feet

- **Change:** nobody has yet measured the game on an iPhone (B02). Now it measures itself, and copes if the answer is bad.
- **Measured:** JavaScript takes 0.6 ms a frame (median; 1.6 ms at the 95th percentile) with 56 buildings and 141 pieces of house, on a desktop processor. What is left to worry about is the graphics chip. A simulated slow device settles after two steps, at 72% sharpness; a phone held at 30 frames by Low Power Mode keeps its sharp picture.
- **Not measured:** a real iPhone.
- **Tests:** 123/123 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.9.0 · Come and see

- **Change:** the first thing in the game to do together, without accounts, servers or anybody waiting for an answer.
- **Measured:** a valley with a cottage is 2,300 characters. Codes that are cut off, foreign, damaged value by value, or that unpack to 30 MB are refused or cleaned; none of them stops the game. In the browser, 120 random taps during a visit changed neither the valley visited nor the save at home.
- **Not measured:** whether a text this long survives every messaging app. Line breaks and spaces are tolerated.
- **Tests:** 118/118 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.8.0 · A good spot

- **Change:** the High Valley has far more slopes than the vale, and “too steep” was a dead end there. Now it comes with a way out.
- **Found by a bot:** tests/soak.test.js does everything in random order, 4,000 steps in each of three worlds, and checks after every step that inventory, trees, buildings, houses and saves add up. It found that a watermill could be turned away from its water. Random taps in the real game in a browser (1,140 in two worlds) raised no errors.
- **Tests:** 114/114 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.7.0 · Bit by bit

- **Change:** the outline first, the timber later. The largest ready-made plan needs about 100 planks, which used to be one long wait with nothing to see.
- **Measured:** each ready-made house, filled in three boards at a time, costs exactly what it costs at once, and can be taken down again piece by piece.
- **Watch in playtests:** whether the chalk house reads as “to come” rather than as a glitch.
- **Tests:** 108/108 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.6.0 · Neighbours in the north

- **Change:** answers the worry noted for 1.5, that a second empty valley could feel like starting over: somebody is there.
- **Measured:** the new tune peaks at −17.7 dBFS with nothing harsh above 4 kHz; changing to it takes steps of at most 2.8 dB (limit 6). Ylva never strays more than eight tiles from the refuge in five simulated minutes. The Snow Track exists in all seven worlds tried.
- **Not measured:** whether the tune is any good. That needs ears.
- **Tests:** 104/104 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.5.0 · The High Valley

- **Change:** the second region. `state` still holds one place, so no system had to learn about two; travel swaps what belongs to the ground.
- **Measured:** terrain and trees of Timber Valley are byte for byte the same as in 1.4 for three seeds. In eight worlds every landmark in the High Valley can be reached, the river can be bridged, and 200–700 trees grow below the tree line. 64 draw calls there (budget 160). After three crossings only one canvas is left.
- **Watch in playtests:** whether anyone finds the way without being told (the dock, the last goal and Journal › Places all mention it), and whether a second empty valley feels like an invitation or like starting over.
- **Tests:** 102/102 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.4.0 · Around you

- **Change:** second pass of accessibility (23): the Around you list, focus handling, names, spoken events.
- **Measured:** `npm run a11y` now also checks that every control has a name, that focus enters, survives and leaves a panel, and that a tree can be felled from the list alone. All pass.
- **Not measured:** real VoiceOver on a real iPhone. A checker can tell that a button has a name, not whether the game is pleasant to listen to.
- **Tests:** 95/95 pass. **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.3.0 · What the season brings

- **Change:** seasonal plants, wreaths, the Year Pole and one tree in its glory per season (backlog, Later). Panel pictures are drawn while idle (known issue). Save format v8.
- **No fear of missing out:** nothing is limited to one year, the journal says so, and nobody asks for a plant the player has never picked.
- **Panel opening:** first opening of Build › Garden went from 557 to 15 ms, Free build from 197 to 10 ms, in software GL with everything unlocked. One picture takes at most 192 ms there; on a phone this is still to measure.
- **Tests:** 92/92 pass. In three worlds over five seasons there are always at least six places with plants, and at least three can be reached on foot.
- **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.2.0 · House plans

- **Change:** blueprints (backlog, Later). Three ready-made plans, own plans, plans as text. Save format v7.
- **Why ready-made ones:** the worst trouble in free building so far was getting stairs and doors right. A cottage that already works is something to learn from and change.
- **Tests:** 89/89 pass. Each plan is raised in two directions, its topmost room is reached on foot from the start, and it is taken down again for a full refund. In four test worlds every plan had between 69 and 388 places to stand at the start.
- **Size:** a cottage of 47 pieces is 262 characters.
- **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.1.0 · What grows back

- **Change:** forest restoration, keepsakes (6), straight walking lines and fading lights (both known issues). Save format v6.
- **Tests:** 85/85 pass. The bot completes all 22 goals; Burnt Hollow healed 4 game-minutes after planting. That may be a little quick; watch for it in playtests.
- **Lights:** walking past a row of ten lanterns, no light changed by more than 0.96 of 4.8 in one frame. Before, they went from full to nothing at once.
- **Ground:** worn places are painted into the terrain's own vertex colours, so snow, rain and night work there without extra code. All sites together cost two draw calls, plus one for shadows.
- **Playtests:** none yet. **GQI:** unchanged.

## 2026-12-22 · 1.0.0 · Company

- **Change:** visitors in person with memory (6), night and winter tunes (26), stairs at a door (17). The number says the game is ready to be playtested, not that it has been.
- **Tests:** 79/79 pass.
- **Draw calls:** 120 at the start (budget 160), 219 in the village with a visitor at the board (budget 260). A visitor costs two or three.
- **Sound:** all three tunes peak between −15 and −17 dBFS with nothing above 4 kHz. The largest loudness step across a change of tune was 4.2 dB with two seeds; within a single tune it is about 3 dB. The limit is 6 dB. The check now takes about 30 s instead of 55 s, because its parts run side by side.
- **Accessibility:** the check now also opens every journal tab and a visitor's card. It found rarity labels at 2.6:1, now fixed.
- **Playtests:** none yet (B01/B02). Whether the tunes are pleasant and the visitors welcome has not been judged by a person.
- **GQI:** unchanged; no human evidence.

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

## 2026-12-22 · 0.9.0 · A forester with character

- **Player feedback:** the felling sound from 0.7.1 is "completely fine now". Asked for: a better forester, and music with a cozy ASMR loop in place of the background sound.
- **One skinned mesh.** Parts are tied rigidly to 17 bones and drawn in one call, plus one for the outline. The old figure was a dozen meshes, so the start view fell from 136 to 117 draw calls and the village from 233 to 210.
- **Feet plant themselves:** the hips are lowered to where the lower foot touches the ground, so new poses only need joint angles.
- **The outline** is the same mesh drawn where something is in front. The view is orthographic, so it is moved 0.9 towards the camera, which changes only its depth and keeps grass from triggering it.
- **Music** is data (data/music.js) and scheduled 1.5 s ahead on the audio clock. Measured: nothing above 4 kHz, peak −17 dBFS by day and −18 by night, about level with an axe strike. Whether it is cozy has to be judged by ear.
- **Checked** in studio renders of 12 poses and 8 looks, and in the game by day, at night and behind a tree.

## 2026-12-22 · 0.8.0 · Calm and safe

- **Bug found while building snapshots:** `pagehide` autosaves, so Import and New world had their result overwritten by the old world during the reload. `App.leave()` stops saving first. Checked in a browser through New world and Restore; Import uses the same path.
- **Snapshots** hold the world as it was left on an earlier day, not a copy of today, so a mistake made today does not overwrite them. A damaged save is never rotated in. When storage is full the oldest go first.
- **Sound:** 26 sounds measured, none over 5% above 4 kHz. Peaks lie within 6 dB inside each group (working wood, rewards). Birds and crickets are pitched lower than real ones on purpose.
- **The first CI run failed on sound balance** (7.6 dB; 3.5 dB locally). The sounds are made of random noise and one take was measured. The check now takes the median peak of nine seeded takes, with the limit unchanged, and the landing thud is a little quieter: about 4 dB with three different seeds.
- **Accessibility:** on a 375 px screen at 130% nothing spills sideways in the HUD or 15 panel views. `--muted` was 4.31:1 and `--rose` 3.98:1; both are darker now. Not covered: text straight on the 3D world, greyed-out items, VoiceOver.
- **Budget:** start 136, village 233 draw calls.
- **Next, asked for by the player:** a better design for the forester (backlog 25).

## 2026-12-22 · 0.7.1 · Softer sound (first player feedback)

- **Report:** "It sounds cutting when trees are felled, and the background sounds more like hiss." This is the first human feedback on the game.
- **Measured** by rendering offline in Chromium (`tools/sound-check.mjs`), before and after:

| Sound | Share above 4 kHz (before → after) | Peak (before → after) |
|---|---|---|
| Tree falls | 84% → 0% | +0.9 → −20 dBFS |
| Tree lands | 2% → 0% | −11 → −10 dBFS |
| Forest ambience | 1% → 0% (no constant bed; steadiness 0.63 → 0.35) | −18 → −22 dBFS |
| By the stream | 9% → 0% | −15 → −18 dBFS |
| Rain | 16% → 1% | −14 → −19 dBFS |

- **Cause:** the creak was a sawtooth with a 23 Hz wobble plus white noise above 2.5 kHz, and it clipped. The ambience had a constant white-noise leaf bed at 3.2 kHz and a white-noise stream.
- **Still open:** whether it now sounds good can only be judged by ear. The numbers only show that it is no longer harsh.

## 2026-12-22 · 0.7.0 · A home to live in

- **Change:**
  - Stairs and walking over several storeys, with a cutaway inside houses.
  - Nine perks that did nothing now have effects, and the carpentry threshold is fixed.
  - Each species has its own chop and saw sound.
- **Tests:** 58/58 pass. New tests cover:
  - Stairs: up, down, no side entry, smooth height, no floor over a stairwell, placement notes.
  - Every new perk effect, including a check that a discounted piece refunds only what was paid.
  - That the five voices differ.
  - The bot now gathers recipe inputs until all are present, which fixes a latent test bug that changed randomness exposed.
- **Bot leftovers after 6 commissions:** 11 branches, 1 bark, 12 oak seeds, 11 pine seeds.
- **Draw calls:** opening view 144, yard at night 234. Both within budget.
- **Browser check (headless):**
  - The forester climbs smoothly to storey 1 and down again, and the cutaway hides the roof and upper storey.
  - With Exploration 2 and Forestry 7, landmarks and an ancient tree shimmer (glow particles 15 → 39).
  - The five voice buttons fit on one iPhone row and play.
  - No page errors.
- **Playtests:** none yet.
- **GQI:** no new score.

## 2026-12-21 · 0.6.0 · Torches and woodpiles

- **Change:**
  - Branch Torch and Woodpile, both unlocked with the workbench, as sinks for branches and bark (B06) and as early night light (B10).
  - A draw-call budget script and a CI workflow (B16).
- **Tests:** 50/50 pass. The playthrough bot now stacks spare branches: 3 woodpiles and 3 torches over the run.
- **Bot leftovers after 6 commissions:** 3 branches (45 in 0.5), 11 bark (26), 12 oak seeds, 11 pine seeds. The branch target (≤ 15) holds for a tidy player.
- **Draw calls:**
  - Opening view: 132, budget 160.
  - Built-up yard at night: 31 buildings, 16 free-build pieces, 6 torches and 4 woodpiles. It first measured 269 against a budget of 260, which the budget caught. One flame per torch and merging shadowless parts brought it down.
  - The first CI run measured more than this container (268 against 251). Two causes: animals and particles move at random, and waits counted in seconds let the faster machine simulate more frames. The budget now judges the built world only (animals and particles reported apart, limit 60) and waits by frame count.
  - Now, in CI and here: opening view 132 and 141, yard 236 and 234. The village agrees within 2; the opening view varies by about 10, which the 160 budget allows for.
- **Browser check:** woodpiles and torches look right at dusk and night (headless, SwiftShader). No page errors.
- **Playtests:** none yet.
- **GQI:** no new score.

## 2026-12-21 · 0.5.0 · First-session quality

- **Change:**
  - Guidance in the world through goal 12, the cabin (B17).
  - Hit-stop and view nudge on strikes (B12).
  - Local error log copyable from Settings (B03).
  - Kindling costs 6 branches.
  - The game was renamed Timber Valley in 0.4.1; old saves load.
- **Tests:** 50/50 pass. New: a bot that only does what the guide shows reaches the cabin in 74 steps with 0 waits; the error log test.
- **Bot playthrough:** leftovers after 6 commissions are 45 branches (53), 26 bark, 12 oak seeds and 11 pine seeds. Branches are still above the ≤ 15 target.
- **Browser check (iPhone 14, headless):**
  - The light stands on the old cabin while that goal is current.
  - Craft opens on the workbench tab with birch planks highlighted for the axe.
  - Hit-stop fires on every strike.
  - The error log section appears only after a fault, and the copy works.
  - No page errors.
- **Playtests:** none yet. Game feel especially needs real hands on a real phone.
- **GQI:** no new score, by the same rule as 0.4.

## 2026-12-21 · 0.4.0 · Commissions and quick wins

- **Change:**
  - Notice board with commissions from six patrons, plus kindling and bark basket recipes (B05/B06).
  - Unlocks, goals and level-ups that arrive together are folded into one banner each (B04).
  - Masterworks are displayed in the Moon Pavilion (B07).
  - Moonlit night (B10).
  - Three new goals after the pavilion.
  - Save format v5.
- **Tests:** 47/47 pass. The playthrough now covers 21 goals and 6 commissions.
- **Draw calls:** 137 in the start view (141 before), so no regression.
- **Bot playthrough:**
  - All 21 goals and 6 commissions in 13 game-minutes, with 37 trees felled.
  - Leftovers after 6 commissions: 53 branches, 26 bark, 19 oak seeds and 4 pine seeds.
  - Over 15 commissions the surplus stays level instead of growing: 55 branches, 11 bark, 12 oak seeds. Nine pieces of figured timber are gifted, which feeds the masterwork loop.
- **Browser check (headless, SwiftShader):**
  - Notice board model, notes panel and delivery all work.
  - Masterworks show on plinths by day and night.
  - In an artificial test that unlocks everything at once, 13 queued banners collapse to 4. In normal play, building the board shows one banner: "Tie Kindling · Fold a Bark Basket".
  - Median brightness at midnight goes from 0.108 to 0.182.
- **Playtests:** none yet; still the most important gap (B01/B02).
- **GQI:**
  - No new score. These are code and bot changes without human evidence, so by the method no score is raised before a playtest.
  - Expected effect once validated: economy, retention, rewards and UI/UX should each gain about 5–10 points.
- **Next steps:**
  1. Playtest with 3–5 people on an iPhone.
  2. Balance branches (target ≤ 15 left).
  3. Lanterns near the cabin.
  4. Hit-stop and haptics on strikes (B12).
