// What a trade grows into: buildings that are built out, clothes one has come
// by, and the works people talk about for years. Pure data (systems/great.js).

// Two steps for each building of a trade. `gives` is true for the rules in
// producer.js and artisan.js; the look is in world/tradeModels.js.
export const GROW = {
  storage_yard: [[{ coin: 90, pine_beam: 4 }, 'A roof over the finest', 'Room for sixty more'], [{ coin: 320, oak_beam: 8 }, 'A crane of its own', 'Room for sixty more']],
  drying_shed: [[{ coin: 140, pine_plank: 16 }, 'Racks along the outside', 'Two more racks, and pieces come out better'], [{ coin: 420, cedar_shingle: 14 }, 'A wind tower', 'Two more racks, and pieces come out better']],
  treatment_shed: [[{ coin: 240, oak_plank: 14 }, 'A second trough', 'Two more racks'], [{ coin: 620, cedar_shingle: 14 }, 'A copper boiler', 'Two more racks']],
  loading_station: [[{ coin: 280, oak_beam: 6 }, 'A longer ramp', 'Six more on every cart, and back sooner'], [{ coin: 700, oak_beam: 10 }, 'Lamps and a bell', 'Six more on every cart, and back sooner']],
  warehouse: [[{ coin: 900, oak_beam: 10 }, 'A gallery for sails and rope', 'Room for a hundred and twenty more, and one more rack'], [{ coin: 2200, oak_beam: 16 }, 'A clock tower', 'Room for a hundred and twenty more, and one more rack']],
  market_stall: [[{ coin: 60, pine_plank: 10 }, 'Lanterns and a shelf', 'Room for one more piece'], [{ coin: 220, birch_plank: 14 }, 'A painted sign', 'Room for one more piece']],
  finishing_studio: [[{ coin: 180, window_frame: 3 }, 'A drying line in the sun', 'Every surface comes out better'], [{ coin: 480, window_frame: 4 }, 'A lantern roof', 'Every surface comes out better']],
  design_workshop: [[{ coin: 180, oak_plank: 10 }, 'A wall of patterns', 'Designs are worth more'], [{ coin: 480, oak_plank: 16 }, 'A garden to draw in', 'Designs are worth more']],
  showroom: [[{ coin: 420, window_frame: 4 }, 'A bench for those who wait', 'One more visitor a day'], [{ coin: 1100, window_frame: 6 }, 'Lamps along the path', 'One more visitor a day']],
};

// The great orders: large, for one place, and in no hurry at all. They fetch
// from the yard whenever you say so, a little at a time. [kind, how many, trait, least]
export const ORDERS = [
  { id: 'school', name: 'The school at Åsby', rank: 3, by: 'asby', pay: 420, text: 'Fifty-one children, and a stove that smokes. We are building them something better.', done: 'The bell rang on the first day, and nobody wanted to go home.', parts: [['floor', 40, 'strong', 5], ['plank', 60, 'strong', 3]] },
  { id: 'jetty', name: 'The long jetty', rank: 4, by: 'ferry', pay: 900, text: 'All the way out to where the big boats can lie. It has been drawn four times. Now we have you.', done: 'One can walk out to where the water changes colour. People do, in the evenings.', parts: [['log', 40, 'lasting', 5], ['treated', 90, 'lasting', 5]] },
  { id: 'hall', name: 'The people’s hall', rank: 4, by: 'nord', pay: 1300, text: 'For weddings, quarrels and dancing. The roof has to carry snow and the floor has to carry us.', done: 'It has had two weddings and one quarrel. The floor held for all three.', parts: [['beam', 30, 'strong', 5], ['frame', 12, 'strong', 4], ['floor', 60, 'beauty', 3]] },
  { id: 'ship', name: 'The training ship', rank: 5, by: 'ferry', pay: 2100, text: 'Three masts, and thirty young people who have never been wet. Every plank of her should be one you would trust yourself.', done: 'She went down the river with all sails set. Somebody had carved your name where only the crew can see it.', parts: [['beam', 40, 'lasting', 5], ['treated', 140, 'strong', 5], ['dry', 80, 'beauty', 4]] },
  { id: 'town', name: 'A street in Sund', rank: 5, by: 'vass', pay: 3000, text: 'There was a fire. Nobody was hurt, and eleven houses are gone. We are not going to ask for quantity this time. We are asking for good.', done: 'Eleven doors, eleven colours. They call it Forester’s Row, and have put a tree at each end.', parts: [['frame', 44, 'strong', 4], ['dry', 160, 'strong', 4], ['floor', 120, 'beauty', 3], ['log', 60, 'lasting', 5]] },
];
// The exhibitions: a handful of pieces that belong together. The hall asks for
// a voice and a rule, and the rest is yours. The pieces stay there.
export const SHOWS = [
  { id: 'kitchen', name: 'The First Table', rank: 3, pay: 160, n: 4, voice: 'warm', rule: 'sorts', of: ['kitchen'], needs: 'Things for a kitchen', text: 'A table laid by one pair of hands. Nothing that is only there to be looked at.', done: 'Somebody tried to sit down and eat.' },
  { id: 'quiet', name: 'A Room Without a Clock', rank: 3, pay: 240, n: 4, voice: 'quiet', rule: 'forms', needs: 'Every piece of a different kind', text: 'Pieces that lower the voice of whoever comes in.', done: 'The guard says it is the only room where nobody asks for the time.' },
  { id: 'dark', name: 'What Winter Leaves', rank: 4, pay: 420, n: 5, voice: 'dark', rule: 'woods', of: 3, needs: 'At least three woods', text: 'Smoke, soot and long evenings. But nothing sad, please.', done: 'They lit it with one lantern. People came twice, once in the daytime and once properly.' },
  { id: 'dance', name: 'Everything Dances', rank: 4, pay: 520, n: 5, voice: 'lively', rule: 'forms', needs: 'Every piece of a different kind', text: 'It should be hard to stand still in front of it.', done: 'Elsa went four times. She has begun to carve.' },
  { id: 'fine', name: 'By Hand', rank: 5, pay: 900, n: 6, voice: 'fine', rule: 'quality', of: 4, needs: 'All of the very best make', text: 'Our finest hall, and white walls. Everything that is not quite right will show.', done: 'Saga walked past it, stopped, and walked back. She has never done that before.' },
  { id: 'valley', name: 'One Valley', rank: 5, pay: 1400, n: 7, voice: null, rule: 'woods', of: 4, needs: 'At least four woods, and seven different kinds', all: true, text: 'We have shown the world to the valley for thirty years. Now we should like to show the valley to the world.', done: 'It travels now. Somewhere there is always a room that smells of your forest.' },
];
// Clothes one comes by. Worn or not; never better at anything.
export const EARNED = { coat: { merchant: { timber: 3 }, maker: { artisan: 3 } }, hatStyle: { tall: { timber: 5 }, beret: { artisan: 5 } } };
// When the steps are behind one: a new work with each season, one at a time.
// It waits until it is done, however long that takes. [name, by, text, done, parts]
export const SEASON_ORDERS = [
  ['A bridge at Lillån', 'asby', 'The children wade across in May. We think it is charming. Their mothers do not.', 'The children still wade across. But now they do it because they want to.', [['treated', 50, 'strong', 5], ['beam', 14, 'strong', 5]]],
  ['A stable for eleven horses', 'halden', 'They are large, they lean, and they chew on whatever they are given.', 'They have chewed on one corner. They seem to approve.', [['log', 24, 'lasting', 4], ['floor', 40, 'strong', 5]]],
  ['The lookout tower', 'nord', 'So that one can see the smoke in time. And the sunrise, says the one who is going to sit there.', 'There has been no smoke. There have been ninety-one sunrises, all of them written down.', [['beam', 24, 'strong', 5], ['treated', 30, 'lasting', 5]]],
  ['A boathouse on the lake', 'ferry', 'With room for one boat more than we have. One always gets one more.', 'They have already got one more.', [['treated', 70, 'lasting', 5], ['frame', 8, 'strong', 4]]],
  ['The dance floor', 'asby', 'Outdoors, round, and with a little spring in it. It should answer when one stamps.', 'On still evenings it can be heard as far as the ridge.', [['floor', 80, 'strong', 5]]],
  ['A library for the coast', 'vass', 'Eight thousand books and no shelves. They are standing in a fish shed at present.', 'The books smelled of herring for a year. Now they smell of cedar and herring.', [['plank', 80, 'lasting', 4], ['dry', 40, 'beauty', 3]]],
  ['The mill wheel', 'nord', 'The old one turned for a hundred and twelve years. We are not in a hurry, but the flour is running out.', 'It creaks on the same note as the old one did. Nobody can explain it.', [['treated', 36, 'strong', 5], ['beam', 16, 'lasting', 5]]],
  ['A house for whoever comes', 'berit', 'At the crossroads. No key, a stove, and firewood for the next one.', 'There is a book on the table. The first line in it reads: thank you, it was snowing.', [['frame', 14, 'strong', 4], ['floor', 24, 'strong', 3], ['log', 16, 'lasting', 4]]],
  ['A roof for the market', 'asby', 'It has rained on eleven markets out of twelve. We are counting on the twelfth this time.', 'It has not rained since. They are a little annoyed.', [['beam', 28, 'strong', 5], ['plank', 50, 'lasting', 4]]],
  ['The lighthouse stair', 'ferry', 'Two hundred and six steps. The last keeper knew each of them by its sound.', 'The new keeper has begun to learn them. Number forty-four is a B flat.', [['floor', 70, 'strong', 5], ['dry', 30, 'strong', 4]]],
  ['An orchard fence', 'lund', 'Against deer. We know that it will not work, but it should look as if we had tried.', 'The deer walk round it, and look as if they were impressed.', [['log', 50, 'lasting', 5]]],
  ['A stage in the hills', 'halden', 'For whoever has something to say. Or to sing. Preferably to sing.', 'The first to stand there was a goat. It was a success.', [['treated', 60, 'lasting', 5], ['dry', 30, 'beauty', 3]]],
];
// Two voices that are to be heard together. [name, voices, how many, text, done]
export const SEASON_SHOWS = [
  ['Snow Light', ['light', 'cool'], 5, 'For a room to the north, where the sun only comes by on errands.', 'People took off their gloves without noticing it.'],
  ['Embers', ['dark', 'warm'], 5, 'It has burned down, and nobody wants to go to bed.', 'The guard has moved a chair in there. For the visitors, they say.'],
  ['The Kitchen at Five', ['warm', 'rustic'], 6, 'Somebody is up before all the others, and is trying to be quiet.', 'Two people stood there and remembered the same grandmother. They were not related.'],
  ['Still Water', ['cool', 'quiet'], 5, 'As when one has thrown the stone, and the rings have gone.', 'A child whispered in there. The first time ever, said the father.'],
  ['The Fiddler’s House', ['lively', 'rustic'], 6, 'Nothing in it hangs straight, and everybody wants to live there.', 'Somebody brought a fiddle. Nobody had asked them to.'],
  ['Letters Never Sent', ['fine', 'quiet'], 5, 'Small things, made with great care, for somebody who does not know of it.', 'A letter was left behind on the bench. It was addressed to somebody in the same room.'],
  ['Midsummer Morning', ['light', 'lively'], 6, 'Before anybody has gone to sleep, and just as the others wake up.', 'It was hung in November. That was when it was needed.'],
  ['The Smith’s Daughter', ['dark', 'rustic'], 5, 'She wanted to work in wood. This is what we think that she made.', 'It turned out that there had been one. A great-grandchild came, and stayed all day.'],
  ['Porcelain', ['light', 'fine'], 5, 'Wood that makes one hold one’s breath.', 'Somebody asked what it was made of, and was told, and asked again.'],
  ['The Winter Harbour', ['dark', 'cool'], 5, 'The boats are up. The ropes are stiff. It is very beautiful, and one should have brought a hat.', 'They had to put out hooks for hats.'],
  ['Sunday Hands', ['warm', 'fine'], 6, 'What one makes when there is nothing that has to be done.', 'Several people went home and began on something.'],
  ['The Magpie’s Room', ['cool', 'lively'], 6, 'Everything in it has been chosen by somebody with very good eyesight and no conscience.', 'A spoon was missing for one afternoon. It came back.'],
];
