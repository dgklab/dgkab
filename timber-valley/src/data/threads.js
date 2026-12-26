// One thread to pick up when one comes back, for every step of the way
// (systems/homecoming.js). Always something to wonder about, never a debt: what
// it says is true at that step, and nobody has been waiting.
export const THREADS = {
  g_fell_pine: 'One of the pines is just right for a bench.',
  g_old: 'Something straight lies under the brambles by the cabin. Brambles do not grow straight.',
  g_workbench: 'There is a level place in the grass. What would you put there first?',
  g_planks: 'Nothing has been sawn on your bench yet. How does fresh pine smell?',
  g_light: 'It is dry in the cabin now, but dark. Who would see a lamp in that window?',
  g_near: 'There is room beside your bench. What would it like for company?',
  g_plant: 'A seed takes no more room than a thumb. Where would you like a tree?',
  g_cabin_ruin: 'What is left of a cabin stands among the trees there. Who lived in it?',
  g_roof: 'Under the fallen roof of the old cabin something of iron glints. What is it?',
  g_axe: 'There is an old axe head in your bag. Whose was it?',
  g_oak: 'There is smoke across the stream again. Who lives there?',
  g_sawmill: 'You have felled your first oak. How does one make a bridge of it?',
  g_beams: 'What does an oak sound like when it becomes a beam?',
  g_bridge: 'Somebody on the other shore has been looking this way.',
  g_tobben: 'Tobben has crossed your bridge three times, just because it is there.',
  g_workshop_ruin: 'Somebody left a workshop in the grove, in the middle of something. Of what?',
  g_carpentry: 'You have seen the old workshop now. What would you make in one of your own?',
  g_furniture: 'Two chairs make a home. Who is the other one for?',
  g_cabin: 'What would you like to see from your own door?',
  g_yard: 'You live here now. Does everything stand where you would like it?',
  g_settler: 'Only one chimney is smoking in the valley. For how long?',
  g_supper: 'Two cups stand in Ember’s cabin, and nobody has drunk from the second.',
  g_board: 'People pass by with errands, and have nowhere to leave a note.',
  g_commission: 'Your board is up. What do people ask of a forester?',
  g_saw: 'The pale trees stand where they stood. No axe has left a mark on them.',
  g_silverwood: 'You have the saw. The pale trees still shine when it is dark.',
  g_carving: 'What does one carve out of a wood that shines?',
  g_pavilion: 'Silverwood rings when the wind finds it. How would a whole roof sound?',
  g_sail: 'The boat goes further than this shore. How far?',
  g_restore: 'Here and there the ground is still bare. What stood there once?',
  g_commissions: 'Somebody beyond the vale has asked who you are.',
};
export const WHEN_ALL_IS_DONE = 'It is your valley now. Which tree will you visit first?';

// What the night has done, before anybody lives here who could tell you.
export const NIGHT = [
  'Something small has slept by your bench. There is a hollow in the grass.',
  'It has blown a little. The wind went through the pines and left again.',
  'There was dew on everything, and a spider had found your tools.',
  'An owl sat somewhere near all night, and had opinions.',
  'The deer have been here. They go quietly, but they do not wipe their feet.',
];
// Your own tree, by how far it has come: seedling, sapling, young, grown, old.
export const MINE = [
  'The {tree} you planted has come up.',
  'The {tree} you planted reaches to your knee.',
  'The {tree} you planted is as tall as you are.',
  'The {tree} you planted is a grown tree.',
  'The {tree} you planted has become an old one.',
];
