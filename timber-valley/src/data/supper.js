// The first supper at Ember's cabin (systems/supper.js, docs/DESIGN.md, “Supper
// for three”): what is said at the table, and what lies in the second cup.
export const FROM = 0.72, UNTIL = 0.93; // when there is somebody at the table
export const SUPPER = {
  told: { kicker: 'This evening', title: 'There is a light by Ember’s cabin', line: 'Somebody has carried a table out.' },
  name: 'A table in the grass', done: 'The table',
  coming: 'Three bowls, and three places. Somebody is still on the way.',
  waits: 'Three bowls, and three places. One of them is empty.',
  sit: 'Sit down',
  stays: 'There is soup left, and nobody is in a hurry.',
  after: 'Nobody has carried it in again.',
  // Said by whoever sits there, if one speaks to them first.
  calls: 'There you are! We have kept you a place.',
  host: 'Ember’s house was made for one. So I carried the table out. Mind the soup, it is hot.',
  // The second word is the neighbour's, whoever that is.
  guest: {
    halvard: 'I have built forty boats, and never once a table for three. It is about time.',
    isa: 'The bees go home at dusk, all of them, to the same place. I always wondered what that was like.',
    raskin: 'I plant trees by myself, and I like it. But one ought to have somebody to tell about it.',
    solve: 'Master says one should not talk with food in one’s mouth. So I shall eat very fast!',
  },
  anybody: 'It tastes different, when there are others.',
  eat: 'Taste the soup', cups: 'Fetch the cups',
  back: 'Put it back in the cup',
};
// Nobody at the table knows, and nobody says that they do.
export const NOTE = { title: 'Something in the second cup', told: 'A small note: “For company.” The ribbon round the cup is woven, and by small hands. Whose?' };
