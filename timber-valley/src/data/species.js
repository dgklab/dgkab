// Tree species are pure data. Adding a species means adding an entry here
// (plus, optionally, a shape builder in world/treeModels.js). Nothing else in
// the game hard-codes species ids except the guided goals and a few recipes.
//
// tier      – tool tier needed to fell it (1 hatchet, 2 felling axe, 3 bow saw)
// hardness  – hit points of a mature tree; tool power is subtracted per swing
// growSec   – real seconds from sprout to mature (split over 3 stages)
// habitat   – elevation / moisture ranges (0..1) used by world generation
// inSlice   – grows somewhere you can go today
// place     – where, if not in Stillwood Valley (data/places.js)

export const SPECIES = [
  {
    id: 'pine', name: 'Scots Pine', short: 'Pine', rarity: 'common', inSlice: true,
    epithet: 'Light, honest and endlessly useful.',
    desc: 'Tall and straight with a copper-orange crown of bark. The backbone of every first cabin.',
    uses: 'Planks, beams, framing and windows',
    tier: 1, hardness: 6, shape: 'pine', growSec: 240, logs: [2, 3], resin: 0.55,
    bark: '#7c5238', barkUpper: '#c07a45', wood: '#e9c98f', leaf: '#3f6b3a', leafAutumn: '#3f6b3a',
    habitat: { elev: [0.12, 1], moist: [0, 0.7] },
    figured: { name: 'Amber Pine', desc: 'Resin-soaked heartwood that glows like honey when held to the light.', chance: 0.07 },
  },
  {
    id: 'birch', name: 'Silver Birch', short: 'Birch', rarity: 'common', inSlice: true,
    epithet: 'Pale, graceful, and kind to the eye.',
    desc: 'Chalk-white bark and a crown of trembling leaves. Fast to grow, lovely to work.',
    uses: 'Furniture, veneer, interiors and carving',
    tier: 1, hardness: 5, shape: 'birch', growSec: 180, logs: [1, 3], resin: 0,
    bark: '#ece7dc', wood: '#f3e5c6', leaf: '#93b956', leafAutumn: '#e2b23e',
    habitat: { elev: [0.1, 0.7], moist: [0.45, 1] },
    figured: { name: 'Birdseye Birch', desc: 'Tiny swirling eyes scattered through the grain. Treasured by bowl-turners.', chance: 0.07 },
  },
  {
    id: 'oak', name: 'English Oak', short: 'Oak', rarity: 'uncommon', inSlice: true,
    epithet: 'Strong enough to hold a roof for three hundred winters.',
    desc: 'A broad, patient tree with a dense, durable heart. Needs a proper felling axe.',
    uses: 'Beams, bridges, doors and tables',
    tier: 2, hardness: 10, shape: 'oak', growSec: 420, logs: [3, 4], resin: 0,
    bark: '#5b4836', wood: '#c9a067', leaf: '#5d8f3b', leafAutumn: '#b5632e',
    habitat: { elev: [0.15, 0.6], moist: [0.25, 0.7] },
    figured: { name: 'Tiger Oak', desc: 'Shimmering ray flecks cross the grain like stripes of sunlight.', chance: 0.06 },
  },
  {
    id: 'cedar', name: 'Red Cedar', short: 'Cedar', rarity: 'uncommon', inSlice: true,
    epithet: 'Fragrant, weather-proof and warm.',
    desc: 'A drooping, conical conifer with rust-red bark. Its wood shrugs off rain and rot.',
    uses: 'Roof shingles, docks and outdoor structures',
    tier: 2, hardness: 8, shape: 'cedar', growSec: 360, logs: [2, 4], resin: 0.35,
    bark: '#7d4430', wood: '#c97d52', leaf: '#3f6655', leafAutumn: '#3f6655',
    habitat: { elev: [0.25, 0.9], moist: [0.55, 1] },
    figured: { name: 'Flame Cedar', desc: 'Streaks of deep crimson run through the heart, smelling of rain and spice.', chance: 0.06 },
  },
  {
    id: 'silverwood', name: 'Silverwood', short: 'Silverwood', rarity: 'rare', inSlice: true,
    epithet: 'It hums faintly after dusk.',
    desc: 'A rare, pale tree found where mist gathers. Its leaves hold a soft glow long after sunset.',
    uses: 'Chimes, landmark pillars and masterworks',
    tier: 3, hardness: 12, shape: 'silverwood', growSec: 720, logs: [2, 3], resin: 0,
    bark: '#c3c9cf', wood: '#e7eaf0', leaf: '#9fd3c9', leafAutumn: '#c9b9e6', glow: '#bdf5ea',
    habitat: { elev: [0.2, 0.8], moist: [0.4, 1] },
    figured: { name: 'Moonlit Silverwood', desc: 'Grain that catches moonlight in slow ripples, like water seen from beneath.', chance: 0.08 },
  },

  // ---- Species of other regions. Spruce, willow and cherry can be reached so far.
  // The rest are fully described so the journal can tease
  // them and so the data model is exercised, but they do not spawn yet. ----
  { id: 'spruce', name: 'Norway Spruce', short: 'Spruce', rarity: 'common', inSlice: true, place: 'alpine',
    epithet: 'It has carried snow for so long that it leans on nothing.',
    desc: 'Straight, dark and light to lift: the mountain builder’s timber. It grows in the High Valley, but will take root anywhere.', uses: 'Mountain lodges, roofs and instruments',
    tier: 1, hardness: 6, shape: 'spruce', growSec: 260, logs: [2, 3], resin: 0.5,
    bark: '#5a4a3c', wood: '#efd9ab', leaf: '#2f4f3a', leafAutumn: '#2f4f3a', habitat: { elev: [0.5, 1], moist: [0.3, 0.9] },
    figured: { name: 'Resonance Spruce', desc: 'Tight, even rings prized for instrument tops.', chance: 0.06 } },
  { id: 'willow', name: 'Weeping Willow', short: 'Willow', rarity: 'common', inSlice: true, place: 'meadow',
    epithet: 'It bends so far that it has never had to break.',
    desc: 'Long green hair trailing in the water. It grows in the Water Meadows, and quickly: cut a branch, put it in the ground, and stand back.', uses: 'Withies, baskets and garden rooms',
    tier: 1, hardness: 4, shape: 'willow', growSec: 200, logs: [1, 2], resin: 0,
    bark: '#7a6d58', wood: '#eadcbc', leaf: '#a5b96a', leafAutumn: '#d4c45a', habitat: { elev: [0, 0.3], moist: [0.6, 1] },
    figured: { name: 'Ribbon Willow', desc: 'Long silky streaks, like water seen from a boat.', chance: 0.06 } },
  { id: 'cherry', name: 'Wild Cherry', short: 'Cherry', rarity: 'uncommon', inSlice: true, place: 'meadow', blossom: '#f6c3d0',
    epithet: 'For ten days a year, nobody gets anything done.',
    desc: 'White and pink all over in spring, and warm red wood that deepens with age. It grows in the Water Meadows, on the dry ground.', uses: 'Decorative furniture and warm walls',
    tier: 2, hardness: 7, shape: 'cherry', growSec: 380, logs: [2, 3], resin: 0.1,
    bark: '#5c3a32', wood: '#c4774f', leaf: '#6f9443', leafAutumn: '#d0603a', habitat: { elev: [0.2, 0.7], moist: [0.2, 0.7] },
    figured: { name: 'Blossom Cherry', desc: 'Pink-flecked grain, as if some of the petals had stayed.', chance: 0.06 } },
  { id: 'maple', name: 'Japanese Maple', short: 'Maple', rarity: 'uncommon', region: 'Maple Terraces',
    desc: 'Fine-grained and fiery in autumn.', uses: 'Premium furniture and instruments',
    tier: 2, hardness: 8, shape: 'oak', growSec: 400, logs: [2, 3], resin: 0,
    bark: '#6b5a4c', wood: '#ecd2a6', leaf: '#7a9a3c', leafAutumn: '#c8402c', habitat: { elev: [0.2, 0.7], moist: [0.4, 0.8] },
    figured: { name: 'Flame Maple', desc: 'Rippling chatoyance that moves as you walk past.', chance: 0.06 } },
  { id: 'walnut', name: 'Black Walnut', short: 'Walnut', rarity: 'uncommon', region: 'Autumn Woodlands',
    desc: 'Dark, luxurious heartwood.', uses: 'Exclusive interiors',
    tier: 2, hardness: 9, shape: 'oak', growSec: 480, logs: [2, 3], resin: 0,
    bark: '#3f342c', wood: '#6b4a33', leaf: '#5d7a35', leafAutumn: '#c9a43a', habitat: { elev: [0.1, 0.5], moist: [0.3, 0.7] },
    figured: { name: 'Crotch Walnut', desc: 'A feathered plume where the trunk forks.', chance: 0.05 } },
  { id: 'mahogany', name: 'Mahogany', short: 'Mahogany', rarity: 'rare', region: 'Tropical Rainforest',
    desc: 'Rare and refined.', uses: 'Luxury buildings', tier: 3, hardness: 12, shape: 'oak', growSec: 800, logs: [3, 4], resin: 0,
    bark: '#5a3b2b', wood: '#8e4630', leaf: '#3c6a2e', leafAutumn: '#3c6a2e', habitat: { elev: [0, 0.5], moist: [0.7, 1] },
    figured: { name: 'Ribbon Mahogany', desc: 'Interlocked ribbons of light and dark.', chance: 0.05 } },
  { id: 'teak', name: 'Teak', short: 'Teak', rarity: 'rare', region: 'Coastal Islands',
    desc: 'Oily, golden and weather-resistant.', uses: 'Boats and docks', tier: 3, hardness: 11, shape: 'oak', growSec: 760, logs: [3, 4], resin: 0,
    bark: '#6c5a45', wood: '#b98a4e', leaf: '#5a7e34', leafAutumn: '#5a7e34', habitat: { elev: [0, 0.4], moist: [0.5, 1] },
    figured: { name: 'Golden Teak', desc: 'Liquid-gold lustre.', chance: 0.05 } },
  { id: 'redwood', name: 'Coast Redwood', short: 'Redwood', rarity: 'rare', region: 'Redwood Wilderness',
    desc: 'Massive and enduring.', uses: 'Monumental structures', tier: 3, hardness: 16, shape: 'cedar', growSec: 1200, logs: [5, 7], resin: 0.2,
    bark: '#8a4a32', wood: '#b9583c', leaf: '#3a5e3a', leafAutumn: '#3a5e3a', habitat: { elev: [0.2, 0.7], moist: [0.6, 1] },
    figured: { name: 'Burl Redwood', desc: 'Swirling burl figure, like smoke frozen in wood.', chance: 0.05 } },
  { id: 'ebony', name: 'Ebony', short: 'Ebony', rarity: 'legendary', region: 'Hidden Valleys',
    desc: 'Extremely rare, nearly black.', uses: 'Mastercrafted objects', tier: 3, hardness: 18, shape: 'oak', growSec: 1500, logs: [1, 2], resin: 0,
    bark: '#2e2a28', wood: '#2a211d', leaf: '#3d5a34', leafAutumn: '#3d5a34', habitat: { elev: [0.3, 0.7], moist: [0.5, 0.9] },
    figured: { name: 'Night Ebony', desc: 'Faint silver lines in pure black.', chance: 0.05 } },
  { id: 'heartwood', name: 'Ancient Heartwood', short: 'Heartwood', rarity: 'legendary', region: 'Enchanted Ancient Forest',
    desc: 'A tree that remembers. Used only for landmarks.', uses: 'Landmark construction', tier: 3, hardness: 24, shape: 'oak', growSec: 3000, logs: [4, 6], resin: 0,
    bark: '#4a3a2e', wood: '#d19a5a', leaf: '#5f8a4a', leafAutumn: '#d4a040', habitat: { elev: [0.4, 0.8], moist: [0.4, 0.8] },
    figured: { name: 'Living Heartwood', desc: 'Warm to the touch, years after felling.', chance: 0.1 } },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
export const SLICE_SPECIES = SPECIES.filter((s) => s.inSlice);

// Growth stages of a living tree.
export const STAGES = ['Sprout', 'Sapling', 'Young tree', 'Mature', 'Ancient'];
export const STAGE_SPROUT = 0, STAGE_SAPLING = 1, STAGE_YOUNG = 2, STAGE_MATURE = 3, STAGE_ANCIENT = 4;

export const RARITY_LABEL = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legendary: 'Legendary' };
