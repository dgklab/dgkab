// The green door. After the second day that was unlike the others a small boat
// with a house on it lies by the shore, and the house has a green door. One
// never sees who lives there. One can knock, and one can leave something on the
// step; the day after, something else stands in its place. In the end the door
// is open, nobody is in, and it is you who answer when somebody knocks
// (docs/DESIGN.md, “You will know the door”).
export const DOOR = {
  title: 'A green door', known: 'You will know the door',
  text: 'It is on a house, the house is on a boat, and the boat was not there yesterday.', knownText: 'It is green, it is on a boat by the shore, and it was not there yesterday.',
  hint: 'There is a step, just large enough to put something on. Somebody is humming inside.',
  wait: 'It is gone from the step. The humming sounds pleased. Nothing else happens today.',
  still: 'It is standing on the step. When you look away for a moment, it is not.',
};
// In this order, one a day; then the last four go round.
export const KNOCKS = [
  'You knock. The humming stops. “One moment!” says somebody. It goes on being one moment for quite some time.',
  '“Who is it?” says the voice. You say who it is. “No,” says the voice, thoughtfully. “I do not think that I am at home.”',
  '“Is it still the valley out there?” You say that it is. “Good. I was afraid that I had drifted.”',
  '“I was only going past,” says the voice. “That was eleven years ago, all in all.”',
  '“What do you do when you have made everything?” asks the voice through the keyhole. You think about it all the way home.',
  'This time there is a knock back, from inside. Two short and one long. You answer as well as you can.',
  '“Do not ask me to open,” says the voice, kindly. “It is such a good door. Once it is open it is only a hole.”',
  '“I have left you a good word on the step,” says the voice. There is nothing there. You feel rather well all the same.',
  '“Soon,” says the voice. “I only have to find somewhere to put everything.”',
];
// On a day unlike the others (data/skies.js) it is this instead.
export const KNOCK_SKY = {
  fog: '“Lovely view today,” says the voice.', wind: '“HOLD ON,” calls the voice. “I AM COMING LOOSE!” It sounds delighted.', fluff: '“Bless me,” says the voice, eleven times.', geese: 'The voice is talking to somebody, high up. You do not like to interrupt.',
  stars: '“I have taken the roof off,” says the voice, from somewhere further up. “You ought to try it.”', aurora: '“Shh,” says the voice.', snow: '“Is there still an outside?” asks the voice.', moon: 'There is a light through the keyhole, as if somebody had a small moon in there too.',
};
// What you leave: item ids, or 'kind:…' or 'tag:…'; `note` lies there the day
// after, and `gift` stands beside it. Nothing one leaves is ever wrong.
export const SWAPS = [
  { id: 'branch', of: ['branch', 'kindling'], note: '“Thank you. I have built a very small fire, and told it about you.”', gift: { resin: 3 } },
  { id: 'bark', of: ['bark'], note: '“I have written on it. Then I read it, and used it for the fire. It was a letter to somebody I am no longer angry with.”', gift: { cord: 3 } },
  { id: 'resin', of: ['resin', 'varnish'], note: '“It smells of a summer that I had forgotten. Have some string. String is good for remembering.”', gift: { cord: 4 } },
  { id: 'cord', of: ['cord'], note: '“Now nothing will come loose. That is to say, I have tied the kettle to the table. It suits them both.”', gift: { varnish: 2 } },
  { id: 'log', of: ['kind:log'], note: '“A whole tree, for me! I have counted the rings. The narrow one there, that was the year I was unhappy too.”', gift: { varnish: 1, resin: 3 } },
  { id: 'plank', of: ['kind:plank', 'kind:beam'], note: '“I have a shelf now. I have nothing to put on it yet, but I have a feeling about that.”', gift: { cord: 3, resin: 1 } },
  { id: 'seed', of: ['kind:seed'], note: '“I planted it in a cup. It is in no hurry, and neither am I. We look at each other in the mornings.”', gift: { cherry_seed: 1, willow_seed: 1 } },
  { id: 'shingle', of: ['cedar_shingle', 'birch_veneer'], note: '“It fitted exactly where it dripped. How did you know? I have not told anybody where it drips.”', gift: { resin: 4 } },
  { id: 'flower', of: ['anemone', 'juniper', 'wreath_spring', 'wreath_summer', 'wreath_autumn', 'wreath_winter'], note: '“Nobody has given me flowers since the war with the geese. It is on the table. I have moved my chair, so that it can see out.”', gift: { varnish: 2 } },
  { id: 'berry', of: ['blueberry', 'chanterelle'], note: '“I meant to save half. I am writing this with a blue tongue, or a golden one, depending. There is no half.”', gift: { bark_basket: 1 } },
  { id: 'food', of: ['tag:food', 'tag:vegetable'], note: '“It was warm. I do not mean the food, or not only.” The dish is washed, and there is a drawing at the bottom of it, of you.', gift: { varnish: 1, cord: 2 } },
  { id: 'basket', of: ['bark_basket', 'willow_basket'], note: '“I got into it. One should, with a basket. Now I am sending something back that has been lying at the bottom of mine.”', gift: { oak_seed: 2, silverwood_seed: 1 } },
  { id: 'window', of: ['window_frame'], note: '“I have hung it on the wall, on the inside. The view is of the wall. But one gets so much more out of it now.”', gift: { varnish: 3 } },
  { id: 'door', of: ['door'], note: '“Another door! You understand me. I have put it behind the first one. Now there are two to be nervous about.”', gift: { resin: 4, cord: 4 } },
  { id: 'chair', of: ['birch_chair', 'oak_table', 'pine_bed', 'furniture_set'], note: '“I have been standing up for eleven years, and thought it was my back. There is room for one more, should it ever come to that.”', gift: { varnish: 2, birch_veneer: 2 } },
  { id: 'carving', of: ['tag:carving', 'carved_owl'], note: '“We have been introduced. It does not say much. It looks at me when I lie, so I have stopped.”', gift: { cord: 2, varnish: 2 } },
  { id: 'chime', of: ['silver_chime'], note: '“It played all night. In the end I got up and danced, with the broom. Do not tell anybody. The broom is shy.”', gift: { silverwood_seed: 2 } },
];
// The same kind of thing once more.
// The star that came down the first night (data/days.js, fallen_star). Whoever
// lives here asks for it once. Give it back or keep it: both are right.
export const STAR = {
  ask: '“You have not by any chance found a star?” asks the voice. “A small one. It is not important. It is only that I had just got it up.”',
  first: '“It was I who dropped it. You had just come, and I wanted to say welcome, and I had got it all the way up on the roof when it went where it liked. Now it hangs where it was meant to. Welcome.”',
  later: '“It was I who dropped it. I polish them, and one always gets away. Now it hangs on the roof. Look up when it gets dark, and it will know you.”',
  keep: '“P.S. Keep the star. I have seen it from here in the evenings. It never shone like that for me.”',
  gift: { varnish: 2, resin: 3 },
};
export const AGAIN_NOTES = [
  '“One more! Now they are two, and have started talking to each other.”', '“I gave the last one to somebody who looked as if it was needed. You would have liked the face.”', '“You have a good hand. This one is even better, or else it is the weather.”',
  '“I dreamed that this would come. In the dream it was larger, and could sing.”', '“I am running out of shelf. It is the best thing I have ever run out of.”',
];
export const AGAIN_GIFTS = [{ resin: 2, cord: 1 }, { cord: 3 }, { varnish: 1 }, { oak_seed: 1, birch_seed: 1, pine_seed: 1 }];
// The door is open, one day, when you knock.
export const OPEN = {
  title: 'The door is open', line: 'You knock, and the door swings inwards. Nobody is there. But on the shelves stands everything that you ever left on the step, each thing with a label: what the weather was like, and how you had looked. The table is laid for two. On one of the plates lies a note.',
  note: '“I have to be on my way. It is a good house, and it ought to have somebody who knows what to put back. If anybody knocks, you will think of something.”',
};
export const INSIDE = [
  'You sit down on the second chair. It is quite clear which one is yours.', 'There is still something humming. It turns out to be you.', 'You read the labels. “Rain, and in a very good mood.” “Had been running.” “Stood for a long time before knocking.”',
  'One can see the whole valley from the window, a little askew. It is an improvement.', 'You put the kettle on. It is tied to the table, and it does suit them both.',
];
// Now it is others who leave things. What do you put back?
export const CALLERS = [
  { id: 'boot', left: 'On the step stands a boot, a left one, with a flower in it.', ways: [{ say: 'The right one', line: 'You find one that nearly matches. In the evening somebody walks past out there, very evenly.' }, { say: 'More water', line: 'You water it. The day after, the flower has two buds, and somebody has taken it with them. Boot and all.' }], gift: { resin: 2 } },
  { id: 'question', left: 'On the step lies a piece of paper: “Does it get better?”', ways: [{ say: 'Write “Yes”', line: 'You write it with large letters. The paper is gone within the hour. Under the step lies a button, polished.' }, { say: 'Write “Come in”', line: 'You write it, and leave the door ajar, and go home. The next day one of the cups has been used, and washed.' }], gift: { cord: 2 } },
  { id: 'egg', left: 'On the step lies an egg, wrapped in a mitten.', ways: [{ say: 'Keep it warm', line: 'You put it by the stove. Nobody has ever found out what hatched, but the window was open afterwards, and there was a feather on the sill.' }, { say: 'Give it to the ducks', line: 'The ducks look at it, and at you, and at each other. Then one of them sits down on it, as if it had been asked nicely for once.' }], gift: { varnish: 1 } },
  { id: 'map', left: 'On the step lies a map. It is of the valley, and one place has been marked with a cross, and then with a question mark.', ways: [{ say: 'Put an exclamation mark', line: 'You do not know what is there. But now somebody will go and look, and that is most of it.' }, { say: 'Draw in the green door', line: 'You draw it in by the shore, with a very small green pen. Whoever it is will find the way here again.' }], gift: { oak_seed: 1, cedar_seed: 1 } },
  { id: 'spoon', left: 'On the step lies a wooden spoon that has been mended four times.', ways: [{ say: 'Mend it a fifth time', line: 'You wind it with cord, and rub it with resin. It is hardly a spoon any more. It is five people who did not want to throw it away.' }, { say: 'Put a new one beside it', line: 'In the morning the old one is gone, and the new one is still lying there, with a note: “For somebody without memories. Yet.”' }], gift: { cord: 1, resin: 1 } },
  { id: 'nothing', left: 'On the step stands nothing at all. But somebody has swept it.', ways: [{ say: 'Say thank you', line: 'You say it straight out into the air. A bush says “You are welcome”, and is embarrassed.' }, { say: 'Leave the broom out', line: 'The day after, the whole shore has been swept, in a pattern. One can only see from up on the hill that it is a bird.' }], gift: { varnish: 1 } },
];
