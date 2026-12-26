// What one is working towards. The goals (data/goals.js) are steps; a chapter
// is the reason for them: a person or a place one can picture. The first four
// follow each other, the rest are taken in the order one likes
// (systems/chapters.js, docs/DESIGN.md, “What am I working towards?”).
//
// card: the line on its card when it begins (systems/steps.js), and `seen` the
// one instead, once somebody has seen the light · pic: the picture of it ·
// title: the aim · why: one sentence · by/says: who opens it, in their words ·
// wrote: the line about it in one's letter home (`before`: until `mend` is done) ·
// call: what they say when they come to ask in person (systems/callers.js) ·
// ask: how it is offered when there is a choice · steps: goal → a short name
export const CHAPTERS = [
  { id: 'start', title: 'A roof before nightfall', why: 'Ember’s cabin is yours now, but the rain gets in.', pic: ['ruinCabin'],
    card: 'Ember’s cabin is yours now, but the rain gets in.',
    wrote: 'I have found Ember’s cabin, and seen to the roof.', mend: 'roof', before: 'I have found Ember’s cabin.',
    steps: { g_cabin_ruin: 'Go and see it', g_fell_pine: 'A pine to fell', g_old: 'The brambles', g_workbench: 'A workbench', g_planks: 'Planks', g_roof: 'The roof' } },
  { id: 'light', title: 'A light in the window', why: 'It is dry in there now, but dark. How far does a light reach?', pic: ['ruinCabin', { roof: 0, lamp: 0 }],
    card: 'It is dry in there now, but dark.',
    wrote: 'There is a lamp in the window, and a tree I planted myself.', mend: 'lamp', before: 'I have planted a tree of my own.',
    steps: { g_light: 'A lamp', g_near: 'Company for the bench', g_plant: 'A tree of your own' } },
  { id: 'smoke', title: 'Who is over there?', pic: ['t_camp'], card: 'There is smoke across the stream.', seen: 'Somebody saw your light, and answered.', why: 'Somebody is over there, and only a bridge of oak would carry you across.',
    says: 'There is smoke across the stream. Who is it?',
    wrote: 'The smoke across the stream was Tobben. There is a bridge now.',
    steps: { g_axe: 'An axe for oak', g_oak: 'An oak', g_sawmill: 'A sawmill', g_beams: 'Beams', g_bridge: 'The bridge', g_tobben: 'A friend at work' } },
  { id: 'roof', title: 'A home of your own', pic: ['cabin'], card: 'It begins in the old workshop in the grove.', why: 'Somebody left a workshop in the grove, in the middle of something. What is in there could build a home.', by: 'tobben',
    says: 'There is an old workshop in the grove behind my kiln. Somebody left it in the middle of things. You should have a look.',
    wrote: 'I have built a cabin. It took longer than one night.',
    steps: { g_workshop_ruin: 'The forgotten workshop', g_carpentry: 'A workshop of yours', g_furniture: 'Furniture', g_cabin: 'The cabin' } },
  { id: 'people', free: true, pic: ['home_isa'], title: 'Share the valley', why: 'Only one chimney is smoking here. People have heard about you, and some of them write.', ask: 'Who would like to live here?',
    says: 'Only one chimney is smoking in the whole valley.',
    wrote: 'Somebody else lives here now, and people come with requests.',
    steps: { g_yard: 'The yard', g_settler: 'A neighbour', g_board: 'A notice board', g_supper: 'Supper for three', g_commission: 'A first request' } },
  { id: 'grove', free: true, pic: ['pavilion'], title: 'What the misty grove is hiding', why: 'The pale trees over there answer to no axe. The blade from the old workshop might.', by: 'solve', ask: 'Why are the trees over there so pale?',
    says: 'I found a splinter that shines when it is dark. It came from the misty grove! What would one make of a whole tree?',
    call: { line: 'You are the one with the new cabin! Look, I found this in the misty grove. It is only a splinter, but it shines when it is dark. What would one make of a whole tree?', way: 'Show me where',
      yes: 'Over there, where the pale ones stand! You will need a saw with the old blade in it. An axe only slides off.', no: 'Of course! They have stood there for a hundred years. They can do one more day.',
      glad: 'You are going to the pale trees? I knew it! I would come too, but Master has counted the splinters. Bring a saw. An axe only slides off.' },
    wrote: 'The pale trees ring when one builds with them. You must hear it.',
    steps: { g_saw: 'A bow saw', g_silverwood: 'A silverwood', g_carving: 'A carving studio', g_pavilion: 'The Moon Pavilion' } },
  { id: 'beyond', free: true, pic: ['dock'], after: 1, title: 'See what lies beyond the lake', why: 'The ferry goes further than this shore, and somebody up there may need a forester.', by: 'maren', ask: 'Where does the boat go?',
    says: 'People ask where I row when I am not here. Up. Build a dock and I will show you.',
    call: { line: 'People ask where I row when I am not here. Up. There is a valley behind the mountains, and trees that nobody sees to. Build a dock, and I will take you.', way: 'Show me where',
      yes: 'Along the shore there, where it is deep enough. I shall see it from the boat.', no: 'The boat goes whether you are in it or not. I like it better with somebody in it.',
      glad: 'So you want to see where the boat goes. Good. Build a dock, and leave the rest to me. Bring a warm jacket.' },
    wrote: 'I have been over the lake. They still remember a boat.',
    steps: { g_sail: 'The High Valley', g_restore: 'A worn place', g_commissions: 'Known beyond the vale' } },
];
export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
// What all of it is for: the wish in Aunt Hedvig's letter (data/legend.js).
// Every chapter one finishes is a line in the answer.
export const WISH = 'Make it a place people come home to.';
export const WROTE_ALL = 'It is a place people come home to now. Come and see.';
