// The raw materials of the forest, as a card tells of each the first time one
// comes home, and as Journal › Materials keeps them. `matters` says why it is
// worth knowing about, and `short` is the one line said when it is an everyday thing. What it is used for is read from the recipes and the
// plans themselves (systems/materials.js), so it is always true.
import { SPECIES } from './species.js';
import { SEASONAL } from './seasonal.js';

export const FAMILIES = {
  log: { short: 'Four of them make a workbench.', name: 'Logs', from: 'Every grown tree', text: 'The foundation of all of it. A log can be stacked, sawn into planks, squared into a beam, or put straight into a wall.', matters: 'Four pine logs make a workbench, and most of what you will ever build starts there.' },
  seed: { short: 'Put one in open ground and it knows what to do.', name: 'Seeds', from: 'The crown of a felled tree', text: 'Small enough to lose in a pocket. Put one in open ground and it knows what to do.', matters: 'What you plant is yours. Whatever you build of it one day remembers that.' },
  bark: { short: 'Twisted, it becomes cord.', name: 'Bark', from: 'Every trunk, and old stumps', text: 'It comes off in strips. The inner fibres are soft, and stronger than they look.', matters: 'Twisted, it becomes cord, and cord holds nearly everything together: tools, doors, bridges.' },
  branch: { short: 'They feed a fire.', name: 'Branches', from: 'Every crown', text: 'What is left when the trunk is gone. Not much to look at, and always a use for them.', matters: 'They feed a fire, and pack the inside of walls and bridges.' },
  resin: { short: 'It seals a window and feeds a lantern.', name: 'Resin', from: 'Conifers: pine, cedar and spruce', text: 'The tree’s own bandage. It is sticky for a week and hard as glass after that.', matters: 'It seals a window, feeds a lantern, and becomes varnish.' },
  figured: { name: 'Rare grain', from: 'A few trees, often old ones', text: 'Now and then a tree grows in a way that nobody can explain, and it shows inside.', matters: 'There is a masterwork for every kind of rare grain. A close look at the bark tells you which trees to hope for.' },
  plant: { name: 'In season', from: 'The forest floor, one season at a time', text: '', matters: 'They come back overnight, and again every year.' },
};
// What is worth keeping a page about, in the order of the journal.
const kinds = SPECIES.filter((sp) => sp.inSlice).map((sp) => sp.id);
export const PAGES = [
  { id: 'wood', name: 'Timber', items: kinds.map((k) => `${k}_log`) },
  { id: 'gifts', name: 'From every tree', items: ['bark', 'branch', 'resin'] },
  { id: 'seeds', name: 'Seeds', items: kinds.map((k) => `${k}_seed`) },
  { id: 'rare', name: 'Rare grain', items: kinds.map((k) => `${k}_figured`) },
  { id: 'season', name: 'In season', items: SEASONAL.map((q) => q.plant) },
  { id: 'made', name: 'Made from them', items: ['cord', 'cedar_shingle', 'birch_veneer', 'varnish', 'withy', ...kinds.map((k) => `${k}_plank`), 'pine_beam', 'oak_beam'] },
];
export const RARITY = { bark: 'common', branch: 'common', resin: 'common' };
