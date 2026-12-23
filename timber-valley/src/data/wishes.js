// Wishes: things one might like to do once the suggested goals are behind you.
// They wait as long as you like, in any order, and bring nothing but a line in
// the journal. `of(state)` returns [so far, wanted] and is pure.
import { SPECIES } from './species.js';
import { POIS, WILDLIFE } from './world.js';
import { ITEMS } from './items.js';
import { BUILDING_BY_ID } from './buildings.js';
import { WHITTLED, whittledId } from './whittling.js';

const everywhere = (s, k) => [s, ...Object.values(s.elsewhere ?? {})].flatMap((p) => p[k] ?? []);
const built = (s, type) => everywhere(s, 'buildings').filter((b) => b.type === type).length;
const noted = (s, kind) => Object.keys(s.journal).filter((k) => k.startsWith(`${kind}:`)).length;
const friends = (s, n) => Object.values(s.commissions?.by ?? {}).filter((c) => c >= n).length;
const MASTERWORKS = ITEMS.filter((it) => it.tags.includes('masterwork')).map((it) => it.id);

export const WISHES = [
  { id: 'upstairs', title: 'Sleep upstairs', hint: 'Build a house of your own with a second storey. House plans are under Build › House plans.',
    of: (s) => [everywhere(s, 'modules').some((m) => m.m === 'm_floor' && m.lv > 0) ? 1 : 0, 1] },
  { id: 'lights', title: 'Light the way home', hint: 'Set out torches, lanterns and fires, until you can find your way in the dark.',
    of: (s) => [everywhere(s, 'buildings').filter((b) => BUILDING_BY_ID[b.type]?.light).length, 10] },
  { id: 'friends', title: 'Make three friends', hint: 'Three commissions for the same person make a friend. Each of them has something to give you.',
    of: (s) => [friends(s, 3), 3] },
  { id: 'watermill', title: 'Put the river to work', hint: 'There is an old mill in the High Valley. Find it, and you will know how to build one.',
    of: (s) => [built(s, 'watermill'), 1] },
  { id: 'turning', title: 'Give the brook something to do', hint: 'A little wheel by the water turns what stands beside it. Try it with three different things.',
    of: (s) => [noted(s, 'turns'), 3] },
  { id: 'wildlife', title: 'Know your neighbours', hint: 'Meet the animals of every valley. Some come only at dusk, some only to places that have healed.',
    of: (s) => [noted(s, 'wildlife'), Math.min(12, WILDLIFE.length)] },
  { id: 'angler', title: 'A line in the water', hint: 'Make a fishing rod at the workbench, then tap any water. Some fish keep to one lake, some to the night. You let them all go.',
    of: (s) => [noted(s, 'fish'), 8] },
  { id: 'supper', title: 'Something in the pot', hint: 'Cook at a campfire or a stove, from what each season brings. Then offer it to somebody. Everyone has one favourite.',
    of: (s) => [noted(s, 'favourite'), 3] },
  { id: 'masterworks', title: 'Six masterworks', hint: 'Rare figured timber becomes a masterwork at the carving studio. They are shown in the Moon Pavilion.',
    of: (s) => [MASTERWORKS.filter((id) => (s.inventory[id] || 0) > 0 || (s.stats.crafted?.[id] || 0) > 0).length, 6] },
  { id: 'lodge', title: 'A lodge in the mountains', hint: 'Visit the snow refuge in the High Valley, and build a lodge of spruce.',
    of: (s) => [built(s, 'mountain_lodge'), 1] },
  { id: 'meadows', title: 'Where the river slows', hint: 'Whoever has seen the High Valley hears of another place: from a dock, you can sail to the Water Meadows too.',
    of: (s) => [s.poi.meadow_landing ? 1 : 0, 1] },
  { id: 'planter', title: 'A hundred trees', hint: 'Plant a hundred trees, here and there and over the years.',
    of: (s) => [s.stats.planted || 0, 100] },
  { id: 'landmarks', title: 'Every path walked', hint: 'Find all the landmarks, wherever the boat goes. Somebody has left a page of a notebook at each.',
    of: (s) => [Object.keys(s.poi).filter((id) => POIS.some((p) => p.id === id)).length, POIS.length] },
  { id: 'healed', title: 'No bare ground', hint: 'Bring four worn places back to life.',
    of: (s) => [everywhere(s, 'sites').filter((c) => c.done).length, 4] },
  { id: 'exquisite', title: 'A light hand', hint: 'Find Exquisite timber in four kinds of tree. Clean strikes on old trees.',
    of: (s) => [noted(s, 'exquisite'), 4] },
  { id: 'furnish', title: 'Make a room of it', hint: 'Put a bed, a table and a chair in a house you have raised. See Build › Furniture.',
    of: (s) => [['f_bed', 'f_table', 'f_chair'].filter((k) => everywhere(s, 'modules').some((m) => m.m === k)).length, 3] },
  { id: 'sleep', title: 'A good night’s sleep', hint: 'Tap a bed of your own, or your cabin, when evening has come.',
    of: (s) => [s.stats.nights || 0, 1] },
  { id: 'cat', title: 'Somebody by the door', hint: 'Have a roof of your own: a cabin, or a house with a bed in it. Before long you may not be the only one living there.',
    of: (s) => [s.cat?.name ? 1 : 0, 1] },
  { id: 'tune', title: 'A tune by the fire', hint: 'Somebody left the drawing of a kantele in the forgotten workshop. Make one, sit down somewhere, and play.',
    of: (s) => [s.stats.tunes || 0, 1] },
  { id: 'whittle', title: 'Neighbours on the shelf', hint: 'Whittle the animals you have met, from fallen branches: see Craft › By hand. They like a shelf or a table.',
    of: (s) => [WHITTLED.filter((w) => s.stats.crafted?.[whittledId(w.of)]).length, 5] },
  { id: 'evening', title: 'An evening in company', hint: 'Light a campfire, or put a chair to a table. Friends come at dusk now and then, or when you ask them: see Journal › People.',
    of: (s) => [s.stats.evenings || 0, 1] },
  { id: 'year', title: 'A year in the valley', hint: 'Bind a wreath for every season. All four can hang on a Year Pole.',
    of: (s) => [['spring', 'summer', 'autumn', 'winter'].filter((q) => (s.inventory[`wreath_${q}`] || 0) > 0 || (s.stats.crafted?.[`wreath_${q}`] || 0) > 0).length, 4] },
  { id: 'old_friend', title: 'An old friend', hint: 'Six commissions for one and the same person. They will have more to tell you by then.',
    of: (s) => [Math.max(0, ...Object.values(s.commissions?.by ?? {})), 6] },
  { id: 'species', title: 'One of each', hint: 'Get to know every kind of tree that grows where the boat goes.',
    of: (s) => [noted(s, 'species'), SPECIES.filter((sp) => sp.inSlice).length] },
];
export const wishKey = (w) => `wish:${w.id}`;
export const wishDone = (s, w) => { const [n, of] = w.of(s); return n >= of; };
