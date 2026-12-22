// Crafting recipes. `station` must match a building's `station` (or 'hand').
// `unlock` (optional) hides a recipe until the condition is met, at which point
// the player "discovers" it. Supported conditions:
//   { item: id }               – has ever owned the item
//   { poi: id }                – has explored the point of interest
//   { mastery: [skill, level] } – has reached the mastery level
//   { cook: id }                – has had the ingredient, and a fire to cook at
//   { built: type }            – has built at least one of a building
// `time` is seconds of station work for one; the rest of a batch goes quicker
// (systems/crafting.js). Jobs run in the background. The mill saws faster than
// the hand, and only masterworks and food are meant to be waited for.
import { WHITTLED, WHITTLED_TWIGS, whittledId } from './whittling.js';
import { DISHES } from './dishes.js';

export const STATIONS = {
  hand: { name: 'By hand', icon: 'hand' },
  workbench: { name: 'Workbench', icon: 'workbench' },
  sawmill: { name: 'Sawmill', icon: 'sawmill' },
  carpentry: { name: 'Carpenter’s Workshop', icon: 'carpentry' },
  carving: { name: 'Carving Studio', icon: 'carving' },
  cooking: { name: 'Cooking', icon: 'cooking' },
};

const r = [];
const FOUND = ['silverwood', 'spruce', 'willow', 'cherry']; // sawn once you have a log of it
const add = (x) => r.push({ time: 3, xp: 4, ...x });

// --- By hand
add({ id: 'cord', name: 'Twist bark cord', station: 'hand', in: { bark: 2 }, out: { cord: 1 }, time: 2, xp: 2 });
for (const w of WHITTLED) add({ id: whittledId(w.of), name: `Whittle a ${w.name.split(' ')[1]}`, station: 'hand', in: { branch: WHITTLED_TWIGS }, out: { [whittledId(w.of)]: 1 }, time: 8, xp: 4, unlock: { met: w.of } });
add({ id: 'kindling', name: 'Tie Kindling', station: 'hand', in: { branch: 6 }, out: { kindling: 1 }, time: 2, xp: 2, unlock: { built: 'notice_board' } });

// Wreaths: one for each season, from what grows then.
for (const [season, plant] of [['Spring', 'anemone'], ['Summer', 'blueberry'], ['Autumn', 'chanterelle'], ['Winter', 'juniper']]) {
  add({ id: `wreath_${season.toLowerCase()}`, name: `Bind ${season} Wreath`, station: 'hand', in: { [plant]: 6, branch: 4, cord: 1 }, out: { [`wreath_${season.toLowerCase()}`]: 1 }, time: 5, xp: 10, unlock: { item: plant } });
}

// --- Workbench: slow hand-sawing, first tools, small components
for (const sp of ['pine', 'birch', 'oak', 'cedar', 'silverwood', 'spruce', 'willow', 'cherry']) {
  add({ id: `wb_${sp}_plank`, name: `Hand-saw ${sp === 'silverwood' ? 'Silverwood' : sp[0].toUpperCase() + sp.slice(1)} Planks`,
    station: 'workbench', in: { [`${sp}_log`]: 1 }, out: { [`${sp}_plank`]: 2 }, time: 3, xp: 3,
    ...(FOUND.includes(sp) ? { unlock: { item: `${sp}_log` } } : {}) });
}
add({ id: 'shingles', name: 'Split Cedar Shingles', station: 'workbench', in: { cedar_log: 1 }, out: { cedar_shingle: 4 }, time: 3, xp: 4, unlock: { item: 'cedar_log' } });
add({ id: 'varnish', name: 'Cook Resin Varnish', station: 'workbench', in: { resin: 2 }, out: { varnish: 1 }, time: 3.5, xp: 4, unlock: { item: 'resin' } });
add({ id: 'bark_basket', name: 'Fold a Bark Basket', station: 'workbench', in: { bark: 4, cord: 1 }, out: { bark_basket: 1 }, time: 3, xp: 4, unlock: { built: 'notice_board' } });
add({ id: 'window_frame', name: 'Window Frame', station: 'workbench', in: { pine_plank: 2, resin: 1 }, out: { window_frame: 1 }, time: 3.5, xp: 6 });
add({ id: 'felling_axe', name: 'Felling Axe', station: 'workbench', in: { old_axe_head: 1, birch_plank: 2, cord: 1 }, out: { felling_axe: 1 }, time: 4, xp: 15, unlock: { item: 'old_axe_head' } });
add({ id: 'kantele', name: 'Kantele', station: 'workbench', in: { birch_plank: 3, cord: 2 }, out: { kantele: 1 }, time: 9, xp: 12, unlock: { poi: 'workshop_ruin' } });
add({ id: 'fishing_rod', name: 'Fishing Rod', station: 'workbench', in: { branch: 3, cord: 2 }, out: { fishing_rod: 1 }, time: 3.5, xp: 8, unlock: { poi: 'old_cabin' } });
add({ id: 'bow_saw', name: 'Bow Saw', station: 'workbench', in: { saw_blade: 1, birch_plank: 2, cord: 2 }, out: { bow_saw: 1 }, time: 4, xp: 20, unlock: { item: 'saw_blade' } });

add({ id: 'withy', name: 'Split Withies', station: 'workbench', in: { willow_log: 1 }, out: { withy: 4 }, time: 3, xp: 4, unlock: { item: 'willow_log' } });
add({ id: 'willow_basket', name: 'Weave a Willow Basket', station: 'workbench', in: { withy: 5 }, out: { willow_basket: 1 }, time: 4, xp: 8, unlock: { item: 'withy' } });

// --- Sawmill: efficient planks, beams, veneer
for (const sp of ['pine', 'birch', 'oak', 'cedar', 'silverwood', 'spruce', 'willow', 'cherry']) {
  const nm = sp === 'silverwood' ? 'Silverwood' : sp[0].toUpperCase() + sp.slice(1);
  add({ id: `sm_${sp}_plank`, name: `Mill ${nm} Planks`, station: 'sawmill', in: { [`${sp}_log`]: 1 }, out: { [`${sp}_plank`]: 4 }, time: 2.5, xp: 3,
    ...(FOUND.includes(sp) ? { unlock: { item: `${sp}_log` } } : {}) });
}
for (const sp of ['pine', 'oak', 'cedar', 'spruce', 'cherry']) {
  const nm = sp[0].toUpperCase() + sp.slice(1);
  add({ id: `sm_${sp}_beam`, name: `Square ${nm} Beam`, station: 'sawmill', in: { [`${sp}_log`]: 2 }, out: { [`${sp}_beam`]: 1 }, time: 2.5, xp: 5, ...(FOUND.includes(sp) ? { unlock: { item: `${sp}_log` } } : {}) });
}
add({ id: 'veneer', name: 'Peel Birch Veneer', station: 'sawmill', in: { birch_log: 1 }, out: { birch_veneer: 3 }, time: 2.5, xp: 4 });

// --- Carpenter's workshop: furniture and components
add({ id: 'door', name: 'Oak Door', station: 'carpentry', in: { oak_plank: 3, cord: 1 }, out: { door: 1 }, time: 3.5, xp: 8 });
add({ id: 'birch_chair', name: 'Birch Chair', station: 'carpentry', in: { birch_plank: 3, varnish: 1 }, out: { birch_chair: 1 }, time: 3.5, xp: 8 });
add({ id: 'oak_table', name: 'Oak Table', station: 'carpentry', in: { oak_plank: 4, oak_beam: 1 }, out: { oak_table: 1 }, time: 4, xp: 10 });
add({ id: 'pine_bed', name: 'Pine Bed', station: 'carpentry', in: { pine_plank: 5, cord: 2 }, out: { pine_bed: 1 }, time: 4, xp: 10 });
add({ id: 'furniture_set', name: 'Birch Furniture Set', station: 'carpentry', in: { birch_chair: 2, birch_veneer: 2, varnish: 1 }, out: { furniture_set: 1 }, time: 5, xp: 18 });

// --- Carving studio: carvings and masterworks
add({ id: 'carved_owl', name: 'Carved Owl', station: 'carving', in: { birch_plank: 2 }, out: { carved_owl: 1 }, time: 6, xp: 8 });
add({ id: 'silver_chime', name: 'Silverwood Chime', station: 'carving', in: { silverwood_plank: 3, cord: 1 }, out: { silver_chime: 1 }, time: 5, xp: 14, unlock: { item: 'silverwood_log' } });
add({ id: 'mw_amber_fox', name: 'Amber Fox', station: 'carving', in: { pine_figured: 1, varnish: 1 }, out: { mw_amber_fox: 1 }, time: 10, xp: 30, unlock: { item: 'pine_figured' } });
add({ id: 'mw_birdseye_bowl', name: 'Birdseye Bowl', station: 'carving', in: { birch_figured: 1, varnish: 1 }, out: { mw_birdseye_bowl: 1 }, time: 10, xp: 30, unlock: { item: 'birch_figured' } });
add({ id: 'mw_tiger_chest', name: 'Tiger Oak Chest', station: 'carving', in: { oak_figured: 1, oak_plank: 2, cord: 1 }, out: { mw_tiger_chest: 1 }, time: 12, xp: 34, unlock: { item: 'oak_figured' } });
add({ id: 'mw_flame_box', name: 'Flame Cedar Box', station: 'carving', in: { cedar_figured: 1, resin: 1 }, out: { mw_flame_box: 1 }, time: 10, xp: 30, unlock: { item: 'cedar_figured' } });
add({ id: 'mw_moon_crown', name: 'Moon Crown', station: 'carving', in: { silverwood_figured: 1, silver_chime: 1 }, out: { mw_moon_crown: 1 }, time: 14, xp: 40, unlock: { item: 'silverwood_figured' } });
add({ id: 'mw_spruce_fiddle', name: 'Resonance Fiddle', station: 'carving', in: { spruce_figured: 1, birch_veneer: 1, varnish: 1 }, out: { mw_spruce_fiddle: 1 }, time: 14, xp: 36, unlock: { item: 'spruce_figured' } });
add({ id: 'mw_ribbon_cradle', name: 'Ribbon Cradle', station: 'carving', in: { willow_figured: 1, withy: 6 }, out: { mw_ribbon_cradle: 1 }, time: 12, xp: 32, unlock: { item: 'willow_figured' } });
add({ id: 'mw_blossom_box', name: 'Blossom Music Box', station: 'carving', in: { cherry_figured: 1, birch_veneer: 1, varnish: 1 }, out: { mw_blossom_box: 1 }, time: 12, xp: 36, unlock: { item: 'cherry_figured' } });

// --- At a campfire or a stove (data/dishes.js)
for (const d of DISHES) add({ id: d.id, name: d.name, station: 'cooking', in: d.in, out: { [d.id]: 1 }, time: 8, xp: 0, unlock: { cook: Object.keys(d.in)[0] } });

export const RECIPES = r;
export const RECIPE_BY_ID = Object.fromEntries(r.map((x) => [x.id, x]));
