import { NEIGHBOURS } from './neighbours.js';

// Guided goals. They are gentle suggestions shown one at a time; they carry no
// timers or rewards beyond a little mastery XP. `check(state)` is pure.
//
// The title says what to do and, in a word or two, what for. It has to fit on
// the small label beside its number: at most 32 letters.
//
// Each belongs to a chapter, in the same order (data/chapters.js), which is
// what one is working towards. The order is part of the game: never more than three steps of making in a
// row before something else is asked (docs/DESIGN.md, “Keep a question open”).
const has = (s, id, n = 1) => (s.inventory[id] || 0) >= n;
const built = (s, type) => s.buildings.some((b) => b.type === type);
const felled = (s, sp) => (s.stats.felled?.[sp] || 0) > 0;
const crafted = (s, id) => (s.stats.crafted?.[id] || 0) > 0;

export const GOALS = [
  { id: 'g_cabin_ruin', title: 'Go and see Ember’s cabin', hint: 'It stands a few steps away among the trees, or what is left of it. Tap it to walk there.', check: (s) => !!s.poi.old_cabin },
  { id: 'g_fell_pine', title: 'Fell a pine for a bench', hint: 'Tap a tall pine to walk over and start chopping. Tap again as the ring closes for a clean strike.', check: (s) => felled(s, 'pine') },
  { id: 'g_old', title: 'See what the brambles hide', hint: 'Something lies under them, by the cabin. What is sound goes on your stack, and what is not makes a good fire when it gets dark.', check: (s) => !s.old || s.old.at.bench === 2 || built(s, 'workbench') },
  { id: 'g_workbench', title: 'Build a bench to work at', hint: 'Open Build and place a workbench. It needs 4 pine logs. Put it where you like: things can always be moved.', check: (s) => built(s, 'workbench') },
  { id: 'g_planks', title: 'Saw planks for the roof', hint: 'Open Craft and hand-saw pine planks at your workbench. The roof takes four. Nearly everything begins as a plank.', check: (s) => Object.keys(s.stats.crafted ?? {}).some((id) => id.endsWith('_plank')) },
  { id: 'g_roof', title: 'Raise the roof of the cabin', hint: 'Four pine planks, and a beam: the old one with a new cord, or a new one. Then tap the cabin. Something glints beneath it.', check: (s) => !!s.mend?.roof || !!s.seen?.old_axe_head },
  { id: 'g_light', title: 'Hang a lamp in the window', hint: 'A branch and a little resin make a lamp. Pines give both. Then tap the cabin.', check: (s) => !!s.mend?.lamp || !!s.mend?.door },
  { id: 'g_near', title: 'Set a log rack by the bench', hint: 'Some things do more side by side. Set a log rack within two steps of the workbench, make something, and see what changes. There are more such neighbours to find: see Journal › Goals.', check: (s) => NEIGHBOURS.some((n) => s.journal[`near:${n.id}`] !== undefined) },
  { id: 'g_plant', title: 'Plant a tree for later', hint: 'Felled trees drop seeds. Open Plant, choose one, and tap open ground. Whatever you build of its wood one day will remember that it was yours.', check: (s) => (s.stats.planted || 0) > 0 },
  { id: 'g_axe', title: 'Make an axe that bites oak', hint: 'At the workbench: the old axe head, two birch planks and some bark cord.', check: (s) => has(s, 'felling_axe') },
  { id: 'g_oak', title: 'Fell an oak for the bridge', hint: 'Oaks grow in the meadows, and need the felling axe. Only oak is strong enough to span the water.', check: (s) => felled(s, 'oak') },
  { id: 'g_sawmill', title: 'Raise a sawmill for the beams', hint: 'Pine planks, oak logs and cord. It doubles plank yield and squares beams. What would you like to have beside it?', check: (s) => built(s, 'sawmill') },
  { id: 'g_beams', title: 'Square beams for the bridge', hint: 'At the sawmill. Oak beams carry the bridge, and pine beams your workshop later on.', check: (s) => crafted(s, 'sm_oak_beam') || crafted(s, 'sm_pine_beam') },
  { id: 'g_bridge', title: 'Build the bridge to Tobben', hint: 'The smoke across the stream is Tobben’s, who burns charcoal and has two good hands to lend. A footbridge of oak beams must span the water, with land at both ends.', check: (s) => built(s, 'bridge') },
  { id: 'g_tobben', title: 'Give Tobben something to do', hint: 'He can fell timber, gather in the forest or plant new trees. Tap him to choose, and again whenever you want something else.', check: (s) => !!s.across?.over && (!!s.across.job || s.across.logs > 0 || s.trees.filter((t) => t.mark && !t.stump).length >= 2), passed: (s) => !!s.poi.workshop_ruin || !s.across },
  { id: 'g_workshop_ruin', title: 'Find the forgotten workshop', hint: 'Somewhere in the misty grove across the stream.', check: (s) => !!s.poi.workshop_ruin },
  { id: 'g_carpentry', title: 'Raise a workshop to build a home', hint: 'Pine beams, cedar shingles and walls of any timber. Think about where the boards come from before you choose the place.', check: (s) => built(s, 'carpentry') },
  { id: 'g_furniture', title: 'Make furniture for your cabin', hint: 'Two birch chairs and veneer, then a birch furniture set. It goes into the cabin.', check: (s) => crafted(s, 'furniture_set') || built(s, 'cabin') },
  { id: 'g_cabin', title: 'Build your own cabin', hint: 'Oak beams, cedar shingles, windows, a door, birch furniture – and walls of your choosing.', check: (s) => built(s, 'cabin') },
  { id: 'g_yard', title: 'Make the yard your own', hint: 'You have a home now. Would anything stand better somewhere else? Tap a building and choose Move. It costs nothing, and you can always change your mind.', check: (s) => (s.stats.moved || 0) > 0 },
  { id: 'g_settler', title: 'Choose a first neighbour', hint: 'People have heard about your cabin, and written. There is room for three to stay for good, one at a time. Whom you choose, and where they live, makes this valley what it becomes.', check: (s) => Object.keys(s.folk?.who ?? {}).length > 0 },
  { id: 'g_board', title: 'Put up a board for requests', hint: 'Open Build › Utility. Travellers will pin requests to it.', check: (s) => built(s, 'notice_board') },
  { id: 'g_supper', title: 'Have company at Ember’s cabin', hint: 'There are two cups in it, and only one chair. Give it a door, a window and a fire, and somebody may come one evening.', check: (s) => !s.supper || !!s.supper.day },
  { id: 'g_commission', title: 'Help somebody who has asked', hint: 'Tap the notice board and read the notes. Deliver whatever you can; set aside the rest.', check: (s) => (s.stats.commissions || 0) >= 1 },
  { id: 'g_saw', title: 'Make a saw for the pale trees', hint: 'The saw blade, birch planks and cord, at the workbench.', check: (s) => has(s, 'bow_saw') },
  { id: 'g_silverwood', title: 'Fell a silverwood to carve', hint: 'The pale trees of the misty grove need a bow saw. Plant their seeds to keep them thriving.', check: (s) => felled(s, 'silverwood') },
  { id: 'g_carving', title: 'Raise a studio to carve it in', hint: 'Rare figured timber deserves a proper studio.', check: (s) => built(s, 'carving') },
  { id: 'g_pavilion', title: 'Raise the Moon Pavilion', hint: 'Silverwood planks, oak beams, cedar shingles and two silverwood chimes.', check: (s) => built(s, 'pavilion') },
  { id: 'g_sail', title: 'Sail to the High Valley', hint: 'Build a dock on the shore and tap it. A boat will take you there, and home again whenever you like.', check: (s) => !!s.poi.alpine_landing },
  // It takes a while by itself, so the journey comes first.
  { id: 'g_restore', title: 'Bring a worn place back to life', hint: 'Here and there the ground lies bare and brown. Plant trees of more than one kind there, and give them time. See Journal › Places.', check: (s) => (s.stats.restored || 0) >= 1 },
  { id: 'g_commissions', title: 'Become known beyond the vale', hint: 'Fulfil six commissions. Every third brings a gift of rare timber.', check: (s) => (s.stats.commissions || 0) >= 6 },
];
