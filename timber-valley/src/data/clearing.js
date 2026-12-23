// How much forest there is to be between the houses (docs/DESIGN.md, “Light
// between the trees”). The forest grows by itself, and in an hour or two it has
// grown in over everything that was built. Whoever lives here asks what you
// want, and sees to it, a few trees a day. After a year they ask again.
//
// each – trees a day; near – how far from a house every wild tree goes (0: only
// those that stand in front of one); put – what stands there afterwards
export const CLEAR = {
  title: 'The wood by the houses',
  ask: 'I could not find your door this morning. There was a birch in front of it. The wood is on its way in, you see. How would you like it? We have axes and all day.',
  again: 'It is a year since we talked about the wood by the houses. Is it to stay as it is, or have you begun to think about something else?',
  ways: [
    { id: 'light', say: 'Let in the light', each: 26, near: 5.2, reply: 'Light it is. We begin at your door, and nobody touches what you have planted. And then I am going to stand in the sun for a while. Somebody ought to try it.', says: 'there is open grass round the houses, with flowers in it',
      put: [{ model: 't_bloom', kind: 'flat', n: 9, says: 'flowers that wanted sun' }], later: ['One can see from door to door now. I waved at somebody for a quarter of an hour. It was a scarecrow.', 'The logs are by your wall. The sun is everywhere else.'] },
    { id: 'few', say: 'Only what hides the houses', each: 14, near: 0, reply: 'So that one can see the lights in the evening, but still walk home through a wood. I could not have said it better. I did try, last night.', says: 'one can see the houses between the trees',
      put: [{ model: 't_lamp', kind: 'solid', where: 'tree', n: 5, says: 'a light between the trees' }], later: ['I took the one that stood in front of your window. It was very understanding.', 'From the path one sees four chimneys now, and a great many squirrels.'] },
    { id: 'wild', say: 'Let it grow', each: 0, near: 0, reply: 'Then we live in a wood, and not beside one. Good. I shall have to learn the birds by name. They already seem to know mine.', says: 'the forest may come as close as it likes',
      put: [{ model: 't_birdbox', kind: 'tree', where: 'tree', n: 5, says: 'a box for whoever moves in' }], later: ['I had a wren in my hat this morning. The hat was on the table. So was my breakfast.', 'There is a fir standing with its elbow on my roof. We have got used to each other.'] },
  ],
};
export const CLEAR_BY_ID = Object.fromEntries(CLEAR.ways.map((w) => [w.id, w]));
