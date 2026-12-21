// Constructible objects and buildings.
//   size      – footprint in tiles [w, d] before rotation
//   cost      – fixed item requirements
//   slot      – a material choice: `count` of any `tag` item from `options`
//               species. The chosen species colours the finished building.
//   station   – crafting station provided
//   place     – 'land' | 'bridge' (spans water) | 'dock' (touches water)
//   walkable  – the player can walk over it
//   light     – emits warm light at night
//   effect    – passive effect (see systems/world.js)
//   unlock    – hidden until condition met (same format as recipes)
const TIMBER = ['pine', 'birch', 'oak', 'cedar', 'silverwood'];

export const CATEGORIES = [
  { id: 'craft', name: 'Workshops' },
  { id: 'home', name: 'Homes & Landmarks' },
  { id: 'garden', name: 'Garden & Paths' },
  { id: 'utility', name: 'Structures' },
];

export const BUILDINGS = [
  { id: 'workbench', name: 'Workbench', category: 'craft', size: [1, 1], station: 'workbench', xp: 10,
    desc: 'A sturdy bench with a vice. Hand-saw planks and make your first tools.', cost: { pine_log: 4 } },
  { id: 'campfire', name: 'Campfire', category: 'garden', size: [1, 1], light: { color: '#ff9a4a', intensity: 9, height: 0.6, flicker: true }, xp: 6,
    desc: 'A ring of stones and a crackling fire. The forest gathers round it at night.', cost: { branch: 6, pine_log: 2 } },
  { id: 'log_rack', name: 'Log Rack', category: 'garden', size: [1, 1], xp: 4,
    desc: 'Neatly stacked logs. Stack whichever wood you are proudest of.', cost: {},
    slot: { tag: 'log', count: 4, label: 'Logs', options: TIMBER } },
  { id: 'plank_path', name: 'Plank Path', category: 'garden', size: [1, 1], walkable: true, xp: 2,
    desc: 'A short boardwalk tile. Join them into winding paths.', cost: {},
    slot: { tag: 'plank', count: 2, label: 'Boards', options: TIMBER } },
  { id: 'fence', name: 'Fence', category: 'garden', size: [1, 1], xp: 2,
    desc: 'Split-rail fencing to frame gardens and paths.', cost: {},
    slot: { tag: 'plank', count: 2, label: 'Rails', options: TIMBER } },
  { id: 'bench', name: 'Garden Bench', category: 'garden', size: [1, 1], xp: 5,
    desc: 'Somewhere to sit and watch the light move through the trees.', cost: { cord: 1 },
    slot: { tag: 'plank', count: 3, label: 'Seat timber', options: TIMBER } },
  { id: 'planter', name: 'Flower Planter', category: 'garden', size: [1, 1], xp: 5,
    desc: 'A raised bed of wildflowers. Butterflies find it quickly.', cost: { bark: 2 },
    slot: { tag: 'plank', count: 2, label: 'Box timber', options: TIMBER } },
  { id: 'birdhouse', name: 'Birdhouse', category: 'garden', size: [1, 1], xp: 6,
    desc: 'A little house on a post. Songbirds settle nearby.', cost: { birch_plank: 2, pine_plank: 1 }, effect: 'birds' },
  { id: 'lantern', name: 'Lantern Post', category: 'garden', size: [1, 1], light: { color: '#ffc46b', intensity: 6, height: 1.5 }, xp: 6,
    desc: 'A resin lantern on an oak post. Warm light for evening walks.', cost: { oak_plank: 2, resin: 2 } },
  { id: 'sawmill', name: 'Sawmill', category: 'craft', size: [2, 2], station: 'sawmill', xp: 30,
    desc: 'A blade, a carriage and a roof. Doubles plank yield and squares beams.', cost: { pine_plank: 12, oak_log: 6, cord: 4 } },
  { id: 'carpentry', name: 'Carpenter’s Workshop', category: 'craft', size: [2, 2], station: 'carpentry', xp: 35,
    desc: 'Joinery, furniture and doors. The heart of a working village.', cost: { pine_beam: 4, cedar_shingle: 6 },
    slot: { tag: 'plank', count: 10, label: 'Wall timber', options: TIMBER } },
  { id: 'nursery', name: 'Tree Nursery', category: 'utility', size: [2, 2], effect: 'nursery', xp: 25,
    desc: 'Cold frames and seed beds. Young trees nearby grow twice as fast.', cost: { cord: 4, resin: 3 },
    slot: { tag: 'plank', count: 6, label: 'Bed timber', options: TIMBER } },
  { id: 'cabin', name: 'Forest Cabin', category: 'home', size: [2, 3], light: { color: '#ffb766', intensity: 6, height: 1.0, windows: true }, xp: 80,
    desc: 'A lakeside home of your own: oak frame, cedar roof, birch-furnished rooms and walls of whatever timber you love.',
    cost: { oak_beam: 6, cedar_shingle: 12, furniture_set: 1, window_frame: 2, door: 1 },
    slot: { tag: 'plank', count: 14, label: 'Wall timber', options: TIMBER } },
  { id: 'bridge', name: 'Footbridge', category: 'utility', size: [1, 4], place: 'bridge', walkable: true, xp: 30,
    desc: 'An arched oak bridge. Place it across the stream to reach the far bank.', cost: { oak_beam: 4, cord: 2 },
    slot: { tag: 'plank', count: 6, label: 'Deck boards', options: TIMBER } },
  { id: 'dock', name: 'Lakeside Dock', category: 'utility', size: [1, 3], place: 'dock', walkable: true, xp: 25,
    desc: 'A cedar jetty reaching out over the water. Perfect for watching the sunset.', cost: { oak_beam: 3, cedar_plank: 6 } },
  { id: 'watchtower', name: 'Watchtower', category: 'utility', size: [2, 2], effect: 'tower', light: { color: '#ffc46b', intensity: 5, height: 3.4 }, xp: 45,
    desc: 'A tall lookout. From the top you can see every landmark in the vale.', cost: { pine_beam: 6, cord: 4 },
    slot: { tag: 'plank', count: 8, label: 'Platform timber', options: TIMBER } },
  { id: 'carving', name: 'Carving Studio', category: 'craft', size: [2, 2], station: 'carving', xp: 40,
    desc: 'Knives, gouges and good north light. Turn rare timber into masterworks.', cost: { oak_beam: 4, cedar_shingle: 4 },
    slot: { tag: 'plank', count: 8, label: 'Wall timber', options: TIMBER }, unlock: { anyItem: ['pine_figured', 'birch_figured', 'oak_figured', 'cedar_figured', 'silverwood_figured', 'silverwood_log'] } },
  { id: 'pavilion', name: 'Moon Pavilion', category: 'home', size: [3, 3], light: { color: '#bdf5ea', intensity: 8, height: 2.2 }, xp: 150,
    desc: 'A landmark of silverwood pillars and chimes. It rings softly whenever the wind moves through the vale.',
    cost: { silverwood_plank: 10, oak_beam: 4, cedar_shingle: 8, silver_chime: 2 }, unlock: { item: 'silverwood_log' } },
];

export const BUILDING_BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

// Full cost for a building with the chosen slot species.
export function buildingCost(def, slotSpecies) {
  const cost = { ...def.cost };
  if (def.slot) {
    const key = `${slotSpecies}_${def.slot.tag}`;
    cost[key] = (cost[key] || 0) + def.slot.count;
  }
  return cost;
}

// Footprint size after rotation (rot in quarter turns).
export function footprint(def, rot) {
  const [w, d] = def.size;
  return rot % 2 === 0 ? [w, d] : [d, w];
}
