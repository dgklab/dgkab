// People who would like to live in the valley. There is room for three of the
// five, for good; the others go on visiting. Who they are, in which order they
// come and where you let them build decides what grows up here, so two valleys
// are never alike (docs/DESIGN.md, “Keep a question open”).
//
// letter  – what they write to you
// becomes – what it would mean for the valley, in a few words
// touches – what appears around the house as the days go by; see touchesOf
// lines   – what they say at home: when new, once settled, and later on
// near    – what they think of the place you gave them (systems/folk.js looks)
export const ROOM = 3;
export const GROW_EVERY = 300;      // seconds of play between one thing and the next
export const NEXT_LETTERS = 900;    // and between somebody moving in and the next letters

export const SETTLERS = {
  halvard: {
    house: 'home_halvard', works: ['sawmill', 'log_rack', 'carpentry', 'dock'], pose: 'bench',
    letter: 'I have built sixty-one boats on other people’s shores. I should like to build the next one on a shore where I also sleep.',
    becomes: 'Boats. First one on trestles, then one in the water, then another.',
    asks: 'Near the water, if you can spare it. If not, I shall carry them.',
    lines: [
      ['The roof is tight and the door sticks. It is a proper house.', 'I put the first plank on the trestles before I unpacked the kettle.'],
      ['Come and see how she lies. No, from this side. There.', 'I wake up and there is a boat outside. Sixty-one boats, and I never had that before.'],
      ['I thought I would miss the harbour. It turns out I brought it.', 'When one is in the water I start the next. Otherwise it gets so quiet.'],
    ],
    near: { water: 'I can hear the water from my bed. You thought of that, did you not?', woods: 'So many trees at the door. I say good morning to them as planks. Do not tell Raskin.', folk: 'Neighbours! I have already borrowed a cup of tar.', open: 'A good wide place. One can turn a boat round here without asking anybody.' },
  },
  isa: {
    house: 'home_isa', works: ['garden_bed', 'planter', 'beehive', 'nursery'], pose: 'hands',
    letter: 'The bees have chosen your valley. I have only packed the bags. May we come?',
    becomes: 'Hives and flowers, more of them every time you look. Garden beds nearby give one more.',
    asks: 'Somewhere with a bit of sun. They are not morning people, bees.',
    lines: [
      ['They flew three rounds about the house and went in. So I did the same.', 'Do you hear? That is what moving in sounds like.'],
      ['I sowed what was in my pockets. I do not remember what it was.', 'A bee sat on your axe this morning. I think it was a compliment.'],
      ['It hums here even when they are asleep. That must be the valley.', 'Somebody asked me where I am from, and I said “here” before I had thought.'],
    ],
    near: { water: 'They drink at the shore in a long row, like very small cows.', woods: 'Bees like an edge: the wood behind them, and the light in front.', folk: 'I go round with honey on Sundays. It is only that I never know when it is Sunday.', open: 'So much sky! They come home from every side at once.' },
  },
  tobben: {
    house: 'home_tobben', works: ['woodpile', 'campfire', 'log_rack', 'kiln'], pose: 'stir',
    letter: 'A kiln has to be watched at night, and I would rather watch it among people. I bring my own shovel.',
    becomes: 'A kiln that smokes, stacks of wood, and lights that burn when it gets dark. Kindling by your door now and then.',
    asks: 'Not too close to anybody’s washing.',
    lines: [
      ['The first smoke went straight up. That is a yes.', 'I slept for four hours in one piece. I had to sit down afterwards.'],
      ['I hung up some lights. A dark path is a lonely thing, and it costs me nothing.', 'If you cannot sleep, come and sit. I am up anyway.'],
      ['People steer by my smoke now. I try to keep it tidy.', 'I left some kindling by your door. The kiln was in a generous mood.'],
    ],
    near: { water: 'Water beside a kiln. My mother would have cried with relief.', woods: 'I only take what has fallen. And what is about to. And I ask first.', folk: 'I can see their windows from the kiln. When the last one goes dark I am in charge.', open: 'The wind goes round as it likes here. So does the smoke. We have agreed on it.' },
  },
  raskin: {
    house: 'home_raskin', works: ['nursery', 'log_rack', 'birdhouse', 'garden_bed'], pose: 'hands',
    letter: 'The ridge can manage without me now; it has begun to seed itself. I am looking for some new ground to be stubborn on.',
    becomes: 'Trees. Raskin plants one now and then around the house, of kinds that already grow here, and they are yours to fell or to leave.',
    asks: 'Put me where it is bare. I like to see a difference.',
    lines: [
      ['I have walked round and said hello to everything that is taller than me.', 'The soil is good. I tasted it. Do not make that face.'],
      ['I plant one where there is room for a big one. People always forget that they grow.', 'Fell them when you need them. That is what they are for, also. But look at them first.'],
      ['There was nothing here, do you remember? Now I have to go round.', 'I counted the rings on a stump and got to the year I was born. I sat there for a while.'],
    ],
    near: { water: 'Willows would like it here. I will ask one.', woods: 'You gave me the wood itself to live in. I hardly know what to do with my hands.', folk: 'They ask me what is planted where. I say: wait and see. They hate it.', open: 'Bare as a plate! You could not have given me anything better.' },
  },
  solve: {
    house: 'home_solve', works: ['carving', 'workbench', 'notice_board', 'elder_oak'], pose: 'bench',
    letter: 'Master says I have to go somewhere and carve what I see. I said your valley before Master had finished speaking!',
    becomes: 'Carved animals. Every one is of somebody you have met here, and they turn up in places you did not expect.',
    asks: 'Anywhere! I fall over things everywhere!',
    lines: [
      ['I have a door! With my own key! I have already lost it.', 'There is a very good knot in the floor. It looks like Master.'],
      ['I put one out while you were busy. Have you found it?', 'You have to see them from the front. Or from a little to the left.'],
      ['People stop and look. I stand behind a tree and watch them do it.', 'I do not make potatoes any more. I made one, for old times’ sake.'],
    ],
    near: { water: 'I dropped a chisel in the water and Maren rowed out and got it. Twice.', woods: 'Every tree here has a face if you wait long enough.', folk: 'I hear them through the wall of the evening, sort of. It is nice.', open: 'You can see mine from far away here. That is a bit frightening.' },
  },
};
export const SETTLER_IDS = Object.keys(SETTLERS);

// Everything that stands around a home when `n` things have come, as
// { key, model, kind, opts, says? }. kind: 'solid' (you walk round it), 'flat'
// or 'water'. `seen` is the animals you have met, for Sölve.
export const CARVABLE = ['robin', 'fox', 'deer', 'owl', 'hare', 'hedgehog', 'heron', 'otter', 'snail'];
export function touchesOf(id, rec, seen = []) {
  const n = rec.n, out = [], put = (from, key, model, kind, says, opts) => { if (n >= from) out.push({ key, model, kind, opts, says, from }); };
  if (id === 'halvard') {
    put(1, 'trestle', 't_trestle', 'solid', 'planks on two trestles');
    const step = n - 2, form = step < 0 ? 0 : step >= 12 ? 0 : step % 4, boats = Math.min(3, Math.max(0, Math.floor(step / 4)));
    put(2, 'slip', 't_slip', 'solid', ['a new keel is laid', 'the ribs are up', 'she has got her planks', 'she is painted, and waiting for the water'][form], { form, paint: boats });
    if (n >= 2) out.at(-1).from = n; // it changes every time
    put(4, 'nets', 't_nets', 'solid', 'nets hung up to dry');
    for (let i = 0; i < boats; i++) put(6 + i * 4, `boat${i}`, 't_boat', 'water', ['the first boat is in the water', 'a second boat is in the water', 'a third boat is in the water'][i], { paint: i });
  } else if (id === 'isa') {
    put(1, 'skeps', 't_skeps', 'solid', 'two skeps on a bench');
    for (let i = 0; i < 10; i++) put([2, 2, 2, 4, 4, 5, 5, 7, 8, 9][i], `bloom${i}`, 't_bloom', 'flat', 'flowers nobody remembers sowing', { c: i });
    put(3, 'hives', 't_hives', 'solid', 'hives in three colours', { c: 0 });
    put(4, 'jars', 't_jars', 'solid', 'a table with honey jars');
    put(6, 'apple', 't_apple', 'solid', 'an apple tree, just for the bees');
    put(8, 'hives2', 't_hives', 'solid', 'more hives', { c: 1 });
    put(10, 'apple2', 't_apple', 'solid', 'another apple tree');
  } else if (id === 'tobben') {
    put(1, 'stack', 't_stack', 'solid', 'a stack of wood, bark down');
    put(2, 'kiln', 't_kiln', 'solid', 'a kiln, and the first smoke');
    put(3, 'barrow', 't_barrow', 'solid', 'sacks, and a barrow to move them');
    for (let i = 0; i < 6; i++) put([4, 4, 6, 6, 8, 8][i], `lamp${i}`, 't_lamp', 'solid', 'lights for the dark', { i });
    put(5, 'stack2', 't_stack', 'solid', 'another stack of wood');
    put(7, 'kiln2', 't_kiln', 'solid', 'a second kiln');
  } else if (id === 'raskin') {
    put(1, 'trays', 't_trays', 'solid', 'seedlings in trays');
    put(2, 'guard0', 't_guard', 'solid', 'the first young trees, tied to sticks');
    put(3, 'barrel', 't_barrel', 'solid', 'a barrel for the rain');
    put(4, 'guard1', 't_guard', 'solid', 'more young trees, tied to sticks');
    put(6, 'crooked', 't_crooked', 'solid', 'a bench round a crooked stump');
  } else if (id === 'solve') {
    put(1, 'block', 't_block', 'solid', 'a chopping block, and a great many chips');
    const of = CARVABLE.filter((a) => seen.includes(a)); if (!of.length) of.push('robin');
    for (let i = 0; i < 6; i++) put(2 + i, `carved${i}`, 't_carved', 'solid', 'something carved, somewhere', { of: rec.of?.[i] ?? of[i % of.length], far: i % 2 === 1 });
  }
  return out;
}
export const LAST = { halvard: 14, isa: 10, tobben: 8, raskin: 12, solve: 7 }; // then they have what they need
