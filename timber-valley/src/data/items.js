// Item definitions. Timber items are generated per species so a new species
// automatically gets logs, planks, beams, seeds and a figured variant.
import { WHITTLED, whittledId } from './whittling.js';
import { SPECIES } from './species.js';
import { DISHES } from './dishes.js';
import { CROPS } from './garden.js';

const items = [];
const add = (it) => items.push({ tags: [], ...it });

for (const s of SPECIES) {
  add({ id: `${s.id}_log`, name: `${s.short} Log`, kind: 'log', species: s.id, tags: ['log', 'timber'],
    desc: `A fresh-cut length of ${s.short.toLowerCase()}.` });
  add({ id: `${s.id}_plank`, name: `${s.short} Plank`, kind: 'plank', species: s.id, tags: ['plank', 'timber'],
    desc: `Sawn ${s.short.toLowerCase()} boards. ${s.uses}.` });
  add({ id: `${s.id}_beam`, name: `${s.short} Beam`, kind: 'beam', species: s.id, tags: ['beam', 'timber'],
    desc: `A squared ${s.short.toLowerCase()} beam for framing and spans.` });
  add({ id: `${s.id}_seed`, name: `${s.short} Seed`, kind: 'seed', species: s.id, tags: ['seed'],
    desc: `Plant it anywhere on open ground and a ${s.short.toLowerCase()} will grow.` });
  add({ id: `${s.id}_figured`, name: s.figured.name, kind: 'figured', species: s.id, tags: ['figured', 'rare'],
    desc: s.figured.desc });
}

add({ id: 'branch', name: 'Branches', kind: 'branch', color: '#8a6a4a', desc: 'Kindling, torches, and the packing in walls and bridges.', tags: ['material'] });
add({ id: 'bark', name: 'Bark', kind: 'bark', color: '#7a5a40', desc: 'Stripped bark. Its inner fibres twist into cord.', tags: ['material'] });
add({ id: 'coin', name: 'Coin', kind: 'coin', color: '#d9a93f', desc: 'From the trade, and for the trade. Nothing else in the valley has a price.', tags: ['purse'] });
add({ id: 'resin', name: 'Resin', kind: 'resin', color: '#d99a2b', desc: 'Golden sap from conifers. Seals, glues and glows.', tags: ['material'] });
add({ id: 'cord', name: 'Bark Cord', kind: 'cord', color: '#b08a5a', desc: 'Strong twine twisted from bark fibre.', tags: ['material'] });
add({ id: 'cedar_shingle', name: 'Cedar Shingles', kind: 'shingle', species: 'cedar', desc: 'Split cedar tiles that keep a roof dry for decades.', tags: ['material'] });
add({ id: 'birch_veneer', name: 'Birch Veneer', kind: 'veneer', species: 'birch', desc: 'Paper-thin birch sheets for fine surfaces.', tags: ['material'] });
add({ id: 'varnish', name: 'Resin Varnish', kind: 'varnish', color: '#c98a2a', desc: 'Warm amber finish brushed onto furniture.', tags: ['material'] });
add({ id: 'kindling', name: 'Kindling Bundle', kind: 'kindling', color: '#8a6a4a', desc: 'Dry branches tied with a twist of bark. Charcoal burners pay well in kind.', tags: ['material'] });
add({ id: 'bark_basket', name: 'Bark Basket', kind: 'basket', color: '#7a5a40', desc: 'A light, folded bark basket stitched with cord.', tags: ['component'] });
add({ id: 'withy', name: 'Willow Withies', kind: 'withy', species: 'willow', desc: 'Long, soaked willow shoots. They bend round anything and hold.', tags: ['material'] });
add({ id: 'willow_basket', name: 'Willow Basket', kind: 'wicker', species: 'willow', desc: 'Woven the way Linnea does it: tight at the foot, and a little loose where the hand goes.', tags: ['component'] });
// Seasonal plants and their wreaths (data/seasonal.js).
add({ id: 'anemone', name: 'Wood Anemones', kind: 'anemone', desc: 'The first flowers of the year. Spring only.', tags: ['material', 'plant'] });
add({ id: 'blueberry', name: 'Blueberries', kind: 'blueberry', desc: 'Two for the basket, one for you. Summer only.', tags: ['material', 'plant'] });
add({ id: 'chanterelle', name: 'Chanterelles', kind: 'chanterelle', desc: 'The gold of the forest. Autumn only.', tags: ['material', 'plant'] });
add({ id: 'juniper', name: 'Juniper Sprigs', kind: 'juniper', desc: 'Sharp, green and frosted. Winter only.', tags: ['material', 'plant'] });
add({ id: 'wreath_spring', name: 'Spring Wreath', kind: 'wreath_spring', desc: 'Anemones on a ring of soft branches.', tags: ['component', 'wreath'] });
add({ id: 'wreath_summer', name: 'Summer Wreath', kind: 'wreath_summer', desc: 'Blueberry twigs, with most of the berries still on.', tags: ['component', 'wreath'] });
add({ id: 'wreath_autumn', name: 'Autumn Wreath', kind: 'wreath_autumn', desc: 'Red leaves and dried chanterelles.', tags: ['component', 'wreath'] });
add({ id: 'wreath_winter', name: 'Winter Wreath', kind: 'wreath_winter', desc: 'Juniper, tied tight. It smells of snow.', tags: ['component', 'wreath'] });
add({ id: 'window_frame', name: 'Window Frame', kind: 'window', species: 'pine', desc: 'A mullioned pine frame, sealed with resin.', tags: ['component'] });
add({ id: 'door', name: 'Oak Door', kind: 'door', species: 'oak', desc: 'A heavy plank door on cord-lashed hinges.', tags: ['component'] });
add({ id: 'birch_chair', name: 'Birch Chair', kind: 'chair', species: 'birch', desc: 'A light ladder-back chair.', tags: ['furniture'] });
add({ id: 'oak_table', name: 'Oak Table', kind: 'table', species: 'oak', desc: 'A table built to outlast its owner.', tags: ['furniture'] });
add({ id: 'pine_bed', name: 'Pine Bed', kind: 'bed', species: 'pine', desc: 'A low bed frame strung with cord.', tags: ['furniture'] });
add({ id: 'furniture_set', name: 'Birch Furniture Set', kind: 'set', species: 'birch', desc: 'Chairs, a dresser and shelves in pale birch – everything a cabin needs inside.', tags: ['furniture'] });
add({ id: 'carved_owl', name: 'Carved Owl', kind: 'owl', species: 'birch', desc: 'A small watchful owl. It seems to blink when you look away.', tags: ['carving'] });
add({ id: 'silver_chime', name: 'Silverwood Chime', kind: 'chime', species: 'silverwood', desc: 'Hollow silverwood tubes that ring in the faintest breeze.', tags: ['carving'] });
add({ id: 'old_axe_head', name: 'Old Axe Head', kind: 'axehead', color: '#7d8589', desc: 'Rusty but sound. Found under the roof of Ember’s cabin.', tags: ['relic'] });
add({ id: 'saw_blade', name: 'Saw Blade', kind: 'blade', color: '#9aa3a8', desc: 'A long toothed blade from the forgotten workshop.', tags: ['relic'] });
add({ id: 'felling_axe', name: 'Felling Axe', kind: 'axe', color: '#9aa3a8', desc: 'Long-handled and keen. Fells oak and cedar.', tags: ['tool'] });
add({ id: 'bow_saw', name: 'Bow Saw', kind: 'saw', color: '#b7bec2', desc: 'A tensioned birch frame and a sharp blade. Cuts anything, quickly.', tags: ['tool'] });
add({ id: 'kantele', name: 'Kantele', kind: 'kantele', color: '#c89055', desc: 'Eight strings over a hollow birch box. Sit down and let your fingers wander: they cannot go wrong.', tags: ['tool'] });
add({ id: 'fishing_rod', name: 'Fishing Rod', kind: 'rod', color: '#a9713f', desc: 'A straight branch and good cord. Tap any water to sit down by it. Everything you catch is let go.', tags: ['tool'] });
add({ id: 'hatchet', name: 'Stone Hatchet', kind: 'hatchet', color: '#8b8f8a', desc: 'Your first tool. Good for pine and birch.', tags: ['tool'] });

add({ id: 'second_cup', name: 'The Second Cup', kind: 'cup', color: '#7a4a2c', desc: 'It waited in the cabin for a very long time, with a ribbon round it. Aunt Hedvig drank from it first, and then you. It goes well on a table.', tags: ['relic'] });
for (const c of CROPS) add({ id: c.id, name: c.name, kind: c.kind, desc: c.desc, tags: ['material', 'vegetable'] });
for (const d of DISHES) add({ id: d.id, name: d.name, kind: d.kind, color: d.color, desc: d.desc, tags: ['food'] });

// Masterworks – one per figured timber. Collected in the journal.
add({ id: 'mw_amber_fox', name: 'Amber Fox', kind: 'fox', species: 'pine', desc: 'Carved from Amber Pine. Light pools inside it like a lantern.', tags: ['masterwork'] });
add({ id: 'mw_birdseye_bowl', name: 'Birdseye Bowl', kind: 'bowl', species: 'birch', desc: 'A turned bowl, every eye of the grain on show.', tags: ['masterwork'] });
add({ id: 'mw_tiger_chest', name: 'Tiger Oak Chest', kind: 'chest', species: 'oak', desc: 'A keepsake chest whose lid ripples with light.', tags: ['masterwork'] });
add({ id: 'mw_flame_box', name: 'Flame Cedar Box', kind: 'box', species: 'cedar', desc: 'A scented box for letters and dried flowers.', tags: ['masterwork'] });
add({ id: 'mw_moon_crown', name: 'Moon Crown', kind: 'crown', species: 'silverwood', desc: 'A circlet of Moonlit Silverwood. It never quite stops glowing.', tags: ['masterwork'] });
add({ id: 'mw_spruce_fiddle', name: 'Resonance Fiddle', kind: 'fiddle', species: 'spruce', desc: 'A top of Resonance Spruce, thin as a leaf. It hums along when the wind is right.', tags: ['masterwork'] });
add({ id: 'mw_ribbon_cradle', name: 'Ribbon Cradle', kind: 'cradle', species: 'willow', desc: 'Woven from Ribbon Willow around a willow frame. It rocks for a long time after you let go.', tags: ['masterwork'] });
add({ id: 'mw_blossom_box', name: 'Blossom Music Box', kind: 'box', species: 'cherry', desc: 'Lift the lid of Blossom Cherry and it plays one spring, very quietly.', tags: ['masterwork'] });

for (const w of WHITTLED) add({ id: whittledId(w.of), name: w.name, kind: whittledId(w.of), species: w.wood, desc: w.desc, tags: ['carving'] });

export const ITEMS = items;
export const ITEM_BY_ID = Object.fromEntries(items.map((i) => [i.id, i]));
export const itemName = (id) => ITEM_BY_ID[id]?.name ?? id;

// So many of it, in words: “Birch Planks”, “Bark Cord”, “Oak Door”. What is
// there in heaps rather than in pieces is called the same whatever the number.
export function countName(id, n) {
  const t = ITEM_BY_ID[id].name; if (n === 1) return t.replace(/(ch|sh)es$/, '$1').replace(/Shingles$/, 'Shingle');
  if (/[^aeiou]y$/.test(t)) return `${t.slice(0, -1)}ies`;
  return /s$|Cord$|Resin$|Bark$|Veneer$|Varnish$/.test(t) ? t : /(ch|sh|x)$/.test(t) ? `${t}es` : `${t}s`;
}
// The name with its “a” or “an”.
export const aName = (name) => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;
