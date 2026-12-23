// Seen in use. What you made for somebody is not gone when it is handed over:
// some morning it is there in the valley, in use, and usually for something you
// had not thought of. Each of those who write notes has one place that grows
// with every kind of thing you have given them (docs/DESIGN.md, “Seen in use”).
//
// of    – item ids (or a test) that belong to this part; the first that fits
// says  – what one sees; line – how it came about, told by whoever has it
const seeds = (id) => /^(pine|birch|oak|cedar|silverwood|cherry)_seed$/.test(id);
export const USES = {
  maren: { model: 't_ferry', kind: 'water', where: 'ferry', name: 'Maren’s ferry', parts: [
    { id: 'deck', of: (i) => i.endsWith('_plank'), says: 'the ferry with your planks', line: 'That is your deck under my boots. It does not creak. I had to learn to whistle, it was so quiet.' },
    { id: 'chair', of: ['birch_chair'], says: 'the ferry with your chair', line: 'Your chair has its own ticket now. People cross just to sit in it. Then they cross back.' },
    { id: 'window', of: ['window_frame'], says: 'the ferry with your window', line: 'I put your window on the ferry. I know, there is no wall. But now I can choose which bit of river to look at.' },
    { id: 'rope', of: ['cord'], says: 'the ferry with your rope', line: 'It held in the storm. I had not tied it to anything, but it held.' },
    { id: 'dry', of: ['resin'], says: 'the ferry, quite dry', line: 'Dry as a biscuit, thanks to your resin. The duck that lived in the bilge has had to move up to the roof.' },
    { id: 'pot', of: () => true, says: 'the ferry with your pot', line: 'I never gave the pot back. I am telling you now so that it is not theft. There is always something in it for whoever crosses.' },
  ] },
  tobben: { model: 't_tobben', kind: 'solid', where: 'use', name: 'Tobben’s corner', parts: [
    { id: 'fire', of: ['kindling'], says: 'a small fire of your kindling', line: 'That kindling was meant for the kiln. But somebody was sitting here in the cold, so it became this instead. It has been burning ever since.' },
    { id: 'small', of: ['birch_log', 'bark'], says: 'a kiln for my sister’s girl', line: 'She made one piece of charcoal in it. One. She has it in a box, on cotton wool. She says you may look.' },
    { id: 'long', of: (i) => i.endsWith('_log'), says: 'charcoal from your logs', line: 'Your logs took nine days. This is what they became. Lift a piece: it weighs nothing, and it rings.' },
    { id: 'door', of: ['door'], says: 'your door, without a house', line: 'I hung your door here for a while to see how it closed. Now people knock. I have not the heart to take it down.' },
  ] },
  isa: { model: 't_isa', kind: 'solid', where: 'use', name: 'Isa’s table', parts: [
    { id: 'skep', of: ['bark_basket'], says: 'bees in your basket', line: 'It was only to carry them in. Then we arrived, and they did not want to get out. So now it is a house.' },
    { id: 'tower', of: ['pine_plank'], says: 'a house of four storeys, for bees', line: 'They voted for one more floor. And then for another. I have stopped asking them things.' },
    { id: 'chest', of: ['cedar_plank'], says: 'your cedar, as a chest', line: 'The moths moved out the same night, all in a row, with the smallest one last. I nearly called them back.' },
    { id: 'cherry', of: ['cherry_seed'], says: 'a cherry tree that was a seed', line: 'You gave me two seeds. One of them is shy. This is the other one.' },
    { id: 'basket', of: ['willow_basket'], says: 'your basket, with honey', line: 'I have not sat on a single comb since. Take a bit of bread and dip it. Go on, that is what it is standing here for.' },
    { id: 'dried', of: () => true, says: 'what you picked, hung up to dry', line: 'Do you see how they kept their colour? Put your nose there. That is the day you picked them.' },
  ] },
  raskin: { model: 't_raskin', kind: 'solid', where: 'use', name: 'Raskin’s nursery', parts: [
    { id: 'cold', of: ['spruce_seed'], says: 'spruces from your seeds', line: 'They come up already looking serious. I tell them jokes. That one there nearly smiled.' },
    { id: 'spring', of: ['willow_seed'], says: 'a willow from your seed', line: 'It is as tall as my knee and it is already leaning over things. A born willow.' },
    { id: 'stand', of: seeds, says: 'seedlings from your seeds', line: 'Every one of your seeds is up. When they are big enough they go to the ridge, where it burned. I have promised them a view.' },
    { id: 'fence', of: ['branch'], says: 'a low fence of your branches', line: 'The deer looks over it every morning, and then it looks at me. We have agreed on every second leaf.' },
    { id: 'signs', of: ['bark'], says: 'signs of your bark', line: 'I said that I would do the spelling. Nobody has got lost so far. One person did ask what a “brich” was.' },
  ] },
  halvard: { model: 't_halvard', kind: 'solid', where: 'use', name: 'Halvard’s model boat', parts: [
    { id: 'mast', of: ['pine_log'], says: 'your pine, as a mast', line: 'That is your pine. It had never been in a hurry, and now it stands there and pretends to be going somewhere.' },
    { id: 'woven', of: ['withy'], says: 'a boat of your withies', line: 'It floats. I sat in it for an hour in the middle of the night and it floats. My grandfather was right. That stays between us.' },
    { id: 'seat', of: ['cherry_plank'], says: 'a cherry seat', line: 'I tried it on land first. Then I had my coffee on it. Now it does not want to be in a boat any more, and nor do I.' },
    { id: 'keel', of: (i) => i.endsWith('_beam'), says: 'your beam, as a keel', line: 'Put your hand on it. That is your beam, and this is where the sea is going to be. She has no name yet. I am listening.' },
  ] },
  solve: { model: 't_solve', kind: 'solid', where: 'use', name: 'Sölve’s things to study', parts: [
    { id: 'owl', of: ['carved_owl'], says: 'your owl, and two others', line: 'The one in the middle is yours! The others are mine. The one on the left was going to be an owl as well!' },
    { id: 'chair', of: ['birch_chair'], says: 'your chair, and another one', line: 'I copied your chair exactly! Except for the legs. You had four! I had not counted!' },
    { id: 'table', of: ['oak_table'], says: 'your table', line: 'Master came home and stood looking at your table for a long time. And then at me. And then Master LAUGHED. That has never happened!' },
    { id: 'chime', of: ['silver_chime'], says: 'your chime', line: 'I have asked eleven people! Everybody hears something different. Raskin hears rain and Isa hears breakfast. What do you hear?' },
    { id: 'bear', of: ['cedar_log'], says: 'the smaller bear', line: 'There WAS a smaller bear in it! It had its back to me, so I had to go round.' },
    { id: 'spoons', of: () => true, says: 'a great many spoons', line: 'All of them are left-handed! And then Maren came, and Maren is left-handed! There were tears! Nine of them went home on the ferry!' },
  ] },
};
// Which part a delivered thing belongs to.
export function partOf(patron, item) {
  return USES[patron]?.parts.find((p) => (typeof p.of === 'function' ? p.of(item) : p.of.includes(item)))?.id ?? null;
}
export const USE_PARTS = Object.fromEntries(Object.entries(USES).map(([k, u]) => [k, Object.fromEntries(u.parts.map((p) => [p.id, p]))]));
