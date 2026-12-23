// A note on your door. You choose what it says before you go; whoever lives here
// does something about it while you are gone, and it stands there when you are back
// (systems/note.js, docs/DESIGN.md “A note on the door”). Nothing in here says how
// long you were away, and nothing is worse for being read late.
//
// say   – what you write
// did   – three things that can come of it: { id, home: told when you come back,
//         line: when you look at it, model, kind, opts, gift }; {who}: a neighbour
const it = (id, model, home, line, gift = null, opts = {}, kind = 'solid') => ({ id, model, home, line, gift, opts, kind });
export const NOTES = [
  { id: 'look', say: 'Look in now and then, please', did: [
    it('stool', 't_stool', '{who} has looked in. Often, to judge by the stool.', 'Somebody has put it where one sees your door best. There are rings on it from a great many cups.'),
    it('washing', 't_washing', '{who} looked in, and found your washing.', 'All of it is clean. One of the socks is not yours, but it seems to like it here.'),
    it('light', 't_lantern', '{who} has kept a light by your door, so that it would not look empty.', 'It is still warm. Somebody has carved “not empty” into the post, very small.', { branch: 6 }),
  ] },
  { id: 'take', say: 'Take what you like', did: [
    it('trade', 't_parcel', '{who} took something, and left something. Nobody can say what was taken.', 'On the paper it says: “I took the good feeling. Here is something for it.”', { resin: 3 }),
    it('logs', 't_stack', '{who} borrowed two logs, and could not sleep for it.', 'So now you have your two logs back, and all of their friends.', { pine_log: 6 }),
    it('nothing', 't_tin', '{who} took you at your word, and then took nothing.', 'In the tin lies a note: “I went round and looked. What I like is that it stands where it stands.”', { cord: 2 }),
  ] },
  { id: 'back', say: 'Back soon. Guess when!', did: [
    it('pies', 't_pies', '{who} guessed right, and had a pie ready. Or guessed every day, and has baked every day.', 'Two pies, and the crumbs of several others. The guessing seems to have been thorough.', null, { n: 2 }),
    it('waited', 't_napping', '{who} meant to sit up until you came.', 'A blanket and a hat. Whoever sat here gave up at about the same time as the sun.'),
    it('hidden', 't_egg', '{who} has hidden something for you, and is bad at it.', 'It lay in full view, with an arrow drawn beside it. “Warmer”, says the arrow.', { resin: 2 }, { i: 1 }),
  ] },
  { id: 'surprise', say: 'Surprise me', did: [
    it('you', 't_scarecrow', 'There is somebody standing by your cabin. {who} says it is you.', 'It has your posture. The birds are not afraid of it, and that is like you too.'),
    it('goose', 't_goose', '{who} has nothing to do with the goose.', 'It looks at you as if you were the one who had come to visit.', null),
    it('flags', 't_bunting', '{who} has hung up flags. It is nobody’s birthday.', '“It is only that you were coming”, it says on the smallest one.', null, { i: 1 }),
  ] },
];
export const NOTE_BY_ID = Object.fromEntries(NOTES.map((n) => [n.id, n]));
export const DID_BY_ID = Object.fromEntries(NOTES.flatMap((n) => n.did.map((d) => [d.id, { ...d, note: n.id }])));
export const STAYS = 2; // days it stands there before somebody has fetched it
