// Words for the wooden horse (systems/horse.js) and the notch (systems/ember.js).
export const HORSE = {
  ask: 'A wooden horse stands on the bench, on three legs. The fourth has cracked in the vice.',
  none: 'It would only take a piece of plank.',
  which: 'What wood for the leg?',
  done: { title: 'It stands by itself', told: 'It rocked once, and then it stood. One leg is newer than the others, and will be for a long time.' },
  home: (wood) => `Three legs are Ember’s, and one is yours, in ${wood}. Its nose is worn already, as if somebody had tried it.`,
};
export const NOTCH = {
  say: 'Cut a notch below the last',
  first: { title: 'Forty-one', told: 'It is paler than the rest, and a little crooked. That is what they all looked like once.' },
  next: (n) => ({ title: `${n} springs`, told: 'One more below the last. They are beginning to look like they belong together.' }),
};
