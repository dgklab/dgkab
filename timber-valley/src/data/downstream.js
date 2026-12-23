// Somebody downstream. A boat that sails out on the lake has your tune with
// it. The morning after, it is back, up out of the spring in the grass, and
// somebody has changed a little in the tune and written on the sail. How it
// can come up out of the ground nobody says, until it is the other one who
// asks (docs/DESIGN.md, “Water”).
export const ARRIVES = {
  first: { kicker: 'In the spring', title: 'A boat has come up out of the ground', line: 'It is one of yours. The sail is not.' },
  again: { kicker: 'In the spring', title: 'It has come back', line: 'There is something new on the sail.' },
};
// In this order, one at a time; `how` is what has been done to the tune
// (systems/downstream.js). `quiet`: when there was nothing to hear.
export const LETTERS = [
  { id: 'end', how: 'last', text: 'It came down to me yesterday, humming. I have written down what I heard, but I was not sure about the end. Was it like this? I am putting it back in the water. It seems to know where it is going.' },
  { id: 'less', how: 'less', text: 'I played it to my neighbour, who hears every other note. This is what is left of it. I think he has a point.' },
  { id: 'back', how: 'back', text: 'This morning I had the paper upside down, and did not notice until I had learned it by heart.' },
  { id: 'more', how: 'more', text: 'It stops just where one would like to know what happens next. I could not sleep. So I wrote on, a little.' },
  { id: 'spoons', how: 'mirror', text: 'I have hung it up over my own water: two spoons, a key, and the bell of a goat who does not need it any longer. This is how you sound here.' },
  { id: 'rain', how: 'up', text: 'It has been raining, and the water has gone up in the whole garden. I have moved you up a step, so that you will not get wet.' },
  { id: 'stone', how: 'home', text: 'May I ask you something? My water runs past the window, round the house and down into a hole under a flat stone. I have lived here all my life, and never found out where it goes.',
    ways: [
      { id: 'tell', say: 'Write where it comes up', line: 'You write it on the sail, with a small drawing of your cabin. It goes with the next boat.' },
      { id: 'keep', say: 'Let it be a secret', line: 'You draw a question mark on the sail, and a smile under it. It goes with the next boat.' },
    ] },
  { id: 'round', how: 'swap', round: true, text: {
    tell: 'In YOUR grass? And here I have sat all my life, thinking that I was at the end of it. I am only half way round. I moved that stone a little, the evening I first heard somebody hammering, far away. Did you notice anything?',
    keep: 'A question mark! Then somebody knows. I have decided that it comes up somewhere good. It is only that I moved that stone a little, the evening I first heard somebody hammering, far away. I have wondered ever since if anybody noticed.' } },
];
export const QUIET = 'It came down to me yesterday, and did not say a word. I sat with it for a while. This is what that was like. I am putting it back in the water. It seems to know where it is going.';
// After that they are only two who live by the same water.
export const AGAIN = [
  { how: 'swap', text: 'Nothing in particular. I was only out there, and it came past.' },
  { how: 'more', text: 'I whistled it in the shop today. Somebody I do not know whistled the rest.' },
  { how: 'back', text: 'My neighbour has begun to hear the other notes. He asks for them in this order.' },
  { how: 'home', text: 'The daughter of the goat came and asked for the bell, and of course she got it. I do the low note myself now.' },
  { how: 'last', text: 'Either you were a little sad yesterday, or it was raining on my side. I have put in a light one.' },
  { how: 'less', text: 'I needed the spoons for dinner. This is how it goes with only the key.' },
  { how: 'mirror', text: 'I stood on the other side of the water today. It is a completely different tune from there.' },
  { how: 'up', text: 'The children next door are learning it. They cannot reach the low ones yet, or will not.' },
];
export const REST = 2; // days between them, once the first letters are over
