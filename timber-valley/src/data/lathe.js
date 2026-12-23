// The lathe. A log goes round, and you take away what should not be there.
// Nobody says what it is to be, and what it has become is for others to find
// out: give it to a neighbour, and the next morning it is in use, as whatever
// they took it for (systems/lathe.js; docs/DESIGN.md, “Water”).
import { SPECIES_BY_ID } from './species.js';

export const PLACES = 16, THIN = 2, THICK = 10; // along the log, and from its middle
export const KEPT = 4, EACH = 2;                // so many stand by your cabin, and with each neighbour
export const LATHE = {
  title: 'The lathe',
  choose: 'A log, and something sharp. Which one shall it be?',
  none: 'It wants a log to begin with. Any kind will do.',
  hint: 'Put a finger to it, and take away what should not be there.',
  brook: 'The brook keeps it going. You only have to decide when to stop.',
  done: 'There. Nobody has made one of those before. Who is it for?',
  alone: 'There. Nobody has made one of those before.',
  kept: 'It stands by your cabin now. You do not have to know what it is.',
};

// The colours one comes to on the way in: bark, the pale wood, the ring where
// it turns, and the heart.
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
export function toneOf(sp, r) {
  const { bark = '#6b5137', wood = '#d9b98a' } = SPECIES_BY_ID[sp] ?? {};
  return r > 9.4 ? bark : r > 6.6 ? wood : r > 5.8 ? mix(wood, '#7a4a28', 0.42) : r > 3.6 ? mix(wood, '#a5622f', 0.34) : mix(wood, '#6f3c20', 0.56);
}

// What the shape reminds one of, from the foot to the top.
//   waist – narrow in the middle;  thin – narrow all along;  bowl – widest at the
//   top;  bell – widest at the foot;  block – none of these
export const SHAPES = ['waist', 'thin', 'bowl', 'bell', 'block'];

// Everybody who lives here knows at once what it is, and nobody agrees.
//   thanks – when it is given;  as – what it is used as (world/latheModels.js)
export const TAKERS = {
  halvard: { as: 'buoy', took: 'a buoy', thanks: 'For me? It is beautifully round. …What is it? No, wait. Let me sleep on it.', lines: {
    waist: 'A buoy with a waist! Now the rope stays where it is. Why has nobody thought of that in four hundred years?',
    thin: 'It is a buoy for a narrow strait. I do not have one of those. I shall start looking today.',
    bowl: 'A buoy with a place for the gull to sit. She has already been to look at it. She will let us know.',
    bell: 'Broad below and narrow above. That is a buoy that has been to sea before. I painted a ring on it, so it feels at home.',
    block: 'A good, honest buoy. No nonsense. It will float like a log, because that is what it knows.' } },
  isa: { as: 'pot', took: 'a flowerpot', thanks: 'Oh! How it smells. It is just what I needed. I only have to remember what for.', lines: {
    waist: 'It is a vase, of course. The flowers stand up straight in it, as if somebody had an arm round them.',
    thin: 'It is for one single flower, one that likes to be looked at. I had one of those. She is delighted.',
    bowl: 'I have never had a flowerpot that was so pleased to see everybody. The bees go round and round in it.',
    bell: 'It was difficult to get the earth in at the top. That must be why the flowers never want to leave.',
    block: 'You were in the middle of a flowerpot, and I would not wait. It is good as it is. Do not touch it.' } },
  tobben: { as: 'hat', took: 'a hat', thanks: 'I have not taken my gloves off yet and already I like it. I shall go in and find out where it belongs.', lines: {
    waist: 'A hat with a waist. It is what they wear in towns. I look taller in it, and the smoke goes round me.',
    thin: 'It is a hat for thinking. It is narrow, so there is only room for one thought at a time. That is quite enough.',
    bowl: 'It is a hat, and when it rains it is a bath. I have only tried the one so far.',
    bell: 'I have looked for a hat like this all my life. It covers the ears. I did not hear what you said just now, for example.',
    block: 'It is heavy, for a hat. One stands very still in it. People have begun to ask me for advice.' } },
  raskin: { as: 'tree', took: 'somewhere for a tree to live', thanks: 'You have taken a tree and made it smaller. I would like to see if it goes the other way too.', lines: {
    waist: 'I put a seed in it. It has roots below and leaves above now, and holds in its stomach in between.',
    thin: 'It was thin, so I gave it a thin tree. They are very happy together. In a hundred years we shall need a larger one.',
    bowl: 'There was room for a whole forest in it. I began with one. The others can see how it goes.',
    bell: 'It stood so steadily that I thought: that is a stump that wants another chance. Now it has one.',
    block: 'You had hardly taken anything away. So it hardly had to grow. Look, it is a tree again.' } },
  solve: { as: 'owl', took: 'an owl', thanks: 'Do not say anything! I can see it. It is in there. I only have to let it look out.', lines: {
    waist: 'It is an owl who has run a long way! See how thin it is in the middle. I gave it eyes, so it could see where it was.',
    thin: 'It is an owl who is trying not to be seen. It is standing sideways. I found it anyway.',
    bowl: 'It is an owl with a great deal on its mind. That is why it is widest at the top.',
    bell: 'It is an owl in a skirt. It did not want to be asked about it, and I did not ask.',
    block: 'It is the best owl anybody has given me. It had not decided what to look like, so it looks like all of them.' } },
};
