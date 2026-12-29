// Which buildings stand close enough to help each other (data/neighbours.js).
// Always worked out from where things stand, so nothing is saved but the day a
// pair was first found. Pure: no DOM.
import { NEIGHBOURS, REACH } from '../data/neighbours.js';
import { BUILDING_BY_ID, footprint } from '../data/buildings.js';
import { discover, addItem } from './progress.js';

const box = (b) => { const [w, d] = footprint(BUILDING_BY_ID[b.type], b.rot || 0); return [b.x, b.z, b.x + w - 1, b.z + d - 1]; };
// Steps between two footprints, corners included; 1 is side by side.
export function apart(a, b) {
  const [ax, az, aX, aZ] = box(a), [bx, bz, bX, bZ] = box(b);
  return Math.max(bx - aX, ax - bX, bz - aZ, az - bZ);
}
const partners = (n, type) => (n.a.includes(type) ? n.b : n.b.includes(type) ? n.a : null);

// The good neighbours of `b`, which need not be built yet: [{ pair, other }],
// the nearest one for every pair.
export function neighboursOf(state, b) {
  const out = [];
  for (const pair of NEIGHBOURS) {
    const kinds = partners(pair, b.type);
    if (!kinds) continue;
    const other = state.buildings.filter((q) => q !== b && q.id !== b.id && kinds.includes(q.type) && apart(b, q) <= REACH).sort((p, q) => apart(b, p) - apart(b, q))[0];
    if (other) out.push({ pair, other });
  }
  return out;
}
// While one is placing: whom it would do well beside, though it stands too far
// off now. Only pairs one has found, and the first, which Ember's own yard
// shows. The rest are still to be found. [{ pair, other }], the nearest first.
export const TOLD = 'at_hand', FAR = 14;
export function wouldHelp(state, b) {
  const near = new Set(neighboursOf(state, b).map((n) => n.pair)), out = [];
  for (const pair of NEIGHBOURS) {
    const kinds = partners(pair, b.type); if (!kinds || near.has(pair) || !(pair.id === TOLD || isFound(state, pair.id))) continue;
    for (const other of state.buildings) if (other.id !== b.id && kinds.includes(other.type) && apart(b, other) <= FAR && !neighboursOf(state, other).some((n) => n.pair === pair && n.other.id !== b.id)) out.push({ pair, other });
  }
  return out.sort((p, q) => apart(b, p.other) - apart(b, q.other)).slice(0, 3);
}
// Every tile that is close enough to `b`: [[x, z], …].
export function within(b) {
  const [x, z, X, Z] = box(b), out = [];
  for (let c = z - REACH; c <= Z + REACH; c++) for (let a = x - REACH; a <= X + REACH; a++) if (a < x || a > X || c < z || c > Z) out.push([a, c]);
  return out;
}
// Is there such a pair here, with a building that `which` accepts?
export const paired = (state, id, which = () => true) => state.buildings.some((b) => which(b) && neighboursOf(state, b).some((n) => n.pair.id === id));
export const stationPaired = (state, id, station) => paired(state, id, (b) => BUILDING_BY_ID[b.type]?.station === station);

export const foundKey = (id) => `near:${id}`;
export const isFound = (state, id) => state.journal[foundKey(id)] !== undefined;
export function noteNeighbours(game, b) {
  for (const { pair, other } of neighboursOf(game.state, b)) {
    if (discover(game, foundKey(pair.id), { kind: 'neighbour', title: pair.name, text: pair.says, xp: 8 })) game.emit('neighbours', { pair, a: b, b: other });
  }
}
// The birds leave a seed of a tree you know.
export function morningSeed(game) {
  const s = game.state;
  if (!paired(s, 'birds_sow')) return null;
  const kinds = Object.keys(s.seen).filter((id) => id.endsWith('_seed'));
  if (!kinds.length) return null;
  const id = kinds[s.time.day % kinds.length];
  addItem(game, id, 1, 'birds');
  return id;
}
