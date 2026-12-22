// Animals whittled from fallen branches, one for each neighbour you have met.
// They do nothing but stand on a shelf or a table and look back at you.
export const WHITTLED = [
  { of: 'robin', name: 'Whittled Robin', wood: 'cedar', desc: 'Rounder than the real one. It would not mind.' },
  { of: 'deer', name: 'Whittled Deer', wood: 'birch', desc: 'The legs took three tries. You kept the first two for kindling.' },
  { of: 'fox', name: 'Whittled Fox', wood: 'cherry', desc: 'It came out looking as if it knew something.' },
  { of: 'hare', name: 'Whittled Hare', wood: 'birch', desc: 'All ears, and one of them a little shorter.' },
  { of: 'hedgehog', name: 'Whittled Hedgehog', wood: 'oak', desc: 'Every spine is one small cut. You stopped counting.' },
  { of: 'snail', name: 'Whittled Snail', wood: 'pine', desc: 'It took all evening. That seemed right.' },
  { of: 'heron', name: 'Whittled Heron', wood: 'willow', desc: 'Stands on one leg, just as the real one does.' },
  { of: 'swan', name: 'Whittled Swan', wood: 'birch', desc: 'The neck follows a bend that was already in the branch.' },
  { of: 'otter', name: 'Whittled Otter', wood: 'oak', desc: 'On its back, holding a very small stone.' },
];
export const whittledId = (animal) => `w_${animal}`;
export const WHITTLED_TWIGS = 3;

// What people say when they are given one. Each has one animal closest to heart.
export const KEEPS = {
  tobben: { of: 'fox', line: 'A fox! One comes and sits by the kiln when I nod off. I think it is counting on me. Now I shall have two on watch.' },
  isa: { of: 'robin', line: 'There is one who sings on hive number nine, and only there. I shall put this on the lid, so that it has somebody to talk to.' },
  raskin: { of: 'hare', line: 'The hares were the first to come back, after the fire. Before the grass, almost. I will keep this in my planting bag.' },
  maren: { of: 'swan', line: 'She goes in the bow. Every boat should have somebody up front who looks as if they know the way.' },
  halvard: { of: 'otter', line: 'With a stone and everything! One of them stole my plumb line in fifty-two. I never held it against them.' },
  solve: { of: 'hedgehog', line: 'You made every spine? Every one? I would have cut myself nineteen times. May I hold it? I shall be careful.' },
  ylva: { of: 'deer', line: 'They come down to the refuge when the snow is deep and look in through the window. Now one of them is inside.' },
  linnea: { of: 'heron', line: 'He stands outside my hut every morning, just like that. I have never known whether he is fishing or thinking.' },
};
export const KEPT = [
  'You made this? With your hands? Then it goes where I see it every morning.',
  'It has a look about it. As if it were just about to say something.',
  'I have a windowsill that has been waiting for exactly this.',
];
