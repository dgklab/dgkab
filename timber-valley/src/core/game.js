// Game model: owns the state, the regenerated terrain, spatial indexes and the
// systems. It has no DOM or WebGL dependencies, so it runs in Node for tests.
import { offer, checkRank, updateTrade } from '../systems/trade.js';
import { trackGoal, watchTrack } from '../systems/buildbook.js';
import { Emitter } from './events.js';
import { mulberry32 } from './rng.js';
import { generateTerrain, heightAt, poiTiles, TILE } from './worldgen.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { chapterOf, choices, currentChapter, isDone, nextStep } from '../systems/chapters.js';
import { Across, pitch } from '../systems/across.js';
import { POIS, POI_BY_ID, DAYS_PER_SEASON, SEASONS, WILDLIFE_BY_ID } from '../data/world.js';
import { WISHES, wishDone, wishKey } from '../data/wishes.js';
import { GOALS } from '../data/goals.js';
import { updateForest, canFell } from '../systems/forest.js';
import { updateCrafting } from '../systems/crafting.js';
import { tilesOf } from '../systems/construction.js';
import { clearStones } from '../systems/greetings.js';
import { addItem, addXp, discover, checkUnlocks } from '../systems/progress.js';
import { findPath, firstObstacle, findPathLevels, straighten, clearWay } from './path.js';
import { ModuleIndex, makeLevels } from '../systems/modules.js';
import { chooseSites, updateRestoration } from '../systems/restoration.js';
import { noteGoal } from '../systems/diary.js';
import { placeOf, awayEverywhere } from '../systems/travel.js';
import { updateGarden } from '../systems/garden.js';
import { nextPart } from '../data/legend.js';
import { layOld } from '../systems/oldyard.js';
import { noteNeighbours, morningSeed } from '../systems/neighbours.js';
import { updateSeasonal } from '../systems/seasonal.js';
import { Yards, asking, askOf } from '../systems/yards.js';
import { YARDS } from '../data/yards.js';
import { Folk } from '../systems/folk.js';
import { partNow } from '../systems/works.js';
import { teller } from '../systems/tales.js';
import { arcNow } from '../systems/arcs.js';
import { AWAY, LONG_AWAY } from '../data/away.js';
import { heights, myTree } from '../systems/homecoming.js';
import { leaveTrace } from '../systems/traces.js';
import { answerNote } from '../systems/note.js';
import { doorNews } from '../systems/door.js';
import { DAY_BY_ID } from '../data/days.js';
import { question, nick } from '../systems/moments.js';
import { tread, overgrow } from '../systems/trodden.js';
import { hasBrook, openSpring, homeOf, Fleet } from '../systems/brook.js';
import { room } from '../systems/rhythm.js';
import { VESSEL } from '../data/brook.js';
import { arrive, mailNow } from '../systems/downstream.js';
import { gathering } from '../systems/gathers.js';
import { updateTurning } from '../systems/turning.js';
import { growRings } from '../systems/rings.js';
import { updateHums } from '../systems/hums.js';
import { updateCommissions } from '../systems/commissions.js';

// Trees are in no hurry: when much time has passed they take it in longer steps.
const FAR = 15;
export class Game extends Emitter {
  // `guest`: in somebody else's valley, where time passes but nothing grows,
  // is found or is made (systems/visits.js).
  constructor(state, settings = {}, { guest = false } = {}) {
    super();
    this.guest = guest;
    this.state = state;
    this.settings = settings;
    this.terrain = generateTerrain(state.seed, placeOf(state).id, state.lay);
    this.rnd = mulberry32((state.seed ^ Date.now()) >>> 0);
    this.reserved = poiTiles(this.terrain);
    // Landmark centres are solid (the elder oak's trunk, the boulders...).
    this.blockedPoi = new Set(Object.entries(this.terrain.pois).filter(([id]) => !['mist_pool', 'waterfall', 'alpine_landing', 'meadow_landing', 'glacier', 'ring_stones'].includes(id)).map(([, p]) => p.z * this.terrain.W + p.x));
    this.chop = new Map();            // transient chopping progress per tree id
    this.index = { trees: new Map(), buildings: new Map() };
    for (const t of state.trees) this.index.trees.set(t.z * this.terrain.W + t.x, t);
    for (const b of state.buildings) this.indexBuilding(b);
    this.modules = ModuleIndex.build(this.terrain.W, state.modules);
    layOld(this);
    if (!state.sites?.length) state.sites = guest ? [] : chooseSites(this);
    updateSeasonal(this, 0);
    this.goalTimer = 0;
    if (!guest) for (const e of ['built', 'moduleAdded', 'houseBuilt', 'planted', 'treeAdded']) this.on(e, () => clearStones(this));
    for (const e of ['moduleAdded', 'houseBuilt']) this.on(e, () => checkUnlocks(this)); // a first floor: furniture
    if (!guest) this.checkWishes(true);
    // Good neighbours that stood there already.
    if (!guest) for (const b of state.buildings) noteNeighbours(this, b);
    // A world from before the legend: what you have seen is in the journal at once.
    if (!guest && state.legend.letter === undefined) while (nextPart(state)) { /* quietly */ }
    this.legendTimer = 6;
    if (!guest && (state.place ?? 'vale') === 'vale') state.across ??= pitch(this);
    this.yards = new Yards(this); // before those whose things stand there
    new Folk(this); // sets this.folk
    this.across = new Across(this);
    this.fleet = new Fleet(this);
    for (const e of ['built', 'demolished', 'moved', 'lifted', 'rebuilt', 'brook', 'newDay']) this.on(e, () => { this.turnAgain = true; });
    this.turnAgain = false; updateTurning(this);
    checkUnlocks(this); this.on('newDay', () => checkUnlocks(this));
  }

  // ---------- Spatial queries
  heightAt(x, z) { return heightAt(this.terrain, x, z); }
  tileAt(x, z) { const t = this.terrain; return (x < 0 || z < 0 || x >= t.W || z >= t.H) ? TILE.WATER : t.tiles[z * t.W + x]; }
  treeAt(x, z) { return this.index.trees.get(z * this.terrain.W + x) ?? null; }
  buildingAt(x, z) { return this.index.buildings.get(z * this.terrain.W + x) ?? null; }
  indexBuilding(b) { for (const [x, z] of tilesOf(BUILDING_BY_ID[b.type], b.x, b.z, b.rot)) this.index.buildings.set(z * this.terrain.W + x, b); }
  unindexBuilding(b) { for (const [x, z] of tilesOf(BUILDING_BY_ID[b.type], b.x, b.z, b.rot)) if (this.index.buildings.get(z * this.terrain.W + x) === b) this.index.buildings.delete(z * this.terrain.W + x); }
  isOccupied(x, z) {
    const i = z * this.terrain.W + x;
    return this.index.trees.has(i) || this.index.buildings.has(i) || this.reserved.has(i) || this.modules.tiles.has(i) || !!this.folkTiles?.has(i) || hasBrook(this, x, z);
  }
  nearBuilding(x, z, r) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (this.buildingAt(x + dx, z + dz)) return true;
    return false;
  }
  walkable(x, z) {
    const t = this.terrain;
    if (x < 0 || z < 0 || x >= t.W || z >= t.H) return false;
    const i = z * t.W + x;
    const b = this.index.buildings.get(i);
    if (b) return !!BUILDING_BY_ID[b.type].walkable;
    if (t.tiles[i] === TILE.WATER) return false;
    if (this.blockedPoi.has(i) || this.folkTiles?.has(i)) return false;
    const tree = this.index.trees.get(i);
    if (tree && !tree.stump && tree.stage >= 2) return false;
    return !this.modules.furnished(x, z, 0);
  }
  regionAt(x, z) { const t = this.terrain; return t.region[Math.floor(z) * t.W + Math.floor(x)]; }

  // Goals are [x, z] (ground) or [x, z, storey]. With stairs in the world the
  // search runs over every storey and returns [x, z, storey] points.
  path(fromX, fromZ, goals, fromLv = 0) {
    const t = this.terrain;
    const sx = Math.floor(fromX), sz = Math.floor(fromZ);
    if (fromLv > 0 || goals.some((g) => g[2] > 0) || this.modules.hasStairs) {
      const p = findPathLevels(t.W, t.H, makeLevels(this), [sx, sz, fromLv], goals.map(([x, z, l = 0]) => [x, z, l]));
      return simplifyLevels(p);
    }
    const open = (x, z) => this.walkable(x, z) || (x === sx && z === sz);
    const wall = this.modules.slots.size ? (ax, az, bx, bz) => this.modules.blocked(ax, az, bx, bz) : null;
    const p = findPath(t.W, t.H, open, sx, sz, goals, 6000, wall);
    return straighten(p, [fromX, fromZ], (ax, az, bx, bz) => clearWay(open, wall, ax, az, bx, bz));
  }

  // The last resort: squeeze between the trunks. Woods can grow up around you,
  // of a kind your tools cannot fell yet, and must never shut you in.
  // `over`: climb over what you have built, too. Low things if that will do.
  climb(fromX, fromZ, goals) {
    const small = (b) => { const [w, d] = BUILDING_BY_ID[b.type].size; return w * d === 1; };
    return this.squeeze(fromX, fromZ, goals, small) ?? this.squeeze(fromX, fromZ, goals, () => true);
  }
  squeeze(fromX, fromZ, goals, over = null) {
    const t = this.terrain, sx = Math.floor(fromX), sz = Math.floor(fromZ);
    const open = (x, z) => this.walkable(x, z) || (x === sx && z === sz) || this.index.trees.has(z * t.W + x) || !!this.folkTiles?.has(z * t.W + x) || !!(over && ((this.buildingAt(x, z) && over(this.buildingAt(x, z))) || this.modules.furnished(x, z, 0)));
    return findPath(t.W, t.H, open, sx, sz, goals, 6000, this.modules.slots.size ? (...e) => this.modules.blocked(...e) : null);
  }
  // A neighbour the woods have grown up around: is there next to nowhere to go?
  shutIn(x, z) {
    const W = this.terrain.W, q = [[Math.floor(x), Math.floor(z)]], seen = new Set([q[0][1] * W + q[0][0]]), wall = this.modules.slots.size > 0;
    for (let i = 0; i < q.length && q.length < 12; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [px, pz] = q[i], nx = px + a, nz = pz + b, n = nz * W + nx;
      if (!seen.has(n) && this.walkable(nx, nz) && !(wall && this.modules.blocked(px, pz, nx, nz))) { seen.add(n); q.push([nx, nz]); }
    }
    return q.length < 12;
  }
  // The way for them, between the trunks and past nothing else.
  between(fromX, fromZ, goals) {
    const t = this.terrain, sx = Math.floor(fromX), sz = Math.floor(fromZ), open = (x, z) => this.walkable(x, z) || (x === sx && z === sz) || (this.index.trees.has(z * t.W + x) && !this.folkTiles?.has(z * t.W + x));
    return findPath(t.W, t.H, open, sx, sz, goals, 6000, this.modules.slots.size ? (...e) => this.modules.blocked(...e) : null);
  }
  // Somewhere to stand by (x, z) when every tile round it is taken by trees or
  // by what the neighbours have put there: then between two of them.
  roundabout(x, z) {
    const W = this.terrain.W, all = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a, z + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < this.terrain.H), free = all.filter((q) => this.walkable(...q));
    if (free.length) return free;
    const tight = all.filter(([a, b]) => { const i = b * W + a; return !this.index.buildings.has(i) && (this.index.trees.has(i) || this.folkTiles?.has(i)); });
    // Nothing but your own things round it: then one stands on one of those.
    return tight.length ? tight : all.filter(([a, b]) => { const o = this.index.buildings.get(b * W + a); return (o && o !== this.buildingAt(x, z)) || this.modules.furnished(a, b, 0); });
  }
  // No way through the woods? The first tree on the way with the fewest of
  // them, or null if it is water or walls that stop you.
  // Every tile one can walk to from here, for whoever only needs to know if a
  // place can be reached at all. Worked out again when something has changed.
  ground() {
    const s = this.state, t = this.terrain, W = t.W, H = t.H, sx = Math.floor(s.player.x), sz = Math.floor(s.player.z);
    const wall = this.modules.slots.size > 0, key = [s.trees.length, s.trees.reduce((n, q) => n + (q.stump ? 1 : 0) + q.stage * 7, 0), s.buildings.length, s.buildings.reduce((n, b) => n + b.x * 31 + b.z * 1009 + (b.rot ?? 0) * 7, 0), this.modules.slots.size, this.folkTiles?.size ?? 0].join();
    const c = this.groundSeen;
    if (c && c.key === key && c.t === t && c.on[sz * W + sx]) return c.on;
    const flood = (open) => {
      const on = new Uint8Array(W * H), q = [sz * W + sx]; on[q[0]] = 1;
      for (let i = 0; i < q.length; i++) {
        const x = q[i] % W, z = (q[i] - x) / W;
        for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
          if (nx < 0 || nz < 0 || nx >= W || nz >= H || on[nz * W + nx] || !open(nx, nz) || (wall && this.modules.blocked(x, z, nx, nz))) continue;
          on[nz * W + nx] = 1; q.push(nz * W + nx);
        }
      }
      return [on, q.length];
    };
    let [on, room] = flood((x, z) => this.walkable(x, z));
    // Hemmed in: one squeezes and climbs (see below), so the valley is still
    // there. Without this no tree could be stood by, and the guide fell silent.
    if (room < 120) [on] = flood((x, z) => { const i = z * W + x; return this.walkable(x, z) || this.index.trees.has(i) || !!this.folkTiles?.has(i) || this.index.buildings.has(i) || this.modules.furnished(x, z, 0); });
    this.groundSeen = { key, t, on, hemmed: room < 120 };
    return on;
  }
  // Is there so little room that `ground` counts what one has to fell or climb?
  get hemmedIn() { this.ground(); return this.groundSeen.hemmed; }
  // Can one get to stand beside (x, z)?
  canStandBy(x, z) {
    if (this.state.player.lv) return true;
    const on = this.ground(), W = this.terrain.W;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if ((dx || dz) && x + dx >= 0 && x + dx < W && on[(z + dz) * W + x + dx]) return true;
    return false;
  }
  treeInTheWay(fromX, fromZ, goals) {
    const W = this.terrain.W;
    const cost = (x, z) => { if (this.walkable(x, z)) return 0; const t = this.index.trees.get(z * W + x); return t && t.stage >= 3 && canFell(this.state, t).ok ? 20 : Infinity; };
    const wall = this.modules.slots.size ? (...e) => this.modules.blocked(...e) : null;
    const at = firstObstacle(W, this.terrain.H, cost, Math.floor(fromX), Math.floor(fromZ), goals, wall);
    return at && this.treeAt(...at);
  }

  // ---------- Time, seasons, weather
  get season() { return SEASONS[Math.floor(this.state.time.day / DAYS_PER_SEASON) % 4]; }
  get seasonProgress() { return (this.state.time.day % DAYS_PER_SEASON + this.state.time.t) / DAYS_PER_SEASON; }
  get daylight() { const t = this.state.time.t; return Math.max(0, Math.sin((t - 0.22) / 0.62 * Math.PI)); }
  get isNight() { const t = this.state.time.t; return t < 0.2 || t > 0.86; }

  updateTime(dt) {
    const s = this.state;
    const len = this.settings.dayLength || 720;
    s.time.t += dt / len;
    while (s.time.t >= 1) {
      s.time.t -= 1; s.time.day++;
      const before = SEASONS[Math.floor((s.time.day - 1) / DAYS_PER_SEASON) % 4];
      this.emit('newDay', { day: s.time.day });
      if (!this.guest) { morningSeed(this); overgrow(s); this.folk.morning(); }
      if (before.id !== this.season.id) { this.emit('season', { season: this.season }); discover(this, `season:${this.season.id}`, { title: this.season.name, kind: 'season', xp: 4 }); }
    }
    s.weather.left -= dt;
    if (s.weather.left <= 0) {
      const winter = this.season.id === 'winter';
      const r = this.rnd();
      const type = r < 0.55 ? 'clear' : r < 0.8 ? 'cloudy' : winter ? 'snow' : 'rain';
      const was = s.weather.type;
      s.weather = { type, left: 120 + this.rnd() * 260 };
      this.emit('weather', { type, was });
    }
  }

  // ---------- Discovery
  checkPois() {
    const p = this.state.player;
    for (const def of POIS) {
      if (this.state.poi[def.id]) continue;
      const at = this.terrain.pois[def.id];
      if (!at) continue; // in another valley
      if (Math.hypot(at.x + 0.5 - p.x, at.z + 0.5 - p.z) <= def.radius + 0.4) this.visitPoi(def.id);
    }
  }
  visitPoi(id) {
    const def = POI_BY_ID[id];
    if (!def || this.state.poi[id]) return false;
    this.state.poi[id] = { day: this.state.time.day };
    if (def.loot) for (const [item, n] of Object.entries(def.loot)) addItem(this, item, n, 'poi');
    discover(this, `poi:${id}`, { title: def.name, kind: 'poi', xp: 25 });
    this.emit('poi', { def });
    checkUnlocks(this);
    return true;
  }
  seeWildlife(id) {
    if (!WILDLIFE_BY_ID[id] || this.guest) return;
    discover(this, `wildlife:${id}`, { title: WILDLIFE_BY_ID[id].name, kind: 'wildlife', xp: 8 });
  }

  // ---------- Goals
  // What you are about just now: the building you chose yourself comes first.
  aim() { return trackGoal(this.state) ?? this.crossroads() ?? this.currentGoal() ?? this.currentWish(); }
  currentGoal() { const id = nextStep(this.state); return id ? GOALS.find((g) => g.id === id) : null; }
  // Between two chapters there may be more than one way to go.
  crossroads() { const ways = choices(this.state); return ways && { id: 'choose', title: 'Which way now?', hint: 'The others wait for you, and you can change your mind.', ways }; }
  // Once the goals are done: something one might like to do (data/wishes.js).
  // The player can ask for another idea, which is remembered in `state.wish`.
  later = new Set(); // what you would rather do another time
  openWishes() { return WISHES.filter((w) => !this.state.goalsDone[wishKey(w)]); }
  currentWish() {
    if (this.currentGoal()) return null; const open = this.openWishes(), q = question(this.state);
    // Somebody has something to ask: that comes first, unless you would rather do something else.
    if (q && !this.later.has(q.id)) return { id: 'asked', title: `Hear what ${nick(q.by)} has to ask`, hint: 'There is no hurry, and no answer is wrong.', of: () => [0, 1] };
    // Or has heard something about you (systems/tales.js).
    const by = this.guest ? null : teller(this.state); if (by && !this.later.has('tale')) return { id: 'tale', title: `${nick(by)} has heard something about you`, hint: 'It may even be true.', of: () => [0, 1] };
    // Or knows how a story goes on (systems/arcs.js).
    const arc = this.guest ? null : arcNow(this.state); if (arc && !this.later.has('arc')) return { id: 'arc', title: arc.k ? `${nick(arc.by)} knows how it goes on` : `Something has happened at ${nick(arc.by)}’s`, hint: arc.k ? `“${arc.title}”, day ${arc.k + 1} of it.` : 'Go and hear what it is.', of: () => [arc.k, 4] };
    // Or something large needs one more pair of hands (systems/works.js).
    const part = this.guest ? null : partNow(this.state); if (part && !this.later.has('work')) return { id: 'work', title: part.title, hint: part.hint, of: () => [part.i, 5] };
    // Or there is something on the step of the green door (systems/door.js).
    const step = this.guest ? null : doorNews(this.state); if (step && !this.later.has('door')) return { id: 'door', title: step === 'new' ? 'There is a green door by the shore' : step === 'back' ? 'See what is on the step of the green door' : 'Somebody has been at the green door', hint: step === 'new' ? 'Somebody is humming behind it.' : step === 'back' ? 'What you left there is gone. Something else is not.' : 'Nobody is in. So it is you.', of: () => [0, 1] };
    // Or water that does not know where to go (systems/brook.js).
    if (!this.guest && this.state.brook && !this.state.brook.met && !this.later.has('spring')) return { id: 'spring', title: 'See to the spring', hint: 'Water has come up out of the grass near your cabin. Tap it, and lead it wherever you like.', of: () => [0, 1] };
    // Or a place you have made has something lying in it (systems/yards.js).
    const yard = this.guest ? null : asking(this.state); if (yard && !this.state.wish && !this.later.has('yard')) return { id: 'yard', title: `There are ${askOf(this.state, yard).says}`.replace('are a', 'is a'), hint: `By the ${YARDS[yard].by}.`, of: () => [0, 1] };
    // Or something has come up out of it (systems/downstream.js).
    if (!this.guest && mailNow(this.state)?.read === false && !this.later.has('mail')) return { id: 'mail', title: 'There is a boat in the spring', hint: 'Somebody has written on the sail.', of: () => [0, 1] };
    // Then whatever is going on today (systems/days.js).
    // The star after the first night is for finding, not an errand.
    const now = this.guest || !Object.keys(this.state.folk.who).length ? null : this.state.folk.today, day = now && !now.done && !this.later.has(now.id) ? DAY_BY_ID[now.id] : null;
    if (day) return { id: 'today', title: day.title, hint: day.hint, of: () => [0, 1] };
    return open.find((w) => w.id === this.state.wish) ?? open[0] ?? null;
  }
  anotherWish() {
    if (this.currentWish()?.id === 'asked') { this.later.add(question(this.state).id); return this.currentWish(); }
    if (this.currentWish()?.id === 'work') { this.later.add('work'); return this.currentWish(); }
    if (this.currentWish()?.id === 'tale') { this.later.add('tale'); return this.currentWish(); }
    if (this.currentWish()?.id === 'door') { this.later.add('door'); return this.currentWish(); }
    if (this.currentWish()?.id === 'spring') { this.later.add('spring'); return this.currentWish(); }
    if (this.currentWish()?.id === 'yard') { this.later.add('yard'); return this.currentWish(); }
    if (this.currentWish()?.id === 'mail') { this.later.add('mail'); return this.currentWish(); }
    if (this.currentWish()?.id === 'arc') { this.later.add('arc'); return this.currentWish(); }
    if (this.currentWish()?.id === 'today') { this.later.add(this.state.folk.today.id); return this.currentWish(); }
    const open = this.openWishes(), i = open.indexOf(this.currentWish()); if (i === open.length - 1) this.later.clear(); this.state.wish = open.length ? open[(i + 1) % open.length].id : null; return this.currentWish(); }
  // Wishes that come true before the goals are done, or in a world from before
  // there were any, are simply ticked off.
  checkWishes(quiet) {
    for (const w of this.openWishes()) {
      if (!wishDone(this.state, w)) continue;
      this.state.goalsDone[wishKey(w)] = this.state.time.day + 1;
      if (!quiet) this.emit('goal', { goal: w, next: this.currentWish() });
    }
  }
  checkGoals() {
    watchTrack(this); checkRank(this); if (room(this)) offer(this);
    this.checkWishes(!!this.currentGoal());
    for (const g of GOALS) {
      if (this.state.goalsDone[g.id]) continue;
      if (g.passed?.(this.state) && !g.check(this.state)) { this.state.goalsDone[g.id] = this.state.time.day + 1; continue; } // gone another way: no fuss
      if (g.check(this.state)) {
        this.state.goalsDone[g.id] = this.state.time.day + 1; noteGoal(this.state, g.id);
        const was = chapterOf(g.id), ends = was && isDone(this.state, was) ? was : null, ways = !!this.crossroads();
        this.emit('goal', { goal: g, next: this.crossroads() ?? this.currentGoal() ?? this.currentWish(), ends, opens: ends && !ways ? currentChapter(this.state) : null, ways });
        addXp(this, 'exploration', 3);
      }
    }
    if (!this.guest) for (const ring of growRings(this.state)) this.emit('ring', { ring });
  }

  // The morning after the cabin a spring opens (systems/brook.js).
  updateBrook(dt) {
    const s = this.state, t = s.time.t;
    if (!s.brook && (this.springIn = (this.springIn ?? 1) - dt) <= 0) {
      this.springIn = 5; const home = homeOf(s);
      if (home && s.time.day > (home.day ?? 0) && this.springTried !== s.time.day && t > 0.29 && t < 0.8 && (s.place ?? 'vale') === 'vale' && room(this)) { this.springTried = s.time.day; if (openSpring(this)) this.folk.toldAt = s.playTime; }
    }
    if (s.brook?.song && (this.mailIn = (this.mailIn ?? 2) - dt) <= 0) { this.mailIn = 4; if (!(this.folk?.dawn > 0) && arrive(this)) { this.later.delete('mail'); if (this.folk) this.folk.dawn = 40; } }
    if ((this.gatherIn = (this.gatherIn ?? 0) - dt) <= 0) { this.gatherIn = 3; this.gathered = s.brook ? gathering(this) : []; }
    if (s.brook) { updateHums(this, dt); this.sail(dt); }
  }
  sail(dt) {
    if (this.turnMore && (this.turnIn = (this.turnIn ?? 5) - dt) <= 0) { this.turnIn = 5; this.turnAgain = true; }
    if (this.turnAgain) { this.turnAgain = false; updateTurning(this); }
    const s = this.state, W = this.terrain.W, x = s.brook.spring % W, z = Math.floor(s.brook.spring / W); this.fleet.update(dt, { beat: this.beat, near: Math.hypot(x - s.player.x, z - s.player.z) < 18, vessel: VESSEL[this.season.id].id });
  }
  beat = 0.47; // seconds to a tile: the app keeps it to the tune in the air

  // ---------- Main update
  update(dt) {
    this.state.playTime += dt; const s0 = this.state;
    this.updateTime(dt);
    if (this.guest) { this.visitors?.update(dt); if (this.state.brook) this.sail(dt); return; }
    this.state.diary.t += dt;
    updateForest(this, dt);
    updateCrafting(this, dt);
    updateCommissions(this, dt); updateTrade(this, dt);
    updateRestoration(this, dt);
    updateSeasonal(this, dt);
    updateGarden(this, dt); this.updateBrook(dt);
    this.visitors?.update(dt); this.folk.update(dt); this.across.update(dt); this.yards.update(dt);
    if (!s0.player.lv) this.trod = tread(this, s0.player.x, s0.player.z, this.trod);
    for (const v of this.folk.list) if (v.moving) v.trod = tread(this, v.x, v.z, v.trod, 0.5);
    this.cat?.update(dt);
    this.goalTimer += dt;
    if (this.goalTimer > 0.5) { this.goalTimer = 0; this.checkGoals(); this.checkPois(); }
    // A little after the thing itself, so that the news does not come all at once.
    if (!this.guest && (this.legendTimer -= dt) <= 0) { this.legendTimer = 6; const part = nextPart(this.state); if (part) this.emit('legend', { part }); }
  }

  // Let the forest and the workshops here have the time that passed while you
  // were in another valley. The clock itself went on running.
  growFor(seconds) {
    const step = 5, all = Math.min(seconds, 6 * 3600), a = this.state.across, from = all - (a?.away || 0); if (a) delete a.away;
    for (let t = 0; t < all; t += step) { if (t >= from) this.across.goOn(step, all - t); if (t % FAR === 0) updateForest(this, FAR); updateCrafting(this, step); updateRestoration(this, step); updateGarden(this, step); updateTrade(this, step); }
  }

  // Simulate time that passed while the game was closed. Nothing is ever lost
  // by being away: trees grow, stations finish their work.
  catchUp(seconds) {
    const capped = Math.min(seconds, 6 * 3600);
    if (capped < 5) return null;
    const before = { trees: this.state.trees.filter((t) => t.stage >= 3).length, jobs: this.state.jobs.length, sprouts: this.state.trees.length, mine: heights(this.state), work: this.state.jobs.map((j) => [j.id, j.recipe]) };
    const collected = {};
    const off = this.on('item', ({ id, n }) => { collected[id] = (collected[id] || 0) + n; });
    awayEverywhere(this.state, capped);
    const step = 5;
    for (let t = 0; t < capped; t += step) {
      if (t % FAR === 0) updateForest(this, FAR);
      updateCrafting(this, step);
      updateCommissions(this, step, true);
      updateRestoration(this, step); updateGarden(this, step); updateTrade(this, step);
    }
    const settled = this.folk.away(seconds);
    off();
    // Time of day moves on, but only a little: you come back to roughly the
    // same light you left, which feels kinder than a sudden midnight.
    this.updateTime(Math.min(capped, 120));
    // After some hours it is morning, though: a day of its own to come back to.
    let did = null; const who = Object.keys(this.state.folk.who);
    if (seconds >= LONG_AWAY) {
      const t = this.state.time; this.updateTime(((t.t < 0.28 ? 0 : 1) + 0.28 - t.t) * (this.settings.dayLength || 720));
      leaveTrace(this, true); did = answerNote(this);
      if (!did && who.length) { const id = who[t.day % who.length]; did = { id, line: AWAY[id][Math.floor(t.day / who.length) % AWAY[id].length] }; }
    }
    return {
      did, night: seconds >= LONG_AWAY,
      mine: myTree(this.state, before.mine)?.id ?? null,
      made: before.work.findLast(([id]) => !this.state.jobs.some((j) => j.id === id))?.[1] ?? null,
      seconds: capped, settled,
      matured: this.state.trees.filter((t) => t.stage >= 3).length - before.trees,
      newTrees: Math.max(0, this.state.trees.length - before.sprouts),
      jobsDone: before.jobs - this.state.jobs.length,
      collected,
    };
  }
}

// Straighten a multi-storey path, keeping every change of storey and the
// steps on and off stairs as corners.
function simplifyLevels(path) {
  if (!path || path.length < 3) return path;
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, az, al] = out[out.length - 1], [bx, bz, bl] = path[i], [cx, cz, cl] = path[i + 1];
    if (al === bl && bl === cl && Math.sign(bx - ax) === Math.sign(cx - bx) && Math.sign(bz - az) === Math.sign(cz - bz)) continue;
    out.push(path[i]);
  }
  out.push(path[path.length - 1]);
  return out;
}
