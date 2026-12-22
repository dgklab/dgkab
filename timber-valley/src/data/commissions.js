// Commissions: folk from beyond the vale pin notes to your notice board.
// Each template builds a request from what the player already has access to,
// so a note never asks for something the vale cannot yet give. Notes never
// expire and can be set aside freely; there is no penalty for ignoring them.
//
// A template: { id, patron, needs(state) -> bool, make(rnd, state) -> request }
// where request = { wants: {item: n}, graded?: [species, minGrade], text, skill, xp, gift: {item: n} }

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

export const TEMPLATES = [
  { id: 'kindling', patron: 'tobben', needs: () => true,
    make: (r) => { const n = r.int(3, 6); return { wants: { kindling: n }, text: `My kilns are hungry. ${n} bundles of dry kindling would see me through the week.`, skill: 'forestry', xp: 18, gift: { resin: 2 } }; } },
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
];

export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
export const BOARD_SIZE = 3;
export const NOTE_EVERY = 45;   // seconds of play between new notes while the board has room
export const GIFT_EVERY = 3;    // every few commissions a patron sends something rare
