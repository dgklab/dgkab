// Across the water: Tobben burns charcoal on the far bank, where only a bridge
// leads. Before it there is smoke, a wave and a voice. After it he walks over,
// sees to the trees you have marked, and does what you have asked him to do by
// day (systems/hands.js). In the evening he hangs a pot over your fire
// (docs/DESIGN.md, “Somebody across the water” and “Two good hands”).
//
// state.across = { at, stand, by, met, over, day, n, logs, load, … }. Pure: no DOM.
import { helpLine, nailed, nailing } from './helping.js';
import { TILE } from '../core/worldgen.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { SPECIES_BY_ID, STAGE_ANCIENT, STAGE_MATURE } from '../data/species.js';
import { WHO, A_DAY, LEAVE, HAIL, SAYS } from '../data/across.js';
import { AGAIN, ASK, COOKS, EVERY, HAD, JOB_BY_ID, POT, TASK } from '../data/hands.js';
import { dayLine, didList, finish, idle, mayFellOld, mayTake, newDay, nextTask, oldOnes, readHands, setJob } from './hands.js';
import { canPlace, lands, leadsAcross, tilesOf } from './construction.js';
import { marked } from './marking.js';
import { gainOf } from './waiting.js';
import { addItem } from './progress.js';
import { SUPPER } from '../data/supper.js';
import { tableOf } from './supper.js';
import { fireAt, stillBurns } from './oldyard.js';
import { workplace, wordAt } from './yards.js';

// Where Ember's fire burns, from the middle of the cabin (world/buildingModels.js).
export const HEARTH = [0.75, 1.62];
const away = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz), RING = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const RACKS = ['log_rack', 'sawmill', 'woodpile', 'workbench', 'cabin'];

// Where the camp is: a few steps in from the firm ground where the bridge
// nearest to your start would land. Chosen once, and then kept.
export function pitch(game) {
  const t = game.terrain, W = t.W, { of, sizes } = lands(game), home = of[t.start.z * W + t.start.x], ends = [];
  const far = ([x, z]) => { const l = of[z * W + x]; return l >= 0 && l !== home && sizes[l] >= 40; }, near = ([x, z]) => of[z * W + x] === home;
  const take = (tiles, had) => { const a = tiles[0], b = tiles.at(-1), end = near(a) && far(b) ? b : near(b) && far(a) ? a : null; if (end) ends.push({ end, own: tiles, d: had ? -1 : away(end[0], end[1], t.start.x, t.start.z) }); };
  for (const b of game.state.buildings) if (b.type === 'bridge') take(tilesOf(BUILDING_BY_ID.bridge, b.x, b.z, b.rot), true);
  if (!ends.length) for (let z = 1; z < t.H - 1; z++) for (let x = 1; x < W - 1; x++) for (const rot of [0, 1]) { const tiles = tilesOf(BUILDING_BY_ID.bridge, x, z, rot); if (tiles.some(([a, b]) => a < 1 || b < 1 || a >= W - 1 || b >= t.H - 1) || !tiles.some(([a, b]) => t.tiles[b * W + a] === TILE.WATER)) continue; if ((near(tiles[0]) && far(tiles.at(-1))) || (near(tiles.at(-1)) && far(tiles[0]))) if (canPlace(game, 'bridge', x, z, rot).ok) take(tiles); }
  ends.sort((p, q) => p.d - q.d);
  // Trees in front of a camp hide it, most of all on the side one looks from.
  const crowns = game.state.trees.filter((q) => !q.stump && q.stage >= 2), hidden = (x, z) => crowns.reduce((n, q) => { const a = q.x - x, b = q.z - z, along = (a + b) / 2, side = Math.abs(a - b) / 2; return n + (along > 0 && along < 5 && side < 1.6 ? 1.2 : Math.hypot(a, b) < 2.3 ? 0.4 : 0); }, 0);
  for (const { end, own } of ends.slice(0, 24)) {
    const on = new Set(own.map(([x, z]) => z * W + x)), free = (x, z) => far([x, z]) && t.tiles[z * W + x] !== TILE.WATER && !game.isOccupied(x, z) && !on.has(z * W + x), spots = [];
    for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) {
      const x = end[0] + dx, z = end[1] + dz, d = Math.hypot(dx, dz); if (d < 2.2 || d > 7 || x < 2 || z < 2 || x >= W - 2 || z >= t.H - 2 || !free(x, z)) continue;
      const open = RING.filter(([a, b]) => free(x + a, z + b)).length; if (open >= 5) spots.push([x, z, Math.abs(d - 3.4) - open * 0.5 + hidden(x, z)]);
    }
    for (const [x, z] of spots.sort((a, b) => a[2] - b[2]).slice(0, 10)) {
      const stand = RING.map(([a, b]) => [x + a, z + b]).filter(([a, b]) => free(a, b) && game.walkable(a, b)).sort((a, b) => away(...a, ...end) - away(...b, ...end)).find((a) => game.path(end[0], end[1], [a])); if (!stand) continue;
      // The shelter behind the kiln, seen from the water, and the post at the bank.
      const by = RING.concat([[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [2, -1], [-2, -1]]).map(([a, b]) => [x + a, z + b]).filter(([a, b]) => free(a, b) && (a !== stand[0] || b !== stand[1])).sort((a, b) => away(...b, ...end) - away(...a, ...end))[0];
      const post = RING.map(([a, b]) => [end[0] + a, end[1] + b]).find(([a, b]) => free(a, b) && (a !== x || b !== z) && (a !== stand[0] || b !== stand[1]));
      return readAcross({ at: [x, z], stand, end, by, post });
    }
  }
  return null;
}

const pair = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n < 512), num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
export function readAcross(o) {
  if (!o || typeof o !== 'object' || !['at', 'stand', 'end'].every((k) => pair(o[k]))) return null;
  const load = Array.isArray(o.load) && SPECIES_BY_ID[o.load[0]] && num(o.load[1]) ? { load: [o.load[0], Math.min(20, num(o.load[1])), ...(o.load[2] ? [1] : [])] } : {};
  return { at: o.at, stand: o.stand, end: o.end, ...(pair(o.by) ? { by: o.by } : {}), ...(pair(o.post) ? { post: o.post } : {}), met: num(o.met), over: num(o.over), day: num(o.day), n: num(o.n), logs: num(o.logs), ...load, ...readHands(o), bowl: num(o.bowl), ...(num(o.away) ? { away: num(o.away) } : {}) };
}
export const isOver = (s) => !!s.across?.over;
const lives = (s) => !!s.folk?.who?.[WHO];

// What stands there, for the layout of everything that is not yours (systems/folk.js).
export function campTouches(s) {
  const a = s.across; if (!a?.at) return []; const pot = a.pot && !a.pot.b ? [{ key: 'across:pot', id: WHO, model: 't_pot', kind: 'flat', fixed: a.pot.at, says: 'Tobben’s pot', across: true, today: false, opts: { a: 0, dx: a.pot.dx ?? 0, dz: a.pot.dz ?? 0, soup: a.pot.soup, fire: !!a.pot.fire } }] : []; const to = Math.atan2(a.end[0] - a.at[0], a.end[1] - a.at[1]), put = (key, model, kind, fixed, says) => ({ key: `across:${key}`, id: WHO, model, kind, fixed, says, across: true, opts: { a: to } });
  if (lives(s)) return [put('ring', 't_oldcamp', 'flat', a.at, 'a ring of stones, where Tobben’s kiln was'), ...pot];
  return [put('kiln', 't_camp', 'solid', a.at, 'Tobben’s kiln, that has to be watched at night'), ...(a.by ? [put('shelter', 't_leanto', 'solid', a.by, 'where Tobben says that he sleeps')] : []), ...pot, ...(a.post && !a.over ? [put('post', 't_post', 'flat', a.post, 'a post with a red rag: the ground is firm here')] : [])];
}

export class Across {
  constructor(game) { this.game = game; this.v = null; this.on = !game.guest && (game.state.place ?? 'vale') === 'vale' && !!game.state.across; this.look = 0; this.wait = 6; this.busy = null; }
  get a() { return this.game.state.across; }
  // Somewhere else for now: at your fire, at your board, or in a house of his own.
  elsewhere() { const g = this.game; return lives(g.state) || [g.visitors?.now, g.visitors?.second, ...(g.folk?.list ?? [])].some((v) => v?.patron === WHO); }
  people() { return this.v ? [this.v] : []; }

  // On an errand he sets out from where he is, over the bridge.
  setOut(spots) {
    const v = this.v; if (!isOver(this.game.state) || !v) return null;
    for (const spot of spots) { const path = this.game.path(v.x, v.z, [spot]); if (path) return { x: v.x, z: v.z, from: this.a.stand, heading: v.heading, path: path.map(([x, z]) => [x + 0.5, z + 0.5]), t: 0, fade: 1, turn: 0, wave: 0, talk: 0, greeted: false, moving: true, stuck: 0 }; }
    return null;
  }

  arriveAtCamp() { const [x, z] = this.a.stand; this.v = { patron: WHO, across: true, home: true, note: null, x: x + 0.5, z: z + 0.5, from: [x, z], heading: Math.atan2(this.a.end[0] - x, this.a.end[1] - z), state: 'home', path: [], t: 3, fade: 0, turn: 0, wave: 0, talk: 0, greeted: false, moving: false, stuck: 0, work: null, carry: null }; if (this.a.load || this.a.basket) this.deliver(); }

  update(dt) {
    if (!this.on) { const s = this.game.state; if (!this.game.guest && isOver(s) && (s.place ?? 'vale') !== 'vale') s.across.away = (s.across.away || 0) + dt; return; }
    const g = this.game, s = g.state, a = this.a, p = s.player;
    if (lives(s) && !a.over) { a.met ||= s.time.day + 1; a.over = s.time.day + 1; } // one who already lives here needs no bridge to be known
    if (a.day !== s.time.day) { a.day = s.time.day; a.n = 0; newDay(a); }
    if (a.over && a.clock > 0) a.clock = Math.max(0, a.clock - dt); // only while you play
    this.keepPot();
    if (this.elsewhere()) { if (a.load || a.basket) this.deliver(); this.v = null; this.busy = null; return; }
    if (!this.v) this.arriveAtCamp();
    const v = this.v, near = away(p.x, p.z, v.x, v.z); v.moving = false; v.wave = Math.max(0, v.wave - dt); v.fade = Math.min(1, v.fade + dt / 1.2);
    if (!a.over) {
      // Waving, when somebody is in sight and has had time to look round.
      if (near < HAIL && !p.lv && (s.goalsDone.g_workbench || s.playTime > 240)) { if (!a.met && !this.hailed) { this.hailed = true; g.emit('hail', { v }); } if (!v.wave && (this.look -= dt) <= 0) { v.wave = 2; this.look = a.met ? 14 : 6; } if (v.wave) v.heading = Math.atan2(p.x - v.x, p.z - v.z); }
      if ((this.wait -= dt) <= 0) { this.wait = 1.5; this.cross(); }
    }
    if (!a.over && v.path.length) v.talk = 0; // nothing stops somebody who has waited this long for a bridge
    if (v.talk > 0) { v.pause = 0; v.watch = null; v.talk = near > (a.over ? 6 : 22) ? 0 : v.talk - dt; v.heading = Math.atan2(p.x - v.x, p.z - v.z); v.work = null; return; }
    if (a.over && !v.greeted && near < 2.6 && !this.busy) { v.greeted = true; v.pause = 1.4; v.wave = 1.6; } if (near > 14) v.greeted = false;
    if (v.pause > 0) { v.pause -= dt; const at = v.watch ?? p; v.heading = Math.atan2(at.x - v.x, at.z - v.z); if (v.pause <= 0) v.watch = null; v.work = null; return; }
    if (v.path.length) { if (g.visitors?.walk(v, dt)) this.arrive(); else if (!v.path.length) { v.goal = null; v.t = 1; this.busy = null; } return; }
    if (v.table) { if (tableOf(s)) { if (v.state === 'sit') return; } else { v.table = false; v.state = 'home'; v.t = 0; } }
    if (v.state === 'sit' && !a.pot) { const t = s.time.t; if (t > 0.22 && t < 0.86) { v.state = 'home'; v.t = 0; } else return; }
    if (v.state === 'work') v.work = v.pose;
    if ((v.t -= dt) > 0) return;
    this.next();
  }

  // `must`: he is waited for at the table, and squeezes between the trunks if there is no other way.
  go(goals, then, must = false) {
    const v = this.v; let path = goals.length ? this.game.path(v.x, v.z, goals) : null; const thin = !path && must && goals.length > 0; if (thin) path = this.game.between(v.x, v.z, goals); if (!path) return false;
    v.thin = thin; v.path = path.slice(1).map(([x, z]) => [x + 0.5, z + 0.5]); v.goal = then; v.state = 'home'; v.work = null; v.table = false; v.stuck = 0; v.hurry = 0; if (!v.path.length) this.arrive(); return true;
  }
  // The moment there is a way, he is on it.
  cross() {
    const g = this.game, v = this.v, p = g.state.player; if (v.goal?.kind === 'you' && v.path.length && away(p.x, p.z, ...v.path.at(-1)) < 3) return;
    if (v.pause > 0) return;
    // Side by side already, with a trunk between: then one has met.
    if (!p.lv && away(p.x, p.z, v.x, v.z) < 3.3 && g.terrain.region[Math.floor(p.z) * g.terrain.W + Math.floor(p.x)] === 1) { v.goal = { kind: 'you' }; v.path = []; this.arrive(); return; }
    const to = p.lv ? [] : g.roundabout(Math.floor(p.x), Math.floor(p.z)); // to you, or at least to your side
    this.stray = this.shut = false; // … or is there a bridge that does not reach across?
    if (this.go(to, { kind: 'you' })) { if (!this.setting) { this.setting = true; g.emit('crossing', { v }); } return; }
    const t = g.terrain, start = [t.start.x, t.start.z]; if (!g.state.buildings.some((b) => b.type === 'bridge')) return;
    if (this.go(g.walkable(...start) ? [start] : g.roundabout(...start), { kind: 'you' })) this.setting = true;
    else { this.stray = !g.state.buildings.some((b) => b.type === 'bridge' && leadsAcross(g, b.x, b.z, b.rot)); this.shut = !this.stray; } // it does, but trees are in the way
    // Nobody waits for ever behind a birch: after a while he squeezes between the trunks, as you can.
    this.waited = this.shut ? (this.waited ?? 0) + 1 : 0; if (this.waited < 14) return;
    const thin = (to.length && g.squeeze(v.x, v.z, to)) || g.squeeze(v.x, v.z, [start]); if (!thin) return;
    v.path = thin.slice(1).map(([x, z]) => [x + 0.5, z + 0.5]); v.goal = { kind: 'you' }; v.thin = true; v.state = 'home'; v.work = null; this.waited = 0; this.shut = false; this.setting = true; g.emit('crossing', { v }); if (!v.path.length) this.arrive();
  }
  // A tree to see to: a marked one first, and an ancient one if that is his job.
  // It has company of its own kind, and is one that
  // nobody is at, and that one can walk to from `from`.
  treeFor(from) {
    const g = this.game, s = g.state, a = this.a; this.lone = false; if (!a?.over || a.n >= A_DAY || a.load) return null;
    const stand = {}; for (const t of s.trees) if (!t.stump && t.stage >= STAGE_MATURE) stand[t.sp] = (stand[t.sp] || 0) + 1;
    const old = mayFellOld(a), all = marked(g).filter((t) => !t.kept && !g.chop.has(t.id) && (t.stage < STAGE_ANCIENT || old)), list = all.filter((t) => stand[t.sp] > LEAVE); this.lone = all.length > 0 && !list.length;
    const near = (l) => l.sort((p, q) => away(p.x, p.z, from.x, from.z) - away(q.x, q.z, from.x, from.z)).slice(0, 6);
    for (const t of [...near(list), ...(a.job === 'fell' && old ? near(oldOnes(g)) : [])]) { const spots = g.roundabout(t.x, t.z).filter((q) => g.walkable(...q)); if (spots.length && g.path(from.x, from.z, spots)) return { tree: t, spots }; }
    return null;
  }
  cut(tree, v) {
    const g = this.game, s = g.state, a = this.a; if (tree.stump || !(tree.mark || (a.job === 'fell' && mayTake(g, tree))) || tree.kept || !s.trees.includes(tree) || g.chop.has(tree.id)) return 0;
    const { logs: n, figured } = gainOf(s, tree); delete tree.mark; tree.stump = 200; if (tree.stage === STAGE_ANCIENT) { a.old = (a.old || 0) + 1; a.clock = EVERY; } a.n++; a.logs += n; a.load = [tree.sp, n, ...(figured ? [1] : [])]; g.emit('thinned', { tree, by: v, n: 9, logs: 0 }); return n;
  }
  deliver() { const g = this.game, a = this.a; if (a.basket) { const b = a.basket; delete a.basket; for (const [id, n] of Object.entries(b)) addItem(g, id, n, 'thinned'); g.emit('basket', { basket: b }); } if (!a.load) return; const [sp, n, rare] = a.load, first = a.logs <= n; delete a.load; if (this.v) this.v.carry = null; addItem(g, `${sp}_log`, n, 'thinned'); if (rare) addItem(g, `${sp}_figured`, 1, 'thinned'); g.emit('brought', { sp, n, first, rare: !!rare, left: marked(g).length }); }

  // While you are in another valley he goes on, by the same rules, and it is
  // done when you come home (Game.growFor). `a.away` is the time you have played
  // over there: a closed game is no working time. `ago`: how long ago it was.
  goOn(dt, ago) {
    const g = this.game, s = g.state, a = this.a; if (!this.on || !a.over) return;
    const now = s.time.day + s.time.t - ago / (g.settings.dayLength || 720), day = Math.max(0, Math.floor(now)), t = now - Math.floor(now), did = (this.did ??= { trees: 0, logs: 0, got: {}, set: 0 });
    if (day > (a.day ?? 0)) { a.day = day; a.n = 0; newDay(a); }
    a.clock = Math.max(0, (a.clock || 0) - dt); if ((this.rest = (this.rest ?? 0) - dt) > 0) return; this.rest = TASK;
    if (a.load || a.basket) this.deliver();
    if (t > COOKS[0] || t < 0.22) return;
    const v = g.folk?.list?.find((q) => q.patron === WHO) ?? { x: a.stand[0] + 0.5, z: a.stand[1] + 0.5 }, q = this.treeFor(v);
    if (q) { const n = this.cut(q.tree, null); if (n) { did.trees++; did.logs += n; this.deliver(); } return; }
    const job = nextTask(g, v), set = a.set || 0; if (!job) return;
    if (finish(g, job)) { for (const [k, n] of Object.entries(a.basket)) did.got[k] = (did.got[k] || 0) + n; this.deliver(); } did.set += (a.set || 0) - set;
  }
  // What he has to tell when you are home again, once.
  awayLine() { const q = this.did; this.did = null; if (!q) return null; const l = didList({ n: q.trees, old: 0, got: q.got, set: q.set }); return l.length ? `Tobben went on: ${l.join(', ')}.${q.logs ? ` ${q.logs} logs lie on your stack.` : ''}` : null; }

  next() {
    const g = this.game, s = g.state, a = this.a, v = this.v, t = s.time.t, night = t > 0.86 || t < 0.22, [cx, cz] = a.at; v.work = null; v.t = 4; this.busy = null; nailed(v);
    if (v.cuts) { const tree = v.cuts; v.cuts = null; if (this.cut(tree, v)) v.carry = '#7c5238'; }
    if (v.task) { const did = v.task; v.task = null; finish(g, did); }
    const table = a.over ? tableOf(s) : null; if (table && !a.load && !a.basket && this.go((g.visitors?.seats(table, v) ?? RING.map(([x, z]) => [table.x + x, table.z + z]).filter((q) => g.walkable(...q))).slice(0, 5), { kind: 'supper', at: [table.x + 0.5, table.z + 0.5] }, true)) return;
    if (a.pot) { v.state = v.state === 'work' ? 'sit' : 'work'; v.pose = 'stir'; v.t = v.state === 'sit' ? 26 : 9; v.heading = Math.atan2(a.pot.mid[0] - v.x, a.pot.mid[1] - v.z); return; }
    if (a.load || a.basket) {
      const racks = RACKS.flatMap((type, i) => s.buildings.filter((b) => b.type === type).map((b) => [b, away(b.x, b.z, v.x, v.z) + i * 3])).sort((p, q) => p[1] - q[1]).slice(0, 4);
      for (const [b] of racks) { const own = tilesOf(BUILDING_BY_ID[b.type], b.x, b.z, b.rot), spots = own.flatMap(([x, z]) => RING.slice(0, 4).map(([dx, dz]) => [x + dx, z + dz])).filter((q) => g.walkable(...q)); if (this.go(spots, { kind: 'rack', at: [b.x + 0.5, b.z + 0.5] })) { if (a.load) v.carry = '#7c5238'; return; } }
      this.deliver(); return;
    }
    if (a.over && t >= COOKS[0] && t < COOKS[1] - 0.03 && this.cook()) return;
    if (a.over && !night && t < COOKS[0]) { const q = this.treeFor(v); if (q && this.go(q.spots, { kind: 'cut', at: [q.tree.x + 0.5, q.tree.z + 0.5], tree: q.tree })) { this.busy = q.tree; return; }
      const job = nextTask(g, v); if (job && this.go(job.spots, { kind: 'task', at: job.at, task: job })) return; }
    // Where you work, once it is a place of its own (systems/yards.js).
    const yard = a.over && !night && t < 0.8 && g.rnd() < 0.45 ? workplace(g) : null;
    if (yard && this.go(RING.map(([x, z]) => [yard.x + x, yard.z + z]).filter((q) => g.walkable(...q)), { kind: 'yard', at: [yard.x + 0.5, yard.z + 0.5] })) return;
    const camp = away(v.x, v.z, cx + 0.5, cz + 0.5) < 6;
    if (!camp || night) { if (!this.go([a.stand], { kind: night ? 'sit' : 'kiln', at: [cx + 0.5, cz + 0.5] })) this.arriveAtCamp(); return; } // no way home: he finds one of his own
    if (g.rnd() < 0.6) { this.go([a.stand], { kind: 'kiln', at: [cx + 0.5, cz + 0.5] }); return; }
    const round = []; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dz) > 1.2 && g.walkable(cx + dx, cz + dz)) round.push([cx + dx, cz + dz]); if (round.length) this.go([g.rnd.pick(round)], { kind: 'look' });
  }
  arrive() {
    const g = this.game, s = g.state, a = this.a, v = this.v, goal = v.goal ?? {}; v.goal = null; if (goal.at) v.heading = Math.atan2(goal.at[0] - v.x, goal.at[1] - v.z);
    v.thin = false; if (goal.help) return nailing(v);
    if (goal.kind === 'you') { this.a.met ||= s.time.day + 1; this.a.over = s.time.day + 1; v.wave = 1.6; v.talk = 14; v.greeted = true; if (g.folk) g.folk.stale = true; g.emit('crossed', { v, line: ASK }); return; }
    if (goal.kind === 'cut') { v.state = 'work'; v.pose = 'axe'; v.t = 7; v.cuts = goal.tree; this.busy = goal.tree; return; }
    if (goal.kind === 'task') { v.state = 'work'; v.pose = goal.task.pose; v.t = goal.task.secs; v.task = goal.task; return; }
    if (goal.kind === 'cook') { a.pot = goal.pot; v.state = 'work'; v.pose = 'stir'; v.t = 12; if (g.folk) g.folk.stale = true; g.emit('pot', { line: dayLine(s) }); return; }
    if (goal.kind === 'yard') { v.state = 'work'; v.pose = 'axe'; v.t = 16 + g.rnd() * 16; return; }
    if (goal.kind === 'rack') { this.deliver(); v.t = 3; return; }
    if (goal.kind === 'sit') { v.state = 'sit'; return; }
    if (goal.kind === 'supper') { v.state = 'sit'; v.table = true; return; }
    if (goal.kind === 'kiln') { v.state = 'work'; v.pose = 'stir'; v.t = 8 + g.rnd() * 10; return; }
    v.t = 4 + g.rnd() * 6;
  }

  // --- The evening: a pot over your fire, by Ember's cabin, or at his camp.
  cook() {
    const g = this.game, s = g.state, a = this.a, v = this.v, w = POT[a.job ?? 'fell']; if (g.folk?.party === 'on') return false;
    const own = fireAt(s), fires = s.buildings.filter((b) => b.type === 'campfire').sort((p, q) => away(p.x, p.z, v.x, v.z) - away(q.x, q.z, v.x, v.z)).slice(0, 2).map((b) => ({ at: [b.x, b.z], b: b.id })), poi = g.terrain.pois.old_cabin; if (own) fires.unshift({ at: [own.x, own.z] });
    if (!fires.length && poi && s.poi.old_cabin && !s.mend?.hearth) fires.push({ at: [poi.x + 1, poi.z + 2], dx: HEARTH[0] - 1, dz: HEARTH[1] - 2 });
    const [cx, cz] = a.stand, free = RING.map(([x, z]) => [cx + x, cz + z]).find((q) => g.walkable(...q) && !g.isOccupied(...q)); if (free) fires.push({ at: free, fire: true });
    for (const f of fires) {
      const mid = [f.at[0] + 0.5 + (f.dx ?? 0), f.at[1] + 0.5 + (f.dz ?? 0)], seats = g.visitors?.seats({ x: f.at[0], z: f.at[1] }, v) ?? RING.map(([x, z]) => [f.at[0] + x, f.at[1] + z]).filter((q) => g.walkable(...q));
      if (this.go(seats.slice(0, 5), { kind: 'cook', at: mid, pot: { ...f, mid, soup: w.soup } })) return true;
    }
    return false;
  }
  // Where he lives here he sits by the fire anyway: the pot hangs there then.
  keepPot() {
    const g = this.game, s = g.state, a = this.a, t = s.time.t, on = a.over && t >= COOKS[0] && t < COOKS[1] && !tableOf(s), own = lives(s) ? g.folk?.list.find((v) => v.patron === WHO && v.state === 'sit' && v.fire && stillBurns(s, v.fire)) : null;
    const gone = a.pot?.b && !s.buildings.some((b) => b.id === a.pot.b);
    if (a.pot && (!on || gone || (lives(s) && !own) || (!lives(s) && this.elsewhere()))) { delete a.pot; if (g.folk) g.folk.stale = true; if (this.v) { this.v.state = 'home'; this.v.t = 0; } }
    if (on && own && !a.pot) { a.pot = { at: [own.fire.x, own.fire.z], b: own.fire.id, mid: [own.fire.x + 0.5, own.fire.z + 0.5], soup: POT[a.job ?? 'fell'].soup }; g.emit('pot', { line: dayLine(s) }); }
  }
  // A bowl from it: once an evening, and nothing but nice.
  bowl() { const a = this.a, day = this.game.state.time.day + 1; if (!a.pot || a.bowl === day) return null; a.bowl = day; return POT[a.job ?? 'fell'].taste; }
  hasBowl() { return !!this.a?.pot && this.a.bowl !== this.game.state.time.day + 1; }
  choose(id) { if (!setJob(this.game, id)) return null; if (this.v && this.v.state === 'home' && !this.v.path.length) this.v.t = 0; this.game.emit('job', { id }); return JOB_BY_ID[id].yes; }
  again() { return AGAIN; }
  // What he says before anything else, wherever he lives; null: nothing just now.
  word() { const a = this.a; if (!a?.over) return null; if (tableOf(this.game.state) && this.v?.table) return SUPPER.calls; if (!a.job) return ASK; if (a.pot) return this.hasBowl() ? POT[a.job].line : HAD; return idle(this.game) ? JOB_BY_ID[a.job].none ?? null : null; }

  // What he says to you now.
  line(v) {
    const g = this.game, s = g.state, a = this.a, n = v.turn++, pick = (l) => l[(n + s.time.day) % l.length], t = s.time.t;
    const did = helpLine(s, v); if (did) return did;
    if (!a.over && v.path.length) return SAYS.coming[n % 2];
    if (!a.over) { if (!a.met) { a.met = s.time.day + 1; g.emit('hailed', {}); return SAYS.first; } return this.shut ? SAYS.blocked[0] : this.stray ? SAYS.wrong[0] : SAYS.calls[n % SAYS.calls.length]; }
    const word = a.load || this.busy ? null : this.word(); if (word) return word;
    const busy = v.state === 'work' && !v.task && wordAt(g, { ...v, turn: n }); if (busy) return busy;
    if (a.load) return pick(SAYS.carry); if (v.task) return pick(JOB_BY_ID[v.task.job].lines); if (this.busy) return pick(SAYS.busy);
    if (!s.buildings.some((b) => b.type === 'bridge')) return pick(SAYS.cut);
    if (t > 0.86 || t < 0.22) return pick(SAYS.night); if (a.n >= A_DAY) return pick(SAYS.done);
    if (!s.poi.workshop_ruin && !s.goalsDone.g_workshop_ruin && n % 2) return SAYS.ruin;
    return marked(g).length ? (this.treeFor(v), pick(this.lone ? SAYS.lone : SAYS.busy)) : pick(s.trees.some((q) => q.wait) ? SAYS.waits : JOB_BY_ID[a.job].lines);
  }
}
