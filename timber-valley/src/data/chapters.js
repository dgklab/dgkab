// What one is working towards. The goals (data/goals.js) are steps; a chapter
// is the reason for them: a person or a place one can picture. The first three
// follow each other, the rest are taken in the order one likes
// (systems/chapters.js, docs/DESIGN.md, “What am I working towards?”).
//
// title: the aim · why: one sentence · by/says: who opens it, in their words ·
// ask: how it is offered when there is a choice · steps: goal → a short name
export const CHAPTERS = [
  { id: 'start', title: 'A place to begin', why: 'A bench, a few planks, and a tree of your own in the ground.',
    steps: { g_fell_pine: 'A pine', g_workbench: 'A workbench', g_planks: 'Planks', g_near: 'Company for the bench', g_plant: 'A tree of your own' } },
  { id: 'smoke', title: 'Reach the smoke across the stream', why: 'Somebody is over there, and only a bridge of oak would carry you across.',
    says: 'There is smoke across the stream. Who is it?',
    steps: { g_cabin_ruin: 'The abandoned cabin', g_axe: 'An axe for oak', g_oak: 'An oak', g_sawmill: 'A sawmill', g_beams: 'Beams', g_bridge: 'The bridge', g_tobben: 'A friend at work' } },
  { id: 'roof', title: 'A roof of your own', why: 'Somebody left a workshop in the grove, in the middle of something. What is in there could build a home.', by: 'tobben',
    says: 'There is an old workshop in the grove behind my kiln. Somebody left it in the middle of things. You should have a look.',
    steps: { g_workshop_ruin: 'The forgotten workshop', g_carpentry: 'A workshop of yours', g_furniture: 'Furniture', g_cabin: 'The cabin' } },
  { id: 'people', free: true, title: 'Share the valley', why: 'Only one chimney is smoking here. People have heard about you, and some of them write.', ask: 'Who would like to live here?',
    says: 'Only one chimney is smoking in the whole valley.',
    steps: { g_yard: 'The yard', g_settler: 'A neighbour', g_board: 'A notice board', g_commission: 'A first request' } },
  { id: 'grove', free: true, title: 'What the misty grove is hiding', why: 'The pale trees over there answer to no axe. The blade from the old workshop might.', by: 'solve', ask: 'Why are the trees over there so pale?',
    says: 'I found a splinter that shines when it is dark. It came from the misty grove! What would one make of a whole tree?',
    steps: { g_saw: 'A bow saw', g_silverwood: 'A silverwood', g_carving: 'A carving studio', g_pavilion: 'The Moon Pavilion' } },
  { id: 'beyond', free: true, after: 1, title: 'See what lies beyond the lake', why: 'The ferry goes further than this shore, and somebody up there may need a forester.', by: 'maren', ask: 'Where does the boat go?',
    says: 'People ask where I row when I am not here. Up. Build a dock and I will show you.',
    steps: { g_sail: 'The High Valley', g_restore: 'A worn place', g_commissions: 'Known beyond the vale' } },
];
export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
