// Questions with several good answers. Now and then somebody who lives here
// would like to know what you think, and whatever you say can be seen in the
// valley from then on. No answer is better than another, nobody minds, and a
// question waits for as long as you like (docs/DESIGN.md, “What do you think?”).
//
// by     – who asks; with: somebody else who has a say, and must live here too
// ask    – the question, and `also`: what the other one says about it
// needs  – (state, rec) => can it be asked yet?
// ways   – { say: your answer, reply, says: what came of it, later: what they
//          say about it long after, put: [...], look, plant }
//   put   – things that stand somewhere from now on: { model, n, where, kind?, opts? }
//           where: home | with | cabin | between | mid | path | shore | water | fire | tree
//   look  – what it changes about boats, kilns and the like (systems/moments.js)
//   plant – young trees: { shape: ring | rows | grove, n }
const put = (model, where, n = 1, opts, kind = 'solid') => ({ model, where, n, opts, kind });
const flowers = (where, n) => put('t_bloom', where, n, undefined, 'flat');

export const MOMENTS = [
  // --- Halvard
  { id: 'boat_name', by: 'halvard', needs: (s, r) => r.n >= 3, title: 'A name for a boat',
    ask: 'She has to have a name before she has a colour. What does she look like to you?',
    ways: [
      { say: 'Red Robin', reply: 'Red Robin. Yes. She will be cheeky in a side wind. I am going for the red paint.', says: 'Halvard’s boats are red from now on, all of them called Robin', later: 'Red Robin took me out and back again before breakfast. She knows her name.', look: { hull: '#c65b45' } },
      { say: 'Evening', reply: 'Evening. That was quiet of you. Blue, then, the kind that is almost no colour at all.', says: 'Halvard’s boats are evening blue from now on', later: 'You cannot see Evening after sunset. I have rowed past her twice, looking for her.', look: { hull: '#4f6f96' } },
      { say: 'Moss', reply: 'Moss! A boat that is called something from the forest. My father would have sat down.', says: 'Halvard’s boats are moss green from now on', later: 'A frog has moved in under the seat of Moss. I did not have the heart.', look: { hull: '#7a9a55' } },
    ] },
  { id: 'shore_light', by: 'halvard', needs: (s, r) => r.n >= 5, title: 'The dark by the water',
    ask: 'It is dark down by the water at night. I have been thinking that one should do something about it. Or not.',
    ways: [
      { say: 'Lights on the water', reply: 'Floating ones. I have some old net floats that have not had anything to do for years.', says: 'small lights float on the water', later: 'I count the lights before I go to bed. There is always one that has wandered off.', put: [put('t_float', 'water', 4, undefined, 'water')] },
      { say: 'Lamps along the shore', reply: 'So that one sees where one puts one’s feet. That is the answer of a person who has fallen in.', says: 'there are lamps along the shore', later: 'Maren says she steers by your lamps now. Maren never says thank you, so I am saying it.', put: [put('t_lamp', 'shore', 4)] },
      { say: 'Leave it dark, and put a bench there', reply: 'For the stars. Hm. I was so sure you would say lamps, and now I am glad that I asked.', says: 'there is a bench by the water, for looking up', later: 'I sat there last night and got a sore neck. It was worth it.', put: [put('t_seat', 'shore', 1)] },
    ] },
  // --- Isa
  { id: 'swarm', by: 'isa', needs: (s, r) => r.n >= 3, title: 'A swarm with plans',
    ask: 'Half of the bees want to move out! They are hanging in a tree and discussing it. Where do we tell them to go?',
    ways: [
      { say: 'To my cabin', reply: 'To you! They will be so proud. You must tell them if something important happens, they like to be told.', says: 'there are bees by your cabin', later: 'Your bees fly in a different accent from mine. I am serious. Listen.', put: [put('t_skeps', 'cabin', 1), flowers('cabin', 3)] },
      { say: 'Let them stay with you', reply: 'You mean I should build more? I wanted you to say that. I have already built more.', says: 'Isa has a whole row of hives', later: 'I have forgotten which hive is which. They have not.', put: [put('t_hives', 'home', 2, { c: 1 })] },
      { say: 'Into an old hollow trunk', reply: 'Wild ones! Then we shall never get any honey from them, and they will never need us. How lovely.', says: 'wild bees live in a hollow trunk in the woods', later: 'I walked past the hollow trunk. They did not know me at all. It was wonderful.', put: [put('t_hollow', 'tree', 1), flowers('tree', 2)] },
    ] },
  { id: 'seeds', by: 'isa', needs: (s, r) => r.n >= 4, title: 'A pocketful of seeds',
    ask: 'I have a whole pocket of flower seeds, and the pocket has a hole. So it is a little urgent. Where?',
    ways: [
      { say: 'Along the path between us', reply: 'Then I shall always know the way to you! And the other way round.', says: 'flowers grow along the way between you and Isa', later: 'I walked to you by the flowers in the dark. I only went wrong once.', put: [flowers('between', 9)] },
      { say: 'By the water', reply: 'So that there are two of each. One up, and one upside down.', says: 'flowers grow by the water', later: 'The bees go down to look at themselves. I do not say anything about it.', put: [flowers('shore', 9)] },
      { say: 'Around the fire', reply: 'Flowers where everybody sits! We shall have petals in the porridge.', says: 'flowers grow around the campfire', later: 'Somebody fell asleep by the fire and woke up with a bee on their nose. It was me.', put: [flowers('fire', 8)] },
    ] },
  // --- Tobben
  { id: 'six_lamps', by: 'tobben', needs: (s, r) => r.n >= 3, title: 'Lamps left over',
    ask: 'I made six lamps too many. Counted in the night, that was the mistake. Where would you like to see at night?',
    ways: [
      { say: 'Around my cabin', reply: 'Good. Then I can see from here that you are at home.', says: 'there are lamps around your cabin', later: 'I look over at your lamps at about three. Then I know that everything is in its place.', put: [put('t_lamp', 'cabin', 5)] },
      { say: 'All the way between us', reply: 'So that one can come and go. That is what I hoped, but one should not say that kind of thing first.', says: 'lamps light the way between you and Tobben', later: 'Nobody has got lost since you put the lamps there. Except Sölve, and that was in the daytime.', put: [put('t_lamp', 'between', 6)] },
      { say: 'Out among the trees', reply: 'For nobody? For the owls, then. I like that. It is a good thing to do with a lamp.', says: 'a few lamps burn out among the trees', later: 'There is a deer that stands by the third lamp every night. I think it reads.', put: [put('t_lamp', 'tree', 5)] },
    ] },
  { id: 'warm_stones', by: 'tobben', needs: (s, r) => r.n >= 5, title: 'Heat to spare',
    ask: 'The kiln gives off more warmth than I need. It seems a pity to heat the sky. What would you do with it?',
    ways: [
      { say: 'Bake bread', reply: 'Bread. I have not baked since my mother’s time. She said I kneaded as if I had lost something in it.', says: 'Tobben has built a baking oven', later: 'The third loaf was bread. The first two I am using as doorstops.', put: [put('t_oven', 'home', 1)] },
      { say: 'A warm bench for everybody', reply: 'Stones along the back, and the warmth goes through. People will sit down and never leave. Good.', says: 'there is a warm bench by the kiln', later: 'I found a hedgehog on the warm bench. It did not move over, so I stood.', put: [put('t_warmseat', 'home', 1), put('t_lamp', 'home', 1)] },
      { say: 'A sauna by the water', reply: 'I shall say that it was your idea. Halvard will pretend not to want to, and then be there first.', says: 'there is a sauna by the water', later: 'The sauna is warm on evenings that end in y. Bring your own towel.', put: [put('t_sauna', 'shore', 1)] },
    ] },
  // --- Raskin
  { id: 'shape', by: 'raskin', needs: (s, r) => r.n >= 3, title: 'Twelve young trees',
    ask: 'I have twelve young trees in pots, and they have started to lean towards the door. How shall they stand?',
    ways: [
      { say: 'In a ring', reply: 'A room without a roof. In ten years somebody will find it and wonder who thought of that.', says: 'a ring of young trees has been planted', later: 'I stood in the middle of the ring. It is so quiet in there, and they are only this tall.', plant: { shape: 'ring', n: 10 } },
      { say: 'In two rows, with a way between', reply: 'An avenue! I have been against avenues all my life. I must have been waiting for somebody to ask me nicely.', says: 'two rows of young trees lead towards your cabin', later: 'People walk slower between the rows. Have you noticed? They do not know it themselves.', plant: { shape: 'rows', n: 10 } },
      { say: 'Wherever they like', reply: 'I threw a hat for each of them. That is the way the wind does it, only without the hat.', says: 'a small wood has been planted, any old how', later: 'You can already not see that anybody planted it. That is the finest thing I know.', plant: { shape: 'grove', n: 12 } },
    ] },
  { id: 'old_one', by: 'raskin', needs: (s, r) => r.n >= 5 && s.trees.some((t) => t.stage >= 3 && !t.stump), title: 'The one that stays',
    ask: 'I think there should be one tree in every wood that everybody has agreed on. What shall we do for ours?',
    ways: [
      { say: 'A ring of stones around it', reply: 'So that one walks round it, and looks up on the way. Good. I shall carry the small ones.', says: 'one of the big trees has a ring of stones', later: 'I moved one of the stones a little and got a bad conscience, so I moved it back.', put: [put('t_stones', 'tree', 1), put('t_ribbon', 'tree', 1)] },
      { say: 'A seat under it', reply: 'Somebody planted it to sit under, you know. They simply did not have the time to wait.', says: 'there is a seat under one of the big trees', later: 'I sat under it in the rain and stayed dry for nearly an hour. Then we both gave up.', put: [put('t_crooked', 'tree', 1)] },
      { say: 'Ribbons in the branches', reply: 'One for each of us. And one extra, for whoever comes later.', says: 'there are ribbons by one of the big trees', later: 'A bird has built a nest with your ribbon in it. I could not be prouder if I had laid the eggs.', put: [put('t_ribbon', 'tree', 3)] },
    ] },
  // --- Sölve
  { id: 'big_one', by: 'solve', needs: (s, r) => r.n >= 3, title: 'The big one',
    ask: 'I have got a REALLY big log. Master says a big log is a question. So: who shall it be?',
    ways: [
      { say: 'Whoever lived here before', reply: 'Ember! With the axe! I have never seen them, so I shall have to make the back of the head very good.', says: 'a carved forester stands by your cabin, with an axe', later: 'I turned the statue so that it looks at your door. It seemed worried otherwise.', put: [put('t_ember', 'cabin', 1)] },
      { say: 'A bear', reply: 'A BEAR! There are none here. So nobody can say that it is wrong!', says: 'a wooden bear stands among the trees', later: 'Old Halvard said good evening to the bear, and then said that nobody had said anything. I heard it!', put: [put('t_bear', 'tree', 1)] },
      { say: 'You', reply: 'Me? But then… everybody would have to look at me. All right. I shall do it with my eyes shut.', says: 'a wooden Sölve waves by the house', later: 'Somebody has put a hat on wooden me. It suits it better than it suits me.', put: [put('t_wave', 'home', 1)] },
    ] },
  { id: 'signpost', by: 'solve', needs: (s, r) => r.n >= 4, title: 'What the sign says',
    ask: 'I have made a signpost! With an arrow! It is only that I do not know what it should say.',
    ways: [
      { say: '“Home”', reply: 'And the arrow points to you! Or to me, if one comes from the other side. It works from both sides!', says: 'a sign says “Home”', later: 'I followed my own sign yesterday, to see if it works. I ended up at your place. Hello!', put: [put('t_sign', 'between', 1, { of: 'house', words: 'Home' })] },
      { say: '“Slowly: snails”', reply: 'Yes! They have no sign at all! Nobody thinks of them!', says: 'a sign says “Slowly: snails”', later: 'I saw Raskin walk on tiptoe past the snail sign. For quite a long way.', put: [put('t_sign', 'path', 1, { of: 'snail', words: 'Slowly: snails' })] },
      { say: '“You are nearly there”', reply: 'It does not say where! So it is always true! Did you think of that yourself?', says: 'a sign says “You are nearly there”', later: 'Maren says your sign is the kindest thing that anybody has nailed to a post.', put: [put('t_sign', 'shore', 1, { of: 'heart', words: 'You are nearly there' })] },
    ] },
  // --- Two who do not quite agree
  { id: 'smoke_bees', by: 'tobben', with: 'isa', title: 'Smoke and bees',
    ask: 'My smoke goes over to Isa when the wind is wrong. Not a word about it from over there. That is how I know.', also: 'They cough! I did not know that they could! But Tobben has to have a kiln, that is what Tobben is.',
    ways: [
      { say: 'Burn only at night', reply: 'When they are asleep. I am awake then in any case. Nobody has ever arranged a thing so well.', says: 'the kilns smoke only at night', later: 'The bees sleep and I burn. We meet in the doorway at six, like a family.', look: { nightSmoke: true }, put: [flowers('with', 2)] },
      { say: 'Plant flowers in between', reply: 'A hedge of flowers for the smoke to lose its way in. Isa has already gone for the seeds.', says: 'a band of flowers grows between Tobben and Isa', later: 'I go round by the flowers with the barrow, not to run them over. It takes twice as long. I do not mind it.', put: [flowers('mid', 10)] },
      { say: 'Give the bees a house at Tobben’s', reply: 'Bees. At mine. Well. If they want to see how it is done.', says: 'there is a hive at Tobben’s, too', later: 'My bees are black with soot and in very good spirits. I have named them. All of them.', put: [put('t_skeps', 'home', 1), flowers('home', 2)] },
    ] },
  { id: 'mast', by: 'halvard', with: 'raskin', title: 'The straightest pine',
    ask: 'There is a pine up there as straight as a word. It is a mast. It has been one all its life.', also: 'It is a TREE. It has been one all its life. But I would like to hear what you say.',
    ways: [
      { say: 'Let it stand', reply: 'Then it stands. I shall go and look at it on Sundays, as others go to church.', says: 'the straightest pine has a ribbon, and a seat to look at it from', later: 'I was up and looked at my pine. Raskin was there already. We did not say anything.', put: [put('t_ribbon', 'tree', 1), put('t_seat', 'tree', 1)] },
      { say: 'Raise it as a flagpole for all of us', reply: 'A mast on land, with a whole valley for a boat. Raskin has gone quiet, and I think it is the good kind.', says: 'a tall mast with a pennant stands by your cabin', later: 'I look at the pennant in the morning, and then I know what kind of weather we are going to talk about.', put: [put('t_mast', 'cabin', 1)] },
      { say: 'Take it, and plant ten for it', reply: 'Ten for one. Raskin shook my hand so hard that I shall have to row with the other one.', says: 'ten young trees stand where one was taken, and there is a mast by the water', later: 'I say hello to the ten small masts when I walk past. They wave.', put: [put('t_mast', 'shore', 1)], plant: { shape: 'grove', n: 10 } },
    ] },
  { id: 'flower_boat', by: 'isa', with: 'halvard', title: 'A boat full of flowers',
    ask: 'Halvard has an old boat that leaks! It is the exact size of a flower bed! Do you see where I am going with this?', also: 'A boat is a boat until somebody plants tulips in it. After that I do not know what it is.',
    ways: [
      { say: 'Fill it with flowers', reply: 'It will be the first boat that anybody has ever watered from the inside on purpose!', says: 'an old boat stands on land, full of flowers', later: 'Halvard comes by and bails the flower boat when nobody is looking. Bailing it with a full can, that is. It is called watering.', put: [put('t_flowerboat', 'mid', 1)] },
      { say: 'Mend it, and give it a wreath', reply: 'Both! A boat with a wreath round its neck, like a cow at midsummer!', says: 'every boat has a wreath at the bow', later: 'I changed the wreaths yesterday. I fell in only once.', look: { wreath: true } },
      { say: 'Turn it over and make a roof of it', reply: 'A small house to sit in when it rains! And you can still hear that it is a boat, if you knock.', says: 'an old boat has become the roof of a shelter', later: 'I sat under the boat all through the rain. It is the first time it has kept anybody dry.', put: [put('t_boatroof', 'shore', 1)] },
    ] },
  { id: 'landing', by: 'halvard', with: 'tobben', title: 'Down by the shore',
    ask: 'Tobben and I have some timber over, and we have come as far as this: it is to stand by the water. No further.', also: 'It was a nice evening, though.',
    ways: [
      { say: 'A smokehouse, for the nets that come up empty', reply: 'Then we can smoke cheese! And nobody has to know that we did not get any fish.', says: 'there is a smokehouse by the water', later: 'We smoked a cheese, a potato and a sock. The sock was a mistake. The cheese was not.', put: [put('t_smokehouse', 'shore', 1)] },
      { say: 'A long bench for everybody', reply: 'Long enough for all of us, and one more. There must always be one more.', says: 'there is a long bench by the water', later: 'Four of us sat on the bench last night and nobody said a word until it was time to go. Best evening this year.', put: [put('t_seat', 'shore', 2)] },
      { say: 'A fire on the shore', reply: 'So that whoever is out can see where in is. Tobben is already carrying stones.', says: 'a small fire burns on the shore', later: 'I saw the shore fire from far out. I was not lost. But I could have been, and it would not have mattered.', put: [put('t_shorefire', 'shore', 1), put('t_seat', 'shore', 1)] },
    ] },
  { id: 'figurehead', by: 'solve', with: 'halvard', title: 'Somebody at the front',
    ask: 'Halvard says I may carve a figurehead! For all of the boats! It has to be somebody who can stand to get wet.', also: 'It has to be somebody who looks where we are going. That is all I ask.',
    ways: [
      { say: 'A goose', reply: 'It is already angry with the water! It will clear the way!', says: 'the boats have a goose at the bow', later: 'The real geese row after the goose boat in a line. Halvard feels like an admiral.', look: { figure: 'goose' } },
      { say: 'An otter', reply: 'It will look as if it is about to dive in all the time. Halvard will have to hold it by the tail.', says: 'the boats have an otter at the bow', later: 'An otter came and sat beside the wooden otter. For a long time. Then it swam off and fetched another one.', look: { figure: 'otter' } },
      { say: 'A potato', reply: 'You REMEMBER! Oh, Master is going to be so cross. I am starting straight away.', says: 'the boats have a potato at the bow', later: 'Maren asked who the person on the boat is. I said it is a potato. The answer was: it looks experienced.', look: { figure: 'potato' } },
    ] },
  { id: 'meadow', by: 'raskin', with: 'isa', title: 'Meadow or wood',
    ask: 'Here is an open spot. I say: trees. Isa says: meadow. We have been at it since breakfast, and it has been a very good breakfast.', also: 'If there are trees everywhere, there is no edge! And everything nice happens at the edge!',
    ways: [
      { say: 'Meadow', reply: 'Meadow, then. I shall scythe it once a year and grumble, so that Isa has something to be happy about.', says: 'there is a meadow full of flowers', later: 'I lay down in the meadow, only to see what the fuss is about. It got late.', put: [flowers('mid', 12)] },
      { say: 'Trees', reply: 'Ha! But I shall plant them far apart, so that Isa can have some light. Do not say that I said so.', says: 'a small wood is growing up between Raskin and Isa', later: 'Isa has hung something in every one of my trees. I have decided not to ask.', plant: { shape: 'grove', n: 9, where: 'mid' } },
      { say: 'Apple trees, with flowers under', reply: 'Trees that flower! Why did neither of us… No. We shall say that it was what we meant all along.', says: 'an orchard with flowers under the trees', later: 'Isa got the blossom and I got the trees. Now we argue about the apples.', put: [put('t_apple', 'mid', 3), flowers('mid', 5)] },
    ] },
  { id: 'honey_bear', by: 'solve', with: 'isa', title: 'Something for the bees',
    ask: 'I want to make something for Isa’s bees! They are so many, and nobody ever carves anything for them!', also: 'They have never had a present! They have talked of nothing else since!',
    ways: [
      { say: 'A hive that looks like a bear', reply: 'And they live in its TUMMY! And the honey comes from a bear, for once, instead of the other way round!', says: 'there is a hive in the shape of a bear', later: 'The bees go in through the mouth of the bear. It looks as if it is singing.', put: [put('t_bearhive', 'with', 1)] },
      { say: 'A scarecrow, to keep them company', reply: 'With arms out! So that they can sit on it! I shall borrow a hat from Tobben. Tobben does not know yet.', says: 'a scarecrow stands among the flowers', later: 'Tobben found the hat again, and looked at the scarecrow for a long while. Now it has a scarf as well.', put: [put('t_scarecrow', 'with', 1), flowers('with', 3)] },
      { say: 'A drinking place', reply: 'With small stones to stand on, so that nobody drowns. I am going to make them all a stone each.', says: 'there is a drinking bowl for bees and birds', later: 'I counted eleven bees, two robins and a hedgehog at the bowl. The hedgehog went first.', put: [put('t_bath', 'mid', 1), flowers('mid', 3)] },
    ] },
  { id: 'fallen', by: 'raskin', with: 'tobben', title: 'The oak that lay down',
    ask: 'An old oak has lain down to rest. I want to leave it. Tobben looks at it as others look at a cake.', also: 'It is nineteen sacks. I only say what I see. But I can also see a tree.',
    ways: [
      { say: 'Let it lie', reply: 'It will be full of beetles by spring. Nobody has been given a finer present than a beetle with an oak.', says: 'a fallen oak lies among the trees, and mushrooms grow on it', later: 'Something has moved into the oak. I heard it snore.', put: [put('t_fallen', 'tree', 1)] },
      { say: 'Half each', reply: 'Tobben sawed exactly in the middle and then gave me the bigger half. One gets quite moved.', says: 'half the oak lies with its mushrooms, and half has become stacks of wood', later: 'My half has got mushrooms on it. Tobben’s half has got Tobben on it, most evenings.', put: [put('t_fallen', 'home', 1), put('t_stack', 'with', 2)] },
      { say: 'Make a table of it, for all of us', reply: 'One table that everybody has room at. Yes. Then it is still standing, in a way.', says: 'a long table of oak stands by the fire', later: 'I found my place at the table without thinking. It is the one by the knot.', put: [put('t_feast', 'fire', 1)] },
    ] },
  { id: 'potatoes', by: 'tobben', with: 'solve', title: 'A box of potatoes',
    ask: 'Sölve has given me a box. Carvings that turned out as potatoes, to burn. I have had it for a week. I cannot do it.', also: 'They burn very well! Master said so! That was the only thing that Master said about them.',
    ways: [
      { say: 'Stand them along the path', reply: 'In a row. So that they can see people. I shall sweep there on Fridays.', says: 'wooden potatoes stand along the path', later: 'I have begun to nod to the potatoes. The second one from the left is good company.', put: [put('t_potatoes', 'path', 4)] },
      { say: 'Build them a wall of their own', reply: 'A gallery. I have been to one. It was warm, and nobody asked what one was doing there.', says: 'the potatoes have a gallery', later: 'Sölve explained number four to me for an hour. I understand it now. It is about being a potato.', put: [put('t_gallery', 'mid', 1)] },
      { say: 'Bake real potatoes, and keep these', reply: 'In the embers, with salt. And these can lie on the shelf and learn how it is done.', says: 'there is an oven at Tobben’s, with a very small audience', later: 'We bake on Thursdays. The wooden ones have front row seats.', put: [put('t_oven', 'home', 1), put('t_potatoes', 'home', 1)] },
    ] },
  { id: 'face', by: 'solve', with: 'raskin', title: 'The tree with a face',
    ask: 'I have found a tree that has a FACE! It is nearly there! It only needs a nose. Raskin has gone quite red.', also: 'You do not carve in somebody who is alive. But the nose, I must admit, is missing.',
    ways: [
      { say: 'Carve the face in a stump instead', reply: 'It was a bit sad about being a stump, I think. Not any more!', says: 'a stump among the trees has a face', later: 'I changed the face on the stump a little. It had begun to look as if it knew something.', put: [put('t_face', 'tree', 1)] },
      { say: 'Hang a wooden nose on it', reply: 'So that it can take it off when it wants to be a tree! Raskin laughed so much that we both had to hold on to it.', says: 'masks with large noses hang among the trees', later: 'The nose was gone in the morning and hung on another tree. I did not do it. Raskin says that Raskin did not do it.', put: [put('t_mask', 'tree', 3)] },
      { say: 'Ask the tree', reply: 'I did. We sat there until it got dark. It did not say no, so I am going to ask again tomorrow.', says: 'there is a small stool in front of a tree', later: 'The tree has not answered yet. But I have got really good at sitting.', put: [put('t_stool', 'tree', 1), put('t_ribbon', 'tree', 1)] },
    ] },
];
export const MOMENT_BY_ID = Object.fromEntries(MOMENTS.map((m) => [m.id, m]));
export const FIRST_ASK = 200;   // seconds of play after somebody moved in
export const ASK_EVERY = 420;   // and between one question and the next

// The evening everybody comes. First when two have settled, then once a year.
export const FEAST = {
  title: 'An evening for everybody', needs: 2,
  ask: 'We have been talking, all of us who live here. There should be an evening when everybody comes. It is your valley, so you have to say what kind.',
  ways: [
    { key: 'lights', say: 'Lights everywhere', reply: 'Lights on poles and lights on the water. Tell nobody how many. We start tomorrow, when the sun goes down.', says: 'The evening of lights' },
    { key: 'dance', say: 'Dancing', reply: 'Round the fire, and round once more. Nobody has to be good at it. We start tomorrow, when the sun goes down.', says: 'The evening of dancing' },
    { key: 'table', say: 'A long table', reply: 'Everybody brings one thing, and nobody says what. We start tomorrow, when the sun goes down.', says: 'The evening of the long table' },
  ],
  again: 'It is that time of the year again! The evening when everybody comes. What kind shall it be this time?',
  lines: [
    'I have not laughed so much since the thing with the ladder.', 'You did this, do you know that? You put up one house, and then this.',
    'Do not go to bed yet. This is the best bit.', 'I brought the good cheese. Shh. It is under the hat.', 'If anybody asks, I was the one who started singing.',
    'I shall think of this when it rains.', 'There are more of us than last time. Or else some of us are moving about.',
  ],
};
