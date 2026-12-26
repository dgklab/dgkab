// How often does something new happen? A careful player follows the suggested
// goals in real time: walks the real paths, strikes at the tool's own rhythm,
// waits for the workshops. Prints when every goal was reached and the longest
// stretches with nothing new. `npm run pacing` or `node tools/pacing.mjs [seed]`.
//
// What it assumes: half the strikes are clean, 1.5 s to decide on a tap, 6 s to
// find something in a panel. Real people wander more and hurry less.
import { doorNews, onStep, mayKnock, knock, leave, takeBack, couldLeave, answerCall, callNow } from '../src/systems/door.js';
import { begin as beginPiece, cut as cutPiece, finish } from '../src/systems/lathe.js';
import { lookAtTrace, accuse } from '../src/systems/traces.js';
import { script, endPlay } from '../src/systems/play.js';
import { dyesFor, newPot, putIn, keepPot, paint as brushOn } from '../src/systems/paint.js';
import { maySend, sendPart, pairNow, canStand, letStand } from '../src/systems/pair.js';
import { wayToLake, dig, chime } from '../src/systems/brook.js';
import { mailNow, readIt, hangTheirs, answerMail, sendOn } from '../src/systems/downstream.js';
import { invite, neighbours } from '../src/systems/folk.js';
import { question, answer } from '../src/systems/moments.js';
import { unseen, lookAtUse } from '../src/systems/uses.js';
import { partNow, lendHand } from '../src/systems/works.js';
import { taleNow, replyTo } from '../src/systems/tales.js';
import { arcNow, goOn } from '../src/systems/arcs.js';
import { Visitors } from '../src/systems/visitors.js';
import { createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { mulberry32 } from '../src/core/rng.js';
import { strike, bestTool, canFell, plant, canPlant } from '../src/systems/forest.js';
import { lightSeen, mend, nextMend } from '../src/systems/ember.js';
import { awaited, haveSupper, ready, supperNow } from '../src/systems/supper.js';
import { chapterOf } from '../src/systems/chapters.js';
import { stageOf, workOld } from '../src/systems/oldyard.js';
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

const TOLD = ['yardAsks', 'yardGrew', 'spring', 'mail', 'hum', 'turns', 'whatNext', 'turnedOut', 'turnedUsed', 'pairBack', 'pairBecame', 'paintedToo', 'knownBy', 'stageUp', 'traceUp', 'letters', 'asks', 'tale', 'arc', 'arcTold', 'taleTold', 'inUse', 'workPart', 'door', 'sky', 'omen', 'today', 'feast', 'movedIn', 'season', 'grew', 'doorstep', 'thinned'];
export function play(seed, after = 0) {
  let g = new Game(createNewState({ seed }), { dayLength: 720 }); g.rnd = mulberry32(seed + 1);
  const rnd = mulberry32(seed + 2), news = [], goals = [], spent = { walking: 0, chopping: 0, waiting: 0, deciding: 0 };
  let felled = 0, desk = null, free = 0; const told = [], tools = {};
  const listen = () => {
    const at = () => g.state.playTime;
    // What the screen would say, and when (systems/news.js, as ui.js uses it).
    const tell = (kind, t, group) => desk.offer({ kind, k: kind, t, s: '', fold: group && { group, k: kind } }, at());
    let whole = false; desk = new News(g.state);
    // The steps of a chapter with a card are only ticked off, as in ui.js.
    g.on('goal', ({ goal, ends, opens }) => { const c = chapterOf(goal.id), to = ends ? opens : c; if (!(c?.card && (!ends || to?.card))) tell('goal', goal.title, 'goal'); if (goal.id === 'g_cabin') tell('friends', 'Invite a friend'); });
    g.on('unlock', (e) => { if (!BUILDING_BY_ID[e.id]?.module) tell(e.kind === 'recipe' ? 'recipe' : 'plans', e.name, 'unlock'); else if (!whole) { whole = true; tell('build', 'Free building'); } });
    g.on('journal', (e) => { if (e.kind !== 'building' && e.kind !== 'season' && e.kind !== 'glory') tell(e.kind, e.title); });
    g.on('spring', () => news.push([at(), 'a spring']));
    g.on('levelup', (e) => tell('level', `${e.skill} ${e.level}`, 'level'));
    g.on('goal', ({ goal }) => { goals.push({ id: goal.id, t: at(), felled }); news.push([at(), `goal ${goal.title}`]); });
    g.on('unlock', (e) => news.push([at(), `new ${e.kind}: ${e.name}`]));
    g.on('journal', (e) => { if (e.kind !== 'building') news.push([at(), `${e.kind}: ${e.title}`]); });
    g.on('levelup', (e) => news.push([at(), `${e.skill} ${e.level}: ${e.perk ?? ''}`]));
  };
  listen();
  const inv = (id) => g.state.inventory[id] || 0;
  const pass = (s, what) => { spent[what] += s; for (let t = 0; t < s; t += 0.5) {
    g.update(Math.min(0.5, s - t)); if (g.state.mend?.lamp) lightSeen(g); const now = g.state.playTime;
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

  // What lies under the brambles: two times a few strokes (systems/oldyard.js).
  const ruin = (id) => { const q = g.terrain.yard?.[id]; if (!q || stageOf(g.state, id)) return; walk(q.x, q.z); for (let i = 0; i < 2; i++) { pass(TAP + 3, 'deciding'); workOld(g, id); } };
  // A door, a light seen from afar, a fire, and an evening with two others.
  // Until that evening one gets on with other things, as the game says.
  function kindle() {
    const step = () => { const m = nextMend(g.state); if (!m) return false; const cost = m.ways[0].cost; for (let i = 0; i < 6; i++) for (const [id, n] of Object.entries(cost)) get(id, n); poi('old_cabin'); pass(3, 'deciding'); return !!mend(g, 0); };
    for (let i = 0; i < 90 && !g.state.mend.hearth; i++) if (!step()) pass(20, 'waiting');
    for (let i = 0; i < 30 && !g.state.across?.over; i++) pass(5, 'waiting'); g.visitors = null;
    if (!awaited(g.state)) throw new Error('nobody to have supper with');
  }
  function supper(wait = false) {
    if (g.state.supper.day || (!wait && !supperNow(g.state))) return; g.visitors ??= new Visitors(g);
    for (let i = 0; i < 90 && !ready(g); i++) { pass(20, 'waiting'); const at = supperNow(g.state) && g.state.supper.at; if (at) walk(...at); }
    if (!ready(g)) throw new Error('nobody came to supper'); pass(20, 'deciding'); haveSupper(g); pass(1, 'waiting'); g.visitors = null;
  }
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

  chop('pine'); ruin('bench'); build('workbench', undefined, false, g.terrain.yard?.bench); get('pine_plank', 2); build('log_rack', 'pine', false, g.state.buildings[0]);
  const seed1 = Object.keys(g.state.inventory).find((k) => k.endsWith('_seed'))?.replace('_seed', '') ?? 'pine';
  for (let i = 1; i < 20; i++) if (sow(seed1, Math.floor(g.state.player.x) + (i % 5) - 2, Math.floor(g.state.player.z) + 1 + Math.floor(i / 5))) break;
  poi('old_cabin'); get('pine_plank', 4); poi('old_cabin'); pass(3, 'deciding'); if (!mend(g, 0)) throw new Error('the roof stays down'); pass(3, 'deciding'); get('resin', 1); get('branch', 1); poi('old_cabin'); pass(3, 'deciding'); if (!mend(g, 0)) throw new Error('no lamp'); pass(3, 'deciding'); get('felling_axe', 1); chop('oak'); build('sawmill'); get('pine_beam', 1); build('bridge', 'pine'); g.visitors ??= new Visitors(g); /* so that Tobben can walk over */ poi('workshop_ruin'); build('carpentry', 'birch'); get('furniture_set', 1); build('cabin', 'oak');
  { const b = g.state.buildings[0], at = nearestSpot((x, z) => canPlace(g, b.type, x, z, 0, b.id).ok && (x !== b.x || z !== b.z), b.x, b.z, [0], 8); pass(PANEL, 'deciding'); moveBuilding(g, b.id, at.x, at.z, 0); pass(1, 'deciding'); }
  pass(PANEL * 3, 'deciding'); invite(g, g.state.folk.offer[0]); build(`home_${g.state.folk.next}`, 'pine'); build('notice_board', 'pine'); pass(2, 'waiting'); kindle(); supper();
  deliver(1); supper(); get('bow_saw', 1); chop('silverwood'); supper(); build('carving', 'pine'); supper(); build('pavilion'); supper(); build('dock'); supper(true);
  // Then the other valley, while new notes find their way to the board.
  pass(PANEL, 'deciding'); travelTo(g.state, 'alpine'); g = new Game(g.state, g.settings); g.rnd = rnd; listen(); pass(3, 'walking'); poi('alpine_landing'); pass(1, 'waiting');
  const reached = g.state.playTime;
  poi('mountain_hut'); chop('spruce'); travelTo(g.state, 'vale'); g = new Game(g.state, g.settings); g.rnd = rnd; listen(); g.growFor(g.state.playTime - reached);
  const site = g.state.sites.find((c) => { const p = g.state.player; return g.path(p.x, p.z, [[c.x, c.z]]); }), def = SITE_BY_ID[site.id];
  let n = 0; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (n < def.trees + 2 && sow(['pine', 'birch', 'oak'][n % 3], site.x + dx, site.z + dz)) n++;
  deliver(6);
  for (let i = 0; i < 200 && !g.state.sites.some((c) => c.done); i++) pass(20, 'waiting');
  pass(1, 'waiting');
  // And then? Somebody who stays: strolls about, says what they think, lets
  // people move in, does an errand now and then. What do they see that they
  // have never seen before?
  const fresh = [], tells = [], open = [], once = new Set(), first = (k, t) => { if (!once.has(k)) { once.add(k); fresh.push([g.state.playTime, t]); } };
  if (after) {
    const hear = () => {
      g.on('journal', (e) => first(`${e.kind}:${e.title}`, `${e.kind}: ${e.title}`)); g.on('goal', ({ goal }) => first(goal.id, `goal ${goal.title}`)); g.on('unlock', (e) => first(e.id, `new ${e.kind}: ${e.name}`)); g.on('levelup', (e) => first(`${e.skill}${e.level}`, `${e.skill} ${e.level}`));
      g.on('letters', () => first(`l${neighbours(g.state).length}`, 'letters')); g.on('movedIn', ({ id }) => first(id, `${id} moved in`)); g.on('grew', ({ id, touch }) => touch && first(`${id}:${touch.key}:${touch.opts?.form ?? ''}`, `${id}: ${touch.says}`));
      g.on('asks', ({ id }) => first(`ask ${id}${g.state.folk.feast?.n ?? ''}`, `question: ${id}`)); g.on('feast', ({ kind }) => first(`feast ${kind}`, `an evening: ${kind}`));
      g.on('hum', ({ v }) => { const h = g.state.hums[v.patron]; first(`hum ${v.patron}${h.from ? ` from ${h.from}` : ''}`, `${v.patron} hums it${h.from ? `, as ${h.from} did` : ''}`); });
      g.on('paintedToo', ({ who }) => first(`paint by ${who} ${g.state.paint.last}`, `${who} has painted too`)); g.on('knownBy', ({ word }) => first('knownBy', `known for its ${word} houses`)); g.on('pairBack', ({ q }) => first(`pairback ${q.parts.length}`, 'it has grown')); g.on('pairBecame', ({ as }) => first(`became ${as}`, `it has become: ${as}`)); g.on('turnedUsed', ({ who, took }) => first(`used ${who}`, `${who} has found out what it is: ${took}`)); g.on('whatNext', ({ id, k }) => first(`what ${id} ${k}`, `they took you at your word: ${id}, ${k}`)); g.on('turns', ({ b }) => first(`turns ${b.type}`, `the brook turns: ${b.type}`)); g.on('mail', () => first(`mail ${g.state.brook.letters}`, `on the sail: ${g.state.brook.letters}`)); g.on('door', () => first('door', 'the green door')); g.on('swapped', ({ id, first: f }) => f && first(`swap ${id}`, `on the step: ${id}`)); g.on('doorOpen', () => first('dooropen', 'the green door is open')); g.on('called', ({ id }) => first(`call ${id}`, `at the green door: ${id}`)); g.on('sky', ({ id }) => first(`sky ${id}`, `a day unlike the others: ${id}`)); g.on('today', ({ id }) => first(`today ${id}`, `today: ${id}`)); g.on('workPart', ({ id, part }) => first(`${id} ${part.title}`, `large: ${part.title}`)); g.on('arc', ({ id, k }) => first(`arc ${id}${k}`, `story: ${id}, part ${k + 1}`)); g.on('tale', ({ id, k }) => first(`tale ${id}${k}`, `tale: ${id}, told for the ${['first', 'second', 'third'][k]} time`));
    };
    // How close together what is told comes, and how much waits for you at once.
    const told = () => { for (const k of TOLD) g.on(k, (e) => { if (!(k === 'thinned' && e.n !== 1) && !(['workPart', 'arcTold', 'taleTold'].includes(k) && !e.done) && !(k === 'thinned' && !e.logs)) tells.push([g.state.playTime, k, g.state.time.day, g.state.time.t]); }); }, hears = () => { heard = g; told(); hear(); }; let heard = null;
    hears(); g.visitors ??= new Visitors(g); const until = g.state.playTime + after * 60, start = g.state.playTime; fresh.push([start, 'the goals are done']);
    for (let i = 0; g.state.playTime < until; i++) {
      if (heard !== g) hears(); g.visitors ??= new Visitors(g); // home again from another valley
      const s = g.state, p = s.player, f = s.folk;
      open.push([f.offer.length && !f.next, question(s), taleNow(s), arcNow(s), partNow(s), f.today && !f.today.done, doorNews(s)].filter(Boolean).length);
      if (f.offer.length && !f.next) { invite(g, f.offer[i % f.offer.length]); try { build(`home_${f.next}`, 'pine'); } catch { g.state.folk.wait = 600; invite(g, null); } }
      if (partNow(s)) { const t = g.folk.touches.find((o) => o.work === f.work.id); if (t) walk(t.x - 2, t.z + 2); pass(8, 'deciding'); lendHand(g, i % 3); }
      if (taleNow(s)) { pass(6, 'deciding'); replyTo(g, i % 3); }
      if (arcNow(s)) { pass(8, 'deciding'); goOn(g, i % 2); }
      { const t = g.folk.touches.find((o) => o.door); if (t && (onStep(s) || mayKnock(s))) { walk(t.x, t.z); pass(6, 'deciding'); if (callNow(s)) answerCall(g, i % 2); takeBack(g); knock(g); const o = couldLeave(s)[0]; if (o) leave(g, o.id); } }
      // Leads the water to the lake once, hangs a few chimes, and answers whatever comes back.
      // Something on the lathe, for whoever lives here.
      if (s.known.lathe && !s.turned.length) { try { if (!s.buildings.some((o) => o.type === 'lathe')) build('lathe', 'pine'); get('birch_log', 1); const p = beginPiece('birch'); for (let k = 0; k < 14; k++) cutPiece(p, 3 + k % 10, 3 + rnd() * 5, 0.5); pass(40, 'deciding'); finish(g, p, Object.keys(s.folk.who)[0] ?? null); first('lathe', 'something from the lathe'); } catch { /* later */ } }
      // The play, from the first scene to the last line.
      if (s.folk.play?.up) { const t = g.folk.touches.find((o) => o.stage); if (t) walk(t.x, t.z); for (const q of script(s)) { first(`scene ${q.id}`, `on the stage: ${q.b.slice(0, 60)}`); pass(9, 'deciding'); } endPlay(g, ['more', 'food', 'quiet', 'thanks'][s.folk.play.n % 4]); }
      // Who was it? Asked one by one, whoever it was.
      if (s.folk.trace && !s.folk.trace.done && lookAtTrace(g)) { first(`trace ${s.folk.trace.id}`, 'somebody has been here'); pass(8, 'deciding'); for (const id of [...Object.keys(s.folk.who), 'cat']) { const r = accuse(g, id); if (!r) continue; first(`trace said ${r.saw ?? r.line}`, `asked ${id}: ${(r.saw ?? r.line).slice(0, 50)}`); pass(14, 'walking'); if (r.yes) break; } }
      // A colour, on the cabin; another one, days later.
      if (s.known.dye_pot && (!s.paint.last || (s.paint.known && s.time.day > s.paint.day + 6))) { if (!s.buildings.some((o) => o.type === 'dye_pot')) build('dye_pot', null); const d = dyesFor(s), pot = newPot(); for (let k = 0; k < 2 && d.length; k++) putIn(g, pot, d[Math.floor(rnd() * d.length)].id); pot.turns = 3 + rnd() * 5; pass(35, 'deciding'); const q = keepPot(g, pot), c = s.buildings.find((o) => o.type === 'cabin'); if (q && c && brushOn(g, c, false, q.c)) first(`paint ${q.c}`, `the cabin, painted with ${q.of.join(' and ')}`); }
      // Back and forth with whoever lives downstream, and then it may stand.
      if (s.known.lathe && maySend(g)) { get('oak_log', 1); const p = beginPiece('oak'), slope = rnd() - 0.5; p.r = p.r.map((_, i) => Math.max(2, Math.min(10, 6 + slope * (i - 8) + rnd()))); p.off = 20; pass(40, 'deciding'); if (sendPart(g, p)) first(`pair ${s.pairs.at(-1).first}:${s.pairs.at(-1).parts.length}`, 'a part down the brook'); }
      else if (canStand(pairNow(s)) && pairNow(s).parts.length >= 6) letStand(g);
    // The day after, a wheel with a cog and something beside it; later a few more things.
      if (s.known.little_wheel && (g.state.wheeled ?? 0) < 5) { const n = s.wheeled ?? 0, w = s.buildings.find((o) => o.type === 'little_wheel'); try { if (!w) build('little_wheel', 'pine'); else build(['cog', 'planter', 'birdhouse', 'bench'][n - 1] ?? 'cog', 'pine', false, { x: w.x, z: w.z }); } catch { /* no room */ } Object.defineProperty(s, 'wheeled', { value: n + 1, writable: true, configurable: true, enumerable: false }); pass(6, 'deciding'); }
      if (s.brook) { const b = s.brook, W = g.terrain.W, go = () => { walk(b.spring % W, Math.floor(b.spring / W)); }; if (!b.links.length) { go(); const w = wayToLake(g); if (w) { dig(g, w); for (let k = 0; k < 4; k++) if (w[k * 2 + 1]) chime(g, w[k * 2 + 1], Math.floor(rnd() * 8)); pass(40, 'deciding'); g.fleet.launch(); first('brook', 'the brook runs to the lake'); } } else if (mailNow(s)) { go(); readIt(g); pass(15, 'deciding'); if (i % 2) hangTheirs(g); answerMail(g, i % 2 ? 'tell' : 'keep'); sendOn(g); g.fleet.launch(); } }
      const q = question(s); if (q) answer(g, i % q.ways.length);
      for (const t of g.folk.touches.filter((o) => o.use && unseen(s).some(([w]) => w === o.use))) { walk(t.x, t.z); const r = lookAtUse(g, t.use); if (r?.fresh) first(`use ${r.who} ${r.id}`, `in use: ${r.says}`); pass(4, 'deciding'); }
      const v = g.folk.list.filter((o) => o.state !== 'in')[i % Math.max(1, g.folk.list.length)]; if (v && i % 2) { walk(Math.floor(v.x), Math.floor(v.z)); g.visitors.greet(v); pass(8, 'deciding'); v.talk = 0; }
      if (g.folk.today && !g.folk.today.done) for (const t of g.folk.touches.filter((o) => o.today)) { walk(t.x, t.z); g.folk.tapToday?.(t); pass(3, 'deciding'); }
      if (i % 6 === 2) { const c = boardOf(s).open.find((q) => gradedOk(s, q) && !growsElsewhere(s, q.wants).length); if (c) try { for (const [id, n] of Object.entries(c.wants)) get(id, n); fulfil(g, c.id); } catch { setAside(g, c.id); } }
      if (i % 9 === 4) chop(['pine', 'birch', 'oak', 'cedar']);
      const st = g.terrain.start; walk(st.x + Math.round((rnd() - 0.5) * 30), st.z + Math.round((rnd() - 0.5) * 30)); pass(12, 'waiting');
    }
  }
  const all = [0, ...news.map((e) => e[0]).sort((a, b) => a - b)];
  const gaps = all.slice(1).map((t, i) => ({ from: all[i], min: (t - all[i]) / 60 })).sort((a, b) => b.min - a.min);
  return { state: g.state, tells, open, fresh, left: { ...g.state.inventory }, seed, goals, news, told, tools, gaps, spent, felled, minutes: g.state.playTime / 60, missing: GOALS.filter((q) => !g.state.goalsDone[q.id]).map((q) => q.id) };
}

if (process.argv[1]?.endsWith('pacing.mjs')) {
  const seeds = process.argv[2] ? [+process.argv[2]] : [12345, 7, 77, 2024, 31337], runs = [];
  for (const s of seeds) { try { runs.push(play(s, +(process.env.AFTER ?? 0))); } catch (e) { console.log(`seed ${s}: ${process.env.STACK ? e.stack : e.message}`); process.exitCode = 1; } }
  const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  console.log('minutes from one goal to the next, median and longest; trees felled for it');
  for (const q of GOALS) {
    const steps = runs.map((r) => { const i = r.goals.findIndex((o) => o.id === q.id); return i < 0 ? null : { m: (r.goals[i].t - (r.goals[i - 1]?.t ?? 0)) / 60, f: r.goals[i].felled - (r.goals[i - 1]?.felled ?? 0), t: r.goals[i].t / 60 }; }).filter(Boolean);
    if (steps.length) console.log(`${q.id.padEnd(16)} ${med(steps.map((o) => o.m)).toFixed(1).padStart(5)} ${Math.max(...steps.map((o) => o.m)).toFixed(1).padStart(5)}  ${String(med(steps.map((o) => o.f))).padStart(3)} trees   at ${med(steps.map((o) => o.t)).toFixed(0)} min`);
  }
  // AFTER=120: two hours on from the last goal.
  for (const r of runs) if (r.fresh.length) {
    const t0 = r.fresh[0][0], end = r.minutes * 60, at = [...r.fresh.map((e) => e[0]), end], gaps = at.slice(1).map((t, i) => [(t - at[i]) / 60, (at[i] - t0) / 60]).sort((a, b) => b[0] - a[0]);
    if (process.env.SHOW) for (const [t, what] of r.fresh) console.log(`   ${((t - t0) / 60).toFixed(1).padStart(6)}  ${what}`);
    const near = r.tells.slice(1).map(([t], i) => t - r.tells[i][0]), most = Math.max(...r.tells.map(([t]) => r.tells.filter(([u]) => u >= t && u < t + 90).length));
    console.log(`seed ${r.seed}: told ${(r.tells.length / ((end - t0) / 720)).toFixed(1)} things a day; ${Math.round(near.filter((d) => d < 45).length / near.length * 100)} % within 45 s of the last; at most ${most} in a minute and a half; waiting for you: ${(r.open.reduce((a, b) => a + b, 0) / r.open.length).toFixed(1)} on average, at most ${Math.max(...r.open)}`);
    if (process.env.TOLD) for (const [t, k, d, h] of r.tells) console.log(`   ${((t - t0) / 60).toFixed(1).padStart(6)}  day ${d} ${h.toFixed(2)}  ${k}`);
    const per = []; for (let h = 0; h < (end - t0) / 1800; h++) per.push(r.fresh.filter(([t]) => t - t0 >= h * 1800 && t - t0 < (h + 1) * 1800).length);
    console.log(`seed ${r.seed}: things never seen before, for each half hour after the goals: ${per.join(', ')}; longest without any: ${gaps.slice(0, 3).map(([m, from]) => `${m.toFixed(1)} min (from ${from.toFixed(0)})`).join(', ')}`);
  }
  for (const r of runs) {
    const total = Object.values(r.spent).reduce((a, b) => a + b, 0);
    console.log(`seed ${r.seed}: ${r.minutes.toFixed(0)} min, ${r.felled} trees; ${Object.entries(r.spent).map(([k, v]) => `${k} ${Math.round(v / total * 100)} %`).join(', ')}; longest without news ${r.gaps.slice(0, 3).map((o) => `${o.min.toFixed(1)} min (from ${(o.from / 60).toFixed(0)})`).join(', ')}${r.missing.length ? ` MISSING ${r.missing}` : ''}`);
  }
}
