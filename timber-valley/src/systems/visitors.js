// Visitors: the patrons come in person. When a note is due, its patron steps
// ashore, walks to the notice board, pins the note, looks around for a moment
// and walks back to the boat. Pure simulation (no DOM, no WebGL);
// world/visitorView.js draws whoever is here.
//
// Nothing depends on the visit: if there is no way to the board, or the walk
// is cut off, the note is pinned anyway. Visits are never saved: a game closed
// half-way simply lets the patron set out again.
import { livesHere } from './folk.js';
import { WHO, SAYS } from '../data/across.js';
import { hearVersion } from '../data/legend.js';
import { isDue, hedvigSays, CUP } from '../data/hedvig.js';
import { cameOver, mayCome } from './callers.js';
import { addItem } from './progress.js';
import { fireAt, stillBurns } from './oldyard.js';
import { DIRS, FLOOR_T } from './modules.js';
import { TILE } from '../core/worldgen.js';
import { ITEM_BY_ID } from '../data/items.js';
import { PEOPLE, TIERS, duetOf } from '../data/people.js';
import { SITE_BY_ID } from '../data/restoration.js';
import { HOST_LINES } from '../data/people.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { PATRONS } from '../data/commissions.js';
import { boardOf, pinNote } from './commissions.js';
import { paired } from './neighbours.js';

export const PACE = 1.75;          // tiles a second: an unhurried walk
const PIN_TIME = 2.6, LOOK_TIME = 6, GREET_TIME = 2.4;
const SHY = 10;                    // nobody steps ashore closer to you than this
const FADE = 0.7;                  // seconds to come and go
const TALK_FOR = 14;               // seconds a visitor waits while you talk

const FAMILY = [0.28, 0.6], STAYS = 0.74; // when Aunt Hedvig comes, and until when she stays
const CALLS = [0.24, 0.66];          // when somebody comes to ask
const DUSK = [0.7, 0.8], HOME_BY = 0.93; // when friends come for the evening, and when they row home
export const EVENINGS = 0.6;       // how often somebody does
export const WITH_A_SEAT = 0.85;   // … when there is a seat by the fire
export const TWO = 0.45;           // and how often two of them do

// How well you know a patron: 0–3.
export function tierOf(s, patron) {
  const n = boardOf(s).by?.[patron] || 0;
  let t = 0;
  while (t < 3 && n >= TIERS[t + 1]) t++;
  return t;
}

// What a patron says now. They think first of the last thing you made for
// them; `turn` steps through the rest, so a second hello is a new line.
export function lineFor(s, patron, turn = 0) {
  const who = PEOPLE[patron], b = boardOf(s), n = b.by?.[patron] || 0, last = b.last?.[patron];
  const lines = [...(patron === WHO && s.across?.over && !tierOf(s, patron) ? SAYS.knows : who.lines[tierOf(s, patron)])];
  const item = last && ITEM_BY_ID[last.item];
  if (item) lines.unshift(who.thanks[n % who.thanks.length].replace('{item}', item.name.toLowerCase()));
  // Raskin has replanted a ridge, and Ylva and Linnea see everything
  // where they live: they notice when somebody brings a place back.
  const healed = ['raskin', 'ylva', 'linnea'].includes(patron) && s.sites?.filter((c) => c.done).sort((a, b) => b.day - a.day)[0];
  if (healed) { lines.unshift(`I came past ${SITE_BY_ID[healed.id].name.replace(/^The/, 'the')}. You would never know it had been bare.`); return lines[turn % lines.length]; }
  return lines[(turn + (item ? 0 : n)) % lines.length];
}

// Friends may be asked over: one or two at a time, who then surely come the
// next evening there is somewhere to sit. Until then they simply have it in
// mind; asking again takes it back, and nobody minds.
export const ASK_MAX = 2;
export const mayAsk = (s, patron) => !!PATRONS[patron] && !PATRONS[patron].place && tierOf(s, patron) >= 2;
export function askOver(game, patron) {
  const s = game.state, had = s.asked.includes(patron);
  if (livesHere(s, patron)) return null; // they are at home, just over there
  if (game.guest || !mayAsk(s, patron) || (!had && s.asked.length >= ASK_MAX)) return null;
  s.asked = had ? s.asked.filter((k) => k !== patron) : [...s.asked, patron];
  if (!had && game.visitors) game.visitors.asked = null; // it may still be this evening
  return !had;
}

export class Visitors {
  constructor(game) {
    this.game = game;
    this.now = null; this.second = null; // a second guest only comes for the evening
    const t = game.terrain;
    // Shore tiles on the home side of the stream, where a boat can land.
    this.shore = [];
    for (let z = 1; z < t.H - 1; z++) for (let x = 1; x < t.W - 1; x++) {
      if (t.tiles[z * t.W + x] !== TILE.SAND || t.region[z * t.W + x] !== 0) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => t.region[(z + dz) * t.W + x + dx] === 2)) this.shore.push([x, z]);
    }
    this.settle();
  }

  // Whoever lives here is out and about around the house, with no errand.
  settle() {
    if (this.game.guest) return this.host();
    const g = this.game, id = Object.keys(PATRONS).find((k) => PATRONS[k].place === g.state.place), at = g.terrain.pois[PATRONS[id]?.home];
    if (!id || !at) return;
    this.yard = [];
    for (let dz = -3; dz <= 4; dz++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dz) >= 1.6 && g.walkable(at.x + dx, at.z + dz)) this.yard.push([at.x + dx, at.z + dz]);
    if (!this.yard.length) return;
    const from = this.yard.find(([x, z]) => x === at.x && z === at.z + 2) ?? this.yard[0];
    this.now = { patron: id, home: true, note: null, x: from[0] + 0.5, z: from[1] + 0.5, from, heading: 0, state: 'home', path: [], t: 0, fade: 1, turn: 0, wave: 0, talk: 0, greeted: false, moving: false, stuck: 0 };
  }

  // In somebody else's valley: the forester whose home it is.
  host() {
    const g = this.game, h = g.state.host, t = g.terrain, c = h?.at ?? [t.start.x + 0.5, t.start.z + 0.5];
    const free = [];
    for (let z = 1; z < t.H - 1; z++) for (let x = 1; x < t.W - 1; x++) { const d = Math.hypot(x + 0.5 - c[0], z + 0.5 - c[1]); if (d < 9 && g.walkable(x, z) && !g.modules.touches(x, z)) free.push([x, z, d]); }
    free.sort((a, b) => a[2] - b[2]);
    if (!free.length) return;
    const [hx, hz] = free[0];
    this.yard = free.filter(([x, z, d]) => d < 5 && g.path(hx, hz, [[x, z]])).map(([x, z]) => [x, z]);
    // The guest comes ashore, so to speak, a few steps away.
    const at = this.yard.find(([x, z]) => Math.hypot(x - hx, z - hz) >= 2) ?? this.yard[0];
    Object.assign(g.state.player, { x: at[0] + 0.5, z: at[1] + 0.5, lv: 0 });
    this.now = { patron: 'host', look: h.look, home: true, note: null, x: hx + 0.5, z: hz + 0.5, from: [hx, hz], heading: 0, state: 'home', path: [], t: 4, fade: 1, turn: 0, wave: 0, talk: 0, greeted: false, moving: false, stuck: 0 };
  }

  people() { return [this.now, this.second, ...(this.game.folk?.people() ?? []), ...(this.game.across?.people() ?? [])].filter(Boolean); }
  gone(v) { if (v === this.second) this.second = null; else { this.now = this.second; this.second = null; } }
  // Everybody home at once: night has fallen, or you have.
  clear() { this.pin(); this.now = null; this.second = null; }

  board() { return this.game.state.buildings.find((b) => b.type === 'notice_board') ?? null; }
  // Where to stand to read a board: in front of it if possible.
  standAt(b) {
    const a = -(b.rot || 0) * Math.PI / 2, front = [Math.round(Math.sin(a)), Math.round(Math.cos(a))];
    const spots = [front, [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [b.x + dx, b.z + dz]).filter(([x, z]) => this.game.walkable(x, z));
    return spots;
  }

  // Send the patron of this note on their way. False if they cannot get here.
  call(note) {
    if (this.now?.home || livesHere(this.game.state, note.patron) || this.game.folk?.party) return false; // the note comes by itself
    if (this.now) return true;
    const g = this.game, b = this.board(), p = g.state.player;
    if (!b) return false;
    const spots = this.standAt(b);
    if (!spots.length) return false;
    const way = this.land(spots, b, note.patron);
    if (!way) return false;
    this.now = { ...way, patron: note.patron, note, state: 'come' };
    g.emit('visitor', { patron: note.patron });
    return true;
  }

  // Somewhere to step ashore with a way to one of the spots, near `to` but
  // well away from the player: the start of a visit, or null.
  land(spots, to, patron = null) {
    if (patron === WHO && this.game.across?.on) return this.game.across.setOut(spots); // no boat needed
    const g = this.game, p = g.state.player;
    const far = this.shore.filter(([x, z]) => g.walkable(x, z) && Math.hypot(x - p.x, z - p.z) >= SHY)
      .sort((m, n) => Math.hypot(m[0] - to.x, m[1] - to.z) - Math.hypot(n[0] - to.x, n[1] - to.z));
    // A few landing places, each a good way from the last one tried.
    const tried = [];
    for (const s of far) {
      if (tried.some((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 6)) continue;
      tried.push(s);
      for (const spot of spots) {
        const path = g.path(s[0], s[1], [spot]);
        if (path) return { x: s[0] + 0.5, z: s[1] + 0.5, from: s, heading: 0, path: way(path), t: 0, fade: 0, turn: 0, wave: 0, talk: 0, greeted: false, moving: true, stuck: 0 };
      }
      if (tried.length >= 4) break;
    }
    return null;
  }

  // --- Evenings. Now and then a friend comes at dusk with no errand at all,
  // sits down by your campfire for a while, and rows home in the dark.
  seats(fire, v = null) {
    const g = this.game, p = g.state.player, out = [];
    const taken = this.people().filter((o) => o !== v).map((o) => o.path?.at(-1) ?? [o.x, o.z]), free = (x, z) => taken.every(([a, b]) => Math.hypot(x + 0.5 - a, z + 0.5 - b) >= 1.2);
    // A chair in your house: from any side one can walk up to.
    if (fire.m) return DIRS.map(([dx, dz]) => [fire.x + dx, fire.z + dz]).filter(([x, z]) => g.walkable(x, z) && !g.modules.blocked(fire.x, fire.z, x, z) && Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) >= 0.9);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const x = fire.x + dx, z = fire.z + dz, d = Math.hypot(dx, dz);
      if (d < 1 || d > 2.3 || !g.walkable(x, z) || g.modules.touches(x, z) || !free(x, z) || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < 0.9) continue;
      out.push([x, z, Math.abs(d - 1.4)]);
    }
    return out.sort((a, b) => a[2] - b[2]).map(([x, z]) => [x, z]);
  }
  fires() { const s = this.game.state, own = fireAt(s); return [...(own ? [own] : []), ...s.buildings.filter((b) => b.type === 'campfire')]; }
  // Chairs at a table on the ground floor, while the forester is not in them.
  chairs() {
    const g = this.game, p = g.state.player;
    return g.state.modules.filter((m) => m.m === 'f_chair' && !m.lv && DIRS.some(([dx, dz]) => g.modules.furniture(m.x + dx, m.z + dz, 0)?.m === 'f_table') && Math.hypot(m.x + 0.5 - p.x, m.z + 0.5 - p.z) > 1.7 && !this.people().some((v) => v.fire === m));
  }
  friends() { const s = this.game.state; return Object.keys(PATRONS).filter((k) => mayAsk(s, k) && !livesHere(s, k) && !(k === WHO && this.game.across?.on && !s.across.over)); }
  dusk() {
    const g = this.game, s = g.state, t = s.time.t;
    if (this.now || g.guest || g.folk?.party || (s.place ?? 'vale') !== 'vale' || t < DUSK[0] || t > DUSK[1] || this.asked === s.time.day) return;
    this.asked = s.time.day; // once an evening, whether anybody comes or not
    const friends = this.friends(), p = s.player, asked = s.asked.filter((k) => friends.includes(k));
    if (!friends.length || (!asked.length && g.rnd() > (paired(s, 'warm_seat') ? WITH_A_SEAT : EVENINGS))) return;
    const patron = asked[0] ?? friends[s.time.day % friends.length];
    const near = (l) => l.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 2), fires = near(this.fires()), chairs = near(this.chairs());
    // By the fire one evening, at your table the next.
    for (const fire of s.time.day % 2 ? [...chairs, ...fires] : [...fires, ...chairs]) {
      const seats = this.seats(fire), way = seats.length ? this.land(seats, fire, patron) : null;
      if (!way) continue;
      this.now = { ...way, patron, note: null, evening: true, fire, state: 'come' };
      const other = asked.length ? asked[1] : friends.length > 1 && g.rnd() < TWO ? friends[(s.time.day + 1 + s.time.day % (friends.length - 1)) % friends.length] : null;
      this.join(other !== patron ? other : null, fire);
      s.asked = s.asked.filter((k) => k !== patron && k !== this.second?.patron);
      g.emit('visitor', { patron, evening: true, chair: !!fire.m, other: this.second?.patron });
      return;
    }
  }

  // Aunt Hedvig comes to look at everything, walks about by the cabin for the
  // rest of the day and rows home before dusk.
  family() {
    const g = this.game, s = g.state, t = s.time.t;
    if (this.now || g.guest || t < FAMILY[0] || t > FAMILY[1] || this.came === s.time.day || !isDue(s)) return;
    this.came = s.time.day; // once a day, whether there is a way or not
    this.callOn('hedvig', { family: true });
  }
  // Somebody comes to ask about a chapter (systems/callers.js).
  caller() {
    const g = this.game, s = g.state, t = s.time.t;
    if (this.now || g.guest || g.folk?.party || t < CALLS[0] || t > CALLS[1] || this.called === s.time.day) return;
    const who = mayCome(s); if (!who || livesHere(s, who)) return;
    this.called = s.time.day; if (this.callOn(who, { caller: true })) cameOver(s, who);
  }
  // Ashore, and up to the house for the rest of the day.
  callOn(patron, as) {
    const g = this.game, s = g.state;
    const home = s.buildings.find((b) => b.type === 'cabin') ?? s.buildings.find((b) => BUILDING_BY_ID[b.type].station);
    if (!home) return false;
    const around = [];
    for (let dz = -4; dz <= 6; dz++) for (let dx = -4; dx <= 6; dx++) { const x = home.x + dx, z = home.z + dz; if (g.walkable(x, z) && !g.modules.touches(x, z)) around.push([x, z]); }
    around.sort((a, b) => Math.hypot(a[0] - home.x - 1, a[1] - home.z - 1) - Math.hypot(b[0] - home.x - 1, b[1] - home.z - 1));
    const way = around.length ? this.land(around.slice(0, 6), home) : null;
    if (!way) return false;
    const [ex, ez] = way.path.at(-1).map(Math.floor);
    this.yard = around.filter(([x, z]) => g.path(ex, ez, [[x, z]]));
    this.now = { ...way, patron, ...as, stays: true, note: null, state: 'come' };
    g.emit(as.family ? 'family' : 'caller', { v: this.now, patron }); return true;
  }

  // Somebody else has had the same idea, and comes a little later to sit
  // across the same fire, or at the other chair of the same table.
  join(patron, fire) {
    if (!patron) return;
    const g = this.game, first = this.now.path.at(-1);
    const at = fire.m ? this.chairs().find((c) => Math.hypot(c.x - fire.x, c.z - fire.z) < 2.9) : fire;
    if (!at) return;
    const seats = this.seats(at), apart = ([x, z]) => Math.hypot(x + 0.5 - first[0], z + 0.5 - first[1]);
    if (!fire.m) seats.sort((a, b) => apart(b) - apart(a));
    const way = seats.length ? this.land(seats, at, patron) : null;
    if (way) this.second = { ...way, patron, note: null, evening: true, fire: at, state: 'come', later: 5 };
  }

  pin(v = this.now) {
    if (v?.note) { const n = v.note; v.note = null; pinNote(this.game, n); }
  }

  // The player speaks to the visitor: they stop, turn and answer.
  greet(v = this.now) {
    if (!v || v.state === 'gone') return null;
    v.greeted = true; v.talk = TALK_FOR; v.wave = 1.6;
    if (v.across) { v.answer = null; return this.game.across.line(v); }
    if (v.resident && (v.state !== 'sit' || this.game.folk.party === 'on')) { v.answer = null; return this.game.folk.line(v); }
    if (v.patron === 'host') return HOST_LINES[v.turn++ % HOST_LINES.length];
    v.answer = null;
    if (v.family) {
      const s = this.game.state;
      if (!v.turn) { s.hedvig = { n: s.hedvig.n + 1, day: s.time.day }; s.journal['family:hedvig'] ??= s.time.day; }
      const said = hedvigSays(s, v.turn++);
      if (said.gift && !s.seen[CUP]) { addItem(this.game, CUP, 1, 'gift'); this.game.emit('cup', {}); }
      return said.line;
    }
    if (v.state === 'sit') {
      if (!v.told) { v.told = true; const st = this.game.state.stats; if (!this.people().some((o) => o !== v && o.told)) st.evenings = (st.evenings || 0) + 1; this.game.emit('evening', { patron: v.patron }); }
      // Two who sit together have a word for each other first.
      const o = this.people().find((q) => q !== v && q.state === 'sit'), duet = o && !v.duet && duetOf(v.patron, o.patron);
      if (duet) { v.duet = o.duet = true; o.talk = TALK_FOR; v.answer = { patron: duet[0] === v.patron ? o.patron : v.patron, line: duet[2], by: duet[0] }; return duet[1]; }
      const version = this.game.guest ? null : hearVersion(this.game.state, v.patron);
      if (version) { this.game.emit('version', { patron: v.patron }); return version; }
      // Every evening begins with another story.
      const tales = PEOPLE[v.patron].evenings;
      return tales[(Math.floor(this.game.state.time.day / Math.max(1, this.friends().length)) + v.turn++) % tales.length];
    }
    const first = !v.turn, line = lineFor(this.game.state, v.patron, v.turn++), name = this.game.state.forester;
    // Whoever knows you says your name first.
    return first && name && tierOf(this.game.state, v.patron) > 0 ? `${name}! ${line}` : line;
  }
  farewell() { for (const v of this.people()) v.talk = 0; }

  walk(v, dt) {
    const g = this.game;
    if (!v.path.length) return true;
    const [tx, tz] = v.path[0], dx = tx - v.x, dz = tz - v.z, d = Math.hypot(dx, dz), step = PACE * dt * (v.hurry || 1);
    v.moving = true;
    if (d > 0.001) v.heading = Math.atan2(dx, dz);
    const nx = d <= step ? tx : v.x + dx / d * step, nz = d <= step ? tz : v.z + dz / d * step;
    const from = [Math.floor(v.x), Math.floor(v.z)], to = [Math.floor(nx), Math.floor(nz)];
    // Something was built, or grew, across the way: find another.
    const straight = Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]) === 1;
    if ((from[0] !== to[0] || from[1] !== to[1]) && ((!g.walkable(...to) && !(v.thin && g.index.trees.has(to[1] * g.terrain.W + to[0]))) || (straight && g.modules.blocked(...from, ...to)))) return this.reroute(v);
    v.x = nx; v.z = nz;
    if (d <= step) v.path.shift();
    return !v.path.length;
  }
  reroute(v) {
    const g = this.game, b = this.board();
    if (v.home) { v.path = []; return false; }
    const goals = v.state === 'come' ? (v.stays ? this.yard.slice(0, 6) : v.evening ? this.seats(v.fire, v) : b ? this.standAt(b) : []) : [v.from];
    const path = goals.length ? g.path(v.x, v.z, goals) : null;
    if (path && ++v.stuck < 6) { v.path = way(path).slice(1); return false; }
    // No way through: the note still gets there.
    this.pin(v); v.state = 'gone';
    return false;
  }

  update(dt) {
    this.dusk(); this.family(); this.caller();
    for (const v of [this.now, this.second].filter(Boolean)) this.tend(v, dt);
  }
  tend(v, dt) {
    const g = this.game;
    if (v.later > 0) { v.later -= dt; return; }
    const p = g.state.player, b = this.board(), near = Math.hypot(p.x - v.x, p.z - v.z);
    v.moving = false;
    v.wave = Math.max(0, v.wave - dt);
    if (v.state === 'gone') { v.fade -= dt / FADE; if (v.fade <= 0) this.gone(v); return; }
    v.fade = Math.min(1, v.fade + dt / FADE);
    // Talking, or saying hello in passing: stand still and face the forester.
    if (v.talk > 0) { v.pause = 0; v.watch = null; v.talk = near > 6 ? 0 : v.talk - dt; if (v.state !== 'sit') v.heading = Math.atan2(p.x - v.x, p.z - v.z); return; }
    if (!v.greeted && near < 2.6 && v.state !== 'pin' && v.state !== 'sit') { v.greeted = true; v.pause = GREET_TIME; v.wave = 1.6; }
    if (v.pause > 0) { v.pause -= dt; const at = v.watch ?? p; v.heading = Math.atan2(at.x - v.x, at.z - v.z); if (v.pause <= 0) v.watch = null; return; }

    if (v.stays && v.state !== 'leave') {
      if (!v.home && this.walk(v, dt)) { v.home = true; v.state = 'home'; v.t = 3; }
      if (!v.home) return;
      if (g.state.time.t > STAYS || g.state.time.t < (v.family ? FAMILY : CALLS)[0]) { v.home = false; this.leave(v); return; }
    }
    if (v.home) {
      // A few steps, a long look at something, a few steps more.
      if (v.path.length) { this.walk(v, dt); if (near > 12) v.greeted = false; return; }
      if ((v.t -= dt) > 0) return;
      v.t = 6 + g.rnd() * 12; v.stuck = 0;
      const path = g.path(v.x, v.z, [g.rnd.pick(this.yard)]);
      if (path) v.path = way(path).slice(1);
      return;
    }
    if (v.evening && v.state !== 'leave') {
      const t = g.state.time.t;
      if (!(v.fire.m ? g.state.modules.includes(v.fire) : stillBurns(g.state, v.fire)) || t > HOME_BY || t < DUSK[0]) { this.leave(v); return; }
      if (v.state === 'come' && this.walk(v, dt)) { v.state = 'sit'; v.t = 0; }
      if (v.state === 'sit' && v.fire.m) {
        const m = v.fire; v.heading = -(m.dir ?? 0) * Math.PI / 2;
        v.seat = { x: m.x + 0.5, z: m.z + 0.5, y: m.y + FLOOR_T };
      } else if (v.state === 'sit') v.heading = Math.atan2(v.fire.x + 0.5 - v.x, v.fire.z + 0.5 - v.z);
      return;
    }
    if (!b && !v.stays && v.state !== 'leave') { v.note = null; this.leave(v); } // the board was taken down: never mind
    if (v.state === 'come') {
      if (this.walk(v, dt)) { v.state = 'pin'; v.t = 0; }
    } else if (v.state === 'pin') {
      v.heading = Math.atan2(b.x + 0.5 - v.x, b.z + 0.5 - v.z);
      v.t += dt;
      if (v.t >= PIN_TIME) { this.pin(v); v.state = 'look'; v.t = 0; }
    } else if (v.state === 'look') {
      v.t += dt;
      if (v.t > 1) v.heading = near < 6 ? Math.atan2(p.x - v.x, p.z - v.z) : Math.atan2(v.x - b.x - 0.5, v.z - b.z - 0.5);
      if (v.t >= LOOK_TIME) this.leave(v);
    } else if (v.state === 'leave' && this.walk(v, dt)) v.state = 'gone';
  }
  leave(v = this.now) {
    const path = this.game.path(v.x, v.z, [v.from]);
    v.seat = null;
    v.state = path ? 'leave' : 'gone';
    v.path = path ? way(path).slice(1) : [];
    v.stuck = 0;
  }
}
const way = (path) => path.map(([x, z]) => [x + 0.5, z + 0.5]);
