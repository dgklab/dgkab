// Yards that grow from being used (data/yards.js). Pure; no DOM.
//
// state.yards[kind] = { b, n, step, day, ways, on, name, first }
//   b     – the building that is its heart; everything is worked out from it
//   n     – what has been done there (work, or mornings)
//   step  – 0 nothing yet, 1 a spot, 2 a yard, 3 a place; it never goes back
//   ways  – the answers given, in the order of `asks`; on: the day of the last
//   out   – whether the next question lies there to be found
//   name  – what it is called, or null; line: how it came about, or null when
//           you named it. Both are kept as they were: a given name stays.
// Only in the vale, where people come. Nothing is ever moved for you, and
// nothing gets worse for standing by itself.
import { YARDS, YARD_IDS, REACH, AT_WORK } from '../data/yards.js';
import { PATRONS } from '../data/commissions.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { RECIPE_BY_ID } from '../data/recipes.js';
import { BUILDING_BY_ID, footprint } from '../data/buildings.js';
import { TILE } from '../core/worldgen.js';
import { mulberry32, hashString } from '../core/rng.js';
import { apart } from './neighbours.js';
import { room } from './rhythm.js';
import { EMBER, asBuilding } from './ember.js';

const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
export const LONGEST = 24;
export const cleanYardName = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, LONGEST).trim() : '') || null;
export function readYards(o) {
  const out = {};
  for (const k of YARD_IDS) {
    const r = o?.[k]; if (!r || typeof r !== 'object' || !Number.isFinite(r.b)) continue;
    const ways = [], asks = YARDS[k].asks; for (const w of Array.isArray(r.ways) ? r.ways : []) { if (!asks[ways.length]?.ways[w]) break; ways.push(w); }
    out[k] = { b: r.b, n: num(r.n), step: Math.min(3, num(r.step)), day: num(r.day), ways, on: num(r.on), out: !!r.out && ways.length < asks.length, name: cleanYardName(r.name), line: typeof r.line === 'string' ? r.line.slice(0, 120) : null };
  }
  return out;
}
const here = (s) => (s.place ?? 'vale') === 'vale';
export const midOf = (b) => { const [w, d] = footprint(BUILDING_BY_ID[b.type], b.rot || 0); return [b.x + w / 2, b.z + d / 2]; };
export const heartOf = (s, kind) => (here(s) && s.yards?.[kind] ? (s.yards[kind].b === EMBER ? asBuilding(s) : s.buildings.find((b) => b.id === s.yards[kind].b)) ?? null : null);
const beside = (s, kind, heart) => s.buildings.filter((b) => b !== heart && b.id !== heart.id && YARDS[kind].with.includes(b.type) && apart(heart, b) <= REACH);
export const membersOf = (s, kind) => { const h = heartOf(s, kind); return h ? beside(s, kind, h) : []; };
// The yard a building stands in, or would: { kind, heart }.
export function yardFor(s, b) {
  for (const kind of YARD_IDS) { const heart = heartOf(s, kind); if (!heart) continue; if (heart.id === b.id) return { kind, heart, own: true }; if (YARDS[kind].with.includes(b.type) && apart(heart, b) <= REACH) return { kind, heart }; }
  return null;
}

// Who has taken to coming there: the one who already carries your logs, or
// whoever moved in first.
export const whoWorks = (s) => (s.across?.over ? 'tobben' : Object.keys(s.folk?.who ?? {})[0] ?? null);
const company = (s) => Object.keys(s.folk?.who ?? {}).length > 0 || (s.stats.evenings || 0) > 0;
const nick = (id) => (PATRONS[id]?.name ?? '').replace('Old ', '');
const possessive = (n) => `${n}’${/s$/.test(n) ? '' : 's'}`;

// Names from what has happened here: { key: [name, how it came about] }. All
// of them are true, so two worlds seldom have the same.
export function namesOf(game, kind) {
  const s = game.state, r = s.yards?.[kind], heart = heartOf(s, kind), out = {}; if (!r || !heart) return out;
  r.ways.forEach((w, i) => { const a = YARDS[kind].asks[i].ways[w]; out[`way${i}`] = [a.name, `Because of ${a.says.startsWith('a ') || a.says.startsWith('two ') ? '' : 'the '}${a.says}.`]; });
  if (kind === 'timber') {
    const who = whoWorks(s); if (who === 'tobben' && s.across.logs > 0) out.landing = ['Tobben’s Landing', 'The first logs Tobben carried over were put down here.']; else if (who) out.who = [`${possessive(nick(who))} Corner`, `${nick(who)} liked it here before anybody else did.`];
    const most = Object.entries(s.stats.felled ?? {}).sort((a, b) => b[1] - a[1])[0]; if (most && SPECIES_BY_ID[most[0]] && most[1] >= 5) out.sp = [`${SPECIES_BY_ID[most[0]].short} Yard`, `Most of what has come through here is ${SPECIES_BY_ID[most[0]].short.toLowerCase()}.`];
  } else {
    if (heart.ember) out.ember = ['Ember’s Doorstep', 'It was somebody’s home before it was yours.'];
    if (s.cat?.name) out.cat = [`${possessive(s.cat.name)} Doorstep`, `${s.cat.name} was here first, and says so.`];
    const first = Object.keys(s.folk?.who ?? {})[0]; if (first) out.first = ['Two Lights', `Since the first evening there was a light at ${possessive(nick(first))} too.`];
    if (SPECIES_BY_ID[heart.mat]) out.mat = [`${SPECIES_BY_ID[heart.mat].short}stead`, `The cabin is ${SPECIES_BY_ID[heart.mat].short.toLowerCase()}, all of it.`];
  }
  const [x, z] = midOf(heart); let wet = false; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) wet ||= game.tileAt(Math.floor(x + a), Math.floor(z + b)) === TILE.WATER;
  if (wet) out.water = kind === 'timber' ? ['Waterside', 'One hears the water between two strokes of the axe.'] : ['Water’s Edge', 'One hears the water from the bed.'];
  return out;
}
export function nameOf(game, kind) {
  const r = game.state.yards?.[kind]; return r ? r.name ?? YARDS[kind].name : null;
}
export const whyOf = (game, kind) => game.state.yards?.[kind]?.line ?? null;
// `key`: one of namesOf; or your own words.
export function callYard(game, kind, { key = null, name = null }) {
  const r = game.state.yards?.[kind]; if (!r) return false;
  if (key && Object.hasOwn(namesOf(game, kind), key)) [r.name, r.line] = namesOf(game, kind)[key]; else { const n = cleanYardName(name); if (!n) return false; r.name = n; r.line = null; }
  game.emit('yardNamed', { kind }); return true;
}

// The question that lies there now, or null.
export function askOf(s, kind) { const r = s.yards?.[kind]; return r?.out && heartOf(s, kind) ? YARDS[kind].asks[r.ways.length] ?? null : null; }
export const asking = (s) => YARD_IDS.find((k) => askOf(s, k)) ?? null;
export function answerYard(game, kind, i) {
  const s = game.state, r = s.yards?.[kind], q = askOf(s, kind), w = q?.ways[i]; if (!w) return null;
  r.ways.push(i); r.on = s.time.day; r.out = false; r.n = Math.max(r.n, YARDS[kind].trodden[1]);
  game.emit('yardAnswered', { kind, way: w }); game.yards?.look(); return w;
}

export class Yards {
  constructor(game) {
    this.game = game; this.on = !game.guest && here(game.state); if (!this.on) return;
    const s = game.state; s.yards ??= {}; this.wait = 4;
    game.on('crafted', ({ recipe, times }) => { if (YARDS.timber.seed.includes(RECIPE_BY_ID[recipe.id]?.station ?? 'workbench')) this.use('timber', Math.min(3, times)); });
    game.on('newDay', () => this.use('home', 1));
    for (const e of ['built', 'moved', 'demolished', 'rebuilt']) game.on(e, () => this.look());
    this.look(true);
  }
  use(kind, n) { const r = this.game.state.yards[kind]; if (r && heartOf(this.game.state, kind)) { r.n = Math.min(999, r.n + n); this.look(); } }
  // Where it is, and how far it has come.
  look(quiet = false) {
    if (!this.on) return; const g = this.game, s = g.state;
    for (const kind of YARD_IDS) {
      const Y = YARDS[kind], seeds = s.buildings.filter((b) => Y.seed.includes(b.type)), old = kind === 'home' && asBuilding(s); if (old) seeds.push(old); let r = s.yards[kind], heart = heartOf(s, kind);
      // The heart stays where it is, unless it stands alone and another does not.
      if (seeds.length && (!heart || !beside(s, kind, heart).length)) {
        const best = seeds.map((b, i) => [beside(s, kind, b).length * 10 - Y.seed.indexOf(b.type) - i * 0.01, b]).sort((a, b) => b[0] - a[0])[0][1];
        if (!heart || (beside(s, kind, best).length && best !== heart)) {
          // A world from before there were yards has worked there all along.
          if (!r) r = s.yards[kind] = { b: best.id, n: kind === 'timber' ? Math.min(40, s.stats.craftedTotal || 0) : Math.max(0, s.time.day - (best.day ?? s.time.day)), step: 0, day: s.time.day, ways: [], on: 0, out: false, name: null, line: null };
          r.b = best.id; heart = best;
        }
      }
      if (!r || !heart) continue;
      const joined = r.ways.length > 0 || beside(s, kind, heart).length > 0, done = r.ways.length === Y.asks.length;
      const step = r.n < Y.trodden[0] ? 0 : r.n < Y.trodden[1] || !joined ? 1 : !done || (kind === 'home' ? !company(s) : !whoWorks(s)) ? 2 : 3;
      if (step <= r.step) continue;
      const was = r.step; r.step = step;
      if (step === 3) { r.day = s.time.day; const all = Object.values(namesOf(g, kind)); if (!r.name && all.length) [r.name, r.line] = all[Math.floor(mulberry32(hashString(`${s.seed}:yard:${kind}`))() * all.length)]; }
      if (!quiet) g.emit('yardGrew', { kind, step, was, heart });
    }
    if (g.folk) g.folk.stale = true;
  }
  // Something to find, when it has been quiet for a while.
  update(dt) {
    if (!this.on || (this.wait -= dt) > 0) return; this.wait = 3;
    const g = this.game, s = g.state, t = s.time.t; if (t < 0.24 || t > 0.84 || asking(s) || !room(g)) return;
    for (const kind of YARD_IDS) {
      const r = s.yards[kind], Y = YARDS[kind], q = r && Y.asks[r.ways.length]; if (!q || !heartOf(s, kind) || r.step < 1) continue;
      if (r.ways.length && (r.on >= s.time.day || r.n < 12 || !whoWorks(s))) continue; // the next one is for another day, and needs somebody to have come by
      if (kind === 'home' && r.n < 2) continue;
      r.out = true; if (g.folk) g.folk.stale = true; g.emit('yardAsks', { kind, ask: q }); return;
    }
  }
}

// What stands there, in the form of touchesOf (data/settlers.js).
export function yardTouches(s) {
  const out = [];
  for (const kind of YARD_IDS) {
    const r = s.yards?.[kind], heart = heartOf(s, kind); if (!heart || !r.step) continue;
    const at = midOf(heart), add = (key, model, k, says, from, extra) => out.push({ key: `yard:${kind}:${key}`, id: `yard:${kind}`, yard: kind, model, kind: k, says, where: 'yard', mid: at, from, reach: 6, slim: true, ...extra });
    // `main`: what one is to find finds room even where it is crowded.
    r.ways.forEach((w, i) => { const q = YARDS[kind].asks[i], a = q.ways[w]; add(q.id, a.model, 'solid', a.says, q.from, { line: a.reply, main: true }); });
    const q = askOf(s, kind); if (q) add(q.id, q.model, 'solid', q.says, q.from, { ask: true, line: q.line, main: true });
    if (r.step >= 3) { add('sign', 'y_sign', 'solid', 'a sign', 2, { sign: true, main: true, reach: 7, opts: { of: kind } }); add('light', 'y_light', 'solid', 'a light that is lit at dusk', 2.4, { main: true }); }
    if (kind === 'timber') { add('chips', 'y_chips', 'flat', 'chips and sawdust', 1.4); if (r.step >= 2) { add('chips2', 'y_chips', 'flat', 'chips and sawdust', 1.8); if (r.ways[0] !== 1) add('block', 'y_block', 'solid', 'a chopping block', 2.2); } }
    if (r.step >= 2) for (const i of [0, 1]) add(`fence${i}`, 'y_fence', 'solid', 'a low fence', 3.6, { opts: { i } });
  }
  return out;
}

// How worn the ground is: Map corner -> [0–1, kind].
export function yardGround(game) {
  const s = game.state, W1 = game.terrain.W + 1, H = game.terrain.H, out = new Map();
  const wear = (x, z, v, kind) => { if (v <= 0.05 || x < 1 || z < 1 || x >= W1 - 1 || z >= H) return; const k = z * W1 + x; if (v <= (out.get(k)?.[0] ?? 0)) return; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if ([TILE.WATER, TILE.SAND].includes(game.tileAt(x + a, z + b))) return; out.set(k, [v, kind]); };
  for (const kind of YARD_IDS) {
    const r = s.yards?.[kind], heart = heartOf(s, kind); if (!heart || !r.step) continue;
    const [cx, cz] = midOf(heart), R = [0, 2.3, 3, 3.5][r.step], full = [0, 0.55, 0.78, 0.88][r.step];
    const patch = (px, pz, rad, much) => { for (let z = Math.ceil(pz - rad - 1); z <= pz + rad + 1; z++) for (let x = Math.ceil(px - rad - 1); x <= px + rad + 1; x++) { const edge = rad + ((x * 37 + z * 61) % 7 - 3) * 0.16, d = Math.hypot(x - px, z - pz); wear(x, z, Math.min(1, (edge - d) / (rad * 0.55)) * much, kind); } };
    patch(cx, cz, R, full);
    if (r.step >= 2) for (const b of beside(s, kind, heart)) {
      const [bx, bz] = midOf(b), d = Math.hypot(bx - cx, bz - cz), n = Math.ceil(d); patch(bx, bz, 1.7, full * 0.8);
      for (let i = 1; i < n; i++) { const x = cx + (bx - cx) * i / n, z = cz + (bz - cz) * i / n; wear(Math.round(x), Math.round(z), full * 0.75, kind); }
    }
  }
  return out;
}
// Where somebody who works there goes: [x, z] to look at, or null.
export function workplace(game) { const s = game.state; if ((s.yards?.timber?.step ?? 0) < 3) return null; const h = heartOf(s, 'timber'), t = game.folk?.touches.find((q) => q.key === 'yard:timber:block' || q.key === 'yard:timber:logs'); return t ? { x: t.x, z: t.z } : h && { x: h.x, z: h.z }; }
export const wordAt = (game, v) => { const w = workplace(game); return w && Math.hypot(v.x - w.x, v.z - w.z) < 5 ? AT_WORK[v.turn % AT_WORK.length] : null; };
