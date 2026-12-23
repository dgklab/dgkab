// No two days alike. Once somebody has moved in there is something small going
// on in the valley nearly every day: something lost, tracks that lead away, a
// pile of leaves. Each is something to do that is not felling, making or
// building. It is there until the next morning, and whatever you do not get
// round to comes back another day (docs/DESIGN.md, “No two days alike”).
//
// kind   – find     something small lies out there; `hint` says where
//          trail    follow the tracks; more of them show as you go
//          collect  several of the same, here and there
//          steps    a little more each time you touch it
//          one      one thing to have a look at
//          swap     take one of several
// who    – must live here (and has something to say); seasons, needs: when
// spots  – [{ model, n, where, kind?, opts? }] as in data/moments.js
// told   – what the morning says; hint: a line more; done: what comes of it
// lines  – for collect and steps: what you see on the way
// gift   – items for your trouble, small ones
const at = (model, where, n = 1, opts, kind = 'solid') => ({ model, where, n, opts, kind });

export const DAYS = [
  // --- Lost
  { id: 'key', kind: 'find', who: 'solve', title: 'Sölve has lost the key', hint: 'It was there when I looked at the ducks. And then I ran!', spots: [at('t_lost', 'shore', 1, { of: 'key' }, 'flat')],
    done: 'You FOUND it! It was in the grass the whole time! Then the door was open all night, and nobody came in. That is almost a bit sad.', gift: { resin: 2 } },
  { id: 'glasses', kind: 'find', who: 'raskin', title: 'Raskin cannot find the glasses', hint: 'I took them off to look at something close by. A tree, I should think. I cannot be more exact, for obvious reasons.', spots: [at('t_lost', 'tree', 1, { of: 'glasses' }, 'flat')],
    done: 'There you are! I have been talking to a bush since breakfast. It was a good talk, but I had my suspicions.', gift: { oak_seed: 2, birch_seed: 2 } },
  { id: 'mitten', kind: 'find', who: 'tobben', seasons: ['autumn', 'winter'], title: 'Tobben has one mitten', hint: 'The other one went off on its own somewhere along the path. It has always been the lively one.', spots: [at('t_lost', 'between', 1, { of: 'mitten' }, 'flat')],
    done: 'Look at that. Both of them home. I shall put them close together tonight, so that they can talk.', gift: { kindling: 3 } },
  { id: 'float', kind: 'find', who: 'halvard', title: 'One of Halvard’s floats is gone', hint: 'A red one. The wind took it, and the wind goes down to the water like everybody else.', spots: [at('t_lost', 'shore', 1, { of: 'float' }, 'flat')],
    done: 'That is the one. My grandfather painted it. The other thirty are only floats, but that one is a relative.', gift: { cord: 3 } },
  { id: 'queen', kind: 'find', who: 'isa', seasons: ['spring', 'summer'], title: 'The queen has gone for a walk', hint: 'She likes to be a bit by herself, among the trees. Look for a flower that hums. And bow, please, if you can.', spots: [at('t_lost', 'tree', 1, { of: 'queen' }, 'flat')],
    done: 'There she is! Did she say anything? No. She never does. But she turned round twice, and that means that she likes you.', gift: { cord: 2, resin: 1 } },
  // --- Tracks
  { id: 'tin', kind: 'trail', title: 'Somebody has walked here in the night', hint: 'Small steps, one after the other, away from your door.', spots: [at('t_step', 'trail', 11, { of: 'boot' }, 'flat'), at('t_tin', 'end')],
    done: 'The tracks stop at a tin box under a stone. In it: three buttons, a blue feather and a note. “For whoever looks. Put something in for the next one.” You put in a pine cone.', gift: { cord: 1, resin: 1 } },
  { id: 'hedgehog_home', kind: 'trail', seasons: ['spring', 'summer', 'autumn'], title: 'Very small tracks by the door', hint: 'Four toes, and something has dragged a leaf along.', spots: [at('t_step', 'trail', 10, { of: 'paw' }, 'flat'), at('t_nest', 'end')],
    done: 'A nest of leaves, and four small hedgehogs asleep in it with their noses in the same direction. You stand still for a while. Then you go away on tiptoe.' },
  { id: 'asleep', kind: 'trail', who: 'solve', seasons: ['spring', 'summer', 'autumn'], title: 'A trail of wood shavings', hint: 'It starts by the cabin and does not go straight.', spots: [at('t_step', 'trail', 11, { of: 'shaving' }, 'flat'), at('t_napping', 'end')],
    done: 'At the end of it lies a hat, a half-finished duck and a blanket. Sölve was carving while walking, sat down for a moment, and has now gone home without any of it. The duck is very good.', gift: { branch: 4 } },
  { id: 'snow_tracks', kind: 'trail', seasons: ['winter'], title: 'Tracks in the snow', hint: 'Two long and two short. Somebody has been in a hurry, and then not at all.', spots: [at('t_step', 'trail', 12, { of: 'hare' }, 'flat'), at('t_snowhare', 'end')],
    done: 'Somebody has built a hare of snow, exactly where the tracks end. So either a hare became snow, or somebody has been very clever.' },
  // --- Here and there
  { id: 'leaves', kind: 'collect', seasons: ['autumn'], title: 'Somebody has raked the leaves', hint: 'Into large, tidy piles. Nobody is looking.', spots: [at('t_leaves', 'cabin', 3)], fx: 'leaves', jump: true,
    lines: ['You jump. There are leaves in your hat, and one in your ear.', 'You jump again. This pile had an apple in it.'], done: 'And the last one! There is not a tidy pile left in the valley. Whoever raked them has begun again already, whistling.', gift: { birch_seed: 1, oak_seed: 1 } },
  { id: 'eggs', kind: 'collect', seasons: ['spring'], title: 'Painted eggs', hint: 'Somebody has hidden five of them around your cabin, and not very well.', spots: [at('t_egg', 'cabin', 5, undefined, 'flat')], fx: 'sparkle', take: true,
    lines: ['A blue one, with dots.', 'A yellow one. Somebody has written “too easy” on it.', 'A striped one, still warm from somebody’s pocket.', 'A green one, that was nearly grass.'], done: 'The last is not painted at all. There is a bird looking at you. You put it back, very carefully.', gift: { cord: 1, resin: 2 } },
  { id: 'hats', kind: 'collect', title: 'There are hats everywhere', hint: 'On stumps, mostly. Nobody will say who did it.', spots: [at('t_hat', 'far', 4)], fx: 'sparkle', take: true,
    lines: ['You try it on. Too small, and very dignified.', 'This one has a feather in it, and a ticket for a boat that does not go any more.', 'You bow to it, to be on the safe side.'], done: 'You hang all four on the pegs by your door, for whoever needs one. The next morning they are gone, and there is a cheese.', gift: { cord: 2 } },
  { id: 'pumpkins', kind: 'collect', seasons: ['autumn'], title: 'Squash with faces', hint: 'Isa grew them, Sölve cut them, nobody admits it. They only need somebody with a light.', spots: [at('t_pumpkin', 'cabin', 4)], fx: 'glow',
    lines: ['This one looks surprised to be lit.', 'This one laughs, with one tooth.', 'This one is trying to look dangerous. It is not going well.'], done: 'All four are lit. The last one looks a good deal like you.' },
  { id: 'ice_lights', kind: 'collect', seasons: ['winter'], title: 'Lanterns made of ice', hint: 'Somebody has left buckets out in the cold, and turned them over this morning. The candles are inside.', spots: [at('t_icelight', 'cabin', 5)], fx: 'glow',
    lines: ['The light goes blue in the ice, and then yellow.', 'There is a leaf frozen into this one, and a very small bubble.', 'It crackles a little, as if it were talking.', 'This one leans. It looks better for it.'], done: 'Five lights in the snow. One can see them from the other side of the water, somebody says.' },
  // --- A little more each time
  { id: 'snow_person', kind: 'steps', n: 4, seasons: ['winter'], title: 'The snow is just right', hint: 'It packs. Somebody has already rolled the first ball, and then gone in to get warm.', spots: [at('t_snowperson', 'cabin')], fx: 'snow',
    lines: ['You roll one more, and lift it up. That was heavier than it looked.', 'A head! And two stones that look at you.', 'A nose, and arms of birch.'], done: 'And your spare hat. It stands there and looks out over the valley, just as you do.' },
  { id: 'cairn', kind: 'steps', n: 3, lasts: true, title: 'A small tower of stones', hint: 'Down by the water. There is room for one more on top.', spots: [at('t_cairn', 'shore')], fx: 'stone',
    lines: ['You choose a flat one, and hold your breath.', 'And one more. It leans a little to the left, like everybody here.'], done: 'And a small one, for the top. You go backwards for the first few steps. It stands. It may as well go on standing.' },
  { id: 'swing', kind: 'steps', n: 3, lasts: true, title: 'Two posts, a beam and two ropes', hint: 'And beside them lies a plank with two holes. It is as if somebody were trying to tell you something.', spots: [at('t_swing', 'cabin')], fx: 'sparkle',
    lines: ['You thread the rope through. One knot, and one more, because of your weight.', 'You sit down on it, carefully. Then not so carefully.'], done: 'Higher! One can see the water from up here. In the evening somebody else is on it, who thought that nobody saw.' },
  // --- To have a look at
  { id: 'washing', kind: 'one', two: true, title: 'It is washing day', hint: 'There is a line up, and the whole valley is hanging on it.', spots: [at('t_washing', 'mid')],
    done: 'Halvard’s kind of blue, Isa’s kind of white, and one sock that nobody will answer for. It smells of soap and birch. You straighten a sleeve in passing.' },
  { id: 'kite', kind: 'one', who: 'solve', seasons: ['spring', 'summer', 'autumn'], title: 'There is a kite in a tree', hint: 'I only wanted to see how high it goes! That high.', spots: [at('t_kitestuck', 'tree')], then: at('t_kite', 'cabin'), fx: 'sparkle',
    done: 'You did it! Now we fly it from HERE, where there are no trees. Fewer trees. Look at it! It is looking at us!' },
  { id: 'initial', kind: 'one', title: 'Something is written on the ground', hint: 'In pine cones, somewhere by your cabin.', spots: [at('t_initial', 'cabin')],
    done: 'It is your letter, the first one in your name, laid in pine cones. It must have taken all morning. There is one cone too many beside it, in case the wind takes one.', gift: { pine_seed: 3 } },
  { id: 'tiny_door', kind: 'one', lasts: true, title: 'There is a door in a tree', hint: 'It is not much higher than your boot. Were you to say that it was not there yesterday, you would be right.', spots: [at('t_tinydoor', 'tree')],
    done: 'You knock with one finger. Nobody opens. But the step has been swept, and there is a light on.' },
  { id: 'parcel', kind: 'one', title: 'A parcel by your door', hint: 'Brown paper, and a knot that somebody was proud of.', spots: [at('t_parcel', 'cabin')], take: true, fx: 'sparkle',
    done: 'Resin, cord, and a card: “It was over. You know how it is. / A neighbour.” Nobody here has nothing over by chance. You keep the paper.', gift: { resin: 3, cord: 3, varnish: 1 } },
  { id: 'picnic', kind: 'one', two: true, seasons: ['spring', 'summer'], title: 'There is a blanket on the grass', hint: 'And a basket, and more plates than there are people.', spots: [at('t_picnic', 'mid')], sit: true,
    done: 'They have kept a place for you. There is bread, and something yellow, and an argument about clouds. You are asked to settle it. It is a sheep.' },
  // --- Only on a day unlike the others (data/skies.js)
  { id: 'fog_bell', sky: true, kind: 'steps', n: 3, title: 'Somebody is out there', hint: 'There is the sound of oars in the fog, first on the left, and then on the left again. There is a bell on a post by the water.', spots: [at('t_fogbell', 'shore')], fx: 'sparkle',
    lines: ['You ring. The oars stop. Then somebody calls: “Again!”', 'You ring once more. It is nearer now, and there is a small light.'], done: 'A boat glides in, with somebody in it whom nobody knows. “I was on my way somewhere else,” says the stranger, “but this looks better.” Something warm is drunk, a jar is left on the stone, and when the fog lifts there is only the water.', gift: { varnish: 1, cord: 2 } },
  { id: 'wind_pages', sky: true, kind: 'collect', title: 'There are pages in the air', hint: 'Somebody’s letter has blown open, and come down here and there. The pages are not in order.', spots: [at('t_page', 'far', 4, undefined, 'flat')], fx: 'sparkle', take: true,
    lines: ['“… and then, of course, there was the goose.” That is the whole page.', '“Dear you,” it says at the top of this one, and then there is a large blot.', '“… so I never moved away after all.” You read that one twice.'], done: '“… and if you should find this, come by. You will know the door.” It is not signed. You put the pages in order, and they are just as good in any other.', gift: { cord: 2 } },
  { id: 'last_clock', sky: true, kind: 'steps', n: 3, title: 'One is left', hint: 'A single dandelion by your cabin has kept all its hair. It seems to be waiting for somebody.', spots: [at('t_clock', 'cabin')], fx: 'sparkle',
    lines: ['You blow. Half of it goes. You wished for something, and that is nobody’s business.', 'You blow again. One seed stays on, out of stubbornness.'], done: 'You leave the last one where it is. It may have a wish of its own.' },
  { id: 'one_goose', sky: true, kind: 'one', title: 'One of them came down', hint: 'It is standing by the water, looking as if that had been the plan.', spots: [at('t_goose', 'shore')], take: true, fx: 'sparkle',
    done: 'It eats out of your hand, looks you over, and tells you something long and important. Then it runs, and flies, and up there the others make room.' },
  { id: 'fallen_star', sky: true, kind: 'find', lasts: true, title: 'Something came down in the night', hint: 'Behind the trees somewhere. The grass round it is still warm.', spots: [at('t_star', 'far')], fx: 'glow',
    done: 'It is hardly bigger than a hat, and it brightens when you come near, as if it had been waiting to be found. You let it lie where it fell. That was its own choice, after all.' },
  { id: 'lie_down', sky: true, kind: 'one', title: 'A place to lie down', hint: 'Somebody has put out furs in the snow, and a pot of something hot with a lid on.', spots: [at('t_furs', 'cabin')], sit: true,
    done: 'You lie on your back. After a while there is somebody beside you, and then one more. Nobody says anything for as long as it lasts. It is the longest conversation you have had here.' },
  { id: 'snow_room', sky: true, kind: 'steps', n: 3, title: 'Something is humming in the snow', hint: 'There is a round drift by your cabin, which was not there yesterday.', spots: [at('t_drift', 'cabin')], fx: 'snow',
    lines: ['You dig. A window! Somebody waves with a candle.', 'You dig some more. “Mind the roof,” says somebody from inside.'], done: 'They have hollowed out a room, with a bench and a candle, and there is space for one more. It is quite warm. It will be gone tomorrow, they say, so one has to sit in it now.' },
  { id: 'moon_pail', sky: true, kind: 'one', title: 'Somebody has caught the moon', hint: 'In a bucket, by your cabin. It is still moving.', spots: [at('t_moonpail', 'cabin')], fx: 'glow',
    done: 'It lies at the bottom, trembling. You carry it down to the water, carefully, and pour it out, and there it is again, much larger. In the morning there is a note on the bucket: “Thank you for putting it back.”' },
  // --- Take one
  { id: 'swap', kind: 'swap', two: true, title: 'A table with a sign', hint: '“Take one. Leave a good word.”', spots: [at('t_swap', 'between')],
    ways: [{ say: 'The jar of varnish', gift: { varnish: 2 } }, { say: 'The bag of seeds', gift: { oak_seed: 3, cedar_seed: 2 } }, { say: 'The ball of cord', gift: { cord: 5 } }],
    done: 'You take it, and write “Good morning” on the slate. In the evening it says “Good evening” under it, in another hand.' },
];
export const DAY_BY_ID = Object.fromEntries(DAYS.map((d) => [d.id, d]));
