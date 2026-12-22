// The kantele: eight strings that all sound well together, whatever tune the
// valley is humming. Semitones above the tune's key note.
export const STRINGS = [0, 2, 4, 7, 9, 12, 14, 16];
export const TUNE_OF = 12;          // this many notes make it a tune
export const HEARD_WITHIN = 8;      // tiles

// What friends say when you play for them.
export const LISTENING = {
  maren: 'Play that again tomorrow, when I row home. It goes with the oars.',
  isa: 'The hives hum in that key. I am sure of it.',
  raskin: 'There was a tree in that wood once. I think it is pleased.',
  halvard: 'My wife used to hum something like that while she sewed the sails.',
  tobben: 'If I fall asleep now, it is praise.',
  solve: 'I could carve one of those! Well. I could carve something.',
};

// A bird answers: this many seconds into a pause, and not again for a while.
export const ANSWER_AFTER = 1.1;
export const ANSWER_REST = 11;
