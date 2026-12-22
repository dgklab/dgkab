// The places you can sail to. Each has its own ground, forest and buildings;
// what you carry, know and have been given comes with you.
//   seed   – mixed into the world's seed, so every world has its own
//   after  – the landmark that tells you of it: until then the boat says nothing
//   landing – where the boat waits, away from home
export const PLACES = [
  { id: 'vale', name: 'Stillwood Valley', seed: 0,
    line: 'Everything is where you left it, only a little taller.' },
  { id: 'alpine', name: 'The High Valley', seed: 0x2a17b3, landing: 'alpine_landing',
    line: 'Cold air, long views, and spruce all the way up to the snow.' },
  { id: 'meadow', name: 'The Water Meadows', seed: 0x5c3e91, landing: 'meadow_landing', after: 'alpine_landing',
    line: 'Low green islands, slow water, and willows leaning over all of it.' },
];
export const PLACE_BY_ID = Object.fromEntries(PLACES.map((p) => [p.id, p]));
