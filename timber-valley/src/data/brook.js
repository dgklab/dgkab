// The brook: a spring wells up near your cabin, and where the water goes from
// there is yours to say. Boats of bark sail in it, and chimes hung over it
// sound as they pass, so the way the brook runs becomes a tune.
export const MOST = 260;      // tiles of brook
export const RISE = 0.34;     // how much higher the next tile may lie: water does not climb
export const LAPS = 8;        // times round a ring before a boat has had enough
export const FLEET = 6;       // boats at once
export const LEAF_EVERY = 75; // seconds between leaves that come floating by themselves

export const SPRING = {
  kicker: 'Not here yesterday',
  title: 'Water, in the middle of the grass',
  line: 'A spring has opened near your cabin. It is wondering which way to go.',
};
// What sails, by season. In winter nothing sails, but ice is not bad either.
export const VESSEL = {
  spring: { id: 'bark', name: 'a bark boat', verb: 'Launch a bark boat' },
  summer: { id: 'bark', name: 'a bark boat', verb: 'Launch a bark boat' },
  autumn: { id: 'bark', name: 'a bark boat', verb: 'Launch a bark boat' },
  winter: { id: 'cone', name: 'a pine cone', verb: 'Send a pine cone sliding' },
};
// The eight chimes, lowest and longest first; the notes are the kantele’s (data/strings.js).
export const CHIME_COLORS = ['#b5563f', '#cf7f3c', '#dba93f', '#9aa84a', '#5f9a6a', '#4f94a0', '#5f78b0', '#8f6aa8'];
