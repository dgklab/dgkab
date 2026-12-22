// Commissions: folk from beyond the vale pin notes to your notice board.
// Each template builds a request from what the player already has access to,
// so a note never asks for something the vale cannot yet give. Notes never
// expire and can be set aside freely; there is no penalty for ignoring them.
//
// A template: { id, patron, needs(state) -> bool, make(rnd, state) -> request }
// where request = { wants: {item: n}, graded?: [species, minGrade], text, skill, xp, gift: {item: n} }

import { DISHES } from './dishes.js';
import { SEASONAL } from './seasonal.js';
import { seasonCount } from './world.js';
const seasonal = (s) => SEASONAL[seasonCount(s.time.day) % 4];

export const PATRONS = {
  tobben: { name: 'Tobben', role: 'charcoal burner' },
  isa: { name: 'Isa', role: 'beekeeper' },
  raskin: { name: 'Raskin', role: 'forester over the ridge' },
  maren: { name: 'Maren', role: 'ferrywoman' },
  halvard: { name: 'Old Halvard', role: 'boatwright' },
  solve: { name: 'Sölve', role: 'carver’s apprentice' },
  ylva: { name: 'Ylva', role: 'keeper of the snow refuge', place: 'alpine', home: 'mountain_hut' },
  linnea: { name: 'Linnea', role: 'basket weaver', place: 'meadow', home: 'weaver_hut' },
};

const seen = (s, id) => !!s.seen[id];
const built = (s, type) => s.buildings.some((b) => b.type === type);
const woods = (s, list) => list.filter((sp) => seen(s, `${sp}_log`));

const friends = (s, who, n) => (s.commissions?.by?.[who] || 0) >= n; // commissions done for them
// One of several errands: [possible now, (a small number) => [wants, text, graded?]].
const pickOf = (r, s, skill, xp, gift, list) => {
  const [wants, text, graded] = r.pick(list.filter((e) => e[0]))[1](r.int(2, 4));
  return { wants, text, ...(graded ? { graded } : {}), skill, xp, gift };
};

const suppers = (s) => DISHES.filter((d) => seen(s, d.id) && Object.keys(d.in).every((i) => !SEASONAL.some((q) => q.plant === i)));

export const TEMPLATES = [
  { id: 'kindling', patron: 'tobben', needs: () => true,
    make: (r) => { const n = r.int(3, 6); return { wants: { kindling: n }, text: `My kilns are hungry. ${n} bundles of dry kindling would see me through the week.`, skill: 'forestry', xp: 18, gift: { resin: 2 } }; } },
  // Supper: something you have cooked before, from what can be had all year.
  { id: 'supper', patron: 'maren', needs: (s) => built(s, 'campfire') && suppers(s).length > 0,
    make: (r, s) => { const d = r.pick(suppers(s)), n = r.int(1, 2); return { wants: { [d.id]: n }, text: `${n === 1 ? 'A long day of ferrying, and nothing warm on board' : 'Two of us on the late ferry, and nothing warm on board'}. ${d.name}, if there is a pot on the fire?`, skill: 'cultivation', xp: 20, gift: { cord: 2, resin: 1 } }; } },
  { id: 'baskets', patron: 'isa', needs: (s) => built(s, 'workbench'),
    make: (r) => { const n = r.int(1, 2); return { wants: { bark_basket: n }, text: `The swarms are restless. ${n === 1 ? 'A bark basket' : 'Two bark baskets'} to carry the new skeps, if you can spare the bark.`, skill: 'cultivation', xp: 20, gift: { varnish: 1 } }; } },
  // Whatever is in season, once the player has picked some.
  { id: 'season', patron: 'isa', needs: (s) => seen(s, seasonal(s).plant),
    make: (r, s) => { const n = r.int(3, 5), d = seasonal(s); return { wants: { [d.plant]: n }, text: d.ask(n), skill: 'cultivation', xp: 20, gift: { cord: 2, resin: 1 } }; } },
  { id: 'seeds', patron: 'raskin', needs: (s) => woods(s, ['pine', 'birch', 'oak', 'cedar']).length > 0,
    make: (r, s) => {
      // Ask for the seeds the player has most of, so surplus finds a home.
      const sp = r.pick(woods(s, ['pine', 'birch', 'oak', 'cedar']).sort((a, b) => (s.inventory[`${b}_seed`] || 0) - (s.inventory[`${a}_seed`] || 0)).slice(0, 2)), n = r.int(5, 8);
      return { wants: { [`${sp}_seed`]: n }, text: `The ridge burned last summer. Send me ${n} ${sp} seeds and I will start a new stand.`, skill: 'cultivation', xp: 25, gift: { cord: 2 } };
    } },
  { id: 'planks', patron: 'maren', needs: (s) => woods(s, ['pine', 'birch', 'oak']).length > 0,
    make: (r, s) => {
      const sp = r.pick(woods(s, ['pine', 'birch', 'oak'])), n = r.int(3, 5) * 2;
      return { wants: { [`${sp}_plank`]: n }, text: `My ferry deck is splitting. ${n} ${sp} planks would make it sound again.`, skill: 'carpentry', xp: 16, gift: { cord: 2 } };
    } },
  { id: 'heartwood', patron: 'halvard', needs: (s) => woods(s, ['pine', 'oak', 'cedar']).length > 0 && built(s, 'sawmill'),
    make: (r, s) => {
      const sp = r.pick(woods(s, ['pine', 'oak', 'cedar']));
      return { wants: { [`${sp}_beam`]: 1 }, graded: [sp, 1], text: `A new keel needs a beam of ${sp} and one length of Fine ${sp} or better. Clean cuts from an old tree, mind.`, skill: 'architecture', xp: 30, gift: { varnish: 2 } };
    } },
  { id: 'carving', patron: 'solve', needs: (s) => built(s, 'carving') || built(s, 'carpentry'),
    make: (r, s) => {
      const owl = built(s, 'carving') && r.chance(0.6);
      return owl
        ? { wants: { carved_owl: 1 }, text: 'Master says I must study a finished piece. Could you carve me an owl?', skill: 'carpentry', xp: 24, gift: { varnish: 2 } }
        : { wants: { birch_chair: 1 }, text: 'Master says I must study good joinery. Could you make me a birch chair?', skill: 'carpentry', xp: 22, gift: { resin: 2 } };
    } },
  // Ylva writes once you have found her refuge in the High Valley.
  { id: 'refuge', patron: 'ylva', needs: (s) => !!s.poi.mountain_hut && seen(s, 'spruce_log'),
    make: (r, s) => {
      const n = r.int(3, 5);
      const [wants, text] = r.pick([
        [{ spruce_plank: n * 2 }, `Snow came in through the refuge roof. ${n * 2} spruce planks would keep the next one out.`],
        [{ kindling: n }, `Four walkers and one stove last night. ${n} bundles of kindling, so that nobody has to be brave about it?`],
        ...(built(s, 'workbench') ? [[{ window_frame: 1 }, 'A goat looked in through the window. The whole goat. I need a new window frame.']] : []),
      ]);
      return { wants, text, skill: 'architecture', xp: 24, gift: { spruce_seed: 2, cord: 2 } };
    } },
  // Linnea writes once you have found the hut in the Water Meadows.
  { id: 'wicker', patron: 'linnea', needs: (s) => !!s.poi.weaver_hut && seen(s, 'willow_log'),
    make: (r, s) => {
      const n = r.int(2, 3), basket = seen(s, 'withy') && built(s, 'workbench');
      const [wants, text] = r.pick([
        [{ willow_plank: n * 2 }, `The floor of the hut is under water again. ${n * 2} willow planks, and I shall simply raise the floor.`],
        ...(basket ? [[{ willow_basket: 1 }, 'My hands are tired and the market is on Saturday. Would you weave one basket for me? Nobody will know.'], [{ withy: n * 4 }, `The geese ate my withies. ${n * 4} new ones, and I will hang them higher.`]] : []),
        ...(seen(s, 'cherry_log') ? [[{ cherry_plank: n }, `I am making a table to put things on that I have not made yet. ${n} cherry planks?`]] : []),
      ]);
      return { wants, text, skill: 'carpentry', xp: 24, gift: r.pick([{ willow_seed: 2, cord: 2 }, { cherry_seed: 1, cord: 2 }]) };
    } },
  // Each of the regulars has other things on their mind too.
  { id: 'tobben2', patron: 'tobben', needs: (s) => friends(s, 'tobben', 1) && woods(s, ['birch', 'oak']).length > 0,
    make: (r, s) => pickOf(r, s, 'forestry', 22, { resin: 2, cord: 1 }, [
      [seen(s, 'oak_log'), (n) => [{ oak_log: n }, `Oak burns slow and thinks deep. ${n} logs for the long kiln, the one that takes a week?`]],
      [seen(s, 'birch_log'), (n) => [{ birch_log: n, bark: n }, `I am building a kiln for my sister’s girl. A small one. ${n} birch logs and ${n} pieces of bark for the lid.`]],
      [built(s, 'carpentry'), () => [{ door: 1 }, 'I leaned on my door and now it is a floor. Could you make me another?']],
    ]) },
  { id: 'isa2', patron: 'isa', needs: (s) => friends(s, 'isa', 1) && built(s, 'workbench'),
    make: (r, s) => pickOf(r, s, 'carpentry', 22, { varnish: 1, cord: 1 }, [
      [seen(s, 'pine_log'), (n) => [{ pine_plank: n * 2 }, `The bees have voted for a bigger house. ${n * 2} pine planks, and they do not mind knots.`]],
      [seen(s, 'cedar_log'), () => [{ cedar_plank: 4 }, 'Moths in the winter blankets! Four cedar planks for a chest and they will move out by themselves.']],
      [seen(s, 'cherry_log'), () => [{ cherry_seed: 2 }, 'You have seen the cherries flower? Two seeds, please. I have eighty thousand friends who would be so glad.']],
      [seen(s, 'withy'), () => [{ willow_basket: 1 }, 'I dropped a comb of honey, and then I sat on it. One willow basket, so that I carry things like other people do?']],
    ]) },
  { id: 'raskin2', patron: 'raskin', needs: (s) => friends(s, 'raskin', 1) && seen(s, 'pine_log'),
    make: (r, s) => pickOf(r, s, 'cultivation', 22, { cord: 1, resin: 2 }, [
      [true, (n) => [{ branch: n * 4 }, `The deer eat my seedlings as fast as I plant them. ${n * 4} branches for a fence, a low one. I still want to see the deer.`]],
      [true, (n) => [{ bark: n * 2 }, `I am marking the paths, so the young trees are not stepped on. ${n * 2} pieces of bark for signs. I will do the spelling.`]],
      [seen(s, 'spruce_log'), (n) => [{ spruce_seed: n }, `You have been to the High Valley! ${n} spruce seeds, for the cold side of the ridge?`]],
      [seen(s, 'willow_log'), (n) => [{ willow_seed: n }, `My spring has nobody to lean over it. ${n} willow seeds would see to that.`]],
    ]) },
  { id: 'maren2', patron: 'maren', needs: (s) => friends(s, 'maren', 1) && built(s, 'workbench'),
    make: (r, s) => pickOf(r, s, 'carpentry', 22, { cord: 2, varnish: 1 }, [
      [true, (n) => [{ cord: n }, `The mooring rope has been mended until there is no rope left in it. ${n} lengths of cord?`]],
      [built(s, 'carpentry') && seen(s, 'birch_log'), () => [{ birch_chair: 1 }, 'A passenger asked if they could sit down. In thirty years nobody asked! One birch chair.']],
      [built(s, 'carpentry'), () => [{ window_frame: 1 }, 'I want to see the river from bed on my day off. One window frame, facing the river. I will do the facing.']],
      [seen(s, 'resin'), (n) => [{ resin: n }, `She leaks. Only a little, and only when it rains, and only under me. ${n} lumps of resin.`]],
    ]) },
  { id: 'halvard2', patron: 'halvard', needs: (s) => friends(s, 'halvard', 1) && seen(s, 'pine_log'),
    make: (r, s) => pickOf(r, s, 'architecture', 26, { varnish: 1, cord: 2 }, [
      [true, () => [{ pine_log: 1 }, 'A mast. One tall, straight pine that has never been in a hurry. I would like Fine timber for it.', ['pine', 1]]],
      [built(s, 'sawmill') && seen(s, 'oak_log'), () => [{ oak_beam: 2 }, 'Two oak beams for the ribs. I bend them myself. It is mostly a matter of being more stubborn than the oak.']],
      [seen(s, 'willow_log') && built(s, 'workbench'), () => [{ withy: 8 }, 'My grandfather wove his boats. I said it could not be done. Eight withies, and do not tell anybody I was wrong.']],
      [seen(s, 'cherry_log'), () => [{ cherry_plank: 3 }, 'A rowing boat with a cherry seat. It makes no sense at all. Three planks, please.']],
    ]) },
  { id: 'solve2', patron: 'solve', needs: (s) => friends(s, 'solve', 1) && built(s, 'workbench'),
    make: (r, s) => pickOf(r, s, 'carpentry', 22, { resin: 1, varnish: 1 }, [
      [seen(s, 'birch_log'), (n) => [{ birch_plank: n }, `I am carving a spoon. I have carved ${n * 3} of them and they are all left-handed. ${n} birch planks to go on with?`]],
      [seen(s, 'cedar_log'), () => [{ cedar_log: 1 }, 'Master carved a bear out of one cedar log. I think there is a smaller bear in the next one.']],
      [built(s, 'carving') && seen(s, 'silverwood_log'), () => [{ silver_chime: 1 }, 'Somebody told me a chime sounds different to everybody. I would like to check. One silverwood chime?']],
      [built(s, 'carpentry') && seen(s, 'oak_log'), () => [{ oak_table: 1 }, 'I sawed through the workbench. It was a very good cut. Could you make an oak table before Master comes home?']],
    ]) },
];

export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
export const BOARD_SIZE = 3;
export const NOTE_EVERY = 45;   // seconds of play between new notes while the board has room
export const GIFT_EVERY = 3;    // every few commissions a patron sends something rare
