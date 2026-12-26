// The legend of Ember Stillwood: the greatest forester in your family, as the
// family tells it, and what the valley remembers. Each part is one tall tale
// and what you find when you stand where it happened. Ember is the E. of the
// notebook (data/notebook.js) and of the letters in the bottles (data/fish.js).
// Parts come in any order, and nothing is lost by taking your time. Pure.
const sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
export const felledIn = (s) => sum(s.stats?.felled);
const built = (s, t) => s.buildings.some((b) => b.type === t) || Object.values(s.elsewhere ?? {}).some((p) => p.buildings?.some((b) => b.type === t));

export const LEGEND = [
  { id: 'letter', title: 'A letter from Aunt Hedvig', check: () => true,
    letter: (n) => [`Dear ${n || 'forester'},`,
      'Ember’s old cabin in the valley is yours now, or what is left of it. At every birthday we say that Ember, your great-grandparent, felled a hundred pines before breakfast, but none of us has ever gone to see.',
      'Go and look, will you? And make it a place people come home to again.'] },
  { id: 'pines', title: 'A hundred pines before breakfast', hint: 'Fell ten trees, and see how your arms feel.', check: (s) => felledIn(s) >= 10,
    tale: 'Ember felled a hundred pines before breakfast, and plates fell from the shelves in the next valley.',
    truth: 'You have felled ten, and your arms have opinions. On an old stump somebody has cut two rows of small marks: trees felled, and trees planted. The second row is twice as long.' },
  { id: 'axe', title: 'The axe over the door', hint: 'Look under the fallen roof of Ember’s cabin.', check: (s) => !!s.mend?.roof || !!s.seen?.old_axe_head,
    tale: 'Ember’s axe was so sharp that trees lay down when they heard it coming.',
    truth: 'It is worn as thin as a leaf from being sharpened, evening after evening. The cabin has one chair and two cups. The second cup has never been used. There is a ribbon round it.' },
  { id: 'oak', title: 'The duel with the great oak', hint: 'Look for the oldest oak in the vale.', check: (s) => !!s.poi.elder_oak,
    tale: 'Ember fought the great oak for three days and three nights, until the oak gave in.',
    truth: 'The oak is still standing, so it cannot have gone quite like that. There is not one mark of an axe on it. Between the roots there is a hollow, the size of somebody sitting.' },
  { id: 'workshop', title: 'The secret workshop', hint: 'Something was left in the misty grove, across the stream.', check: (s) => !!s.poi.workshop_ruin,
    tale: 'Ember had a secret workshop, where the tools worked by themselves at night.',
    truth: 'The tools are asleep. On the bench stands a small wooden horse with three legs, and the fourth is still in the vice. Under it is written: “For the little one, whoever that turns out to be.”' },
  { id: 'moon', title: 'The trees of moonlight', hint: 'Find the pool where the pale trees grow.', check: (s) => !!s.poi.mist_pool,
    tale: 'Ember planted the pale trees with moonlight, carried in a bucket.',
    truth: 'The bucket is still here, and there is a hole in it. Whoever carried water in that must have walked a great many times. All along the path, where it dripped, the silverwoods grow best.' },
  { id: 'home', title: 'The house built in one night', hint: 'Build a forest cabin of your own.', check: (s) => built(s, 'cabin'),
    tale: 'Ember built a house in a single night, singing.',
    truth: 'Now that you have built one, you know better. Aunt Hedvig writes: “Mother always said that it took two years, and that it was not singing, exactly.”' },
  { id: 'boat', title: 'Over the mountains', hint: 'Build a dock, and take the boat to the High Valley.', check: (s) => !!s.poi.alpine_landing,
    tale: 'When the valley grew too small, Ember rowed over the mountains.',
    truth: 'Rowed to them, at any rate. Up here they remember somebody who came every summer, tarred the landing, carried wood for whoever was old, and never gave a name. They said “the one who stays to help”.' },
  { id: 'child', title: 'The one who never spoke', hint: 'Somebody weaves baskets in the Water Meadows.', check: (s) => !!s.poi.weaver_hut,
    tale: 'Ember lived alone for forty years, and never spoke to a living soul.',
    truth: 'Except to a child at the weaver’s, who asked who would sit under all those trees. “That was my mother!” writes Aunt Hedvig. “She had nobody, then. Ember came back every autumn until she did. So that is how we came to be called Stillwood.”',
    hush: 'Except to a child at the weaver’s, who asked who would sit under all those trees. Ember had no answer, and came back every autumn. Aunt Hedvig writes only this: “Ask me when I come.”' },
  // `hush`: as much as one knows until Aunt Hedvig has been here (data/hedvig.js).
  { id: 'door', title: 'Where Ember went', hint: 'There is a very old willow in the Water Meadows.', check: (s) => !!s.poi.grandmother_willow,
    tale: 'Ember never died. Ember walked into the woods one evening and became a tree.',
    truth: 'The very small door in the willow is not locked. Inside stands a wooden horse with all four legs, worn smooth by a child’s hands, and a note: “I have not gone anywhere. I am only planted all over the place.”' },
  { id: 'you', title: 'What they say about you', hint: 'It will come by itself, when you know the rest.', check: (s) => LEGEND.every((c) => c.id === 'you' || s.legend[c.id] !== undefined),
    letter: (n, s) => [`Dear ${n || 'forester'},`,
      `At the birthday on Sunday, somebody asked about the forester in ${s.forestName}. I said that you felled ${Math.max(100, felledIn(s))} trees before breakfast, that you planted ${Math.max(200, (s.stats.planted || 0) * 2)} with moonlight, and that you built your house in one night, singing.`,
      'None of it is quite true, of course. That is how one can tell that it is about family. Everybody wants to come and see. I am coming first. Put out the second cup.'] },
];
// What the neighbours make of it. Each has a version of one tale, told by the
// fire some evening once you know that part, and kept beside it in the journal.
export const VERSIONS = {
  tobben: { of: 'pines', line: 'A hundred pines before breakfast? My grandmother served it. It was four pines, and a very late breakfast.' },
  isa: { of: 'axe', line: 'That axe was never sharp, if you ask the bees. They say it hummed. They were very taken with it.' },
  raskin: { of: 'oak', line: 'Three days and nights against the oak? I heard it was a conversation, and that the oak did most of the talking.' },
  solve: { of: 'workshop', line: 'Tools that work by themselves? Mine do the opposite. I think Ember just got up before anybody came to look.' },
  halvard: { of: 'home', line: 'Built in one night! I held the ladder. It was a Tuesday, and then it was two years of Tuesdays.' },
  maren: { of: 'boat', line: 'Over the mountains? My mother met that boat. Ember had taken a wrong turn in the fog, and was too polite to say so.' },
};
export const readHeard = (o) => (Array.isArray(o) ? [...new Set(o.filter((k) => typeof k === 'string' && Object.hasOwn(VERSIONS, k)))] : []);
// The version this neighbour has been saving, or null; from now on it is heard.
export function hearVersion(s, patron) {
  const v = Object.hasOwn(VERSIONS, patron) ? VERSIONS[patron] : null;
  if (!v || s.legend[v.of] === undefined || s.heard.includes(patron)) return null;
  s.heard.push(patron); return v.line;
}
// The end is hers to tell, in worlds begun from 2.27 on.
export const truthOf = (s, c) => (!c.hush || !s.supper ? c.truth : s.seen?.second_cup ? c.truth.replace('writes Aunt', 'said Aunt') : c.hush);
export const LETTER_END = 'Aunt Hedvig';
export const PART = Object.fromEntries(LEGEND.map((c) => [c.id, c]));

export const cleanName = (n) => String(n ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]/g, '').trim().slice(0, 24);
export const partsKnown = (s) => LEGEND.filter((c) => s.legend[c.id] !== undefined);
export function readLegend(o) {
  return Object.fromEntries(LEGEND.filter((c) => o && typeof o === 'object' && Number.isInteger(o[c.id])).map((c) => [c.id, o[c.id]]));
}
// One new part at a time, so that each gets its moment. Returns it, or null.
export function nextPart(s) {
  const c = LEGEND.find((x) => x.id !== 'letter' && s.legend[x.id] === undefined && x.check(s));
  if (c) s.legend[c.id] = s.time.day;
  return c ?? null;
}
