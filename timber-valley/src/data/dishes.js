// What can be made in the pot, at a campfire or a wood stove. Nobody is ever
// hungry here: a dish does nothing for you but taste of something. It can be
// eaten, set out on a table, or offered to whoever comes by.
export const DISHES = [
  { id: 'pine_nuts', name: 'Roasted Pine Nuts', kind: 'nuts', in: { pine_seed: 4 }, fan: 'tobben', color: '#d8a860',
    desc: 'Shaken in a pan until they jump.', taste: 'You burn your fingers a little. It is worth it.' },
  { id: 'birch_tea', name: 'Birch-Leaf Tea', kind: 'cup', in: { birch_seed: 3 }, fan: 'isa', color: '#b9c46a',
    desc: 'Catkins and small leaves, and water that has just stopped boiling.', taste: 'It tastes green, and of the first warm day.' },
  { id: 'acorn_coffee', name: 'Acorn Coffee', kind: 'cup', in: { oak_seed: 3 }, fan: 'halvard', color: '#4a3020',
    desc: 'Soaked, roasted, ground and boiled. It keeps nobody awake.', taste: 'Bitter at first, then round, like an oak.' },
  { id: 'blueberry_pie', name: 'Blueberry Pie', kind: 'pie', in: { blueberry: 4 }, fan: 'maren', color: '#4c4a8c',
    desc: 'A lattice on top, not entirely straight.', taste: 'Your teeth are blue for the rest of the day.' },
  { id: 'chanterelle_soup', name: 'Chanterelle Soup', kind: 'soup', in: { chanterelle: 3 }, fan: 'raskin', color: '#e2a640',
    desc: 'All of autumn in one bowl.', taste: 'You sit a while with the empty bowl in your hands. It is still warm.' },
  { id: 'juniper_tea', name: 'Juniper Tea', kind: 'cup', in: { juniper: 2 }, fan: 'ylva', color: '#8fa86a',
    desc: 'For cold fingers. Hold it first, drink it after.', taste: 'It goes all the way down to your boots.' },
  { id: 'spruce_syrup', name: 'Spruce-Tip Syrup', kind: 'jar', in: { spruce_seed: 3 }, fan: 'solve', color: '#b06a2c',
    desc: 'Boiled down slowly until the whole valley smells of it.', taste: 'Sweet, and then suddenly forest.' },
  { id: 'cherry_jam', name: 'Cherry Jam', kind: 'jar', in: { cherry_seed: 3 }, fan: 'linnea', color: '#9c2438',
    desc: 'One stone is always left in. Whoever finds it makes a wish.', taste: 'You find the stone. You make a wish, and do not tell anybody.' },
  // From the kitchen beds (data/garden.js). Nobody's favourite, everybody's supper.
  { id: 'pea_soup', name: 'Pea Soup', kind: 'soup', in: { peas: 3 }, color: '#8fae4c',
    desc: 'Thick enough for the spoon to stand up in.', taste: 'You have a second bowl, because the first was so good.' },
  { id: 'baked_potatoes', name: 'Baked Potatoes', kind: 'nuts', in: { potatoes: 3 }, color: '#b98a55',
    desc: 'Straight in the embers. The skin is the point.', taste: 'You pass it from hand to hand until it is cool enough. It never is.' },
  { id: 'rhubarb_crumble', name: 'Rhubarb Crumble', kind: 'pie', in: { rhubarb: 3 }, color: '#d87a86',
    desc: 'Sour underneath, sweet on top.', taste: 'One eye closes by itself.' },
  { id: 'roast_squash', name: 'Roast Squash', kind: 'soup', in: { squash: 2 }, color: '#e08b34',
    desc: 'Half of it feeds four. There are two halves.', taste: 'It tastes of a long summer, all at once.' },
];
export const DISH_BY_ID = Object.fromEntries(DISHES.map((d) => [d.id, d]));

// What they say when it is the one dish they would cross the water for.
export const FAVOURITE = {
  tobben: 'Pine nuts! We had them by the kiln when I was small. My grandmother counted them out, and always counted wrong in my favour.',
  isa: 'Birch leaf. The bees start their year on the catkins, you know. So this is what they are so happy about.',
  halvard: 'Acorn coffee. My old master drank nothing else. I have missed it for thirty years without knowing what I was missing.',
  maren: 'Blueberry pie. If the ferry is late tomorrow, this is the reason, and I shall say so.',
  raskin: 'Chanterelles. They came back to the ridge last autumn, eleven of them. I did not pick one. Thank you for this.',
  ylva: 'Juniper, the way we do it up there. How did you know? You have been talking to the goats.',
  solve: 'Spruce tips. I once tried to carve this taste. It became a small bird, and it was nearly right.',
  linnea: 'Cherry! From the old trees by the water? My hands were red every summer until I was twelve.',
};
export const THANKS = [
  'For me? Then let us be quiet for a moment, and eat.',
  'That is good. That is really good. Is there something in it I should know about?',
  'You carried this all the way here, warm. People do not do that.',
  'I shall have to think of something to bring you.',
];
