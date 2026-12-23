// What a wood is like. The traits (1–5) decide what it is good for: what a
// buyer of timber can use it for, and how a made thing turns out. The voices are
// what it says to those who look at it.
export const TRAITS = { strong: 'Strength', lasting: 'Durability', beauty: 'Appearance', grain: 'Grain', ease: 'Workability' };
export const WOOD = {
  pine: { strong: 3, lasting: 2, beauty: 2, grain: 2, ease: 5, voice: ['warm', 'rustic'], note: 'Forgiving, and always there.' },
  birch: { strong: 3, lasting: 1, beauty: 3, grain: 3, ease: 4, voice: ['light', 'quiet'], note: 'Lovely indoors. Rain is no friend of it.' },
  oak: { strong: 5, lasting: 5, beauty: 4, grain: 4, ease: 2, voice: ['dark', 'rustic'], note: 'Stubborn under the tool, and then for ever.' },
  cedar: { strong: 2, lasting: 5, beauty: 4, grain: 3, ease: 4, voice: ['warm', 'lively'], note: 'Stands rain by itself. Smells of holidays.' },
  silverwood: { strong: 3, lasting: 4, beauty: 5, grain: 5, ease: 2, voice: ['cool', 'fine'], note: 'People lower their voices round it.' },
  spruce: { strong: 4, lasting: 2, beauty: 2, grain: 2, ease: 4, voice: ['light', 'rustic'], note: 'Long, straight and strong for its weight.' },
  willow: { strong: 1, lasting: 2, beauty: 3, grain: 2, ease: 5, voice: ['light', 'lively'], note: 'Bends before it breaks. Not for carrying anything.' },
  cherry: { strong: 3, lasting: 3, beauty: 5, grain: 4, ease: 3, voice: ['warm', 'fine'], note: 'Gets redder with every year of sun.' },
};
export const OPPOSITE = { light: 'dark', dark: 'light', warm: 'cool', cool: 'warm', quiet: 'lively', lively: 'quiet', rustic: 'fine', fine: 'rustic' };
export const MORE = { light: 'lighter', dark: 'darker', warm: 'warmer', cool: 'cooler', quiet: 'quieter', lively: 'livelier', rustic: 'more rustic', fine: 'finer' };
export const VOICES = Object.keys(OPPOSITE);
