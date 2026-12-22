// Points of interest, wildlife, mastery disciplines and seasons.

export const POIS = [
  { id: 'elder_oak', name: 'The Elder Oak', kind: 'elderOak', radius: 2.6,
    desc: 'A protected oak older than any map of the vale. Saplings around it grow with unusual vigour.',
    found: 'You rest a hand on the bark. It is warm, and the canopy hums with birds.' },
  { id: 'old_cabin', name: 'Abandoned Cabin', kind: 'ruinCabin', radius: 2.2, loot: { old_axe_head: 1, cord: 2 },
    desc: 'A forester’s cabin, roof long fallen in. Someone loved this place once.',
    found: 'Beneath the fallen roof beams you find an old axe head, still sound, and a coil of cord.' },
  { id: 'waterfall', name: 'Mossfall', kind: 'waterfall', radius: 2.6,
    desc: 'The stream begins here, tumbling over mossy stones into a clear pool.',
    found: 'Cool spray drifts over you. The roar softens into something like music.' },
  { id: 'lookout', name: 'Lookout Stones', kind: 'lookout', radius: 2.2,
    desc: 'Lichen-spotted boulders on the high ground with a view across the whole vale.',
    found: 'From the top of the stones you can see the far bank of the stream – and a pale glimmer among the trees.' },
  { id: 'workshop_ruin', name: 'Forgotten Workshop', kind: 'ruinWorkshop', radius: 2.2, loot: { saw_blade: 1, resin: 3 },
    desc: 'Stone footings and a collapsed saw bench, deep in the misty grove beyond the stream.',
    found: 'Wrapped in oiled cloth under the bench lies a long saw blade, waiting for a frame.' },
  { id: 'mist_pool', name: 'Moonlit Pool', kind: 'pool', radius: 2.4,
    desc: 'A still pool in the heart of the misty grove where silverwood seedlings gather.',
    found: 'The water is perfectly still. In it, the pale crowns of silverwood shimmer upside down.' },
  // The High Valley
  { id: 'alpine_landing', place: 'alpine', name: 'The Landing', kind: 'landing', radius: 3,
    desc: 'A few boards and a mooring post, kept in order by whoever came last. The boat waits here.',
    found: 'Somebody has tarred the boards this year. The boat knocks gently against the post, in no hurry.' },
  { id: 'mountain_hut', place: 'alpine', name: 'The Snow Refuge', kind: 'refuge', radius: 2.4, loot: { spruce_seed: 3, varnish: 1 },
    desc: 'Four stone walls and a door that is never locked. For anyone caught by the weather, for as long as it lasts.',
    found: 'Inside: dry wood, a note that says “leave some for the next one”, and drawings of a much larger house.' },
  { id: 'old_mill', place: 'alpine', name: 'The Stopped Mill', kind: 'ruinMill', radius: 2.4, loot: { cord: 3, resin: 2 },
    desc: 'The river still runs past, but the wheel has not turned for fifty years.',
    found: 'The axle is worn, not broken. You could build one like it; you only need a river.' },
  { id: 'glacier', place: 'alpine', name: 'The Blue Ice', kind: 'glacier', radius: 2.8,
    desc: 'Where the river begins. The ice is older than every tree in the valley, and bluer than the sky.',
    found: 'You put your ear to it. Far in, water is running.' },
  { id: 'high_cairn', place: 'alpine', name: 'The High Cairn', kind: 'cairn', radius: 2.2,
    desc: 'One stone from each person who has made it up here. It is taller than you.',
    found: 'You add a stone. On a clear day you can see all the way home.' },
  // The Water Meadows
  { id: 'meadow_landing', place: 'meadow', name: 'The Low Landing', kind: 'landing', radius: 3,
    desc: 'A jetty a hand’s breadth above the water. In April it is a hand’s breadth below. The boat waits here.',
    found: 'Somebody has hung a basket on the mooring post. There is a note in it: “For whoever comes. Bring it back, or don’t.”' },
  { id: 'weaver_hut', place: 'meadow', name: 'The Weaver’s Hut', kind: 'weaver', radius: 2.4, loot: { willow_seed: 3, cord: 2 },
    desc: 'Half hut, half basket. Withies stand soaking along the whole of one wall.',
    found: 'You are shown a garden room, woven from willow that is still alive. You could make one like it.' },
  { id: 'grandmother_willow', place: 'meadow', name: 'Grandmother Willow', kind: 'willow', radius: 3,
    desc: 'So old that it has lain down, thought better of it, and got up again. There is room for six people under it.',
    found: 'Inside the hanging leaves it is green and quite silent. Somebody has carved a very small door in the trunk.' },
  { id: 'heron_hide', place: 'meadow', name: 'The Heron Hide', kind: 'hide', radius: 2.4, loot: { cherry_seed: 1, resin: 2 },
    desc: 'A box on four legs with a slit to look out of. It was built for watching birds.',
    found: 'You look out through the slit. A heron looks in. A whole house on legs like these, you think, would be something.' },
  { id: 'ring_stones', place: 'meadow', name: 'The Blossom Stones', kind: 'ring', radius: 2.4, loot: { cherry_seed: 3 },
    desc: 'Nine stones in a ring on the only hill for miles, and wild cherries all round them. Nobody knows which came first.',
    found: 'You sit in the middle for a while. In spring, they say, it snows here, and it is warm.' },
];
export const POI_BY_ID = Object.fromEntries(POIS.map((p) => [p.id, p]));

export const WILDLIFE = [
  { id: 'robin', name: 'Robin', desc: 'Bold and curious; follows woodcutters for disturbed insects.', when: 'day' },
  { id: 'deer', name: 'Roe Deer', desc: 'Grazes the meadows at dawn and dusk. Startles gently, never far.', when: 'any' },
  { id: 'fox', name: 'Red Fox', desc: 'Trots the forest edges, tail like a brushstroke.', when: 'dusk' },
  { id: 'butterfly', name: 'Brimstone Butterfly', desc: 'The first colour of spring, drawn to flowers.', when: 'day' },
  { id: 'firefly', name: 'Fireflies', desc: 'Drift over the water on summer nights.', when: 'night' },
  { id: 'owl', name: 'Tawny Owl', desc: 'Heard long before seen.', when: 'night' },
  { id: 'snail', name: 'Garden Snail', desc: 'Out as soon as it rains, on its way to somewhere it will not say. You are welcome to walk along; you will have to stop often.', when: 'wet' },
  { id: 'hare', name: 'Mountain Hare', desc: 'Sits so still that you walk past it twice. Came back with the young trees.', when: 'healed' },
  { id: 'woodpecker', name: 'Great Woodpecker', desc: 'Drums on whatever answers best. Came back when there were trunks to choose from.', when: 'healed' },
  { id: 'hedgehog', name: 'Hedgehog', desc: 'Busy, short-sighted and never in a hurry. Came back for the fallen leaves.', when: 'healed' },
  { id: 'chamois', name: 'Chamois', desc: 'Stands where nothing should be able to stand, and looks at you as if you were the odd one. High Valley.', when: 'any' },
  { id: 'eagle', name: 'Golden Eagle', desc: 'One slow circle above the lake, then another. High Valley.', when: 'day' },
  { id: 'marmot', name: 'Marmot', desc: 'Sits up, whistles once, and is gone. Came back when the snow stayed where it was.', when: 'healed' },
  { id: 'crossbill', name: 'Crossbill', desc: 'Its beak does not fit together, which is the whole idea. Came back for the cones.', when: 'healed' },
  { id: 'heron', name: 'Grey Heron', desc: 'Stands on one leg and thinks. If you stand still too, nothing happens for a very long time, and it is lovely. Water Meadows.', when: 'any' },
  { id: 'swan', name: 'Mute Swan', desc: 'Goes round the mere once in the morning and once in the evening, to see that it is still there. Water Meadows.', when: 'any' },
  { id: 'dragonfly', name: 'Blue Dragonfly', desc: 'A needle of blue glass with somewhere to be. Water Meadows.', when: 'day' },
  { id: 'otter', name: 'Otter', desc: 'Has a slide, and uses it for no reason at all. Came back when the water did.', when: 'healed' },
  { id: 'kingfisher', name: 'Kingfisher', desc: 'Blue, and then gone. Came back when there was a branch to sit on.', when: 'healed' },
  { id: 'moth', name: 'Moon Moth', desc: 'Pale green and silent. Came back with the mist.', when: 'healed' },
];
export const WILDLIFE_BY_ID = Object.fromEntries(WILDLIFE.map((w) => [w.id, w]));

export const SKILLS = [
  { id: 'forestry', name: 'Forestry', desc: 'Felling and reading timber.',
    perks: ['', 'Clean strikes come a little easier', '+15% chance of a bonus log', 'Figured timber is easier to find', 'Clean strikes come easily', '+30% chance of a bonus log', 'Ancient trees nearby shimmer for you'] },
  { id: 'carpentry', name: 'Carpentry', desc: 'Turning timber into useful things.',
    perks: ['', 'Station work 10% faster', 'Station work 20% faster', 'Occasional bonus output', 'Station work 30% faster', 'Frequent bonus output'] },
  { id: 'architecture', name: 'Architecture', desc: 'Designing and raising buildings.',
    perks: ['', 'Every building leaves offcuts: a bundle of kindling', 'Your lights shine further and warmer', 'Free-build pieces take one board fewer', 'Master builder: walls rise to a fourth storey'] },
  { id: 'cultivation', name: 'Cultivation', desc: 'Planting and tending the forest.',
    perks: ['', 'Planted trees grow 10% faster', 'Planted trees grow 20% faster', 'Seeds drop more often', 'Planted trees grow 30% faster', 'Now and then a planted tree grows golden'] },
  { id: 'exploration', name: 'Exploration', desc: 'Discovering the world and its creatures.',
    perks: ['', 'Landmarks you haven’t visited shimmer faintly', 'You walk a little faster', 'You notice wildlife from further off', 'Pathfinder: you walk faster still'] },
];

// XP needed to reach level n (n >= 1). Gentle, mostly linear, no inflation.
export const xpForLevel = (n) => (n <= 1 ? 0 : Math.round(40 * (n - 1) * (1 + (n - 2) * 0.35)));

export const SEASONS = [
  { id: 'spring', name: 'Spring' },
  { id: 'summer', name: 'Summer' },
  { id: 'autumn', name: 'Autumn' },
  { id: 'winter', name: 'Winter' },
];
export const DAYS_PER_SEASON = 3;
export const seasonCount = (day) => Math.floor(day / DAYS_PER_SEASON); // seasons since the first morning
