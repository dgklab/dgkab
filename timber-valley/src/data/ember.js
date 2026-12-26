// Ember’s cabin, mended a piece at a time (systems/ember.js, docs/DESIGN.md,
// “Ember’s cabin”). Only the piece one has come to is ever shown. Each can be
// done in two ways, and neither is better: they look different, and stay so.
//   ask – what one sees before · ways – what one can do about it · title/told –
//   what it brings to light · after – what the cabin is like from then on
export const MENDS = [
  { id: 'roof', ask: 'The roof has fallen in. Something glints underneath.',
    ways: [{ say: 'Raise Ember’s old beam', cost: { pine_plank: 4, cord: 1 } }, { say: 'Put in a new beam', cost: { pine_plank: 4, pine_log: 2 } }],
    title: 'The roof is up', told: 'Beneath it lay an axe head, and a shelf with two whole cups.',
    // For whoever took the axe head from under it long ago.
    known: { ask: 'The roof lies where it fell. You found the axe here. The beams would still hold.', told: 'Behind the beams there was a shelf, with two cups on it. Neither of them is broken.' } },
  // Before there is glass to be had: resin on a branch, in the open hole. The
  // window takes its place, and nobody has to have hung it.
  { id: 'lamp', ask: 'It is dark in there.',
    ways: [{ say: 'Hang a lamp in the window', cost: { branch: 1, resin: 1 } }],
    title: 'A lamp in the window', told: 'How far does a light reach, when it gets dark?' },
  { id: 'door', ask: 'The door lies in the grass.',
    ways: [{ say: 'Hang Ember’s door again', cost: { window_frame: 1, birch_plank: 3 } }, { say: 'Make a new one of oak', cost: { window_frame: 1, oak_plank: 3 } }],
    title: 'A door and a window', told: 'On the doorpost are forty small notches, one for every spring. Below the last there is room for more.' },
  { id: 'hearth', ask: 'The stones of the hearth have slid apart. Otherwise somebody could sit here.',
    ways: [{ say: 'Lay the stones as they lay', cost: { oak_log: 2, branch: 6 } }, { say: 'Make it wide enough for two', cost: { oak_plank: 4, branch: 6 } }],
    title: 'A fire in the hearth', quiet: 'It draws, after all these years. There is one chair by it. Somebody ought to eat here again, and not alone.',
    told: 'There was a note in the second cup: “For company.” So it was meant for somebody. The ribbon is woven, and by small hands. Whose?' },
];
// The first night, before there is a bed anywhere (App.updateNight): by the
// fire while the roof is down, and under it when it is up.
export const NIGHT_IN = {
  fire: { title: 'It is getting dark', line: 'There is a blanket by the fire. The roof can wait.', words: 'The fire kept you company. The roof can wait until after breakfast.' },
  roof: { title: 'It is getting dark', line: 'It is dry under the roof, and there is a blanket.', words: 'You slept under your own roof. It smells of pine.' },
};
export const DARK = 'It has a window now. How far does a light reach, when it gets dark?';
export const HOME = 'There is smoke from the chimney again. It was Ember’s, and now it is yours to look after.';
// The first evening there is a light in the window.
export const LIT = {
  far: ['Somebody has seen your light', 'Across the stream a lamp is lifted, and slowly lowered again.'],
  tobben: ['Tobben stops outside', '“Grandmother said that when there was a light in that window, there was soup.”'],
};
