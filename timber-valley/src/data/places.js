// The places you can sail to. Each has its own ground, forest and buildings;
// what you carry, know and have been given comes with you.
//   seed   – mixed into the world's seed, so every world has its own
export const PLACES = [
  { id: 'vale', name: 'Timber Valley', seed: 0,
    line: 'Everything is where you left it, only a little taller.' },
  { id: 'alpine', name: 'The High Valley', seed: 0x2a17b3,
    line: 'Cold air, long views, and spruce all the way up to the snow.' },
];
export const PLACE_BY_ID = Object.fromEntries(PLACES.map((p) => [p.id, p]));
