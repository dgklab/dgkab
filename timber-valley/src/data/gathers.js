// What gathers by the brook. Who comes depends on how the water was led, and
// that is never said straight out: each has a line, and in it lies the reason
// (docs/DESIGN.md, “Water”). from/to: time of day.
export const GATHERS = [
  { id: 'frog', name: 'A small green frog', likes: 'pool', seasons: ['spring', 'summer', 'autumn'], from: 0.52, to: 0.97, line: 'It likes water that has come to a stop. When a chime sounds it answers, a little too late.' },
  { id: 'ducks', name: 'A duck with four children', likes: 'ring', seasons: ['spring', 'summer'], from: 0.27, to: 0.74, line: 'Round and round they go. The one at the back believes that it is in front.' },
  { id: 'wagtail', name: 'A wagtail', likes: 'fork', seasons: ['spring', 'summer', 'autumn'], from: 0.26, to: 0.76, line: 'It stands where the water cannot make up its mind, and beats time with its tail.' },
  { id: 'damselfly', name: 'A blue damselfly', likes: 'irises', seasons: ['summer', 'spring'], from: 0.36, to: 0.72, line: 'It is looking for the flower that it is sitting on.' },
  { id: 'deer', name: 'A deer that drinks', likes: 'quiet', seasons: ['spring', 'summer', 'autumn'], from: 0.24, to: 0.4, line: 'It has walked past all that sounds, to where nothing does.' },
  { id: 'otter', name: 'An otter', likes: 'fall', seasons: ['spring', 'summer', 'autumn', 'winter'], from: 0.34, to: 0.8, line: 'It goes down where the water goes down. Then it walks all the way up again, and looks serious.' },
  { id: 'fox', name: 'A fox on its way somewhere', likes: 'ice', seasons: ['winter'], from: 0.6, to: 0.93, line: 'It has stopped by the ice, with its head on one side. Somebody is still running, down there.' },
];
export const GATHER_BY_ID = Object.fromEntries(GATHERS.map((q) => [q.id, q]));
export const AT_ONCE = 2, QUIET_RUN = 7, FALL = 0.34, FLOWERS = 9; // guests at a time; tiles without a chime; how steep; how long a brook irises make a show of
