// What each season brings: a plant to gather, a wreath to make of it, and one
// tree in the vale that is in its glory. Everything comes back next year, so
// nothing is ever missed for good. Same order as SEASONS in data/world.js.
export const SEASONAL = [
  { season: 'spring', plant: 'anemone', wreath: 'wreath_spring', sp: 'birch', look: { leaf: '#f3c9d3', alt: '#fbeae6' },
    where: 'White stars in the grass, all over the vale.',
    tree: { name: 'May Birch', desc: 'For a few days in spring, one birch flowers like a cherry. Nobody has ever seen the same one do it twice.' },
    ask: (n) => `The bees woke up hungry. ${n} wood anemones by the hives would cheer them no end.` },
  { season: 'summer', plant: 'blueberry', wreath: 'wreath_summer', sp: 'pine', look: { leaf: '#d9b23f', alt: '#a9b84a' },
    where: 'Low bushes, blue with berries, wherever there is grass.',
    tree: { name: 'Honey Pine', desc: 'In high summer the resin rises, and one old pine turns the colour of honey. It smells of it too.' },
    ask: (n) => `I am making blueberry honey. It is mostly blueberries. Could you pick ${n}?` },
  { season: 'autumn', plant: 'chanterelle', wreath: 'wreath_autumn', sp: 'oak', look: { leaf: '#d5432a', alt: '#ef7d2e' },
    where: 'Yellow caps in the moss, never alone.',
    tree: { name: 'Ember Oak', desc: 'All oaks turn in autumn. This one burns, from the first cold morning until the last leaf is down.' },
    ask: (n) => `Rain all week, so there must be chanterelles. ${n} for my stew, and you may smell it from the ferry.` },
  { season: 'winter', plant: 'juniper', wreath: 'wreath_winter', sp: 'birch', look: { leaf: '#a3bccd', alt: '#7d9fb8', glow: true },
    where: 'Dark sprigs with frosted berries, standing up through the snow.',
    tree: { name: 'Snow Birch', desc: 'It keeps its leaves when the others drop theirs, and they are white. On clear nights it lights the snow around it.' },
    ask: (n) => `I smoke the hives with juniper, and mine is all gone. ${n} sprigs would last me until spring.` },
];
export const PATCHES = 16;       // places a plant grows each season
export const PER_PATCH = [2, 3]; // how many it gives
