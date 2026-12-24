// “Show me” for wishes: each of them can be shown, or says why not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/rng.js';
import { newGame, findSpot, run } from './helpers.js';
import { Game } from '../src/core/game.js';
import { Visitors, askOver } from '../src/systems/visitors.js';
import { Cat } from '../src/systems/cat.js';
import { guideFor, canAsk, likelyMaterial } from '../src/systems/guide.js';
import { WAYS } from '../src/systems/wishing.js';
import { WISHES, wishKey, wishDone } from '../src/data/wishes.js';
import { GOALS } from '../src/data/goals.js';
import { BUILDINGS, BUILDING_BY_ID } from '../src/data/buildings.js';
import { RECIPES } from '../src/data/recipes.js';
import { ITEMS } from '../src/data/items.js';
import { WILDLIFE } from '../src/data/world.js';
import { strike, plant, canPlant, removeTree } from '../src/systems/forest.js';
import { enqueue } from '../src/systems/crafting.js';
import { place, demolish } from '../src/systems/construction.js';
import { travelTo } from '../src/systems/travel.js';
import { gather } from '../src/systems/seasonal.js';
import { sleep } from '../src/systems/sleep.js';
import { offer } from '../src/systems/table.js';
import { boardOf, fulfil, canFulfil } from '../src/systems/commissions.js';
import { dig, wayToLake } from '../src/systems/brook.js';
import { frontOf } from '../src/systems/turning.js';
import { fishHere, waterAt } from '../src/systems/fishing.js';
import { discover, checkUnlocks } from '../src/systems/progress.js';
import { markOut, buildOn } from '../src/systems/outline.js';
import { READY_PLANS } from '../src/systems/blueprints.js';
import { placeModule, planModule } from '../src/systems/modules.js';

const lively = (g) => { g.visitors ??= new Visitors(g); g.cat ??= new Cat(g); return g; };

// A forester with all the suggested goals done, a cabin, a dock and stations.
let once = null; // made once, and copied for each wish
const settled = () => { once ??= settle(); const g = lively(new Game(structuredClone(once.state), once.settings)); g.rnd = mulberry32(7); run(g, 2); return g; };
function settle(seed = 12345) {
  const g = lively(newGame(seed)), s = g.state, c = g.terrain.start;
  for (const x of GOALS) s.goalsDone[x.id] = 1;
  Object.assign(s.tools ??= {}, {});
  for (const sp of ['pine', 'birch', 'oak', 'cedar']) for (const k of ['log', 'plank', 'beam']) { s.inventory[`${sp}_${k}`] = 60; s.seen[`${sp}_${k}`] = true; }
  Object.assign(s.inventory, { felling_axe: 1, bow_saw: 1, cord: 40, resin: 30, varnish: 6, branch: 60, bark: 30, cedar_shingle: 60, window_frame: 12, door: 6, furniture_set: 2, birch_veneer: 6 });
  for (const t of [...s.trees]) if (Math.hypot(t.x - c.x, t.z - c.z) < 6) removeTree(g, t);
  run(g, 1);
  for (const id of ['workbench', 'sawmill', 'carpentry', 'cabin', 'notice_board', 'dock']) {
    s.known[id] = true; let ok = false;
    for (const rot of [0, 1, 2, 3]) { const at = findSpot(g, id, rot); if (at && place(g, id, at[0], at[1], rot, likelyMaterial(s, BUILDING_BY_ID[id])).ok) { ok = true; break; } }
    assert.ok(ok, id);
  }
  // A bridge that leads somewhere: to the silverwoods.
  const far = s.trees.filter((t) => t.sp === 'silverwood').flatMap((t) => [-3, -2, -1, 0, 1, 2, 3].map((d) => [t.x + d, t.z])).filter(([x, z]) => g.walkable(x, z) && g.regionAt(x, z) === 1);
  s.known.bridge = true; const pale = () => { const on = g.ground(); return far.some(([x, z]) => on[z * g.terrain.W + x]); };
  for (let z = 1; z < g.terrain.H && !pale(); z++) for (let x = 1; x < g.terrain.W && !pale(); x++) for (const rot of [0, 1]) { const r = place(g, 'bridge', x, z, rot, 'pine'); if (!r.ok) continue; if (pale()) break; demolish(g, r.building.id); }
  assert.ok(pale(), 'over the stream');
  run(g, 2); return g;
}

// Does whatever is lit, as a hand would; nothing else. Returns what it did.
function follow(g0, w, steps) {
  let g = g0; const log = [], s = g.state; let prev = null, still = null;
  s.wish = w.id; g.later.add('spring'); // it would come first
  const near = (o) => { s.player.x = o.x + 0.5; s.player.z = o.z + 0.5; };
  for (let i = 0; i < steps && !wishDone(s, w); i++) {
    const h = guideFor(g, { ask: w.id, prevTree: prev }), q = h.tree; prev = q;
    if (w.id === 'turning' && (q?.spring || q?.type === 'little_wheel')) {
      near(q); if (q.spring) { assert.ok(dig(g, wayToLake(g)) > 1); log.push('lead the water'); s.time.day++; run(g, 2); continue; }
      const [fx, fz] = frontOf(q.rot), at = [q.x - fx, q.z - fz], old = g.buildingAt(...at); if (old) demolish(g, old.id);
      const next = ['planter', 'bench', 'log_rack'].find((id) => s.journal[`turns:${id}`] === undefined); s.known[next] = true; assert.ok(place(g, next, ...at, 0, 'pine').ok, `beside the wheel: ${next}`); log.push(`beside ${next}`); run(g, 2); continue;
    }
    if (q?.sp) { near(q); for (let k = 0; k < 200 && !strike(g, q, k % 2 === 0).felled; k++); log.push(`fell ${q.sp}`); }
    else if (q?.patron) { g.visitors.greet(q); const d = Object.keys(s.inventory).find((id) => s.inventory[id] > 0 && offer(g, q, id)); log.push(d ? `offer ${d}` : 'sit'); near(q); for (let k = 0; k < 20; k++) g.visitors.update(1); }
    else if (q && q === g.cat) { g.cat.stroke(); g.cat.call('Moss'); log.push('cat'); }
    else if (q?.frame) { near(q); const r = buildOn(g); log.push(`frame ${r.built}`); if (!r.ok) throw new Error(r.reason); }
    else if (q?.type === 'dock' || (q && Object.keys(g.terrain.pois).some((k) => k.endsWith('_landing') && g.terrain.pois[k] === q && s.poi[k]))) {
      const way = WAYS[w.id](g).find((x) => typeof x.sail === 'string')?.sail, to = way ?? (g.terrain.place === 'vale' ? (log.filter((l) => l === 'sail alpine').length > log.filter((l) => l === 'sail meadow').length ? 'meadow' : 'alpine') : 'vale');
      travelTo(s, to === 'meadow' && !s.poi.alpine_landing ? 'alpine' : to); g = lively(new Game(s, g.settings)); g.rnd = g0.rnd; prev = null; log.push(`sail ${g.terrain.place}`); run(g, 2);
    } else if (q?.type === 'notice_board') { near(q); const c = boardOf(s).open.find((n) => canFulfil(s, n)); assert.ok(c && fulfil(g, c.id)); log.push('note'); for (let k = 0; k < 60; k++) g.visitors.update(1); run(g, 5); }
    else if (q?.type || q?.m) { near(q); if (w.id === 'sleep') { assert.ok(sleep(g)); log.push('sleep'); } else { s.stats.tunes = 1; log.push('play'); } }
    else if (q && g.openPatches.includes(q)) { near(q); assert.ok(gather(g, q)); log.push('pick'); run(g, 1); }
    else if (q) {
      const poi = Object.keys(g.terrain.pois).find((k) => g.terrain.pois[k] === q);
      if (poi) { near(q); g.visitPoi(poi); log.push(`visit ${poi}`); run(g, 1); }
      else if (s.inventory.fishing_rod && waterAt(g, q.x, q.z)) { const f = fishHere(g, waterAt(g, q.x, q.z)).find((x) => s.journal[`fish:${x.id}`] === undefined); assert.ok(f, 'there is something new in the lit water'); discover(g, `fish:${f.id}`, {}); log.push(`fish ${f.id}`); }
      else { near(q); const sp = guideFor(g, { ask: w.id, panel: 'plant' }).seed ?? Object.keys(s.inventory).find((id) => id.endsWith('_seed') && s.inventory[id] > 0)?.replace('_seed', ''); if (sp && canPlant(g, q.x, q.z).ok) plant(g, sp, q.x, q.z); else run(g, 5); log.push('site'); }
    } else if (h.dock === 'craft') { const r = guideFor(g, { ask: w.id, panel: 'craft' }).recipe; assert.ok(r && enqueue(g, r, 1).ok, r); run(g, 16); log.push(`make ${r}`); }
    else if (h.dock === 'plant') { const sp = guideFor(g, { ask: w.id, panel: 'plant' }).seed; assert.ok(sp); let ok = false; const at = w.id === 'healed' ? null : g.terrain.start; const p = at ?? { x: Math.floor(s.player.x), z: Math.floor(s.player.z) }; for (let d = 1; d < 30 && !ok; d++) for (let a = 0; a < 8 && !ok; a++) ok = plant(g, sp, p.x + Math.round(Math.cos(a * 0.785) * d), p.z + Math.round(Math.sin(a * 0.785) * d)).ok; assert.ok(ok); log.push(`plant ${sp}`); }
    else if (h.dock === 'build') {
      const p = guideFor(g, { ask: w.id, panel: 'build' });
      if (p.plan) { const plan = READY_PLANS.find((x) => x.id === p.plan).plan; let ok = false; for (let z = 2; z < g.terrain.H - 8 && !ok; z++) for (let x = 2; x < g.terrain.W - 8 && !ok; x++) ok = markOut(g, plan, x, z).ok; assert.ok(ok); log.push('mark out'); }
      else { assert.ok(p.card, 'a card'); log.push(`build ${p.card}`); const def = BUILDING_BY_ID[p.card], mat = likelyMaterial(s, def); let ok = false;
        if (def.module) { for (const f of def.role === 'floor' ? Array.from({ length: g.terrain.W * g.terrain.H }, (_, k) => ({ x: k % g.terrain.W, z: Math.floor(k / g.terrain.W) })) : s.modules.filter((m) => m.m === 'm_floor')) if (planModule(g, p.card, f.x, f.z, 0, mat).ok && placeModule(g, p.card, f.x, f.z, 0, mat).ok) { ok = true; break; } }
        else for (let region = 0; region < 2 && !ok; region++) for (const rot of [0, 1, 2, 3]) { const at = findSpot(g, p.card, rot, region); if (at && place(g, p.card, at[0], at[1], rot, mat).ok) { ok = true; break; } }
        assert.ok(ok, `room for ${p.card}`); run(g, 1);
        // Nobody stands still while walls go up around them.
        if (g.ground().filter(Boolean).length < 20) near(g.terrain.pois.vale_landing ?? s.trees.find((t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => g.walkable(t.x + a, t.z + b)))); }
    } else { assert.ok(h.say, `${w.id}: neither light nor word after ${log.slice(-5).join(' > ')}`); still = h.say; log.push('wait');
      // What the words ask for: a walk, or an invitation.
      if (/quiet walk/.test(h.say)) { const m = WILDLIFE.find((x) => x.when !== 'healed' && s.journal[`wildlife:${x.id}`] === undefined); if (m) discover(g, `wildlife:${m.id}`, {}); }
      if (/Ask a friend over|ask them over/.test(h.say)) for (const k of g.visitors.friends()) if (!s.asked.includes(k)) askOver(g, k);
      run(g, 40, 2); for (let k = 0; k < 8; k++) { g.visitors.update(5); g.cat.update(1); } checkUnlocks(g); }
  }
  if (process.env.LOG === w.id) console.log(log.filter((l, i) => l !== log[i - 1]).join(' > '), Object.keys(s.journal).filter((k) => k.startsWith('species')).join());
  return { g, log, still, done: wishDone(s, w), left: w.of(s) };
}

test('every wish has a way, and there is no way without a wish', () => {
  assert.deepEqual(Object.keys(WAYS).filter((k) => !['asked', 'today', 'tale', 'arc', 'door', 'work', 'spring', 'mail', 'yard'].includes(k)).sort(), WISHES.map((w) => w.id).sort());
  for (const w of WISHES) assert.ok(canAsk(w.id)); assert.ok(!canAsk('constructor'));
});

for (const w of WISHES) test(`“${w.title}”: following only the light`, () => {
  const { log, still, done, left } = follow(settled(), w, 900);
  const kinds = [...new Set(log.map((l) => l.split(' ')[0]))].join(', ');
  console.log(`# ${done ? 'done ' : 'on the way'} ${w.id}: ${log.length} steps (${kinds})${still ? ` “${still}”` : ''} ${left}`);
  assert.ok(done, `${w.id} stalled: ${log.slice(-8).join(' > ')}`);
});
