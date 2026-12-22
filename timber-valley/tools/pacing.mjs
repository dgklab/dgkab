// How often does something new happen? A careful player follows the suggested
// goals in real time: walks the real paths, strikes at the tool's own rhythm,
// waits for the workshops. Prints when every goal was reached and the longest
// stretches with nothing new. `npm run pacing` or `node tools/pacing.mjs [seed]`.
//
// What it assumes: half the strikes are clean, 1.5 s to decide on a tap, 6 s to
// find something in a panel. Real people wander more and hurry less.
import { invite } from '../src/systems/folk.js';
import { createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { mulberry32 } from '../src/core/rng.js';
import { strike, bestTool, canFell, plant, canPlant } from '../src/systems/forest.js';
import { canPlace, leadsAcross, place, moveBuilding } from '../src/systems/construction.js';
import { enqueue, stationCount } from '../src/systems/crafting.js';
import { boardOf, fulfil, gradedOk, setAside } from '../src/systems/commissions.js';
import { travelTo } from '../src/systems/travel.js';
import { growsElsewhere } from '../src/systems/nearby.js';
import { News, toolsReady } from '../src/systems/news.js';
import { nearestSpot } from '../src/systems/spots.js';
import { isKnown } from '../src/systems/progress.js';
import { walkMultiplier } from '../src/systems/perks.js';
import { RECIPES } from '../src/data/recipes.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { GOALS } from '../src/data/goals.js';
import { SITE_BY_ID } from '../src/data/restoration.js';

const WALK = 2.7, TAP = 1.5, PANEL = 6;

export function play(seed) {
  let g = new Game(createNewState({ seed }), { dayLength: 720 }); g.rnd = mulberry32(seed + 1);
  const rnd = mulberry32(seed + 2), news = [], goals = [], spent = { walking: 0, chopping: 0, waiting: 0, deciding: 0 };
  let felled = 0, desk = null, free = 0; const told = [], tools = {};
  const listen = () => {
    const at = () => g.state.playTime;
    // What the screen would say, and when (systems/news.js, as ui.js uses it).
    const tell = (kind, t, group) => desk.offer({ kind, k: kind, t, s: '', fold: group && { group, k: kind } }, at());
    let whole = false; desk = new News(g.state);
    g.on('goal', ({ goal }) => { tell('goal', goal.title, 'goal'); if (goal.id === 'g_cabin') tell('friends', 'Invite a friend'); });
    g.on('unlock', (e) => { if (!BUILDING_BY_ID[e.id]?.module) tell(e.kind === 'recipe' ? 'recipe' : 'plans', e.name, 'unlock'); else if (!whole) { whole = true; tell('build', 'Free building'); } });
    g.on('journal', (e) => { if (e.kind !== 'building' && e.kind !== 'season' && e.kind !== 'glory') tell(e.kind, e.title); });
    g.on('levelup', (e) => tell('level', `${e.skill} ${e.level}`, 'level'));
    g.on('goal', ({ goal }) => { goals.push({ id: goal.id, t: at(), felled }); news.push([at(), `goal ${goal.title}`]); });
    g.on('unlock', (e) => news.push([at(), `new ${e.kind}: ${e.name}`]));
    g.on('journal', (e) => { if (e.kind !== 'building') news.push([at(), `${e.kind}: ${e.title}`]); });
    g.on('levelup', (e) => news.push([at(), `${e.skill} ${e.level}: ${e.perk ?? ''}`]));
  };
  listen();
  const inv = (id) => g.state.inventory[id] || 0;
  const pass = (s, what) => { spent[what] += s; for (let t = 0; t < s; t += 0.5) {
    g.update(Math.min(0.5, s - t)); const now = g.state.playTime;
    if (now >= free) { const b = desk.take(now); if (b) { told.push({ t: now, kind: b.kind, title: b.t ?? b.names[0], names: b.names }); free = now + 4.2; } }
    for (const [id, on] of Object.entries(toolsReady(g.state))) if (on) tools[id] ??= now;
  } };
  // Walk beside a tile (or the first of several that can be reached).
  function walk(x, z, near = true) {
    const p = g.state.player, goals = near ? [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a, z + b]).filter(([a, b]) => g.walkable(a, b)) : [[x, z]];
    let path = goals.length ? g.path(p.x, p.z, goals) : null;
    // Too thick to get through: fell what the game points out.
    for (let i = 0; !path && i < 12; i++) {
      const all = near ? [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => [x + a, z + b]) : [[x, z]], t = g.treeInTheWay(p.x, p.z, all);
      if (!t || !fellThis(t)) { path = g.squeeze(p.x, p.z, all.filter(([a, b]) => g.walkable(a, b))); break; }
      path = g.path(p.x, p.z, all.filter(([a, b]) => g.walkable(a, b)));
    }
    if (!path) return false;
    for (const [tx, tz] of path) {
      const d = Math.hypot(tx + 0.5 - p.x, tz + 0.5 - p.z);
      pass(d / (WALK * walkMultiplier(g.state)), 'walking'); p.x = tx + 0.5; p.z = tz + 0.5;
    }
    return true;
  }
  function fellThis(t) {
    pass(TAP, 'deciding');
    const p = g.state.player, beside = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [t.x + a, t.z + b]).filter(([a, b]) => g.walkable(a, b));
    if (!beside.length || !g.path(p.x, p.z, beside) || !walk(t.x, t.z)) return false;
    const tool = bestTool(g.state);
    for (let i = 0; i < 80; i++) { pass(tool.interval, 'chopping'); if (strike(g, t, rnd() < 0.5).felled) { felled++; pass(1.5, 'chopping'); return true; } }
    return false;
  }
  function chop(sp) {
    const p = g.state.player;
    const trees = g.state.trees.filter((t) => !t.stump && t.stage >= 3 && (Array.isArray(sp) ? sp.includes(t.sp) : t.sp === sp) && canFell(g.state, t).ok).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    for (const t of trees.slice(0, 25)) {
      if (fellThis(t)) return true;
    }
    // None can be walked to: clear the way to the nearest.
    return !!trees.length && walk(trees[0].x, trees[0].z) && fellThis(trees[0]);
  }
  function sail(to) { pass(TAP, 'deciding'); travelTo(g.state, to); g = new Game(g.state, g.settings); g.rnd = rnd; listen(); pass(3, 'walking'); }
  // The note under the material says where it grows: sail there for a few logs.
  function fetchLogs(id, n) {
    const home = g.state.place ?? 'vale', far = growsElsewhere(g.state, { [id]: n })[0];
    if (!far) return false;
    sail(far.place.id); let ok = true; while (ok && inv(id) < n) ok = chop(far.species.id);
    sail(home); return ok;
  }
  function get(id, n, depth = 0) {
    for (let guard = 0; inv(id) < n; guard++) {
      if (guard > 200 || depth > 8) throw new Error(`stuck on ${id}`);
      if (/_(log|seed)$/.test(id) && fetchLogs(id, n)) continue;
      const m = id.match(/^(\w+)_(log|seed)$/);
      if (m) { if (!chop(m[1])) pass(30, 'waiting'); continue; }
      if (id === 'bark' || id === 'branch') { if (!chop('birch')) pass(30, 'waiting'); continue; }
      if (id === 'resin') { if (!chop(['pine', 'cedar'])) pass(30, 'waiting'); continue; }
      const r = RECIPES.filter((q) => q.out[id] && isKnown(g.state, q) && stationCount(g.state, q.station) > 0).sort((a, b) => b.out[id] - a.out[id])[0];
      if (!r) { const hid = RECIPES.find((q) => q.out[id] && q.unlock?.item && !g.state.seen[q.unlock.item]); if (!hid) throw new Error(`no way to ${id}`); get(hid.unlock.item, 1, depth + 1); continue; }
      const times = Math.min(10, Math.ceil((n - inv(id)) / r.out[id])), short = () => Object.entries(r.in).find(([k, v]) => inv(k) < v * times);
      for (let i = 0; i < 9 && short(); i++) { const [k, v] = short(); get(k, v * times, depth + 1); }
      pass(PANEL, 'deciding');
      const res = enqueue(g, r.id, times); if (!res.ok) continue;
      pass(res.job.total + 0.5, 'waiting');
    }
  }
  function build(type, mat, again = false, by = null) {
    const cost = buildingCost(BUILDING_BY_ID[type], mat), short = () => Object.entries(cost).find(([k, v]) => inv(k) < v);
    for (let i = 0; i < 12 && short(); i++) get(...short());
    const p = g.state.player, s = nearestSpot((x, z, r) => canPlace(g, type, x, z, r).ok && (type !== 'bridge' || leadsAcross(g, x, z, r)), by ? by.x : Math.floor(p.x) + 2, by ? by.z : Math.floor(p.z) + 1, [0, 1, 2, 3], 60);
    pass(PANEL * 1.5, 'deciding');
    let r = place(g, type, s.x, s.z, s.rot, mat);
    if (!r.ok && !again) return build(type, mat, true, by); // a seedling was quicker
    if (!r.ok) throw new Error(`${type}: ${r.reason}`);
    pass(1, 'deciding');
  }
  const poi = (id) => { const q = g.terrain.pois[id]; pass(TAP, 'deciding'); if (!walk(q.x, q.z)) throw new Error(`cannot reach ${id}`); pass(2, 'walking'); };
  const sow = (sp, x, z) => { get(`${sp}_seed`, 1); pass(TAP, 'deciding'); if (!canPlant(g, x, z).ok || !walk(x, z)) return false; return plant(g, sp, x, z).ok; };

  // Fulfil notes until `goal` have been done in all.
  function deliver(goal) {
  for (let i = 0; i < 60 && (g.state.stats.commissions || 0) < goal; i++) {
    for (const c of [...boardOf(g.state).open]) {
      if ((g.state.stats.commissions || 0) >= goal) break;
      if (!gradedOk(g.state, c)) { setAside(g, c.id); continue; }
      for (let k = 0; k < 6; k++) for (const [id, n] of Object.entries(c.wants)) get(id, n);
      const b = g.state.buildings.find((o) => o.type === 'notice_board'); walk(b.x, b.z); pass(PANEL, 'deciding'); fulfil(g, c.id);
    }
    if ((g.state.stats.commissions || 0) < goal) pass(20, 'waiting');
  }
  }

  chop('pine'); build('workbench'); get('pine_plank', 2); build('log_rack', 'pine', false, g.state.buildings[0]);
  const seed1 = Object.keys(g.state.inventory).find((k) => k.endsWith('_seed'))?.replace('_seed', '') ?? 'pine';
  for (let i = 1; i < 20; i++) if (sow(seed1, Math.floor(g.state.player.x) + (i % 5) - 2, Math.floor(g.state.player.z) + 1 + Math.floor(i / 5))) break;
  poi('old_cabin'); get('felling_axe', 1); chop('oak'); build('sawmill'); get('pine_beam', 1); build('bridge', 'pine'); poi('workshop_ruin'); build('carpentry', 'birch'); get('furniture_set', 1); build('cabin', 'oak');
  { const b = g.state.buildings[0], at = nearestSpot((x, z) => canPlace(g, b.type, x, z, 0, b.id).ok && (x !== b.x || z !== b.z), b.x, b.z, [0], 8); pass(PANEL, 'deciding'); moveBuilding(g, b.id, at.x, at.z, 0); pass(1, 'deciding'); }
  pass(PANEL * 3, 'deciding'); invite(g, g.state.folk.offer[0]); build(`home_${g.state.folk.next}`, 'pine');
  get('bow_saw', 1); chop('silverwood'); build('carving', 'pine'); build('pavilion'); build('notice_board', 'pine'); pass(2, 'waiting');
  deliver(1);
  // Then the other valley, while new notes find their way to the board.
  build('dock'); pass(PANEL, 'deciding'); travelTo(g.state, 'alpine'); g = new Game(g.state, g.settings); g.rnd = rnd; listen(); pass(3, 'walking'); poi('alpine_landing'); pass(1, 'waiting');
  const reached = g.state.playTime;
  poi('mountain_hut'); chop('spruce'); travelTo(g.state, 'vale'); g = new Game(g.state, g.settings); g.rnd = rnd; listen(); g.growFor(g.state.playTime - reached);
  const site = g.state.sites.find((c) => { const p = g.state.player; return g.path(p.x, p.z, [[c.x, c.z]]); }), def = SITE_BY_ID[site.id];
  let n = 0; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (n < def.trees + 2 && sow(['pine', 'birch', 'oak'][n % 3], site.x + dx, site.z + dz)) n++;
  deliver(6);
  for (let i = 0; i < 200 && !g.state.sites.some((c) => c.done); i++) pass(20, 'waiting');
  pass(1, 'waiting');
  const all = [0, ...news.map((e) => e[0]).sort((a, b) => a - b)];
  const gaps = all.slice(1).map((t, i) => ({ from: all[i], min: (t - all[i]) / 60 })).sort((a, b) => b.min - a.min);
  return { left: { ...g.state.inventory }, seed, goals, news, told, tools, gaps, spent, felled, minutes: g.state.playTime / 60, missing: GOALS.filter((q) => !g.state.goalsDone[q.id]).map((q) => q.id) };
}

if (process.argv[1]?.endsWith('pacing.mjs')) {
  const seeds = process.argv[2] ? [+process.argv[2]] : [12345, 7, 77, 2024, 31337], runs = [];
  for (const s of seeds) { try { runs.push(play(s)); } catch (e) { console.log(`seed ${s}: ${e.message}`); process.exitCode = 1; } }
  const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  console.log('minutes from one goal to the next, median and longest; trees felled for it');
  for (const q of GOALS) {
    const steps = runs.map((r) => { const i = r.goals.findIndex((o) => o.id === q.id); return i < 0 ? null : { m: (r.goals[i].t - (r.goals[i - 1]?.t ?? 0)) / 60, f: r.goals[i].felled - (r.goals[i - 1]?.felled ?? 0), t: r.goals[i].t / 60 }; }).filter(Boolean);
    if (steps.length) console.log(`${q.id.padEnd(16)} ${med(steps.map((o) => o.m)).toFixed(1).padStart(5)} ${Math.max(...steps.map((o) => o.m)).toFixed(1).padStart(5)}  ${String(med(steps.map((o) => o.f))).padStart(3)} trees   at ${med(steps.map((o) => o.t)).toFixed(0)} min`);
  }
  for (const r of runs) {
    const total = Object.values(r.spent).reduce((a, b) => a + b, 0);
    console.log(`seed ${r.seed}: ${r.minutes.toFixed(0)} min, ${r.felled} trees; ${Object.entries(r.spent).map(([k, v]) => `${k} ${Math.round(v / total * 100)} %`).join(', ')}; longest without news ${r.gaps.slice(0, 3).map((o) => `${o.min.toFixed(1)} min (from ${(o.from / 60).toFixed(0)})`).join(', ')}${r.missing.length ? ` MISSING ${r.missing}` : ''}`);
  }
}
