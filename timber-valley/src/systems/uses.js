// What you made for others, seen in use (data/uses.js). Pure; no DOM.
//
// state.folk also holds
//   uses – patron -> part -> { day, seen }: when you handed it over, and whether
//          you have had a look at what became of it
import { USES, USE_PARTS, partOf } from '../data/uses.js';

const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
export function readUses(f) {
  const out = {};
  for (const [who, parts] of Object.entries(obj(f.uses))) for (const [id, u] of Object.entries(obj(parts))) {
    if (own(own(USE_PARTS, who) ?? {}, id) && u && Number.isFinite(u.day)) (out[who] ??= {})[id] = { day: u.day, seen: !!u.seen };
  }
  return { uses: out };
}
// Handed over: some morning it is out there.
export function handOver(s, patron, item, day = s.time.day) {
  const id = item && partOf(patron, item), u = s.folk?.uses; if (!id || !u) return null;
  (u[patron] ??= {})[id] ??= { day, seen: false }; return id;
}
// An older game knows only the last thing that each of them got.
export function rememberOld(s) {
  for (const [who, l] of Object.entries(s.commissions?.last ?? {})) if (!s.folk.uses[who] && l?.item) handOver(s, who, l.item, Math.min(s.time.day, l.day ?? 0));
}
// In use from the next day: [[id, { day, seen }]], the oldest first.
export const inUse = (s, who) => Object.entries(s.folk?.uses?.[who] ?? {}).filter(([, u]) => s.time.day > u.day).sort((a, b) => a[1].day - b[1].day);
export function useTouches(s) {
  const homes = Object.keys(s.folk?.who ?? {}), out = [];
  for (const who of Object.keys(s.folk?.uses ?? {})) {
    const on = inUse(s, who), d = USES[who]; if (!on.length) continue;
    const newest = on.findLast(([, u]) => !u.seen) ?? on.at(-1);
    out.push({ key: `use:${who}`, use: who, id: homes.includes(who) ? who : 'uses', model: d.model, kind: d.kind, where: d.where, f: 0.5, says: USE_PARTS[who][newest[0]].says, opts: { on: on.map(([id]) => id).sort() } });
  }
  return out;
}
export const unseen = (s) => Object.keys(s.folk?.uses ?? {}).flatMap((who) => inUse(s, who).filter(([, u]) => !u.seen).map(([id]) => [who, id]));
// Once a day at most: has something turned up that you have not looked at?
// Then one says so, once, but not what it is.
export function updateUses(game, folk) {
  const s = game.state; if (folk.usesDay === s.time.day || s.time.t < 0.3) return false;
  folk.usesDay = s.time.day; const said = (folk.usesSaid ??= new Set()), now = unseen(s).filter((k) => !said.has(k.join('.'))); if (!now.length) return false;
  said.add(now[0].join('.'));
  folk.layout();
  const t = folk.touches.find((q) => q.use === now[0][0]); if (t) game.emit('inUse', { who: now[0][0], part: now[0][1], touch: t });
  return !!t;
}
// You have a look. What is new comes first; after that they go round.
export function lookAtUse(game, who) {
  const s = game.state, on = inUse(s, who); if (!on.length) return null;
  const i = on.findIndex(([, u]) => !u.seen), k = i >= 0 ? i : (s.stats.looked = (s.stats.looked || 0) + 1) % on.length, [id, u] = on[k], fresh = !u.seen, p = USE_PARTS[who][id];
  if (fresh && !game.guest) { u.seen = true; s.journal[`use:${who}.${id}`] ??= s.time.day; s.stats.uses = (s.stats.uses || 0) + 1; }
  return { who, id, says: p.says, line: p.line, fresh, more: on.filter(([, q]) => !q.seen).length };
}
