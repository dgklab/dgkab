// House plans that come with free building, so nobody has to start from a bare
// floor. Drawn as rows of tiles; systems/blueprints.js turns them into pieces.
//
//   w, d     – tiles wide and deep
//   storeys  – storeys of walls
//   doors    – ground-floor doors: [side, position along it]
//   windows  – the same, on every storey (a door in the same place wins)
//   stairs   – [x, z, dir] on the ground floor
//   things   – furniture on the ground floor: [piece, x, z, dir, wood]
//   deck     – extra floor tiles in front (south), with rails round them
export const HOUSE_PLANS = [
  { id: 'hut', name: 'Forester’s Hut', desc: 'One room, a door and light from three sides.', w: 3, d: 2, storeys: 1, doors: [['s', 1]], windows: [['n', 1], ['w', 1], ['e', 0]] },
  { id: 'lodge', name: 'Long Lodge', desc: 'A long room with a sunny deck to sit on.', w: 5, d: 2, storeys: 1, doors: [['s', 2]], windows: [['n', 1], ['n', 3], ['s', 0], ['s', 4], ['w', 0], ['e', 0]], deck: [1, 2, 3] },
  { id: 'cottage', name: 'Two-storey Cottage', desc: 'Stairs along the back wall, a bedroom under the roof.', w: 4, d: 2, storeys: 2, doors: [['s', 2]], windows: [['s', 0], ['s', 2], ['s', 3], ['n', 0], ['n', 3], ['w', 1], ['e', 1]], stairs: [1, 0, 1] },
  { id: 'home', name: 'Forester’s Home', desc: 'One long room, ready to live in: a bed, a stove, and a table by the window.', w: 6, d: 2, storeys: 1, doors: [['s', 2]], windows: [['n', 1], ['n', 4], ['s', 0], ['s', 4], ['w', 1], ['e', 0], ['e', 1]],
    things: [['f_bed', 0, 0, 0], ['f_lamp', 0, 1, 0], ['f_rug', 1, 1, 1], ['f_shelf', 2, 0, 0], ['f_stove', 3, 0, 0], ['f_table', 5, 0, 0], ['f_chair', 5, 1, 2]] },
];
