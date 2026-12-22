// Worn places: patches of ground where the forest was used up or burnt long
// before you came. Nothing seeds itself there, but what you plant takes hold,
// and with it the ground heals and an animal moves back in. There is no time
// limit, nothing gets worse, and what has healed stays healed.
export const SITES = [
  { id: 'burnt', name: 'Burnt Hollow', region: 0, trees: 8, kinds: 2, brings: 'hare',
    desc: 'Lightning, some summer long ago. The soil is good under the ash; it only needs somebody to begin.',
    healed: 'You would have to dig to find the ash now. A hare has made a bed under the youngest trees.' },
  { id: 'clearcut', name: 'The Old Clear-cut', region: 0, trees: 10, kinds: 3, brings: 'woodpecker',
    desc: 'Somebody took every tree and left. Three kinds together would keep each other company.',
    healed: 'Three kinds of leaves, three kinds of green. High up, a woodpecker is trying every trunk.' },
  { id: 'kilnyard', name: 'The Kiln Yard', region: 0, trees: 8, kinds: 2, brings: 'hedgehog',
    desc: 'Charcoal was made here for a hundred years, and the ground is still tired.',
    healed: 'Leaves have covered the black earth. Something small and prickly rustles about in them at dusk.' },
  { id: 'glade', name: 'The Silent Glade', region: 1, trees: 8, kinds: 2, brings: 'moth',
    desc: 'The grove stops here for no reason anyone remembers. No birds, no rustle. Even the mist goes round it.',
    healed: 'The mist drifts through again, and on clear nights pale moths follow it in.' },
  // The High Valley
  { id: 'avalanche', place: 'alpine', name: 'The Snow Track', region: 0, trees: 10, kinds: 2, brings: 'marmot',
    desc: 'One winter the snow came down here and took the wood with it. New trees would hold the next one back.',
    healed: 'The snow stays up where it belongs. Somebody round and brown has dug a front door between the roots.' },
  { id: 'pasture', place: 'alpine', name: 'The Forgotten Pasture', region: 1, trees: 8, kinds: 3, brings: 'crossbill',
    desc: 'Grazed for three hundred summers, and then nobody came. It has not made up its mind what to be.',
    healed: 'It is a wood now, and glad of it. Crossbills hang upside down in the spruces, opening cones.' },
  // The Water Meadows
  { id: 'dry_arm', place: 'meadow', name: 'The Dry Arm', region: 0, trees: 8, kinds: 2, brings: 'otter',
    desc: 'The river ran here once, until somebody dug it straight. The ground has been waiting for it ever since. Roots would hold the damp.',
    healed: 'It is wet underfoot again, and green. Somebody has made a slide in the bank, and it was not you.' },
  { id: 'trodden', place: 'meadow', name: 'The Trodden Island', region: 1, trees: 8, kinds: 3, brings: 'kingfisher',
    desc: 'Too many cattle, too many summers. They were ferried off long ago, but the grass never quite believed it.',
    healed: 'Leaves over the water, and shade under the leaves. Something blue went by just now. There. No, there.' },
];
export const SITE_BY_ID = Object.fromEntries(SITES.map((s) => [s.id, s]));
export const SITE_R = 3.4;        // tiles from the middle
