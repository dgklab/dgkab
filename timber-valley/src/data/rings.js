// The rings of one's own trunk (systems/rings.js, docs/DESIGN.md, “The rings”).
// A ring is something one can do, see or understand that one could not before.
//   of – the goal that gives it, or `check` when no goal does · name ·
//   gives – what it gave · asks – what one may wonder now
// There is no number on them and nowhere does it say how many there are.
const poi = (id) => (s) => !!s.poi?.[id], folk = (n) => (s) => Object.keys(s.folk?.who ?? {}).length >= n;
export const RINGS = [
  { id: 'place', of: 'g_cabin_ruin', name: 'Ember’s cabin', gives: 'A place that is yours.', asks: 'Who lived like this?' },
  { id: 'pine', of: 'g_fell_pine', name: 'The first pine', gives: 'You can fell a tree, and carry it.', asks: 'What can a log become?' },
  { id: 'bench', of: 'g_workbench', name: 'A bench', gives: 'You can make things.', asks: 'What does the cabin need first?' },
  { id: 'roof', of: 'g_roof', name: 'A roof before nightfall', gives: 'A dry place to sleep.', asks: 'Why two cups, and only one chair?' },
  { id: 'light', of: 'g_light', name: 'A light in the window', gives: 'The evenings are yours, too.', asks: 'How far does a light reach?' },
  { id: 'later', of: 'g_plant', name: 'A tree for later', gives: 'You can plant, and wait.', asks: 'What will it be?' },
  { id: 'axe', of: 'g_axe', name: 'The axe that bites oak', gives: 'Hard wood gives way to you.', asks: 'What is oak good for?' },
  { id: 'mill', of: 'g_sawmill', name: 'The sawmill', gives: 'You can square a beam.', asks: 'How far does a beam reach?' },
  { id: 'bridge', of: 'g_bridge', name: 'The bridge', gives: 'The other side of the stream.', asks: 'How long had somebody been waving?' },
  { id: 'hands', of: 'g_tobben', name: 'Two good hands', gives: 'A friend who helps, and supper by the fire.', asks: 'What did Tobben’s grandmother know about Ember?' },
  { id: 'horse', of: 'g_workshop_ruin', name: 'The forgotten workshop', gives: 'An old saw blade, and a wooden horse with three legs.', asks: 'Who was the horse for?' },
  { id: 'joints', of: 'g_carpentry', name: 'A workshop of your own', gives: 'You can make joints that hold.', asks: 'Could one finish what Ember began?' },
  { id: 'leg', check: (s) => !!s.horse, name: 'The fourth leg', gives: 'You can mend an old thing by hand.', asks: 'Who shall have it now?' },
  { id: 'chair', of: 'g_furniture', name: 'A chair and a table', gives: 'You can furnish a room.', asks: 'Who will sit in the other chair?' },
  { id: 'house', of: 'g_cabin', name: 'A house of your own', gives: 'A home that looks as you like.', asks: 'What becomes of Ember’s cabin now?' },
  { id: 'door', check: (s) => !!s.mend?.door, name: 'A door with forty notches', gives: 'Ember’s cabin can be closed at night, and opened in the morning.', asks: 'What happened after the fortieth spring?' },
  { id: 'hearth', check: (s) => !!s.mend?.hearth, name: 'A fire in Ember’s hearth', gives: 'A warm place for more than one.', asks: 'Who will sit by it?' },
  { id: 'supper', check: (s) => !!s.supper?.day, name: 'Supper for three', gives: 'You have company, and Ember wished for it.', asks: 'For whose company was the second cup?' },
  { id: 'yard', of: 'g_yard', name: 'A yard of your own', gives: 'Things stand where you want them.', asks: 'Who else would like it here?' },
  { id: 'first', of: 'g_settler', name: 'The first neighbour', gives: 'Somebody lives here because you asked.', asks: 'What do they do when you are not there?' },
  { id: 'wishes', of: 'g_commission', name: 'Somebody asked, and you helped', gives: 'People tell you what they need.', asks: 'What do they say about this valley?' },
  { id: 'pale', of: 'g_silverwood', name: 'The pale trees', gives: 'You can work with silverwood.', asks: 'Who plants trees that shine?' },
  { id: 'rings', of: 'g_pavilion', name: 'A roof that rings', gives: 'A place to meet, under a roof that rings.', asks: 'Who shall hear it?' },
  { id: 'second', check: folk(2), name: 'A second chimney', gives: 'Two neighbours, who have opinions about each other.', asks: 'Can they be friends?' },
  { id: 'third', check: folk(3), name: 'A third chimney', gives: 'It is a small village now.', asks: 'Which window is still dark?' },
  { id: 'high', of: 'g_sail', name: 'The High Valley', gives: 'There is more than one valley.', asks: 'Who tarred the landing?' },
  { id: 'alive', of: 'g_restore', name: 'A worn place, alive again', gives: 'You can mend land, and not only houses.', asks: 'Did Ember do this, too?' },
  { id: 'oak', check: poi('elder_oak'), name: 'The hollow in the great oak', gives: 'A tall tale that turned out to be kinder than that.', asks: 'Who sat there?' },
  { id: 'weaver', check: poi('weaver_hut'), name: 'The weaver’s hut', gives: 'You know who asked who would sit under the trees.', asks: 'What became of the child?' },
  { id: 'willow', check: poi('grandmother_willow'), name: 'The small door in the willow', gives: 'You know where the finished horse went.', asks: 'Then who was the other one for?' },
  { id: 'cup', check: (s) => !!s.seen?.second_cup, name: 'Two cups', gives: 'Somebody has drunk from the second cup.', asks: 'What will you leave behind?' },
];
export const RING_BY_ID = Object.fromEntries(RINGS.map((r) => [r.id, r]));
