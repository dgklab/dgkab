// To be continued. Stories from the valley that take some days: somebody tells
// you how far it has come, asks what you would do, and does it. What you said
// is how the next part begins, and the end leaves something standing
// (docs/DESIGN.md, “To be continued”). There is never a wrong answer, and a
// story waits for as long as you like.
//
// by    – whose story it is; without it, it belongs to everybody
// tell  – four parts. The first is one text; the others have one for each
//         answer to the part before. {a} tells, {b} is a neighbour
// ways  – for the first three parts: { say, reply }
// turn  – which of the two tells each part (0: {a}, 1: {b})
// now   – what can be seen after each of the first three parts, or null
// end   – for each answer to the third part: { says, put }
const put = (model, where, opts, kind = 'solid', n = 1) => ({ model, where, opts, kind, n });

export const ARCS = [
  { id: 'pies', title: 'The pie on the step',
    tell: [
      'There was a pie on my step this morning. Still warm. No note. I have not ordered a pie. I have eaten it, but I have not ordered it. What does one do?',
      ['We left a note, as you said: “Thank you, who are you?” This morning there was a new pie, and on the note it said: “Rhubarb.”', '{b} sat up all night to see who it was, and fell asleep at two. Woke up with a blanket round the shoulders and a pie in the lap.'],
      ['The empty dish is gone. In its place stood a jar of buttons, with a label: “For whoever has lost one.” We have all lost one. How could they know?', '{b} baked one back. It was not a good pie. In the morning the dish was washed, and in it lay a recipe, and at the bottom it said: “A little less salt, dear.” Dear!'],
      ['We have compared notes. The first pie was {b}’s, who did not want to be thanked. The second was mine, because I thought that one should pass it on. We do not know who baked the rest. Now there is a bell. Whoever has baked rings it.', 'We voted, and nobody wants to know. We have put up a shelf instead. This morning there was a pie on it, one pair of mittens and a very good stone.'],
    ],
    ways: [[{ say: 'Leave a note', reply: 'A note. Yes. I shall put it under the dish. Then I shall go in and not look out. For at least a minute.' }, { say: 'Sit up and watch', reply: 'I shall ask {b}. {b} can stay awake through anything, I have heard. From {b}.' }],
      [{ say: 'Put out the empty dish', reply: 'Empty, and washed. One is not an animal.' }, { say: 'Bake one back', reply: 'Somebody has to, then. Not I. I burn water. I shall talk to {b}.' }],
      [{ say: 'Find out who it is', reply: 'Good. I cannot take much more of this. I am getting fat with wondering.' }, { say: 'Never find out', reply: 'Never? Oh. Yes. That would be the nicest of all.' }]],
    now: [put('t_pies', 'home', { n: 1 }), put('t_pies', 'home', { n: 2 }), put('t_pies', 'home', { n: 2 })],
    end: [{ says: 'a bell that means pie', put: put('t_bell', 'fire') }, { says: 'a shelf that nobody owns', put: put('t_pies', 'fire', { n: 3 }) }] },
  { id: 'small', title: 'Somebody very small',
    tell: [
      'Something has made a hole in my cheese. It is a square hole. There is a door in it.',
      ['The cheese is gone, and in its place stood half a hazelnut shell, polished until it shone. I believe that we have been paid.', 'There was an answer! It is too small to read. {b} held it under a drop of water, and says that it is either “thank you” or “draughty”.'],
      ['{b} built it, no higher than a boot. For two nights nothing happened. This morning there was washing on a line. Eleven very small socks.', 'We laid a place with a thimble and a candle end. Nobody came as long as we looked. Then we looked the other way, out of politeness, and the thimble was empty.'],
      ['We do not go there any more, just as you said. But {b} has seen smoke from the chimney, about as much as from a match when one has blown it out. Somebody is at home.', 'They have moved the lamp. Twice. Now it hangs over the door, and in the evening it is lit. It was not I who lit it. {b} thought that it was I.'],
    ],
    ways: [[{ say: 'Put out some more cheese', reply: 'The good kind? Yes. The good kind.' }, { say: 'Write a very small letter', reply: 'With a pine needle! I shall need to sharpen it. And to hold my breath.' }],
      [{ say: 'Build them a house', reply: 'A house. How big are they, do you think? I shall say to {b}: smaller than that.' }, { say: 'Ask them to supper', reply: 'What do they eat? Apart from cheese. I shall ask {b} for the loan of a thimble.' }],
      [{ say: 'Leave them in peace', reply: 'You are right. I should not like it either, with an eye in the window.' }, { say: 'Put out a small lamp', reply: 'So that they can find their way home. I have an acorn that would do.' }]],
    now: [null, null, put('t_tinyhouse', 'tree', { n: 1 })],
    end: [{ says: 'a house as high as a boot, with somebody in it', put: put('t_tinyhouse', 'tree', { n: 2 }) }, { says: 'a very small house, with a lamp', put: put('t_tinyhouse', 'tree', { n: 3 }) }] },
  { id: 'game', title: 'The longest game', turn: [0, 0, 1, 0],
    tell: [
      '{b} and I have begun a game, on the stump. It is my move. It has been my move since Tuesday. What would you do?',
      ['I moved the horse. {b} said nothing for a whole day, and then “hm”. I have not slept.', 'The king went for a walk. {b} says that is not in the rules. I said that it was a lovely day. Now {b} is reading the rules.'],
      ['I know what the two of you are up to. Nobody loses a horse like that by accident. So I gave away a tower. Now neither of us can win, we are being so polite.', 'I have three pieces left, and one of them is a button. And still I have seldom had such a good time. What ought I to do, do you think?'],
      ['It was a draw. We shook hands, and then it was evening and we had nothing to do. So we have begun on a new one. There is a third stool. It is yours.', 'We have begun again. It turned out that we liked the beginning best. So now we only do the beginning. We expect to go on for some years.'],
    ],
    ways: [[{ say: 'Move the horse', reply: 'The horse. That is what I thought, on Wednesday. Then I thought that it was a trap. I had set it myself.' }, { say: 'Let the king take a walk', reply: 'He does look as if he needed air.' }],
      [{ say: 'Let {b} win a little', reply: 'So that it does not show. That will be the hardest thing I have done.' }, { say: 'Show no mercy', reply: 'I did not know that about you. Good.' }],
      [{ say: 'Offer a draw', reply: 'A draw. Yes. Then nobody has to be sorry, and we both have to be modest.' }, { say: 'Begin again', reply: 'From the very start? With all the pieces? I shall look for the other button.' }]],
    now: [put('t_game', 'between', { n: 2 }), put('t_game', 'between', { n: 2 }), put('t_game', 'between', { n: 2 })],
    end: [{ says: 'a game for two, with a stool for you', put: put('t_game', 'between', { n: 3 }) }, { says: 'a game that is always beginning', put: put('t_game', 'between', { n: 3, start: true }) }] },
  { id: 'tune', title: 'Half a tune',
    tell: [
      'Somebody whistles in the wood at night. It is always the same tune, and it always stops at the same place. And I lie there and wait for the rest.',
      ['I whistled an ending, out through the window. It went quiet. Then the tune came back, with my ending on it. Only better.', '{b} has written it down. Eleven notes. By now we have hummed it so often that the soup boils in time.'],
      ['We hung some glasses in a tree, so that the wind could have a try. Last night the wind got to the ninth note. Then somebody helped it.', 'We stood out there in the dark, all of us, and hummed. When we stopped, there was one that went on.'],
      ['It was a thrush. A very old one. It must have learned the tune from somebody who used to whistle on the way home, and never got further than the gate. There has been nobody here to finish it for a great many years. I think we both know who.', 'We never went any closer. But {b} found a whistle of willow on a stump this morning. It is old. Under it somebody has cut two letters: E.S.'],
    ],
    ways: [[{ say: 'Whistle the rest', reply: 'I? In my nightshirt? Well. Who would see.' }, { say: 'Write down what there is', reply: '{b} can write music. Or draws very tidy tadpoles. We shall see.' }],
      [{ say: 'Hang up something that rings', reply: 'I have some glasses that nobody dares to drink from. They could make themselves useful.' }, { say: 'Go out and hum, all of you', reply: 'All of us. In the dark. {b} is going to say no, and then come first.' }],
      [{ say: 'Go closer', reply: 'On tiptoe, then. I am going to tread on a branch. One always does.' }, { say: 'Stay, and listen', reply: 'Yes. One does not walk up to a thing like that.' }]],
    now: [null, null, put('t_chimes', 'tree', {}, 'tree')],
    end: [{ says: 'glasses in a tree, for whoever knows the tune', put: put('t_chimes', 'tree', {}, 'tree') }, { says: 'a bench for listening', put: put('t_seat', 'tree') }] },
  { id: 'letter', title: 'It was about a boat', by: 'halvard',
    tell: [
      'There is somebody that I have not spoken with for thirty years. It was about a boat. I have begun on a letter. So far it says “Dear”. What comes then?',
      ['I wrote about the boat. Four pages. It was a good boat. Maren has taken it across.', 'I wrote “sorry”. Then I could not think of anything that was missing, so I sent it. Maren said that one word travels free.'],
      ['Nothing. I have swept the landing every day. It might as well be swept.', 'I have written eleven now. Maren asks whether I would not rather come along myself, before the ferry sinks.'],
      ['I went. We stood and looked at the old boat for an hour, and then one of us said that the paint had held. That was all. Thirty years! I was given her bell to take home.', 'There was a knock. The cup was already standing there. We are going to build one together in the spring, and this time we have written down who decides about the bow.'],
    ],
    ways: [[{ say: 'The boat', reply: 'Yes. One begins with the boat, and then one may get to the rest of it.' }, { say: 'Sorry', reply: 'Hm. That is a short word to have taken thirty years.' }],
      [{ say: 'Now you wait', reply: 'I am good at that. Paint has taught me.' }, { say: 'Write another one', reply: 'There was one thing I forgot. There were ten, in fact.' }],
      [{ say: 'Go over there', reply: 'I have built sixty-one boats. One might think that I knew how to get in one.' }, { say: 'Put out one more cup', reply: 'It cannot do any harm. It is only a cup.' }]],
    now: [null, null, null],
    end: [{ says: 'the bell of a very old boat', put: put('t_bell', 'home', { ship: true }) }, { says: 'a bench where two people agree', put: put('t_seat', 'home') }] },
  { id: 'agda', title: 'The bee who walks', by: 'isa',
    tell: [
      'One of my bees does not fly. She walks. Her name is Agda, and she walks to the flowers and home again, and it takes her all day. Ought one to do something?',
      ['I carried her. She sat in my hand and looked at everything. When we got home she told the others about it, dancing, and now there are six who want to be carried.', 'I walked with her instead! It took four hours to get to the clover. I have never seen so much of the valley. Did you know that there is a snail by the bend?'],
      ['I sowed right outside the hive. She walked straight past! It turns out that it is the way there she likes.', 'The road is finished. The ants use it, too. There is a bit of a queue in the mornings, but everybody is very civil.'],
      ['The bench is for me. Agda never sits down. But she walks a little slower when she gets there, and I think that is what she calls company.', 'I asked her. And she flew! Once round the house. Then she landed and walked on, as if to say: there, now you know. I have sown all along her road.'],
    ],
    ways: [[{ say: 'Carry her', reply: 'In my hand! I shall walk slowly, so that she does not feel sick.' }, { say: 'Walk with her', reply: 'At her pace? Then I had better bring sandwiches.' }],
      [{ say: 'Flowers closer to home', reply: 'Of course. Then she can be there for breakfast.' }, { say: 'A road for Agda', reply: 'With no big stones. And a bridge over the root! I shall start at once.' }],
      [{ say: 'Put a bench half-way', reply: 'So that one can sit there and happen to be there when she comes.' }, { say: 'Ask her if she can fly', reply: 'I have never asked! One just assumes things.' }]],
    now: [null, null, put('t_bloom', 'between', {}, 'flat', 3)],
    end: [{ says: 'a bench on Agda’s road', put: put('t_seat', 'between') }, { says: 'flowers along Agda’s road', put: put('t_bloom', 'between', {}, 'flat', 8) }] },
  { id: 'light', title: 'Three in the morning', by: 'tobben',
    tell: [
      'There is a light on the other shore, at night. When I put out my lantern, it goes out. When I light mine, it is lit. Every night, at three. What would you do?',
      ['I blinked twice. Two came back. And then a third. I have not had anybody to talk to at three o’clock for twenty years.', 'I waved the lantern. It waved back, but the wrong way round. So it is not a mirror. I had been a little worried about that.'],
      ['We have found a way. One is yes, two is no, and three is “the kettle is on”. It is mostly three.', 'We say good night to each other now. Then neither of us goes to bed, and so we say it again at four.'],
      ['I rowed over. It is somebody who bakes for the whole of that shore, and has to be up. We hardly said anything. We are not used to doing it in daylight. I was given a loaf, and I left a lantern.', 'Now it can be seen from all over. Last night three lights answered, and not one of them was the one I know. There are more of us awake than one thinks.'],
    ],
    ways: [[{ say: 'Blink twice', reply: 'Twice. Once could be an accident.' }, { say: 'Wave with it', reply: 'As one does to a boat. All right. I shall put my cap on first.' }],
      [{ say: 'Ask something', reply: 'With a lantern? Then it must be something short. I shall ask if it is cold over there.' }, { say: 'Say good night', reply: 'That is a good thing to say. I do not get to say it very often.' }],
      [{ say: 'Row over', reply: 'In the daytime? Yes. It would have to be. How does one dress?' }, { say: 'Build a taller light', reply: 'So that it is seen from further off. I have some poles that are not doing anything.' }]],
    now: [null, null, null],
    end: [{ says: 'a lantern that says that the kettle is on', put: put('t_lantern', 'shore', {}, 'solid', 2) }, { says: 'lights for whoever is awake', put: put('t_lamp', 'shore', {}, 'solid', 4) }] },
  { id: 'wrong', title: 'Not a birch', by: 'raskin',
    tell: [
      'I have made a mistake. Forty years ago I planted a tree up on the ridge, and wrote “birch” in the book. I went past it on Sunday. It is not a birch. I do not know what it is.',
      ['Here is the leaf. I have looked in all my books, and then in the ones that I do not like. It is not in any of them.', 'I put the seed in a pot. It came up during the night, and faced the other way from everybody else.'],
      ['I wrote in the book: “Unknown, friendly.” Then I crossed out “unknown”.', 'I asked the old oak. Do not laugh. I sat there until the evening, and then a leaf of just that kind came down on my hat. So there is another one somewhere.'],
      ['There. Now it stands here. It is leaning towards your house. Trees do not do that, but nobody has told it so.', 'Then there is only one, and I know the way to it. I have put up a sign, so that nobody takes it for a birch. It says that it is not one. I could not think of anything better.'],
    ],
    ways: [[{ say: 'Bring home a leaf', reply: 'One leaf. I shall ask it first.' }, { say: 'Bring home a seed', reply: 'If it has any. A tree like that may have thought of some other way.' }],
      [{ say: 'Give it a name', reply: 'I? One does not simply give things names. Well. Somebody did, once.' }, { say: 'Ask somebody older', reply: 'Older than I am? There are not many. There is one, up on the hill.' }],
      [{ say: 'Plant one here', reply: 'Then I shall need a spade, and some luck, and forty years. I have the spade.' }, { say: 'Let there be only one', reply: 'Yes. Some things should be a bit of a walk.' }]],
    now: [null, null, null],
    end: [{ says: 'a tree that is not a birch', put: put('t_oddtree', 'mid') }, { says: 'a sign about a tree that is not a birch', put: put('t_sign', 'home', { of: 'tree' }) }] },
  { id: 'owl', title: 'The owl that looks away', by: 'solve',
    tell: [
      'I carved an owl and put it on a post, so that it looks at the path. In the morning it is looking at the water. I turn it back. In the morning it is looking at the water. Is it you?',
      ['Five mornings in a row now. I have begun to say “excuse me” when I turn it.', 'I stood where it stands, and looked where it looks. There is nothing there. Only water. And a very good sunset, as it happens.'],
      ['I carved a small moon and hung it up over there. This morning the owl was looking at the path. I think it had seen what it wanted.', 'Now there are two of them, back to back. And in the morning they had turned round and were looking at each other. I have not been able to work since.'],
      ['Side by side, then. They have not moved for three nights. Sometimes it is not a view that one needs.', 'They live by the water now, both of them. I went to say good night, and counted three. I have carved two.'],
    ],
    ways: [[{ say: 'Turn it round again', reply: 'One more time. But I shall do it politely.' }, { say: 'See what it is looking at', reply: 'That did not even occur to me. And I am the one who gave it eyes.' }],
      [{ say: 'Give it something to look at', reply: 'Something round, perhaps. Owls like round things. I would, with that face.' }, { say: 'Carve one more', reply: 'One that looks the other way! Then we have both directions.' }],
      [{ say: 'Put two of them side by side', reply: 'Close. But not so close that it becomes embarrassing.' }, { say: 'Let them live by the water', reply: 'They have been asking for it, in a way. As clearly as an owl can.' }]],
    now: [put('t_owls', 'home', { n: 1 }), put('t_owls', 'home', { n: 1 }), put('t_owls', 'home', { n: 2 })],
    end: [{ says: 'two owls, side by side', put: put('t_owls', 'home', { n: 2, near: true }) }, { says: 'two owls by the water, or three', put: put('t_owls', 'shore', { n: 3 }) }] },
];
export const ARC_BY_ID = Object.fromEntries(ARCS.map((a) => [a.id, a]));
export const ENDING = [{ say: 'I am glad', reply: 'So am I. It would not have gone like that without you. It would have gone some other way.' }, { say: 'And then?', reply: 'And then nothing. It just goes on. That is the best thing about it.' }];
