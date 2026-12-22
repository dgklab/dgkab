// Good neighbours: things that do more when they stand close together. None of
// them is a new thing to make. They give a reason to think about where the old
// ones stand, and to move them.
//
// `a` and `b` are the kinds that make a pair, REACH steps apart at most. `ask`
// is what the journal wonders before you have found it, `says` what it does.
// What each one does is read where it belongs: search for its id.
export const REACH = 2;
const SAWS = ['sawmill', 'watermill'];
export const NEIGHBOURS = [
  { id: 'at_hand', name: 'Wood at hand', a: ['log_rack'], b: ['workbench', ...SAWS],
    ask: 'How far do you walk for the next log?', says: 'With a log rack beside it, a bench or a saw gets through its work a quarter faster. You fetch the logs from there.' },
  { id: 'from_the_saw', name: 'Straight from the saw', a: SAWS, b: ['carpentry', 'carving'],
    ask: 'Who carries the boards from the saw to the joiner?', says: 'A workshop beside a saw needs no boards laid by. Bring logs, and what is missing is sawn as you go.' },
  { id: 'nothing_wasted', name: 'Nothing wasted', a: ['woodpile'], b: SAWS,
    ask: 'What becomes of the slabs and ends at the sawmill?', says: 'With a woodpile beside the saw, the offcuts are kept: a branch for every log.' },
  { id: 'warm_seat', name: 'A seat in the warmth', a: ['campfire'], b: ['bench', 'bench_two', 'arbour'],
    ask: 'Would anybody stay, if there was somewhere to sit?', says: 'With a seat by the fire, friends come by for the evening more often.' },
  { id: 'bees', name: 'The bees know the way', a: ['garden_bed'], b: ['planter', 'beehive'],
    ask: 'What do the bees do when they have finished with the flowers?', says: 'A kitchen bed with flowers or bees beside it gives one more of whatever grows there.' },
  { id: 'birds_sow', name: 'The birds sow too', a: ['birdhouse'], b: ['nursery'],
    ask: 'Where does a bird go with a seed it cannot finish?', says: 'Songbirds leave a seed by the nursery every morning.' },
];
export const NEIGHBOUR_BY_ID = Object.fromEntries(NEIGHBOURS.map((n) => [n.id, n]));
