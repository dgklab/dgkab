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
];
export const POI_BY_ID = Object.fromEntries(POIS.map((p) => [p.id, p]));

export const WILDLIFE = [
  { id: 'robin', name: 'Robin', desc: 'Bold and curious; follows woodcutters for disturbed insects.', when: 'day' },
  { id: 'deer', name: 'Roe Deer', desc: 'Grazes the meadows at dawn and dusk. Startles gently, never far.', when: 'any' },
  { id: 'fox', name: 'Red Fox', desc: 'Trots the forest edges, tail like a brushstroke.', when: 'dusk' },
  { id: 'butterfly', name: 'Brimstone Butterfly', desc: 'The first colour of spring, drawn to flowers.', when: 'day' },
  { id: 'firefly', name: 'Fireflies', desc: 'Drift over the water on summer nights.', when: 'night' },
  { id: 'owl', name: 'Tawny Owl', desc: 'Heard long before seen.', when: 'night' },
  { id: 'hare', name: 'Mountain Hare', desc: 'Sits so still that you walk past it twice. Came back with the young trees.', when: 'healed' },
  { id: 'woodpecker', name: 'Great Woodpecker', desc: 'Drums on whatever answers best. Came back when there were trunks to choose from.', when: 'healed' },
  { id: 'hedgehog', name: 'Hedgehog', desc: 'Busy, short-sighted and never in a hurry. Came back for the fallen leaves.', when: 'healed' },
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
