// Timber does not fit in a bag (docs/DESIGN.md, “The timber stack”). Logs,
// planks and beams lie in a stack at home, and it is seen to grow and shrink.
// It is a way of showing what one has and nothing else: `inventory` holds it all
// as it always did, there is no limit, and nobody ever has to walk home to
// fetch any of it. Pure: no DOM.
import { ITEMS, ITEM_BY_ID } from '../data/items.js';
import { heartOf } from './yards.js';

const of = (it) => it.tags.includes('timber') || it.tags.includes('figured'), TIMBER = ITEMS.filter(of);
export const isTimber = (id) => Object.hasOwn(ITEM_BY_ID, id) && of(ITEM_BY_ID[id]);
export const atHome = (s) => TIMBER.map((it) => [it.id, s.inventory[it.id] || 0]).filter((e) => e[1] > 0);
// From a couple of logs to a proper pile: how much there is, not exactly how many.
const SIZES = [1, 7, 18, 45, 110];
// { n: 1–5, sp: the wood there is most of, sawn: something of it is sawn } or null.
export function stackOf(s) {
  const all = atHome(s), sum = all.reduce((n, e) => n + e[1], 0); if (!sum) return null;
  const by = {}; let sawn = 0; for (const [id, n] of all) { const it = ITEM_BY_ID[id]; by[it.species] = (by[it.species] || 0) + n; if (it.kind === 'plank' || it.kind === 'beam') sawn += n; }
  return { n: SIZES.filter((q) => sum >= q).length, sp: Object.keys(by).sort((a, b) => by[b] - by[a])[0], sawn: sawn >= 4 ? 1 : 0 };
}
export const stackKey = (s) => { const q = stackOf(s); return q ? `${q.n}${q.sp}${q.sawn}` : ''; };
export function stackLine(s) {
  const n = { log: 0, plank: 0, beam: 0 }; for (const [id, k] of atHome(s)) { const kind = ITEM_BY_ID[id].kind; n[kind === 'figured' ? 'log' : kind] += k; }
  const out = Object.entries(n).filter((e) => e[1]).map(([k, q]) => `${q} ${k}${q > 1 ? 's' : ''}`); return out.length > 1 ? `${out.slice(0, -1).join(', ')} and ${out.at(-1)}` : out[0] ?? '';
}
// Where it lies: by the place where one works, and until there is one, where one began.
export function stackTouches(game) {
  const s = game.state, opts = stackOf(s); if (!opts || game.guest) return [];
  const b = heartOf(s, 'timber') ?? s.buildings.find((q) => q.type === 'log_rack') ?? s.buildings.find((q) => q.type === 'workbench'), st = game.terrain.start;
  return [{ key: 'home:stack', id: 'home', model: 't_stack', kind: 'solid', says: 'your timber stack', stack: true, where: 'near', mid: b ? [b.x + 0.5, b.z + 0.5] : [st.x + 0.5, st.z + 0.5], from: 1.8, reach: 7, far: 15, slim: true, opts }];
}
