// How the forester looks. All of it is free, from the first minute, and can
// be changed at any time under Settings › Your forester.
//
// The clothes are lighter and warmer than the woods, so that the small figure
// stands out against dark green (see tests/look.test.js).

export const SKINS = ['#f6d7bd', '#e9b994', '#cf9468', '#a86f48', '#7c4c30', '#5b3623'];
export const HAIR_COLORS = ['#3a2a22', '#6f4527', '#b06a34', '#dcb266', '#b9b2a6', '#c4553a'];
export const HAIR = [['short', 'Short'], ['swept', 'Swept'], ['curly', 'Curly'], ['long', 'Long'], ['plait', 'Plait'], ['bun', 'Bun'], ['braids', 'Braids'], ['none', 'None']];
export const BEARDS = [['none', 'None'], ['short', 'Short'], ['full', 'Full']];
export const HATS = [['beanie', 'Beanie'], ['brim', 'Felt hat'], ['cap', 'Cap'], ['none', 'None'], ['tall', 'Merchant’s hat'], ['beret', 'Maker’s beret']];
export const HAT_COLORS = ['#d9583b', '#e8b23f', '#5d8fb8', '#9a77b8', '#efe6d2'];
export const JACKET_COLORS = ['#e3a53c', '#d8694a', '#5f9cc0', '#8fb56a', '#e6d8bd'];

export const TROUSER_COLORS = ['#6b5a48', '#46586e', '#5f7050', '#8a4f40', '#a9977a'];
export const FACES = [['plain', 'Plain'], ['freckles', 'Freckles'], ['glasses', 'Glasses'], ['both', 'Both']];
export const NECKS = [['collar', 'Collar'], ['scarf', 'Scarf']];
export const SCARF_COLORS = ['#d9583b', '#efe6d2', '#5d8fb8', '#e8b23f', '#7d9b5b'];

export const COATS = [['plain', 'Plain'], ['checked', 'Checked'], ['knitted', 'Knitted'], ['apron', 'Apron'], ['merchant', 'Merchant’s coat'], ['maker', 'Maker’s apron']];
export const PACKS = [['knapsack', 'Knapsack'], ['basket', 'Basket'], ['frame', 'Pack frame'], ['none', 'None']];
export const PAINTS = ['#d9583b', '#e8b23f', '#5d8fb8', '#7d9b5b', '#efe6d2']; // bedroll straps and tools

export const FIGURES = [['woman', 'As Tuva'], ['man', 'As Birk'], ['plain', 'Plain']];

export const DEFAULT_LOOK = {
  skin: SKINS[1], hairColor: HAIR_COLORS[1], hair: 'short', beard: 'none', hatStyle: 'beanie',
  hat: HAT_COLORS[0], jacket: JACKET_COLORS[0], trousers: TROUSER_COLORS[0], face: 'plain', neck: 'collar', scarf: SCARF_COLORS[0],
  coat: 'plain', pack: 'knapsack', paint: PAINTS[0], figure: 'plain',
};
// The two you can begin as. Tuva and Birk are what they are called until the
// player gives the forester a name of their own. A figure is a build, a face and a way of standing;
// it changes nothing in what the forester can do, and every kind of hair,
// beard and clothes goes with either (Settings › Your forester).
export const FORESTERS = [
  { id: 'woman', name: 'Tuva', line: 'A long plait, a knitted coat, and a basket for whatever turns up.',
    look: { figure: 'woman', skin: SKINS[0], hairColor: HAIR_COLORS[2], hair: 'plait', beard: 'none', hatStyle: 'brim', hat: HAT_COLORS[1], jacket: JACKET_COLORS[2], trousers: TROUSER_COLORS[0], face: 'freckles', neck: 'scarf', scarf: SCARF_COLORS[0], coat: 'knitted', pack: 'basket', paint: PAINTS[1] } },
  { id: 'man', name: 'Birk', line: 'A short beard, a checked coat, and a bedroll tied with care.',
    look: { figure: 'man', skin: SKINS[1], hairColor: HAIR_COLORS[0], hair: 'swept', beard: 'short', hatStyle: 'beanie', hat: HAT_COLORS[0], jacket: JACKET_COLORS[0], trousers: TROUSER_COLORS[1], face: 'plain', neck: 'collar', scarf: SCARF_COLORS[2], coat: 'checked', pack: 'knapsack', paint: PAINTS[0] } },
];
// Has this player made the forester their own already?
export const hasLook = (settings = {}) => LOOK_KEYS.some((k) => settings[k] !== undefined && settings[k] !== DEFAULT_LOOK[k]);

// Colours from before 0.9, and the lighter ones that took their place.
const OLD = {
  hat: { '#b5523b': '#d9583b', '#c89b3c': '#e8b23f', '#4f6b8a': '#5d8fb8', '#6b4f8a': '#9a77b8', '#e9e2d0': '#efe6d2' },
  jacket: { '#4f6b4a': JACKET_COLORS[0], '#7a4a3a': '#d8694a', '#3f556b': '#5f9cc0', '#8a7a5a': '#e6d8bd', '#5a5a5a': '#e6d8bd' },
};
const CHOICES = {
  skin: SKINS, hairColor: HAIR_COLORS, hat: HAT_COLORS, jacket: JACKET_COLORS, trousers: TROUSER_COLORS, scarf: SCARF_COLORS,
  face: FACES.map(([id]) => id), neck: NECKS.map(([id]) => id),
  hair: HAIR.map(([id]) => id), beard: BEARDS.map(([id]) => id), hatStyle: HATS.map(([id]) => id),
  // Looks travel in codes as a list in this order: only ever add at the end.
  coat: COATS.map(([id]) => id), pack: PACKS.map(([id]) => id), paint: PAINTS, figure: FIGURES.map(([id]) => id),
};
export const LOOK_KEYS = Object.keys(CHOICES);

// A complete, valid look from saved settings of any age.
export function lookOf(settings = {}) {
  const out = {};
  for (const k of LOOK_KEYS) {
    const v = OLD[k]?.[settings[k]] ?? settings[k];
    out[k] = CHOICES[k].includes(v) ? v : DEFAULT_LOOK[k];
  }
  return out;
}
