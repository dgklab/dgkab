// Colour. What grows here can be boiled into paint: a few handfuls in a pot,
// and round with it until it looks right. Nobody says which colours there are.
// Paint something, and the mornings after, your neighbours have painted too,
// in something between your colour and their own (systems/paint.js;
// docs/DESIGN.md, “Colour”).
export const DYES = [
  { id: 'bark', c: '#93352a', name: 'bark' },
  { id: 'kindling', c: '#3b3d44', name: 'soot' },
  { id: 'branch', c: '#6f6455', name: 'twigs' },
  { id: 'resin', c: '#e2a02c', name: 'resin' },
  { id: 'birch_seed', c: '#dfc63f', name: 'birch leaves' },
  { id: 'oak_seed', c: '#5a4738', name: 'acorns' },
  { id: 'pine_seed', c: '#4f7a4b', name: 'pine needles' },
  { id: 'cedar_seed', c: '#c4623a', name: 'cedar' },
  { id: 'cherry_seed', c: '#c23f58', name: 'cherries' },
  { id: 'maple_seed', c: '#d9552b', name: 'maple leaves' },
  { id: 'willow_seed', c: '#9fb25c', name: 'willow' },
  { id: 'anemone', c: '#f6f1e4', name: 'anemones' },
  { id: 'blueberry', c: '#3f5f9e', name: 'blueberries' },
  { id: 'chanterelle', c: '#ee9f33', name: 'chanterelles' },
  { id: 'juniper', c: '#2f7f86', name: 'juniper' },
  { id: 'rhubarb', c: '#d96a86', name: 'rhubarb' },
  { id: 'squash', c: '#e8792b', name: 'squash' },
  { id: 'peas', c: '#7fae45', name: 'peas' },
];
export const HANDFULS = 3, POTS = 6, FULL = 6; // turns with the ladle until it is as strong as it gets without going dark
export const PALE = '#f0e8d6';
export const POT = {
  title: 'The dye pot',
  empty: 'Warm water, and nothing in it yet. What does one put in?',
  none: 'It wants something that grows: bark, twigs, leaves, berries.',
  hint: 'Round and round, until it looks right.',
  more: 'There is room for more in it.',
  bar: 'Tap what you would like to paint',
  not: 'That is good as it is',
  brush: 'The brush is still wet. It does for as much as you like.',
};
// Everybody who lives here has a colour that they always come back to. After
// yours, they paint their house in something between the two.
export const ANSWERS = {
  halvard: { c: '#3f7fa6', line: 'I thought: if you can, then so can I. I was going to have it exactly like yours, but the sea got into it. It always does.' },
  isa: { c: '#eebf4a', line: 'I saw yours and had to laugh, and then I had to paint. The bees found their way home at once. They have always wanted a proper address.' },
  tobben: { c: '#6d4a3c', line: 'I mixed in a little soot, so that it would not need to be done again. Now I stand on the other side of the road and look at it. For hours.' },
  raskin: { c: '#6f9a52', line: 'I asked for something that would go with moss. In a year or two you will not be able to tell where the house ends.' },
  solve: { c: '#dc6a48', line: 'It is yours, but with more in it! I had paint left over, so do not lean on anything for a while.' },
};
export const THANKS = {
  halvard: 'You have painted my house! Now I have to repaint the boat. And then the oars. This is how it begins.',
  isa: 'For me? All of it? I shall go in and out of the door all day, only to come home to it.',
  tobben: 'I went to work, and when I came back I walked past my own house. Twice. It is beautiful.',
  raskin: 'It is a very good colour. The lichen will be delighted.',
  solve: 'You painted it! And you went outside the edges a little, as one should!',
};
// When all have answered, they have a name for the place, out on the lake.
export const KNOWN = {
  kicker: 'Heard from the ferry', title: 'One can see it from far off now', line: '“Steer for the {word} houses,” they say out there. “Then you will be all right.”',
  words: { grey: 'grey', red: 'red', orange: 'orange', yellow: 'yellow', green: 'green', blue: 'blue', violet: 'violet', pink: 'pink', white: 'white', dark: 'dark', brown: 'brown' },
};
export const PAINTABLE = ['cabin', 'mountain_lodge', 'stilt_house', 'carpentry', 'carving', 'watermill', 'nursery', 'watchtower', 'bench', 'bench_two', 'fence', 'planter', 'bridge', 'rowboat', 'arbour', 'garden_bed', 'home_halvard', 'home_isa', 'home_tobben', 'home_raskin', 'home_solve'];
export const PAINTED_PARTS = ['m_wall', 'm_window', 'm_door', 'm_rail'];
