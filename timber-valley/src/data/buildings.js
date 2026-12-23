// Constructible objects and buildings.
//   size      – footprint in tiles [w, d] before rotation
//   cost      – fixed item requirements
//   slot      – a material choice: `count` of any `tag` item from `options`
//               species. The chosen species colours the finished building.
//   station   – crafting station provided
//   place     – 'land' | 'waterside' (its front touches water) | 'bridge' (spans water) | 'dock' (touches water)
//   walkable  – the player can walk over it
//   light     – emits warm light at night
//   effect    – passive effect (see systems/world.js)
//   unlock    – hidden until condition met (same format as recipes)
//   module    – free-build piece: 'tile' (floor, roof) or 'edge' (walls, rails).
//               Pieces snap to the grid and stack in storeys; see systems/modules.js.
//   role      – what a piece does: floor | wall | window | door | roof | rail
const TIMBER = ['pine', 'birch', 'oak', 'cedar', 'silverwood', 'spruce', 'willow', 'cherry'];

export const CATEGORIES = [
  { id: 'craft', name: 'Workshops' },
  { id: 'home', name: 'Homes & Landmarks' },
  { id: 'trade', name: 'Trade' },
  { id: 'garden', name: 'Garden & Paths' },
  { id: 'utility', name: 'Structures' },
  { id: 'modular', name: 'Free build' },
  { id: 'furnish', name: 'Furniture' },
];

// Free-build pieces unlock once you have a carpenter's workshop.
const FREE = { built: 'carpentry' };
const MODULE_PIECES = [
  { id: 'm_floor', name: 'Floor', role: 'floor', module: 'tile', xp: 1,
    desc: 'A plank floor on short posts. Lay them side by side, or on walls for an upper storey.', cost: {},
    slot: { tag: 'plank', count: 2, label: 'Boards', options: TIMBER } },
  { id: 'm_wall', name: 'Wall', role: 'wall', module: 'edge', xp: 1,
    desc: 'One tile of log wall. Snaps to the edge you point at; stack walls for taller rooms.', cost: {},
    slot: { tag: 'plank', count: 3, label: 'Wall timber', options: TIMBER } },
  { id: 'm_window', name: 'Window Wall', role: 'window', module: 'edge', xp: 1,
    desc: 'A wall with a glazed window that glows warm at night.', cost: { window_frame: 1 },
    slot: { tag: 'plank', count: 2, label: 'Wall timber', options: TIMBER } },
  { id: 'm_door', name: 'Door Wall', role: 'door', module: 'edge', xp: 1,
    desc: 'A wall with a door. The only way in, unless you leave a gap.', cost: { door: 1 },
    slot: { tag: 'plank', count: 2, label: 'Wall timber', options: TIMBER } },
  { id: 'm_roof', name: 'Roof', role: 'roof', module: 'tile', xp: 1,
    desc: 'A sloping roof tile on top of walls. Turn two to face each other for a gable.', cost: { cedar_shingle: 2 },
    slot: { tag: 'plank', count: 1, label: 'Rafters', options: TIMBER } },
  { id: 'm_stairs', name: 'Stairs', role: 'stairs', module: 'tile', xp: 2,
    desc: 'A flight of steps up to the storey above. Put a floor where it arrives and keep the space over it open.', cost: { cord: 1 },
    slot: { tag: 'plank', count: 4, label: 'Treads', options: TIMBER } },
  { id: 'm_rail', name: 'Balcony Rail', role: 'rail', module: 'edge', xp: 1,
    desc: 'A railing along the edge of a floor, for porches and balconies.', cost: {},
    slot: { tag: 'plank', count: 1, label: 'Rails', options: TIMBER } },
].map((m) => ({ category: 'modular', size: [1, 1], unlock: FREE, ...m }));

// Furniture stands on the floors of free-build houses, on any storey. It is
// known once the first floor is laid. `flat` pieces can be walked over.
const FURNITURE = [
  { id: 'f_table', name: 'Table', desc: 'Room for a pot and two bowls, or something you are proud of.', cost: {}, holds: true,
    slot: { tag: 'plank', count: 3, label: 'Timber', options: TIMBER } },
  { id: 'f_chair', name: 'Chair', desc: 'Stand beside it for a while and you sit down.', cost: {},
    slot: { tag: 'plank', count: 2, label: 'Timber', options: TIMBER } },
  { id: 'f_bed', name: 'Bed', desc: 'Strung with cord, with a woollen blanket on top. In the evening you can sleep until morning.', cost: { cord: 2 }, bed: true,
    slot: { tag: 'plank', count: 4, label: 'Timber', options: TIMBER } },
  { id: 'f_shelf', name: 'Bookshelf', desc: 'Books about trees, mostly. Something of your own can stand on top.', cost: {}, holds: true,
    slot: { tag: 'plank', count: 4, label: 'Timber', options: TIMBER } },
  { id: 'f_lamp', name: 'Floor Lamp', desc: 'A warm light in the corner. Resin keeps it burning.', cost: { resin: 1, cord: 1 },
    slot: { tag: 'plank', count: 1, label: 'Stand', options: TIMBER } },
  { id: 'f_stove', name: 'Wood Stove', desc: 'It ticks and glows. The smoke goes up through the roof by itself. There is room for a pot on top.', cost: { resin: 2 }, station: 'cooking',
    slot: { tag: 'log', count: 4, label: 'Firewood', options: TIMBER } },
  { id: 'f_rug', name: 'Woven Rug', desc: 'Bark cord on a wooden frame, soft underfoot. You can walk on it.', cost: { cord: 3 }, flat: true,
    slot: { tag: 'plank', count: 1, label: 'Colour', options: TIMBER } },
].map((m) => ({ category: 'furnish', role: 'furniture', module: 'tile', size: [1, 1], xp: 1, unlock: { floor: true }, ...m }));

export const BUILDINGS = [
  { id: 'workbench', name: 'Workbench', category: 'craft', size: [1, 1], station: 'workbench', xp: 10,
    desc: 'A sturdy bench with a vice. Hand-saw planks and make your first tools.', cost: { pine_log: 4 } },
  { id: 'campfire', name: 'Campfire', category: 'garden', size: [1, 1], station: 'cooking', light: { color: '#ff9a4a', intensity: 9, height: 0.6, flicker: true }, xp: 6,
    desc: 'A ring of stones and a crackling fire. The forest gathers round it at night, and there is room for a pot.', cost: { branch: 6, pine_log: 2 } },
  // What the water can do (data/turning.js).
  { id: 'little_wheel', name: 'Little Wheel', category: 'garden', size: [1, 1], place: 'brookside', xp: 14, unlock: { flows: true },
    desc: 'A wheel for the brook, no bigger than a barrel lid. It turns whatever stands beside it. What that is, is up to you.', cost: { pine_plank: 4, branch: 4, cord: 1 } },
  { id: 'cog', name: 'Wooden Cog', category: 'garden', size: [1, 1], xp: 2, unlock: { built: 'little_wheel' },
    desc: 'Carries the turning on: from the wheel, to the next cog, to anything at all.', cost: { pine_plank: 1, branch: 1 } },
  { id: 'dye_pot', name: 'Dye Pot', category: 'garden', size: [1, 1], xp: 8, unlock: { neighbours: 3 },
    desc: 'What grows here can also be a colour. Which one, only the pot knows.', cost: { branch: 5, bark: 2, cord: 1 } },
  { id: 'lathe', name: 'Lathe', category: 'garden', size: [1, 1], xp: 8, unlock: { turns: 2 },
    desc: 'It goes round, and you take away what should not be there. By foot, or by brook if one runs past.', cost: { pine_plank: 6, branch: 3, cord: 2 } },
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
  { id: 'garden_bed', name: 'Kitchen Bed', category: 'garden', size: [1, 1], xp: 6, unlock: { built: 'cabin' },
    desc: 'Good earth in a wooden frame. Sow it once and it keeps coming back. It never needs watering, and it waits for you when it is ripe.', cost: { bark: 2, branch: 2 },
    slot: { tag: 'plank', count: 2, label: 'Frame timber', options: TIMBER } },
  { id: 'birdhouse', name: 'Birdhouse', category: 'garden', size: [1, 1], xp: 6,
    desc: 'A little house on a post. Songbirds settle nearby.', cost: { birch_plank: 2, pine_plank: 1 }, effect: 'birds' },
  { id: 'torch', name: 'Branch Torch', category: 'garden', size: [1, 1], light: { color: '#ff9e52', intensity: 4.5, height: 1.1, flicker: true }, xp: 3, unlock: { built: 'workbench' },
    desc: 'A stake of branches, its head wrapped in bark and dipped in resin. A small, steady flame for the first nights.', cost: { branch: 4, bark: 2, resin: 1 } },
  { id: 'woodpile', name: 'Woodpile', category: 'garden', size: [1, 1], xp: 4, unlock: { built: 'workbench' },
    desc: 'Branches cut to length and stacked under a bark lid. Every forester’s yard has one; most have several.', cost: { branch: 10, bark: 3 } },
  { id: 'lantern', name: 'Lantern Post', category: 'garden', size: [1, 1], light: { color: '#ffc46b', intensity: 6, height: 1.5 }, xp: 6,
    desc: 'A resin lantern on an oak post. Warm light for evening walks.', cost: { oak_plank: 2, resin: 2 } },
  // Keepsakes: plans a patron leaves you once you have fulfilled three of
  // their commissions. Only for the joy of it; none is needed for anything.
  { id: 'kiln', name: 'Little Kiln', category: 'garden', size: [1, 1], xp: 8, from: 'tobben', unlock: { friend: ['tobben', 3] },
    desc: 'Tobben’s own pattern: a turf-covered kiln no bigger than a barrel. It smokes contentedly, day and night.', cost: { branch: 12, bark: 4 } },
  { id: 'beehive', name: 'Bee Skeps', category: 'garden', size: [1, 1], xp: 8, from: 'isa', unlock: { friend: ['isa', 3] },
    desc: 'Two woven skeps on a bench, from Isa. The bees are the calm kind.', cost: { bark: 6, cord: 2 },
    slot: { tag: 'plank', count: 2, label: 'Bench timber', options: TIMBER } },
  { id: 'cairn', name: 'Ridge Cairn', category: 'garden', size: [1, 1], xp: 8, from: 'raskin', unlock: { friend: ['raskin', 3] },
    desc: 'Stones from the burnt ridge, with a sapling growing out of them. Raskin says it is the first of the new stand.', cost: { oak_seed: 1, bark: 2 } },
  { id: 'rowboat', name: 'Old Rowboat', category: 'garden', size: [1, 2], xp: 8, from: 'maren', unlock: { friend: ['maren', 3] }, light: { color: '#ffc46b', intensity: 4.5, height: 0.9 },
    desc: 'Maren’s first ferry, retired and full of flowers. The lantern in the bow still works.', cost: { resin: 2, cord: 2 },
    slot: { tag: 'plank', count: 4, label: 'New boards', options: TIMBER } },
  { id: 'ship_vane', name: 'Ship Vane', category: 'garden', size: [1, 1], xp: 8, from: 'halvard', unlock: { friend: ['halvard', 3] },
    desc: 'A small ship on a tall pole, turning to face the wind. Halvard counts it as boat number sixty-two and a half.', cost: { varnish: 1 },
    slot: { tag: 'plank', count: 3, label: 'Hull and pole', options: TIMBER } },
  { id: 'owl_shelf', name: 'Eleven Owls', category: 'garden', size: [1, 1], xp: 8, from: 'solve', unlock: { friend: ['solve', 3] },
    desc: 'All of Sölve’s first owls on one shelf. Two are owls. The rest did their best.', cost: { branch: 4 },
    slot: { tag: 'plank', count: 3, label: 'Shelf timber', options: TIMBER } },
  { id: 'snow_lantern', name: 'Snow Lantern', category: 'garden', size: [1, 1], xp: 8, from: 'ylva', unlock: { friend: ['ylva', 3] }, light: { color: '#ffc46b', intensity: 5, height: 0.8 },
    desc: 'Stones stacked around a flame, the way Ylva marks the path when it snows. You can see it from a long way off.', cost: { resin: 2, bark: 1 } },
  { id: 'wicker_goose', name: 'Wicker Goose', category: 'garden', size: [1, 1], xp: 8, from: 'linnea', unlock: { friend: ['linnea', 3] },
    desc: 'Linnea’s first commission, forty years ago, was a goose. Nobody ever came for it, so she made more. It is full of daisies.', cost: { withy: 6 } },
  { id: 'wattle', name: 'Wattle Fence', category: 'garden', size: [1, 1], xp: 2, unlock: { item: 'withy' },
    desc: 'Withies woven round five stakes. Keeps the wind out and the peas in.', cost: { withy: 3 } },
  { id: 'cat_basket', name: 'Cat’s Basket', category: 'garden', size: [1, 1], xp: 6, unlock: { cat: true },
    desc: 'Woven a little too big, with a blanket in it. The cat has been told that it is free to sleep anywhere else.', cost: { branch: 6, cord: 1 } },
  { id: 'bench_two', name: 'Bench for Two', category: 'garden', size: [2, 1], xp: 12, seat: true, unlock: { notebook: true }, light: { color: '#ffc46b', intensity: 4, height: 0.9 },
    desc: 'From a drawing on the last page. There is an E carved in one end. The other end is left for you.', cost: { cord: 2, resin: 1 },
    slot: { tag: 'plank', count: 6, label: 'Seat timber', options: TIMBER } },
  { id: 'arbour', name: 'Willow Arbour', category: 'garden', size: [1, 1], xp: 12, seat: true, unlock: { poi: 'weaver_hut' },
    desc: 'A small green room with a seat in it, woven from living willow. It goes on growing.', cost: { withy: 10, cord: 1 },
    slot: { tag: 'plank', count: 2, label: 'Seat timber', options: ['willow', ...TIMBER.filter((t) => t !== 'willow')] } },
  { id: 'year_pole', name: 'Year Pole', category: 'garden', size: [1, 1], xp: 40, unlock: { anyItem: ['wreath_spring', 'wreath_summer', 'wreath_autumn', 'wreath_winter'] },
    desc: 'A tall pole hung with a wreath from every season. It takes a whole year to make, and nobody is in a hurry.', cost: { wreath_spring: 1, wreath_summer: 1, wreath_autumn: 1, wreath_winter: 1, cord: 2 },
    slot: { tag: 'plank', count: 4, label: 'Pole', options: TIMBER } },
  { id: 'notice_board', name: 'Notice Board', category: 'utility', size: [1, 1], xp: 10, unlock: { built: 'cabin' },
    desc: 'A roofed board by the path. Travellers pin requests to it; fulfil them for gifts and rare timber.', cost: { pine_plank: 4, cord: 1, branch: 4 } },
  { id: 'sawmill', name: 'Sawmill', category: 'craft', size: [2, 2], station: 'sawmill', xp: 30,
    desc: 'A blade, a carriage and a roof. Doubles plank yield and squares beams.', cost: { pine_plank: 12, oak_log: 6, cord: 4 } },
  { id: 'carpentry', name: 'Carpenter’s Workshop', category: 'craft', size: [2, 2], station: 'carpentry', xp: 35,
    desc: 'Joinery, furniture and doors, behind walls packed with woven branches. The heart of a working village.', cost: { pine_beam: 4, cedar_shingle: 6, branch: 8 },
    slot: { tag: 'plank', count: 10, label: 'Wall timber', options: TIMBER } },
  { id: 'nursery', name: 'Tree Nursery', category: 'utility', size: [2, 2], effect: 'nursery', xp: 25,
    desc: 'Cold frames and seed beds. Young trees nearby grow twice as fast.', cost: { cord: 4, resin: 3 },
    slot: { tag: 'plank', count: 6, label: 'Bed timber', options: TIMBER } },
  { id: 'cabin', bed: true, name: 'Forest Cabin', category: 'home', size: [2, 3], light: { color: '#ffb766', intensity: 6, height: 1.0, windows: true }, xp: 80,
    desc: 'A lakeside home of your own: oak frame, cedar roof, birch-furnished rooms and walls of whatever timber you love.',
    cost: { oak_beam: 6, cedar_shingle: 12, furniture_set: 1, window_frame: 2, door: 1 },
    slot: { tag: 'plank', count: 14, label: 'Wall timber', options: TIMBER } },
  // The homes of those who move in: known while somebody is on the way (data/settlers.js).
  ...[['halvard', 'Halvard’s House', 'A slate roof, a blue door and an oar above it. Give it some room: there will be boats.'], ['isa', 'Isa’s House', 'Straw on the roof and something climbing by the door. Bees will move in before the furniture does.'], ['tobben', 'Tobben’s House', 'Low and dark and warm, with wood along the wall. The lamp by the door is always lit.'], ['raskin', 'Raskin’s House', 'Turf on the roof. Two small trees have already settled there, and are allowed to stay.'], ['solve', 'Sölve’s House', 'The sign is a little crooked. It is supposed to be, now.']]
    .map(([who, name, desc]) => ({ id: `home_${who}`, settler: who, name, desc, category: 'home', size: [2, 2], light: { color: '#ffb766', intensity: 5, height: 0.9, windows: true }, xp: 50, cost: { oak_beam: 2, cedar_shingle: 6 }, slot: { tag: 'plank', count: 8, label: 'Wall timber', options: TIMBER } })),
  { id: 'bridge', name: 'Footbridge', category: 'utility', size: [1, 4], place: 'bridge', walkable: true, xp: 30,
    desc: 'An arched oak bridge with branches under the boards. Place it across the stream to reach the far bank.', cost: { oak_beam: 4, cord: 2, branch: 10 },
    slot: { tag: 'plank', count: 6, label: 'Deck boards', options: TIMBER } },
  { id: 'dock', name: 'Lakeside Dock', category: 'utility', size: [1, 3], place: 'dock', walkable: true, xp: 25,
    desc: 'A cedar jetty reaching out over the water. Perfect for watching the sunset.', cost: { oak_beam: 3, cedar_plank: 6, branch: 12 } },
  { id: 'watchtower', name: 'Watchtower', category: 'utility', size: [2, 2], effect: 'tower', light: { color: '#ffc46b', intensity: 5, height: 3.4 }, xp: 45,
    desc: 'A tall lookout. From the top you can see every landmark in the vale.', cost: { pine_beam: 6, cord: 4 },
    slot: { tag: 'plank', count: 8, label: 'Platform timber', options: TIMBER } },
  { id: 'carving', name: 'Carving Studio', category: 'craft', size: [2, 2], station: 'carving', xp: 40,
    desc: 'Knives, gouges and good north light. Turn rare timber into masterworks.', cost: { oak_beam: 4, cedar_shingle: 4, branch: 8 },
    slot: { tag: 'plank', count: 8, label: 'Wall timber', options: TIMBER }, unlock: { anyItem: ['pine_figured', 'birch_figured', 'oak_figured', 'cedar_figured', 'silverwood_figured', 'spruce_figured', 'willow_figured', 'cherry_figured', 'silverwood_log'] } },
  { id: 'watermill', name: 'Watermill', category: 'craft', size: [2, 2], place: 'waterside', station: 'sawmill', effect: 'mill', xp: 60, unlock: { poi: 'old_mill' },
    desc: 'A sawmill that the river works for you. Saws twice as fast. Stand it on the bank with the wheel over the water.', cost: { oak_beam: 2, spruce_beam: 4, cord: 4 },
    slot: { tag: 'plank', count: 12, label: 'Wall timber', options: ['spruce', ...TIMBER.filter((t) => t !== 'spruce')] } },
  { id: 'mountain_lodge', name: 'Mountain Lodge', category: 'home', size: [3, 3], light: { color: '#ffb766', intensity: 7, height: 1.2, windows: true }, xp: 120, unlock: { poi: 'mountain_hut' },
    desc: 'A stone foot, a broad roof made to carry snow, and a balcony for the view. Room for whoever is caught by the weather.',
    cost: { spruce_beam: 8, cedar_shingle: 12, window_frame: 4, door: 1 },
    slot: { tag: 'plank', count: 18, label: 'Wall timber', options: ['spruce', ...TIMBER.filter((t) => t !== 'spruce')] } },
  { id: 'stilt_house', bed: true, name: 'Stilt House', category: 'home', size: [2, 2], place: 'waterside', light: { color: '#ffb766', intensity: 6, height: 1.4, windows: true }, xp: 100, unlock: { poi: 'heron_hide' },
    desc: 'A small house with its front legs in the water and a reed-green roof. You can fish from bed, or say that you do.',
    cost: { cherry_beam: 4, withy: 12, window_frame: 2, door: 1 },
    slot: { tag: 'plank', count: 12, label: 'Wall timber', options: ['cherry', ...TIMBER.filter((t) => t !== 'cherry')] } },
  { id: 'pavilion', name: 'Moon Pavilion', category: 'home', size: [3, 3], light: { color: '#bdf5ea', intensity: 8, height: 2.2 }, xp: 150,
    desc: 'A landmark of silverwood pillars and chimes. It rings softly whenever the wind moves through the vale.',
    cost: { silverwood_plank: 10, oak_beam: 4, cedar_shingle: 8, silver_chime: 2 }, unlock: { item: 'silverwood_log' } },
];

// What belongs to a trade (data/trade.js). `unlock.trade`: a way, and how far
// along it; either will do where there are two.
const TRADE = [
  { id: 'storage_yard', name: 'Storage Yard', size: [2, 2], xp: 25, unlock: { trade: { timber: 1 } }, effect: 'yard',
    desc: 'Stacks on bearers, sorted by wood, with room for sixty more. An order is won by what is already lying here.', cost: { coin: 20, pine_log: 8, cord: 4 } },
  { id: 'drying_shed', name: 'Drying Shed', size: [2, 2], xp: 35, unlock: { trade: { timber: 2, artisan: 2 } }, effect: 'drying',
    desc: 'Slatted walls and a slow wind. Boards leave it straighter than they came, and what one makes of them turns out better.', cost: { coin: 60, pine_beam: 4, cedar_shingle: 6 },
    slot: { tag: 'plank', count: 12, label: 'Slats', options: TIMBER } },
  { id: 'treatment_shed', name: 'Treatment Shed', size: [2, 2], xp: 45, unlock: { trade: { timber: 3 } }, effect: 'treating',
    desc: 'A long trough of warm resin. Any wood that has been through it can stand out in the rain.', cost: { coin: 160, oak_beam: 4, resin: 8, cedar_shingle: 6 } },
  { id: 'loading_station', name: 'Loading Station', size: [2, 2], xp: 45, unlock: { trade: { timber: 3 } }, effect: 'loading',
    desc: 'A ramp and a small crane. Every cart takes six more and is back sooner.', cost: { coin: 220, oak_beam: 6, cord: 8 } },
  { id: 'warehouse', name: 'Distribution Warehouse', size: [3, 3], xp: 90, unlock: { trade: { timber: 4 } }, effect: 'warehouse',
    desc: 'High doors, dry floors, and a floor to join wall frames on. The river knows it by its gable.', cost: { coin: 700, oak_beam: 8, cedar_shingle: 16, window_frame: 4 },
    slot: { tag: 'plank', count: 24, label: 'Walls', options: TIMBER } },
  { id: 'market_stall', name: 'Market Stall', size: [2, 2], xp: 25, unlock: { trade: { artisan: 1 } }, effect: 'stall',
    desc: 'It folds together and goes on the cart. Room for two more pieces wherever you set it up.', cost: { coin: 20, branch: 8, cord: 4 },
    slot: { tag: 'plank', count: 8, label: 'Table', options: TIMBER } },
  { id: 'finishing_studio', name: 'Finishing Studio', size: [2, 2], xp: 45, unlock: { trade: { artisan: 3 } }, effect: 'finishing',
    desc: 'North light, clean brushes, no dust. Two finishes can be had nowhere else, and every surface comes out better.', cost: { coin: 80, window_frame: 4, cedar_shingle: 6, varnish: 2 },
    slot: { tag: 'plank', count: 14, label: 'Walls', options: TIMBER } },
  { id: 'design_workshop', name: 'Design Workshop', size: [2, 2], xp: 45, unlock: { trade: { artisan: 3 } }, effect: 'design',
    desc: 'A drawing table, a hot iron, and a wall to pin half ideas on. New ways to touch a surface begin here.', cost: { coin: 90, window_frame: 3, oak_plank: 8, cedar_shingle: 6 },
    slot: { tag: 'plank', count: 10, label: 'Walls', options: TIMBER } },
  { id: 'showroom', name: 'Showroom', size: [3, 3], xp: 90, light: { color: '#ffce8a', intensity: 7, height: 1.4, windows: true }, unlock: { trade: { artisan: 4 } }, effect: 'showroom',
    desc: 'Tall windows and one thing at a time in the light. Two more pieces at every fair come from here.', cost: { coin: 220, window_frame: 6, door: 1, cedar_shingle: 14 },
    slot: { tag: 'plank', count: 20, label: 'Walls', options: TIMBER } },
].map((b) => ({ category: 'trade', ...b }));
BUILDINGS.push(...TRADE, ...MODULE_PIECES, ...FURNITURE);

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
