// The first supper at Ember's cabin (data/supper.js). Only in worlds begun from
// 2.27 on: `state.supper` is null in every other, and nothing there changes.
//
// state.supper = {} at first, then { at: [x, z] } where the table stands, and
// { day } once the three of you have eaten (counted from 1). Pure: no DOM.
//
// It is ready the first evening there is a fire in the hearth and somebody
// lives here besides Tobben. Whoever is out in the woods has missed nothing:
// they set out the bowls again the next evening.
import { FROM, UNTIL, SUPPER, NOTE } from '../data/supper.js';
import { WHO } from '../data/across.js';

const RING = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const pair = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n > 0 && n < 512);
export const readSupper = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? { ...(pair(o.at) ? { at: o.at } : {}), ...(Number.isInteger(o.day) && o.day > 0 ? { day: o.day } : {}), ...(o.told ? { told: 1 } : {}) } : null);

export const eaten = (s) => !!s.supper?.day;
// Who the third one is: the first who moved in.
export const guestOf = (s) => Object.keys(s.folk?.who ?? {}).find((id) => id !== WHO) ?? null;
// It is still to come. Until then nobody else writes to ask for a place here.
export const awaited = (s) => !!s.supper && !s.supper.day && !!guestOf(s) && !!s.across?.over && s.buildings.some((b) => b.type === 'bridge');
export const waitsForEvening = (s) => awaited(s) && !!s.mend?.hearth;
const dusk = (s) => (s.place ?? 'vale') === 'vale' && s.time.t >= FROM && s.time.t < UNTIL;
export const supperNow = (s) => waitsForEvening(s) && dusk(s);
// Nobody gets up because one has finished: that evening goes on.
export const together = (s) => dusk(s) && (waitsForEvening(s) || s.supper?.day === s.time.day + 1);
// What to sit by, for those who come (systems/folk.js, systems/across.js).
export const tableOf = (s) => (together(s) && s.supper.at ? { x: s.supper.at[0], z: s.supper.at[1], supper: true } : null);

// Open ground in front of the cabin, with places all round.
function spot(g) {
  const c = g.terrain.pois.old_cabin, p = g.state.player, W = g.terrain.W; if (!c) return null; const out = [];
  const free = (x, z) => g.walkable(x, z) && !g.isOccupied(x, z) && !g.modules.touches(x, z);
  for (let dz = -6; dz <= 7; dz++) for (let dx = -6; dx <= 7; dx++) {
    const x = c.x + dx, z = c.z + dz, d = Math.hypot(dx, dz); if (d < 2.4 || d > 7 || !free(x, z) || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < 1.6) continue;
    const open = RING.filter(([a, b]) => free(x + a, z + b)).length; if (open < 5) continue;
    let hid = 0; for (let k = 1; k <= 3; k++) for (const [a, b] of [[k, k], [k, k - 1], [k - 1, k]]) { const t = g.index.trees.get((z + b) * W + x + a); if (t && !t.stump && t.stage >= 2) hid += 2; }
    out.push([d + (dz < 1 ? 3 : 0) + hid - open * 0.4, x, z]);
  }
  for (const [, x, z] of out.sort((a, b) => a[0] - b[0]).slice(0, 12)) if (g.path(Math.floor(p.x), Math.floor(p.z), [[x, z]]) || g.path(g.terrain.start.x, g.terrain.start.z, [[x, z]])) return [x, z];
  return null;
}
// Once the evening comes the table is there. Says so the first time.
export function setTable(g) {
  const s = g.state; if (g.guest || !supperNow(s) || g.folk?.party === 'on') return false;
  const at = s.supper.at; if (at && !g.buildingAt(...at) && !g.index.trees.has(at[1] * g.terrain.W + at[0])) { if (!s.supper.told) { s.supper.told = 1; g.emit('table', {}); } return false; }
  const to = spot(g); if (!to) return false; s.supper.at = to; if (g.folk) g.folk.stale = true; if (!s.supper.told) { s.supper.told = 1; g.emit('table', {}); } return true;
}
// Are both of them there?
export function seated(g) {
  const s = g.state, who = [WHO, guestOf(s)], at = s.supper?.at; if (!at) return [];
  return (g.visitors?.people() ?? [...(g.folk?.list ?? []), ...(g.across?.people() ?? [])]).filter((v) => who.includes(v.patron) && v.state === 'sit' && Math.hypot(v.x - at[0] - 0.5, v.z - at[1] - 0.5) < 3.2);
}
export const ready = (g) => supperNow(g.state) && seated(g).length === 2;
// What the card by the table says, a step at a time: { name, line, by, do }.
export function supperCard(g, step = 0) {
  const s = g.state, who = guestOf(s);
  if (step === 1) return { by: WHO, line: SUPPER.host, do: ['2', SUPPER.eat] };
  if (step === 2) return { by: who, line: SUPPER.guest[who] ?? SUPPER.anybody, do: ['3', SUPPER.cups] };
  if (step === 3) return { name: NOTE.title, line: NOTE.told, do: ['4', SUPPER.back] };
  if (eaten(s)) return { name: SUPPER.done, line: together(s) ? SUPPER.stays : SUPPER.after, do: null };
  return ready(g) ? { name: SUPPER.name, line: SUPPER.waits, do: ['1', SUPPER.sit] } : { name: SUPPER.name, line: supperNow(s) ? SUPPER.coming : SUPPER.after, do: null };
}
// The note has been read, by all three.
export function haveSupper(g) {
  const s = g.state; if (g.guest || !s.supper || s.supper.day) return false;
  s.supper.day = s.time.day + 1; if (s.folk) s.folk.wait = Math.max(s.folk.wait || 0, 240); // no post at the table
  if (g.folk) g.folk.stale = true; g.emit('supper', { with: guestOf(s) }); return true;
}
// What stands there. It stays when the evening is over.
export function supperTouches(g) {
  const s = g.state, at = s.supper?.at; if (!at || (s.place ?? 'vale') !== 'vale' || g.buildingAt(...at) || g.index.trees.has(at[1] * g.terrain.W + at[0])) return [];
  return [{ key: 'supper', id: 'home', model: 't_supper', kind: 'solid', says: 'the table', supper: true, fixed: at, opts: { on: together(s) ? 1 : 0 } }];
}
export const supperKey = (s) => (s.supper?.at ? `t${s.supper.at.join()}${together(s) ? 1 : 0}` : '');
