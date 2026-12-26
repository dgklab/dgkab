// What Tobben can do for you by day, and what is in the pot in the evening
// (systems/hands.js).
export const EVERY = 300;      // seconds of play between two ancient trees
export const OLD_A_DAY = 5;    // ancient trees in a day, at the most
export const LEAVE_OLD = 2;    // ancient trees always left in the valley
export const TASK = 60;        // seconds for each thing he does while you are in another valley
export const BASKET = 10, HANDFUL = 3; // small things in a day, and on one round
export const SET_A_DAY = 6, SEEDS_LEFT = 2; // seedlings in a day, and seeds of each kind that stay yours
export const COOKS = [0.76, 0.93]; // when there is something in the pot
export const ASK = 'Both feet dry! I have two good hands. What do you need most?';
export const AGAIN = 'Of course. What shall it be?';
export const JOBS = [
  { id: 'fell', say: 'Fell timber', yes: 'One old one at a time, then. A ribbon means hands off, I know that much.',
    lines: ['I only take the very old ones. They have stopped being surprised.', 'I count the rings afterwards. It would be rude not to.'],
    none: 'No old ones left that I would dare to ask. Shall I plant some instead?' },
  { id: 'gather', say: 'Gather in the forest', yes: 'A basket and a whole wood. I have been training for this all my life.',
    lines: ['Bark, twigs, a little resin. The wood drops things all day and never notices.', 'I look for what you need first. After that I look for what I like.'] },
  { id: 'plant', say: 'Plant new trees', yes: 'You keep a couple of each seed. I see to the rest.',
    lines: ['Where one has fallen there is light. That is where I put the next.', 'This one will be taller than me. Most things are.'],
    none: 'I am out of seeds. You keep the last ones. Shall I do something else?' },
];
export const JOB_BY_ID = Object.fromEntries(JOBS.map((j) => [j.id, j]));
// The pot goes by the day's work.
export const POT = {
  fell: { line: 'Fish today. Yesterday was also fish. I am working on it.', soup: '#d8c8a0', taste: 'It is hot, and there is dill in it. He says that he found the dill.' },
  gather: { line: 'Mushrooms. I know every one of them by name. Nearly.', soup: '#b98a55', taste: 'It tastes of the whole forest floor, in the best way.' },
  plant: { line: 'Something green today. It stood where I was going to dig.', soup: '#8fae4c', taste: 'Green, and a little sharp. You ask for more.' },
};
export const HAD = 'There is a little left at the bottom. That is the best part, and it is mine.';
