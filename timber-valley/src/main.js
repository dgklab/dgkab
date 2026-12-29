// Kinwood – application controller: boot, input, player actions and the loop.
import { FairView } from './ui/fairView.js';
import { facing, middle } from './systems/turning.js';
import { hum, humWord, tuneOf } from './systems/hums.js';
import { FIRST as FIRST_HUM } from './data/hums.js';
import * as THREE from 'three';
import { lookNote } from './systems/note.js';
import { Album, ALBUM_SIZE } from './core/album.js';
import { Views, viewDue, viewName, VIEW_HOUR, VIEW_SIDE } from './core/views.js';
import { gather } from './systems/seasonal.js';
import { writeGreeting, layGreeting } from './systems/greetings.js';
import { sleep, bedtime, morningWords, isBed } from './systems/sleep.js';
import { travelTo, canSail, placeOf } from './systems/travel.js';
import { PLACE_BY_ID } from './data/places.js';
import { plantingSpot } from './systems/nearby.js';
import { offer } from './systems/table.js';
import { markOut, unmark, buildOn } from './systems/outline.js';
import { nearestSpot } from './systems/spots.js';
import { FrameMeter, Sharpness, StartMeter } from './core/pace.js';
import { siteAt } from './systems/restoration.js';
import { CALL } from './data/across.js';
import { Visitors } from './systems/visitors.js';
import { PART, cleanName } from './data/legend.js';
import { PAGE_AT } from './data/notebook.js';
import { Cat } from './systems/cat.js';
import { restSpot, inYard, REST_AFTER, CARRY_FOR } from './systems/rest.js';
import { Game } from './core/game.js';
import { createNewState, importSave as parseImport } from './core/state.js';
import { saveGame, loadGame, hasSave, restoreSnapshot, loadSettings, saveSettings, claim, isElsewhere, bringWorld, copyWorld, listWorlds } from './core/storage.js';
import { World, readyThumbnail } from './world/world.js';
import { currentChapter } from './systems/chapters.js';
import { AudioEngine } from './audio/audio.js';
import { UI } from './ui/ui.js';
import { Title } from './ui/title.js';
import { glyph } from './ui/icons.js';
import { SPECIES_BY_ID } from './data/species.js';
import { BUILDING_BY_ID, BUILDINGS, buildingCost, footprint } from './data/buildings.js';
import { wayOut } from './systems/shutin.js';
import { sitDown } from './systems/diary.js';
import { Notes } from './systems/notes.js';
import { guideFor, someOf } from './systems/guide.js';
import { installErrorLog, logError } from './core/errlog.js';
import { LEVEL_H, planModule, placeModule, turnFurniture, wayToFace, removeModule, standHeight, touchedTiles, DIRS, makeLevels, moduleTransform } from './systems/modules.js';
import { drawPlan, turnPlan, inWood, planHouse, planCost, buildHouse, keepPlan } from './systems/blueprints.js';
import { leaveToTobben } from './systems/waiting.js';
import { kindsSay, rawFor, sourceOf, thing, treesGiving } from './systems/sources.js';
import { shimmerSpots, walkMultiplier, moduleCost } from './systems/perks.js';
import { foleyFor } from './data/foley.js';
import { PATRONS } from './data/commissions.js';
import { Playing, canPlay } from './systems/playing.js';
import { partNow, lendHand, useWork, workWord } from './systems/works.js';
import { WORK_BY_ID } from './data/works.js';
import { taleNow, replyTo } from './systems/tales.js';
import { knock, leave, takeBack, answerCall, onStep } from './systems/door.js';
import { DOOR } from './data/door.js';
import { arcNow, goOn } from './systems/arcs.js';
import { homecoming } from './systems/homecoming.js';
import { question, answer } from './systems/moments.js';
import { STRINGS } from './data/strings.js';
import { lookOn } from './systems/raising.js';
import { lendHands } from './systems/helping.js';
import { iceAt, NOTES } from './systems/ice.js';
import { Fishing, canFish, fishingSpot, waterAt } from './systems/fishing.js';
import { keepTree, lookClosely, tapMeans } from './systems/reading.js';
import { canFell, strike, bestTool, cleanWindow, clearStump, plant, canPlant, treeHp } from './systems/forest.js';
import { FIRST_WORDS, Lessons, knowsAlready } from './systems/lessons.js';
import { answerAsk, callOf } from './systems/callers.js';
import { aimAt, endAt, outlineFor } from './systems/standing.js';
import { tilesOf, moveBuilding, canPlace, leadsAcross, place, demolish, rotateBuilding } from './systems/construction.js';
import { NEIGHBOURS } from './data/neighbours.js';
import { neighboursOf, isFound, wouldHelp, within, TOLD } from './systems/neighbours.js';
import { yardFor, nameOf, answerYard } from './systems/yards.js';
import { workOld, lightFire, feedFire, placeOfOld, duskNow, mayLight, costOn, oldOf, startsOn, stonesAt, oldGlints } from './systems/oldyard.js';
import { PILE, RUIN_BY_ID, STONES } from './data/oldyard.js';
import { haveSupper, ready as tableReady, seated, supperNow, waitsForEvening } from './systems/supper.js';
import { SUPPER as TABLE } from './data/supper.js';
import { mend, nextMend, lightSeen, waitsForDark, mayNotch, notch } from './systems/ember.js';
import { HORSE_AT, canMendHorse, legWoods, mendHorse } from './systems/horse.js';
import { NIGHT_IN } from './data/ember.js';
import { CHAPTER_BY_ID } from './data/chapters.js';
import { cardDue } from './systems/steps.js';
import { GoalCard } from './ui/goalCard.js';
import { hasAll, count, level, isKnown } from './systems/progress.js';
import { RECIPE_BY_ID } from './data/recipes.js';
import { TILE } from './core/worldgen.js';
import { give } from './systems/gifts.js';
import { keepForOffline } from './core/home.js';
import { leading } from './core/leading.js';
import { turnery } from './core/turnery.js';
import { dyeing } from './core/dyeing.js';
import { lookAtTrace, accuse } from './systems/traces.js';
import { staging } from './core/staging.js';
import { marking } from './core/marking.js';
import { isPlay, openPlay } from './systems/play.js';
import { showTour } from './ui/tour.js';
import { loadedTo, loadingDone, loadingSays } from './ui/loading.js';

const $ = (s) => document.querySelector(s);
const WALK_SPEED = 2.7;
const RESTFUL = 20000; // ms without a touch before the picture takes it easier
const GREET = 900; // seconds away before one is greeted; the trees grow all the same

// Settings that change the page itself: text size and reduced motion.
function applyComfort(settings) {
  document.documentElement.style.setProperty('--ts', String(settings.textSize || 1));
  document.body.classList.toggle('reduced', !!settings.reducedMotion);
  document.body.classList.toggle('near-on', !!settings.nearButton);
}

class App {
  constructor() {
    installErrorLog(); keepForOffline();
    this.settings = loadSettings();
    this.mode = 'normal';
    this.path = null; this.action = null; this.chopping = null; this.selected = null;
    this.saveTimer = 0; this.hudTimer = 0;
    this.meter = new FrameMeter(); this.sharp = new Sharpness(); this.began = new StartMeter();
    applyComfort(this.settings);
  }

  // ---------- Boot & title
  boot() {
    loadedTo(0.5);
    if (!this.webglOk()) return loadingSays('Kinwood needs WebGL, which this browser does not offer.');
    // Allow ?autostart for automated testing and demos.
    const q = new URLSearchParams(location.search);
    if (q.has('autostart')) {
      const saved = hasSave() ? loadGame() : null;
      const seed = +q.get('seed') || 12345;
      this.start(saved && !q.has('fresh') ? saved.state : createNewState({ seed, forestName: 'Stillwood Valley' }), false, !saved || q.has('fresh'));
      return;
    }
    const title = new Title(this);
    let view = null; try { view = sessionStorage.getItem('timbervalley.title'); sessionStorage.removeItem('timbervalley.title'); } catch { /* no matter */ }
    title.show(['list', 'new'].includes(view) ? view : 'home', false);
    title.picture();
    // Somebody has sent a play (systems/play.js: On tour).
    if (isPlay(location.hash)) { const play = openPlay(location.hash); history.replaceState(null, '', location.pathname + location.search); if (play) showTour(this, play, listWorlds().length > 0); }
  }
  // Browsers only let sound begin while a tap is being handled.
  wakeAudio() { if (this.audio) return; this.audio = new AudioEngine(this.settings); try { this.audio.start(); } catch (e) { console.warn('audio', e); } }
  webglOk() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
  escape(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  // Growing a world takes a second or two, so it is done while the title screen
  // is being read: the world you will most likely want is made there, unseen
  // (`key` says which, and in what condition), and start() takes it over. If
  // you choose another, that one is made instead, with the same renderer.
  prepare(key, make) {
    if (this.stage?.key === key) return this.stage.done;
    const before = this.stage, stage = { key };
    this.stage = stage;
    stage.done = (async () => {
      const lent = before ? (await before.done.catch(() => null))?.world.retire() ?? null : null;
      const made = make();
      if (!made) { this.lent = lent; return null; }
      const took = this.began.took, t0 = performance.now(); let t = t0; const lap = (what) => { const n = performance.now(); took[what] = n - t; t = n; };
      const { state, fresh = false } = made, away = (Date.now() - (state.savedAt || Date.now())) / 1000;
      const game = new Game(state, this.settings), summary = fresh ? null : game.catchUp(away);
      game.visitors = new Visitors(game); game.cat = new Cat(game); lap('land');
      await new Promise((r) => setTimeout(r, 0)); // let the title screen draw in between
      const world = new World(game, $('#world'), this.settings, lent ?? this.lent); this.lent = null; lap('models');
      await world.warm().catch((e) => console.warn('warming', e)); // it still plays, only less smoothly at first
      lap('programs');
      { const c = currentChapter(state); if (c?.pic) readyThumbnail('building', c.pic[0], 'pine', c.pic[1] ?? null); } // the picture on the goal label; nobody waits for it
      return { ...made, game, summary, world, at: Date.now() };
    })();
    return stage.done;
  }

  start(state, fromBackup, fresh = false, ready = null) {
    this.wakeAudio(); claim();
    const away = (Date.now() - (state.savedAt || Date.now())) / 1000;
    this.game = ready?.game ?? new Game(state, this.settings);
    this.album = new Album(); this.album.load(); this.views = new Views();
    const summary = ready ? ready.summary : fresh ? null : this.game.catchUp(away);
    this.stage = null;
    sitDown(state, away);
    this.settleIn(ready?.world);
    const boot = $('#boot'); loadingDone();
    boot.classList.add('fade');
    setTimeout(() => boot.remove(), 1300);
    this.last = this.beganAt = performance.now();
    requestAnimationFrame((t) => this.loop(t));
    // The first thing in a new world is a letter (data/legend.js). In one from
    // before there were letters, it is waiting when you come back.
    if (fresh && !ready) state.shown.start = 1;
    const post = ready && state.legend.letter === undefined, bring = (done) => { state.legend.letter ??= state.time.day; this.ui.showLetter(PART.letter, done); };
    if (!ready) state.legend.letter ??= state.time.day;
    this.lessons = new Lessons(this.settings.learnt ??= {}); if (knowsAlready(state)) for (const id of ['cabin', 'tree', 'walk', 'look', 'bag', 'build', 'place']) this.lessons.did(id);
    // How long that took, once it is on the screen (“How it went”).
    if (fresh && this.tapped) requestAnimationFrame(() => requestAnimationFrame(() => { state.diary.wait = (performance.now() - this.tapped) / 1000; }));
    if (this.tapped) requestAnimationFrame(() => { this.began.took.wait = performance.now() - this.tapped; });
    const back = () => {
      if (post) bring(() => { if (!fresh && away > GREET && summary) this.welcomeBack(summary); else this.save(); });
      else if (summary && away > GREET) this.welcomeBack(summary);
    };
    if (ready) this.arrive(fresh, back); else back();
    if (fromBackup) this.ui.banner('Restored', 'Your world was recovered from a backup save.', '');
    if (fresh && !ready) setTimeout(() => this.ui.banner(state.forestName, FIRST_WORDS, ''), 1400);
    window.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); this.notes.put(); this.put = Date.now(); } else { this.audio.start(); this.last = performance.now(); if (this.put) this.comeBack((Date.now() - this.put) / 1000); this.put = 0; } });
    window.addEventListener('pagehide', () => { this.save(); this.notes.put(); });
    let store = null; try { store = localStorage; } catch { /* private mode */ }
    this.notes = new Notes(store); for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(e, () => { this.touched = performance.now(); }, { capture: true, passive: true });
    this.save();
    window.__timberValley = this; // handy for debugging and automated tests
  }

  // Into the world (ui/title.js is the other half): the view draws back from the
  // forester, and in a new world a line is said before the buttons come. A tap
  // is enough to be there at once.
  arrive(fresh, then) {
    if (this.settings.reducedMotion || this.hurried) { if (fresh) this.ui.banner(this.game.state.forestName, FIRST_WORDS, ''); then(); return; }
    this.world.arrive(fresh ? 5.6 : 2.4); if (fresh) this.world.character.wave = 0.8;
    this.coming = { t: fresh ? 6.2 : 2.2, after: then, say: fresh ? 0.9 : 0 }; this.ui.quiet(' ', '');
    const c = this.coming; if (fresh) setTimeout(() => { if (this.coming === c) this.firstWords(c); }, 1600); setTimeout(() => { if (this.coming === c) this.endArrival(); }, c.t * 1000 + 900); // on a slow device too
  }
  updateArrival(dt) {
    const c = this.coming; if (!c) return;
    if (c.say && (c.say -= dt) <= 0) this.firstWords(c, true);
    if ((c.t -= dt) <= 0) this.endArrival();
  }
  firstWords(c, now = false) { if (c.say || now) { c.say = 0; this.ui.quiet(FIRST_WORDS, this.game.state.forestName); } }
  endArrival() { const c = this.coming; if (!c) return false; this.coming = null; this.world.hurry(); this.ui.quiet(null); c.after(); return true; }
  // One line at a time, and only when nothing else is to be read.
  updateLessons(dt) {
    const s = this.game.state, c = this.lessons; if (!c || this.home) return this.ui.lesson(null);
    const felled = Object.values(s.stats.felled).reduce((n, k) => n + k, 0), placing = this.mode === 'place';
    if (this.chopping) this.lessonDid('tree'); if (s.poi.old_cabin) this.lessonDid('cabin'); if (s.buildings.length) { this.lessonDid('build'); if (!placing) this.lessonDid('place'); } if (this.ui.panel === 'bag') this.lessonDid('bag'); if (placing || this.ui.panel === 'build') this.lessonDid('build');
    const free = !this.quiet && !this.ui.bannerBusy && !this.ui.panel && !this.chopping && !this.ui.harvest.now && !this.ui.root.querySelector('.modal, .find, .ctx:not(.hidden)') && (placing || this.mode === 'normal');
    this.ui.lesson(!this.settings.showGoals ? null : c.update(dt, { felled, built: s.buildings.length, placing, canBuild: !oldOf(this.game, 'workbench') && hasAll(s, buildingCost(BUILDING_BY_ID.workbench)), light: !!this.hint?.tree?.sp, place: !!this.hint?.tree && !this.hint.tree.sp && this.game.currentGoal()?.id === 'g_cabin_ruin', touch: matchMedia('(pointer: coarse)').matches }, free));
  }
  // The card of the big goal one has come to (systems/steps.js, ui/goalCard.js):
  // when the hands are free, never two things at once, and each of them once.
  updateGoalCard(dt) {
    this.ui.big?.update(dt);
    // After the first card: the forester and the cabin in one picture, until one sets out.
    const v = this.bothInView; if (v && (v.t -= dt) <= 0) { this.bothInView = null; const p = this.game.state.player; if (!this.path && this.mode === 'normal') { this.world.gliding = { ...(this.world.gliding ?? { zoom: this.world.zoomTarget }) }; const zoom = this.world.gliding.zoom; this.world.glide((p.x + v.at.x + 0.5) / 2, (p.z + v.at.z + 0.5) / 2 + 1, 1e6); this.world.zoomTarget = this.world.gliding.zoom = zoom; } }
    if ((this.cardWait = (this.cardWait ?? 1) - dt) > 0) return; this.cardWait = 0.5; this.ui.refreshStep();
    this.ui.goal.classList.toggle('nudge', !this.ui.big && !this.quiet && this.mode === 'normal' && !this.chopping && !this.path && performance.now() - (this.touched ?? 0) > 45000); // standing still: it glows a little
    const s = this.game.state; if (this.home || this.game.guest || document.hidden || !this.settings.showGoals || this.ui.big || s.legend.letter === undefined) return;
    if (this.ui.panel || this.quiet || this.raising || this.ui.bannerBusy || !this.handsFree() || this.world.gliding || this.ui.harvest.now || this.ui.root.querySelector('.find, .ctx:not(.hidden)') || this.ui.goal.classList.contains('open')) return;
    const c = cardDue(s), at = c && aimAt(this.game, c.id); if (!at) return this.updateNight(s);
    this.audio.discover(); this.haptic('light');
    this.ui.big = new GoalCard(this.ui, { ...c, pic: CHAPTER_BY_ID[c.id].pic, at, go: 'Show me', onGo: () => { this.pointed = null; this.hintTimer = 0; if (c.first) this.bothInView = { at, t: 1.3 }; } }); s.shown[c.id] = 1; this.save();
  }
  // The first night, before there is a bed anywhere: a blanket is offered once.
  updateNight(s) {
    if (s.shown.night || (s.place ?? 'vale') !== 'vale' || !s.poi.old_cabin || s.time.t < 0.83 && s.time.t > 0.12 || waitsForDark(s)) return;
    const at = this.game.terrain.pois.old_cabin, q = s.mend?.roof ? NIGHT_IN.roof : NIGHT_IN.fire; s.shown.night = 1; this.save(); if (s.stats.nights || s.buildings.some((b) => b.type === 'cabin') || s.modules.some((m) => isBed(m.m))) return;
    this.ui.big = new GoalCard(this.ui, { id: 'night', title: q.title, line: q.line, at, go: 'Sleep', no: 'Stay up', onGo: () => this.sleep(null, false, { words: q.words, at }) });
  }
  // The first evening there is a light in Ember’s window, somebody sees it.
  updateLight(dt) {
    if (this.home || (this.lightWait = (this.lightWait ?? 3) - dt) > 0) return; this.lightWait = 3;
    if (this.ui.panel || this.mode !== 'normal' || this.chopping || this.mending || this.ui.big) return;
    const r = lightSeen(this.game); if (!r) return; const a = this.game.state.across?.at; if (r.by === 'far' && a && this.handsFree()) this.world.glide(a[0] + 0.5, a[1] + 0.5, 4.2);
    this.ui.tell('ember', 'Ember’s cabin', r.line[0], r.line[1]); this.save();
  }
  // A kind of tree is wanted that was not wanted a moment ago: the ones close by
  // stir and shine, once. The light stands by one of them all the while.
  pointAtKind() {
    const sp = this.hint?.tree?.sp; if (!sp) return; // while one is busy with something else it is still the same kind
    if (sp === this.pointed || this.quiet || this.ui.panel || this.mode !== 'normal' || this.chopping || this.ui.root.querySelector('.modal, .find:not(.small)')) return;
    const list = someOf(this.game, sp); if (!list.length) return; // far away: when one gets there
    this.pointed = sp; this.world.forest.stir(list);
  }
  // “What gives me this?”: the trees that do are lit up, until one has enough of it or puts it out.
  showGiving(id, need = null) {
    const g = this.game, s = g.state; if (g.guest || this.home) { this.ui.toastNote('That is for when you are at home in your own woods'); return; }
    if (need !== null && !Object.keys(rawFor(s, id, need)).length) need = null; // enough of it: one only wonders
    const src = sourceOf(s, id, need), { near, first, far, tooHard } = treesGiving(g, src), met = src.sp.filter((k) => s.journal[`species:${k}`] !== undefined), kinds = met.length ? kindsSay(met) : 'a kind of tree you have not met yet';
    this.ui.close(true); this.exitMode(); this.stopChopping(); this.select(null); this.ui.goal.classList.remove('open'); this.stopGiving();
    if (!first) { this.ui.toastNote(`${thing(id)} comes from ${kinds}. None is grown here just now`); return; }
    this.giving = { src, need }; this.world.forest.light(near); this.world.forest.stir(near.slice(0, 7)); this.haptic('light');
    this.ui.showLit(src, thing(id).toLowerCase().includes(kinds) ? thing(id) : `${thing(id)}: ${kinds}`); this.ui.say(`${thing(id)} comes from ${kinds}. ${near.length ? `${near.length} lit up close by` : 'The nearest is further off'}`);
    if (tooHard) this.ui.toastNote('These take a better axe than yours');
    else if (src.rare) this.ui.toastNote('A rare grain. Ancient and golden trees always hide one');
    if (far) { this.lookAt([first.x, first.z]); this.world.forest.light([first]); this.ui.toastNote('The nearest one is over here'); }
  }
  stopGiving() { if (!this.giving) return; this.giving = null; this.world.forest.light([]); this.world.forest.quietDown(); this.ui.showLit(null); }
  updateGiving() {
    const q = this.giving; if (!q) return; if (this.home || this.game.guest) { this.stopGiving(); return; }
    if (q.need !== null && !Object.keys(rawFor(this.game.state, q.src.id, q.need)).length) { this.stopGiving(); this.ui.toastNote(`That is enough for ${thing(q.src.id)}`); return; }
    const { near, first } = treesGiving(this.game, q.src); this.world.forest.light(near.length ? near : first ? [first] : []);
  }
  // Leave this one to Tobben, now or when it is older.
  askTobben(tree) { this.stopChopping(); this.path = null; this.action = null; this.walkTarget = null; this.select(tree); this.ui.showContext('tree', tree, { tobben: true }); }
  leaveTree(tree, id) {
    if (!leaveToTobben(this.game, tree, id)) return; const name = SPECIES_BY_ID[tree.sp].short.toLowerCase();
    this.select(null); this.audio.pickup(id ? 3 : 0); this.haptic('light'); this.save();
    this.ui.toastNote(!id ? `The ${name} is yours again` : id === 'now' ? `Tobben will see to the ${name}` : `Tobben will fell the ${name} when it is ${id === 'prime' ? 'in its prime' : id}`);
  }
  lessonDid(id) { if (this.lessons?.did(id)) saveSettings(this.settings); }

  // Everything that is seen and touched, for the place the game is in now.
  settleIn(world = null) {
    this.sat = null;
    if (!world) { this.game.visitors = new Visitors(this.game); this.game.cat = new Cat(this.game); }
    this.world = world ?? new World(this.game, $('#world'), this.settings);
    this.ui = new UI($('#ui'), this);
    this.sharp.reset(); // another place, another load
    this.computeWaterDistance();
    this.bindInput();
    this.bindGameFx();
    this.fishing = null;
    this.world.character.setTool(bestTool(this.game.state).id);
  }

  // Take the boat to another valley. The picture fades, the other place is
  // set up behind it, and everything here waits as it is.
  sail(id) {
    const state = this.game.state, to = PLACE_BY_ID[id];
    if (this.sailing || this.home || !canSail(state)) return;
    return this.cross(to.name, () => {
      const trip = travelTo(state, id);
      return { state, since: trip.since, words: [trip.first ? 'A new valley' : 'Ashore again', to.name, to.line] };
    });
  }
  // Go and see somebody else's valley (systems/visits.js), and come home. The
  // world at home waits in memory and in the save, and neither is touched.
  visit(there) {
    if (this.sailing || this.home) return;
    return this.cross(there.forestName, () => {
      this.home = { state: this.game.state, left: performance.now(), tune: tuneOf(this.game) };
      return { state: there, guest: true, words: ['A visit', there.forestName, 'Walk about as you like. Nothing you do here changes anything.'] };
    });
  }
  goHome() {
    if (this.sailing || !this.home) return;
    const { state, left } = this.home;
    return this.cross(state.forestName, () => { this.home = null; return { state, since: (performance.now() - left) / 1000, words: ['Home again', state.forestName, ''] }; });
  }
  // Sleep until morning (systems/sleep.js), behind the same soft dark.
  async sleep(bed = null, there = false, first = null) {
    if (this.sailing || this.home || !bedtime(this.game.state)) return;
    // Your own bed: walk up to it first, if there is a way.
    const p = this.game.state.player, c = this.world.character;
    if (bed && !there && (p.lv || 0) === bed.lv && Math.hypot(bed.x + 0.5 - p.x, bed.z + 0.5 - p.z) > 1.5) {
      const goals = DIRS.map(([dx, dz]) => [bed.x + dx, bed.z + dz, bed.lv]).filter(([x, z, l]) => makeLevels(this.game).passable(x, z, l) && !this.game.modules.wallOn(bed.x, bed.z, x, z, l));
      const path = goals.length && !shut ? this.game.path(p.x, p.z, goals, p.lv) : null;
      if (path) { this.ui.hideContext(); this.setPath(path, { type: 'sleep', bed }, null); return; }
    }
    this.sailing = true;
    const quick = this.settings.reducedMotion, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    this.exitMode(); this.stopChopping(); this.select(null); this.ui.hideContext(); this.ui.close();
    this.path = null; this.action = null; this.walkTarget = null; this.carry = null; this.world.character.setCarry(null);
    const veil = document.createElement('div');
    veil.className = 'veil'; veil.setAttribute('role', 'status'); veil.innerHTML = '<p>Good night</p>';
    try {
      if (bed && (p.lv || 0) === bed.lv && Math.hypot(bed.x + 0.5 - p.x, bed.z + 0.5 - p.z) <= 1.5) {
        const t = moduleTransform(bed);
        c.targetHeading = t.ry; c.seat = { x: t.x, z: t.z, y: t.y }; c.setRest('bed'); this.resting = { kind: 'bed' }; this.idle = 0;
        await wait(quick ? 300 : 2200);
      }
      document.body.appendChild(veil);
      await wait(30); veil.classList.add('on'); await wait(quick ? 60 : 900);
      this.paused = true;
      const night = sleep(this.game);
      const by = first && this.nearTo(first.at); if (by) { Object.assign(p, { x: by[0] + 0.5, z: by[1] + 0.5 }); this.world.recenter(); }
      if (night) this.save();
      await wait(quick ? 700 : 900);
      if (night) veil.innerHTML = `<div><p>Good morning${this.game.state.forester ? `, ${this.escape(this.game.state.forester)}` : ''}</p><small>${this.escape(first?.words ?? morningWords(night))}</small></div>`;
    } finally { this.paused = false; this.sailing = false; this.last = performance.now(); }
    await wait(1900); veil.classList.remove('on'); await wait(900); veil.remove();
    if (this.resting?.kind === 'bed') { await wait(quick ? 0 : 700); this.resting = null; c.setRest(null); c.seat = null; }
  }
  // The closest tile beside a place that one can walk to, or null.
  nearTo({ x, z }) {
    const p = this.game.state.player, r = [[0, 2], [1, 2], [-1, 2], [2, 1], [2, 0], [-2, 1], [-2, 0], [0, 3], [2, 2]].map(([a, b]) => [x + a, z + b]).filter(([a, b]) => this.game.walkable(a, b));
    return r.find((q) => this.game.path(p.x, p.z, [q])) ?? null;
  }
  async cross(name, go) {
    this.sailing = true;
    const quick = this.settings.reducedMotion;
    this.exitMode(); this.stopChopping(); this.select(null); this.ui.hideContext(); this.ui.close();
    this.path = null; this.action = null; this.walkTarget = null; this.carry = null; this.hint = null; this.shimmer = null;
    const veil = document.createElement('div');
    veil.className = 'veil'; veil.setAttribute('role', 'status');
    veil.innerHTML = `<p>${this.escape(name)}</p>`;
    document.body.appendChild(veil);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(30); veil.classList.add('on'); await wait(quick ? 60 : 900);
    try {
      this.paused = true;
      this.save(); // as it was on leaving, should anything go wrong on the way
      const trip = go();
      this.wires.abort(); this.world.dispose();
      const old = $('#ui'); old.replaceWith(old.cloneNode(false));
      this.game = new Game(trip.state, this.settings, { guest: !!trip.guest });
      if (trip.since) this.game.growFor(trip.since);
      this.settleIn();
      this.save();
      this.last = performance.now();
      const did = this.game.across?.awayLine(); setTimeout(() => this.ui.tell('arrival', ...(did ? [...trip.words.slice(0, 2), did] : trip.words)), 1200);
    } catch (e) {
      // The save from before the crossing is untouched: start from it.
      this.leaving = true;
      console.error(e); logError(e, 'sail'); this.leave(); return;
    } finally { this.paused = false; this.sailing = false; }
    await wait(quick ? 60 : 500); veil.classList.remove('on'); await wait(900); veil.remove();
  }

  // The view rests on what has happened, and a few words lie under it
  // (systems/homecoming.js). News waits until it has been read.
  welcomeBack(s) {
    const who = this.game.state.forester, { lines, thread, at } = homecoming(this.game.state, s), e = (q) => this.escape(q);
    const el = document.createElement('div');
    el.className = 'modal back';
    el.innerHTML = `<div class="modal-card"><h3>Welcome back${who ? `, ${e(who)}` : ''}</h3>${lines.map((l) => `<p>${l.wrote ? `<i>“${e(l.wrote)}”, said the note on your door.</i><br>` : ''}${e(l.says)}</p>`).join('')}<p class="thread">${e(thread.replace(/([^.?!…”])$/, "$1."))}</p><button class="btn-primary">Into the forest</button></div>`;
    if (at) { // a glimmer now and then, so that one sees which it is
      // Beside the words: above them upright, to the right of them sideways.
      const a = this.world.azimuthTarget, tall = innerWidth < innerHeight, down = tall ? 2.4 : 0.8, left = tall ? 0 : 3.2;
      this.world.glide(at.x + Math.sin(a) * down - Math.cos(a) * left, at.z + Math.cos(a) * down + Math.sin(a) * left, 1e6, 1.5);
      const glint = () => { if (!el.isConnected) return; this.world.particles.sparkle(new THREE.Vector3(at.x, this.world.heightAt(at.x, at.z) + 0.9, at.z), '#ffe9a8', 14); setTimeout(glint, 2600); }; setTimeout(glint, 1300);
    }
    el.addEventListener('click', () => { el.remove(); if (at) this.world.endGlide(); });
    $('#ui .banner')?.remove(); $('#ui').appendChild(el); this.ui.say(`Welcome back. ${lines.map((l) => l.says).join(' ')} ${thread}`);
  }
  // Put away and taken out again without having been closed, as one does with a
  // phone: the time has passed here all the same.
  comeBack(seconds) {
    const g = this.game; if (seconds < 90 || g.guest || this.fair || this.paused || this.sailing || this.home || this.coming) return null;
    this.stopChopping(); this.path = null;
    const summary = g.catchUp(seconds); this.last = performance.now();
    if (summary && seconds > GREET) { this.ui.close(true); this.ui.hideContext(); this.ui.finds.close(); this.welcomeBack(summary); }
    this.save(); return summary;
  }

  computeWaterDistance() {
    const t = this.game.terrain;
    const d = new Float32Array(t.W * t.H).fill(99);
    const q = [];
    for (let i = 0; i < t.W * t.H; i++) if (t.tiles[i] === TILE.WATER && t.region[i] === 2) { d[i] = 0; q.push(i); }
    for (let k = 0; k < q.length; k++) {
      const i = q[k], x = i % t.W, z = (i / t.W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= t.W || nz >= t.H) continue;
        const ni = nz * t.W + nx; if (d[ni] > d[i] + 1) { d[ni] = d[i] + 1; q.push(ni); }
      }
    }
    this.waterDist = d;
    // Distance to the stream specifically (the sea is quieter).
  }

  // ---------- Effects driven by game events
  bindGameFx() {
    const g = this.game, a = this.audio, w = this.world;
    g.on('strike', ({ tree, clean, tool }) => {
      const sp = SPECIES_BY_ID[tree.sp];
      if (tool.motion === 'saw') a.saw(foleyFor(sp.id)); else a.chop(foleyFor(sp.id), tool.sound === 'steel' ? 'steel' : 'stone', clean);
      if (!this.settings.reducedMotion) {
        const p = this.game.state.player;
        const d = Math.hypot(tree.x + 0.5 - p.x, tree.z + 0.5 - p.z) || 1;
        // Only a clean strike is felt in the picture, and barely.
        if (clean) w.nudge({ x: (tree.x + 0.5 - p.x) / d, z: (tree.z + 0.5 - p.z) / d }, 0.022);
      }
      if (clean) {
        const p = w.project(w.forest.meshes.get(tree.id)?.position.clone().setY(this.game.heightAt(tree.x + 0.5, tree.z + 0.5) + 1.2) ?? w.character.group.position);
        this.ui.strikeWord(p.x, p.y, ['Clean strike', 'Lovely', 'Clean cut', 'Just so'][Math.floor(Math.random() * 4)]);
      }
      this.haptic(clean ? 'medium' : 'light');
    });
    g.on('fx', (e) => {
      const { type, tree } = e;
      const pl = this.game.state.player; if (tree?.quiet && Math.hypot(tree.x - pl.x, tree.z - pl.z) > 12) return; // somebody else, far away
      if (type === 'creak') a.creak();
      if (type === 'thud') { a.thud(); this.haptic('heavy'); }
      if (type === 'pickup') { a.pickup(this.gathered = ((this.gathered ?? -1) + 1) % 5); if (e.id) { this.ui.harvest.came(e.id); this.haptic('light'); } }
    });
    g.on('felled', (e) => {
      const { tree, figured } = e; this.gathered = -1; if (!this.roundFelled(e) || !e.plain) this.ui.harvest.begin(e);
      if (figured) setTimeout(() => { w.particles.sparkle(w.character.group.position.clone().setY(w.character.group.position.y + 0.8), '#ffe9a8', 26); }, 3400);
      if (this.selected === tree) this.select(null);
      // Shoulder a log of this tree to carry home (see updateLife).
      setTimeout(() => { if (!this.chopping && !inYard(this.game.state, this.game.state.player.x, this.game.state.player.z)) { this.carry = { t: 0 }; w.character.setCarry(SPECIES_BY_ID[tree.sp].bark); } }, 4000);
      this.save();
    });
    g.on('hail', () => { this.ui.tell('friends', 'Across the stream', 'Somebody is waving', 'By a kiln over there. Tap them to call across.', { still: () => !g.state.across?.met && !g.state.across?.over }); this.audio.pluck?.(520, 0.05, this.audio.sfx, 0.3); });
    g.on('crossing', () => this.ui.toastNote('Tobben is on his way'));
    g.on('crossed', ({ v, line }) => {
      this.haptic('success'); this.audio.success(); this.save(); const p = g.state.player;
      if (this.mode === 'normal' && !this.ui.panel && !this.chopping && !this.fishing && !this.playing && Math.hypot(p.x - v.x, p.z - v.z) < 8) { this.path = null; this.action = null; this.select(null); this.face({ x: Math.floor(v.x), z: Math.floor(v.z) }); this.ui.showContext('person', { patron: v.patron, line, v }); }
      else this.ui.tell('friends', 'Over the bridge', 'Tobben has come across', `“${line}”`);
      this.ui.refreshGoal();
    });
    g.on('setOut', ({ tree }) => { if (!this.settings.reducedMotion) w.forest.fromHand(tree); w.soil.turn(tree.x, tree.z); });
    g.on('table', () => { this.ui.tell('ember', TABLE.told.kicker, TABLE.told.title, TABLE.told.line, { still: () => supperNow(this.game.state) }); this.ui.refreshGoal(); this.save(); });
    g.on('pot', ({ line }) => { this.audio.pluck?.(392, 0.05, this.audio.sfx, 0.3); if (line) this.ui.toastNote(line); this.save(); });
    g.on('basket', () => { this.ui.refreshGoal(); this.save(); });
    g.on('cameOfAge', ({ tree, id }) => { this.ui.toastNote(`The ${SPECIES_BY_ID[tree.sp].short.toLowerCase()} you left to Tobben is ${id === 'prime' ? 'in its prime' : id} now`, true); this.save(); });
    g.on('brought', ({ sp, n, first, left, rare }) => { const what = `${n} ${SPECIES_BY_ID[sp].short.toLowerCase()} logs${rare ? ` and some ${SPECIES_BY_ID[sp].figured.name}` : ''}`; if (first) this.ui.tell('friends', 'From Tobben', what, 'By your rack.'); else this.ui.toastNote(`Tobben has brought ${what}`); this.save(); });
    // Logs that arrive while a list is open are counted in it at once.
    for (const e of ['brought', 'basket', 'sawToMarks']) g.on(e, () => { if (['craft', 'build', 'bag', 'board', 'trade'].includes(this.ui.panel)) this.ui.rerender(); });
    g.on('sawToMarks', ({ by, n, logs, left }) => { const name = PATRONS[by].name.replace('Old ', ''); this.ui.tell('friends', 'This morning', `${name} has seen to ${n === 1 ? 'one' : 'two'} of the trees you marked`, `${logs} logs, by your wall${left ? `. ${left} still marked` : ''}.`); this.save(); });
    g.on('neighbours', ({ a: one, b: two }) => {
      for (const b of [one, two]) { const [bw, bd] = footprint(BUILDING_BY_ID[b.type], b.rot), x = b.x + bw / 2, z = b.z + bd / 2; w.particles.sparkle(new (w.character.group.position.constructor)(x, this.game.heightAt(x, z) + 1, z), '#ffe9a8', 16); }
      a.sparkle(); this.save();
    });
    g.on('movedIn', ({ id, building: b }) => { const V = w.character.group.position.constructor; w.particles.sparkle(new V(b.x + 1, this.game.heightAt(b.x + 1, b.z + 1) + 1.6, b.z + 1), '#ffe9a8', 30); a.success(); w.character.cheer = 1.2; this.save(); });
    g.on('grew', () => this.save());
    g.on('ownTimber', ({ building: b }) => setTimeout(() => this.ui.toastNote(`You planted this ${SPECIES_BY_ID[b.mat].short.toLowerCase()} on day ${b.sown + 1}`, true), 900));
    g.on('built', ({ building: b }) => { // put together piece by piece (world/raising.js), with the forester at it
      const it = w.buildings.items.get(b.id); this.save(); if (!it?.raising || this.settings.reducedMotion) { a.build(); this.haptic('medium'); return; }
      const [bw, bd] = footprint(BUILDING_BY_ID[b.type], b.rot);
      this.raise({ id: b.id, x: b.x + bw / 2, z: b.z + bd / 2, r: Math.max(bw, bd) }, it.raising.lasts, bw * bd >= 4 && tilesOf(BUILDING_BY_ID[b.type], b.x, b.z, b.rot), () => !!w.buildings.items.get(b.id)?.raising);
    });
    w.buildings.onLand = (it, n) => { a.knock(it.raise, n); if (it.raise < 0.3 && Math.random() < 0.5) w.particles.dustPuff(it.group.position.clone(), '#d8cdb8', 3, 0.2); };
    w.buildings.onRaised = (it) => { if (this.settings.reducedMotion) return; a.raised(); this.haptic('medium'); if (this.raising && this.raising.id === (it.poi ?? it.building.id)) this.stands(); };
    // A house of one’s own pieces, and Ember’s cabin: the same, and only what is new comes down (world/raising.js).
    w.modules.onLand = (k, n) => a.knock(k, n); w.modules.onRaised = () => { if (this.raising?.id === 'house') { a.raised(); this.haptic('medium'); this.stands(); } };
    g.on('houseBuilt', ({ modules: l }) => {
      const r = w.modules.raising, xs = l.map((q) => q.x), zs = l.map((q) => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, z0 = Math.min(...zs), z1 = Math.max(...zs) + 1; if (!r || this.settings.reducedMotion || l.length < 6) return;
      this.raise({ id: 'house', x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.max(x1 - x0, z1 - z0) }, r.lasts, [...new Map(l.filter((q) => !q.lv).map((q) => [`${q.x},${q.z}`, [q.x, q.z]])).values()], () => w.modules.raising === r);
    });
    // The ground greens over a little each time: a few motes rise.
    g.on('restored', ({ site }) => { const V = w.character.group.position.constructor; for (let i = 0; i < 4; i++) { const x = site.x + 0.5 + Math.cos(i * 1.6) * 1.8, z = site.z + 0.5 + Math.sin(i * 1.6) * 1.8; w.particles.sparkle(new V(x, this.game.heightAt(x, z) + 0.6, z), '#e9f7c8', 14); } this.save(); });
    g.on('golden', ({ tree }) => {
      const at = new (w.character.group.position.constructor)(tree.x + 0.5, this.game.heightAt(tree.x + 0.5, tree.z + 0.5) + 1.6, tree.z + 0.5);
      w.particles.sparkle(at, '#ffd36a', 22); a.sparkle();
      this.ui.toastNote(`A planted ${SPECIES_BY_ID[tree.sp].short.toLowerCase()} has grown golden`, true);
    });
    g.on('planted', ({ tree }) => { a.plant(this.settings.reducedMotion ? 0 : 0.5); if (!this.settings.reducedMotion) w.forest.fromHand(tree); w.soil.turn(tree.x, tree.z); w.particles.dustPuff(new (w.character.group.position.constructor)(tree.x + 0.5, this.game.heightAt(tree.x + 0.5, tree.z + 0.5), tree.z + 0.5), '#8a6a48', 6, 0.12); });
    g.on('jobStarted', ({ recipe }) => this.goWork(recipe.station));
    g.on('crafted', ({ recipe }) => { if (recipe.station !== 'hand') a.pickup(2); this.save(); });
    g.on('floatDown', () => this.audio.plop(0.5));
    g.on('nibble', () => { this.world.fishing.nibble(); this.audio.plop(0.25); });
    g.on('bite', () => { this.audio.plop(0.8); this.audio.plop(0.6, 0.16); this.haptic('medium'); this.ui.showContext('fishing', this.fishing); });
    g.on('caught', ({ catch: c }) => { const f = this.fishing.float; this.world.fishing.ring(f[0], f[1], 1.2); this.audio.plop(1); this.audio.pluck(440 * 2 ** ((c.letter ? 9 : c.first ? 7 : 2) / 12), 0.1, this.audio.sfx, 0.9, 0.25); this.haptic('light'); this.ui.showContext('fishing', this.fishing); });
    g.on('workPart', ({ id, done }) => {
      const t = this.game.folk.touches.find((q) => q.work === id); if (!t) return; const V = w.character.group.position.constructor, y = this.game.heightAt(t.x + 0.5, t.z + 0.5);
      for (let i = 0; i < (done ? 6 : 3); i++) { const q = i * 2.1; w.particles.dustPuff(new V(t.x + 0.5 + Math.cos(q), y + 0.2, t.z + 0.5 + Math.sin(q)), '#d8cdb8', 8, 0.3); w.particles.sparkle(new V(t.x + 0.5 + Math.cos(q), y + 1 + i * 0.4, t.z + 0.5 + Math.sin(q)), '#ffe9a8', done ? 18 : 8); }
      if (done) a.success(); else a.build(); this.haptic(done ? 'success' : 'medium');
    });
    g.on('feast', () => { this.revels = new Playing(this.game); this.revels.toggle(); Object.assign(this.revels, { n: 999, heard: true, answered: Infinity }); a.success(); });
    g.on('string', ({ i, soft }) => { this.audio.string(STRINGS[i], soft ? 0.12 : 0.16, (i - 3.5) * 0.09); if (!this.playing) return; this.playing.hands[i < 4 ? 1 : 0] = 1; if (!soft) this.haptic('light'); this.ui.stringRings(i); });
    g.on('answer', ({ notes }) => { if (!this.audio.started || g.state.weather.type === 'rain') return; this.audio.answer(notes.map((i) => STRINGS[i]), this.world.night > 0.6); if (!this.playing.told) { this.playing.told = true; this.ui.say(this.world.night > 0.6 ? 'An owl answers.' : 'A bird sings it back.'); } });
    g.on('listened', ({ patron, line }) => { const v = g.visitors.people().find((o) => o.patron === patron); if (v) v.wave = 1.2; this.ui.toastNote(`${PATRONS[patron].name}: “${line}”`); this.ui.say(`${PATRONS[patron].name}: ${line}`); });
    g.on('letGo', ({ catch: c }) => { if (c?.fish) { this.audio.plop(0.7); this.world.fishing.ring(this.fishing.float[0], this.fishing.float[1], 1); } this.ui.showContext('fishing', this.fishing); this.save(); });
    g.on('item', ({ id }) => { if (/axe|saw/.test(id) && ['felling_axe', 'bow_saw'].includes(id)) { w.character.setTool(bestTool(g.state).id); w.character.cheer = 1.2; } });
    g.on('notched', () => w.buildings.remake('old_cabin', true)); g.on('horse', () => w.buildings.remake(HORSE_AT, true));
    g.on('mended', ({ mend: m }) => { w.buildings.remake('old_cabin'); const q = w.buildings.pois.at(-1), o = g.terrain.pois.old_cabin; if (q.raising && !this.settings.reducedMotion) this.raise({ id: 'old_cabin', x: o.x + 0.5, z: o.z + 0.5, r: 2 }, q.raising.lasts, null, () => !!q.raising); if (w.buildings.yard) w.buildings.yard.touch?.({ x: g.terrain.pois.old_cabin.x, z: g.terrain.pois.old_cabin.z, type: 'cabin', rot: 0 }); });
    g.on('poi', ({ def }) => { if (this.ui.ctxObj === def.id) this.ui.showContext('poi', def.id); w.character.cheer = 1.2; this.save(); if (PAGE_AT[def.id]) setTimeout(() => this.ui.toastNote('A page of somebody’s notebook'), 2600); });
    g.on('weather', () => this.ui.refreshHud());
    g.on('croak', ({ vol }) => a.croak(vol)); g.on('quack', ({ vol, small }) => a.quack(vol, small)); g.on('splash', ({ size }) => a.plop(size));
    g.on('mail', (e) => this.mailCame(e)); g.on('tick', ({ tone, vol }) => a.tick(tone, vol));
    g.on('turns', ({ b }) => { const [x, z] = middle(b), V = w.character.group.position.constructor; w.particles.sparkle(new V(x, g.heightAt(x, z) + 0.9, z), '#cfeef0', 16); a.pickup(1); this.save(); });
    g.on('hum', ({ v, notes, low, first }) => { const p = g.state.player, d = Math.hypot(v.x - p.x, v.z - p.z); a.humTune(notes, low, Math.max(0.25, 1 - d / 11)); if (first) this.ui.tell('friends', FIRST_HUM.kicker, FIRST_HUM.title, FIRST_HUM.line, { still: () => !g.state.hums[v.patron]?.said }); });
    g.on('yardGrew', ({ step, heart }) => { if (step > 1) { const V = w.character.group.position.constructor; for (let i = 0; i < 4; i++) { const x = heart.x + 0.5 + Math.cos(i * 1.6) * 2, z = heart.z + 0.5 + Math.sin(i * 1.6) * 2; w.particles.dustPuff(new V(x, this.game.heightAt(x, z), z), '#e3cfa2', 8, 0.3); } a.sparkle(); } this.save(); });
    g.on('spring', () => { this.toldSpring(); this.save(); });
    g.on('chime', ({ n, soft, boat }) => { a.waterChime(n, soft ? 0.45 : 1); if (!soft && this.world.riding === boat) this.haptic('light'); });
    g.on('boatAway', ({ boat }) => { a.plop(0.5); if (this.world.riding === boat) setTimeout(() => { if (this.world.riding === boat) this.world.riding = null; }, 3500); });
    g.on('boatRest', ({ boat }) => { if (this.world.riding === boat) setTimeout(() => { if (this.world.riding === boat) this.world.riding = null; }, 2500); });
    g.on('sky', () => { for (const v of g.folk.list) v.wave = 1.6; a.discover?.(); this.haptic('light'); this.save(); });
    g.on('levelup', () => { w.character.cheer = 1.0; w.particles.sparkle(w.character.group.position.clone().setY(w.character.group.position.y + 0.9), '#e9f7c8', 18); });
  }

  // iOS haptics are provided by the native shell (UIImpactFeedbackGenerator)
  // through a message handler; the web build has none and stays silent.
  haptic(style) {
    if (!this.settings.haptics) return;
    try { window.webkit?.messageHandlers?.haptic?.postMessage(style); } catch { /* no native shell */ }
  }

  // ---------- Input
  bindInput() {
    this.wires = new AbortController();
    const el = this.world.renderer.domElement;
    const pointers = new Map();
    let down = null, pinch = null, stroke = null;
    el.addEventListener('pointerdown', (e) => {
      this.audio.start();
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) stroke = this.digDown(e.clientX, e.clientY);
      if (pointers.size === 1) {
        const d = down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
        // Held on a tree: a look at it, however well you know its kind.
        clearTimeout(this.holding); if (this.mode === 'normal' && !this.home) this.holding = setTimeout(() => { if (down !== d || d.moved || pointers.size !== 1 || this.mode !== 'normal' || this.chopping) return; const hit = this.world.pick(d.x, d.y); if (hit.kind === 'tree') { down = null; this.stopRound(); this.haptic('light'); this.onTreeTap(hit.tree, true); } }, 480);
      }
      if (pointers.size === 2) { const [p, q] = [...pointers.values()]; pinch = { d: Math.hypot(p.x - q.x, p.y - q.y) }; down = null; if (stroke) { this.digEnd(stroke); stroke = null; } }
    });
    el.addEventListener('pointermove', (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) {
        if (e.pointerType === 'mouse' && this.mode === 'place') this.moveGhostTo(e.clientX, e.clientY);
        return;
      }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size === 2) {
        const [p, q] = [...pointers.values()];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        this.world.zoomBy(d / pinch.d); pinch.d = d;
        return;
      }
      if (down) {
        if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) down.moved = true;
        if (down.moved && stroke) this.digMove(stroke, e.clientX, e.clientY);
        else if (down.moved) { this.world.gliding = null; this.endMoment(); this.world.riding = null; this.lessonDid('look'); this.world.pan(dx, dy); }
      }
    });
    const end = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (stroke && pointers.size === 0) { if (down?.moved) this.digEnd(stroke); stroke = null; }
      if (down && !down.moved && pointers.size === 0 && e.type === 'pointerup') this.tap(e.clientX, e.clientY);
      if (pointers.size === 0) down = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.world.zoomBy(e.deltaY > 0 ? 0.9 : 1.1); }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (this.fair) return;
      const k = e.key.toLowerCase();
      const pan = 40;
      if (k === 'escape') { if (this.ui.panel) this.ui.close(); else if (this.mode !== 'normal') this.exitMode(); else this.select(null); }
      else if (this.playing && k >= '1' && k <= '8') this.playing.pluck(+k - 1);
      else if (k === 'w' || k === 'arrowup') this.world.pan(0, pan);
      else if (k === 's' || k === 'arrowdown') this.world.pan(0, -pan);
      else if (k === 'a' || k === 'arrowleft') this.world.pan(pan, 0);
      else if (k === 'd' || k === 'arrowright') this.world.pan(-pan, 0);
      else if (k === 'q') this.world.rotate(-1);
      else if (k === 'e') this.world.rotate(1);
      else if (k === '+' || k === '=') this.world.zoomBy(1.2);
      else if (k === '-') this.world.zoomBy(0.83);
      else if (k === ' ') { e.preventDefault(); this.world.recenter(); }
      else if (k === 'r' && this.mode === 'place') this.placeRotate();
      else if (k === 'enter' && this.mode === 'place' && !e.repeat && !e.target.closest?.('.modebar')) { e.preventDefault(); this.confirmPlace(); }
      else if (this.mode === 'normal' && { i: 1, c: 1, b: 1, p: 1, j: 1, n: 1 }[k]) this.ui.toggle({ n: 'near', i: 'bag', c: 'craft', b: 'build', p: 'plant', j: 'journal' }[k]);
    }, { signal: this.wires.signal });
  }

  // A guest's tap: a word with the host, or a walk to what was tapped.
  stroll(hit) {
    if (hit.kind === 'person') return this.talk(hit.person);
    this.world.riding = null; if (hit.kind === 'brook') return this.goNear({ kind: 'brook', ref: { i: hit.i } });
    this.ui.hideContext();
    const m = hit.module, role = m && BUILDING_BY_ID[m.m].role;
    if (role === 'floor' || role === 'stairs') return this.walkTo(m.x, m.z, null, m.lv);
    const at = hit.building ?? hit.tree;
    if (at) this.walkNear(at.x, at.z, null); else this.walkTo(hit.tile[0], hit.tile[1]);
  }
  // “Show me”: the light of the first goals, for this one goal.
  askTheWay() {
    const goal = this.game.aim();
    this.asked = this.asked === goal?.id ? null : goal?.id; if (this.asked) this.pointed = null;
    this.hintTimer = 0;
  }
  // The same for a wish picked in the journal.
  askFor(id) { this.game.state.wish = id; this.asked = id; this.hintTimer = 0; this.save(); }
  // A tap in the light means what the light stands on, even when something
  // else is in front of it.
  litAt(x, y) {
    const lit = this.hint?.tree, q = lit && this.world.lightAt();
    if (!q || Math.abs(x - q.x) > 24 || y > q.y + 30 || y < q.y - 110) return null;
    if (lit.sp) return { kind: 'tree', tree: lit };
    if (lit.patron) return { kind: 'person', person: lit };
    if (lit.id && lit.old) return { kind: 'touch', touch: { old: lit.id } }; // the old yard
    if (lit.supper) return { kind: 'touch', touch: { supper: true, x: Math.floor(lit.x), z: Math.floor(lit.z) } };
    if (lit === this.game.cat) return { kind: 'cat' };
    if (lit.frame) return { kind: 'frame', tile: [lit.x, lit.z] };
    if (lit.m) return { kind: 'module', module: lit };
    if (this.game.openPatches?.includes(lit)) return { kind: 'plant', plant: lit };
    const poi = Object.keys(this.game.terrain.pois).find((k) => this.game.terrain.pois[k] === lit);
    if (poi) return { kind: 'poi', poi };
    if (lit.type) return { kind: 'building', building: lit, tile: [lit.x, lit.z] };
    const at = [Math.floor(lit.x), Math.floor(lit.z)]; // a worn place: open ground
    return { kind: 'ground', tile: at, point: { x: at[0] + 0.5, y: 0, z: at[1] + 0.5 } };
  }
  tap(x, y) {
    if (this.mode === 'photo') return;
    if (this.endArrival()) return;
    if (this.world.endGlide()) { this.endMoment(); return; } // the first tap brings one back
    let hit = this.world.pick(x, y);
    if (this.home) return this.stroll(hit);
    if (this.mode === 'normal' && !this.chopping) hit = this.litAt(x, y) ?? hit;
    if (this.mode === 'place') {
      // Twice in the same place builds it there.
      const now = performance.now(), last = this.lastTap;
      if (last && now - last.t < 400 && Math.hypot(last.x - x, last.y - y) < 26) { this.lastTap = null; this.confirmPlace(); return; }
      this.lastTap = { t: now, x, y };
      this.moveGhostTo(x, y, hit); return;
    }
    if (this.mode === 'plant') { this.plantAt(hit.tile[0], hit.tile[1]); return; }
    if (this.mode === 'dig') return this.digTap(this.world.tileUnder(x, y));
    if (this.mode === 'paint') return this.paintTap(hit);
    if (this.mode === 'mark') return this.markTap(hit);
    if (this.mode === 'chime') return this.chimeTap(this.world.tileUnder(x, y));
    this.world.riding = null;
    // Timing tap during chopping: anywhere near the tree or the ring counts.
    if (this.chopping) {
      const ring = this.ringPos;
      if ((hit.kind === 'tree' && hit.tree === this.chopping.tree) || (ring && Math.hypot(ring.x - x, ring.y - y) < 90)) { this.chopping.tap = this.chopping.t; return; }
    }
    this.ui.finds.close(); this.stopRound();
    if (this.fishing?.lift()) return; // a bite: a tap anywhere will do
    if (hit.kind === 'person') return this.talk(hit.person);
    if (hit.kind === 'cat') return this.petCat();
    if (hit.kind === 'tree' && this.game.folk) { const t = this.game.folk.touches.find((q) => q.kind === 'tree' && q.x === hit.tree.x && q.z === hit.tree.z && this.game.folk.fresh(q)); if (t) hit = { kind: 'touch', touch: t }; }
    if (hit.kind === 'touch' && hit.touch.work) return this.goLarge(hit.touch);
    if (hit.kind === 'touch' && hit.touch.use) return this.goUse(hit.touch);
    if (hit.kind === 'touch' && hit.touch.door) return this.goDoor(hit.touch);
    if (hit.kind === 'touch' && hit.touch.trace && !this.game.guest) return this.goTrace(hit.touch);
    if (hit.kind === 'touch' && hit.touch.stage && !this.game.guest) return this.goStage(hit.touch);
    if (hit.kind === 'touch' && hit.touch.old) return this.goOld(hit.touch.old);
    if (hit.kind === 'touch' && hit.touch.supper) return this.goSupper(hit.touch);
    if (hit.kind === 'touch' && hit.touch.yard) return this.goYard(hit.touch);
    if (hit.kind === 'touch' && hit.touch.note) return this.goNote(hit.touch);
    if (hit.kind === 'touch' && (hit.touch.today || hit.touch.keep)) return this.goToday(hit.touch);
    if (hit.kind === 'touch') { this.select(null); this.ui.showContext('touch', hit.touch); if (hit.touch.kind !== 'water') this.walkNear(hit.touch.x, hit.touch.z, null); return; }
    if (hit.kind === 'tree') return this.onTreeTap(hit.tree);
    if (hit.kind === 'brook') return this.goNear({ kind: 'brook', ref: { i: hit.i } });
    if (hit.kind === 'stone') { this.select(null); this.ui.showContext('stone', hit.stone); this.walkNear(hit.stone.x, hit.stone.z, null); return; }
    if (hit.kind === 'plant') { this.select(null); this.walkTo(hit.plant.x, hit.plant.z, { type: 'gather', patch: hit.plant }); return; }
    if (hit.kind === 'frame') { this.select(null); this.ui.showContext('frame', this.game.state.frame); this.walkTo(hit.tile[0], hit.tile[1]); return; }
    if (hit.kind === 'module') {
      this.select(null); this.ui.showContext('module', hit.module);
      // Floors and stairs are somewhere to stand: walk there, on their storey.
      const m = hit.module, role = BUILDING_BY_ID[m.m].role;
      if (role === 'floor' || role === 'stairs') this.walkTo(m.x, m.z, null, m.lv);
      return;
    }
    if (hit.kind === 'building') { this.select(null); this.ui.showContext('building', hit.building); this.walkNear(hit.building.x, hit.building.z, null); return; }
    if (hit.kind === 'poi') { this.select(null); const p = this.game.terrain.pois[hit.poi]; this.ui.showContext('poi', hit.poi); this.walkNear(p.x, p.z, null); return; }
    if (!this.fishing && ['ground', 'tile', undefined, null].includes(hit.kind)) this.touchIce(hit);
    if (canFish(this.game) && ['ground', 'tile', undefined, null].includes(hit.kind) && waterAt(this.game, ...hit.tile)) {
      this.select(null);
      if (this.fishing) this.goFishing(hit.tile); else { this.ui.showContext('water', hit.tile); this.walkTo(hit.tile[0], hit.tile[1]); }
      return;
    }
    this.select(null); this.ui.hideContext();
    const site = siteAt(this.game.state, hit.point.x, hit.point.z, 3);
    if (site && this.game.state.journal[`site:${site.id}`] !== undefined && !site.done) this.ui.showContext('site', site);
    this.lessonDid('walk'); this.walkTo(hit.tile[0], hit.tile[1]);
  }

  // Walk over to the visitor and hear what they have to say.
  talk(v = this.game.visitors.now) {
    // Whoever speaks to one of them at the table has come to supper (systems/supper.js).
    if (v && waitsForEvening(this.game.state) && seated(this.game).includes(v)) { const [x, z] = this.game.state.supper.at; return this.goSupper({ x, z }); }
    let line = v && this.game.visitors.greet(v);
    if (!line) return;
    // Somebody who has something to ask, or who has a say in it.
    const q = v.resident && !v.guest && this.game.folk.party !== 'on' ? question(this.game.state) : null, asks = q && [q.by, q.with].includes(v.patron) ? q : null;
    if (asks) line = v.patron === q.by ? q.ask : q.also;
    const told = !asks && v.resident && !v.guest && this.game.folk.party !== 'on' ? taleNow(this.game.state) : null, tale = told?.by === v.patron ? told : null; if (tale) line = tale.line;
    const goes = !asks && !tale && v.resident && !v.guest && this.game.folk.party !== 'on' ? arcNow(this.game.state) : null, arc = goes?.by === v.patron ? goes : null; if (arc) line = arc.line;
    const hums = v.resident && !v.guest && !asks && !tale && !arc && this.game.folk.party !== 'on' && !!this.game.state.hums[v.patron]; if (hums) { const w = humWord(this.game, v.patron); if (w) { line = w; hum(this.game, v); } }
    // Or who has come to ask about a chapter (systems/callers.js).
    const call = !asks && !tale && !arc && !hums && !v.across && !v.guest && !v.family && !this.home ? callOf(this.game.state, v.patron) : null; if (call) { line = call.line; if (!call.ways) { this.save(); this.ui.refreshGoal(); } }
    this.select(null);
    const p = this.game.state.player;
    const over = v.across && !this.game.state.across.over && Math.hypot(p.x - v.x, p.z - v.z) < CALL; // a shout across the water is enough
    if (over) { this.stopChopping(); this.path = null; this.action = null; this.face({ x: Math.floor(v.x), z: Math.floor(v.z) }); this.save(); }
    else if (Math.hypot(p.x - v.x, p.z - v.z) > 1.9) this.walkNear(Math.floor(v.x), Math.floor(v.z), null);
    this.ui.showContext('person', v.answer ? { patron: v.answer.by, line, answer: v.answer, v } : { patron: v.patron, line, v, q: asks ?? tale ?? arc ?? (call?.ways ? call : null), tale: tale ? 'tale' : arc ? 'arc' : call?.ways ? 'call' : false, hums });
  }
  // What Tobben is to do by day (systems/hands.js), and a bowl from his pot.
  giveJob(id, obj) {
    const g = this.game, yes = g.across.choose(id); if (!yes) return; this.haptic('success'); this.audio.success(); const v = obj.v; if (v) { v.wave = 1; v.talk = 5; }
    this.ui.showContext('person', { patron: 'tobben', line: yes, v, chosen: true }); this.yes = { card: this.ui.ctx, left: 5 }; g.checkGoals(); this.save(); this.ui.refreshGoal();
  }
  takeBowl(obj) {
    const taste = this.game.across.bowl(); if (!taste) return; this.haptic('light'); this.audio.pickup(1); this.world.character.cheer = 0.6; this.save();
    this.ui.showContext('person', { ...obj, line: obj.line, saw: null, taste, chosen: true }); this.yes = { card: this.ui.ctx, left: 8 };
  }
  // What you think, then. They answer, and something in the valley changes.
  say(i, v, tale = false) {
    if (tale === 'call') {
      const r = answerAsk(this.game, i); if (!r) return; this.haptic('light'); this.audio.pickup(i); if (v) { v.wave = 1; v.talk = 14; } this.save();
      this.ui.showContext('person', { patron: r.by, line: r.reply, v, said: r }); this.ui.refreshGoal(); if (r.id) this.showAim(r.id, true); return;
    }
    if (tale) {
      const r = (tale === 'arc' ? goOn : replyTo)(this.game, i); if (!r) return; this.haptic(r.done ? 'success' : 'light'); if (r.done) this.audio.success(); else this.audio.pickup(i); this.world.character.cheer = i === 0 ? 0.8 : 0; if (v) { v.wave = 1; v.talk = 14; } this.save();
      this.ui.showContext('person', { patron: r.by, line: r.reply, v, said: r }); this.ui.refreshGoal(); return;
    }
    const r = answer(this.game, i); if (!r) return;
    this.haptic('medium'); this.audio.success(); this.save();
    const by = this.game.folk.list.find((o) => o.patron === r.by) ?? v; by.wave = 1.6; by.talk = 14;
    this.ui.showContext('person', { patron: r.by, line: r.reply, v: by, said: r }); this.ui.refreshGoal();
  }
  // Look over there for a moment, without walking.
  // Something large (systems/works.js): over there, and then a hand, a say, or up.
  goLarge(t) {
    this.select(null); this.ui.hideContext(); const g = this.game, p = g.state.player, act = { type: 'large', work: t.work }, r = t.kind === 'water' ? 9 : 3, ring = [];
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) > 1 && g.walkable(t.x + dx, t.z + dz)) ring.push([Math.hypot(dx, dz), t.x + dx, t.z + dz]);
    const near = ring.sort((a, b) => a[0] - b[0]).slice(0, 10).map((e) => [e[1], e[2]]);
    if (!p.lv && near.some(([x, z]) => x === Math.floor(p.x) && z === Math.floor(p.z))) { this.path = null; this.action = act; return; }
    const path = near.length ? g.path(p.x, p.z, near, p.lv) : null;
    if (path) this.setPath(path, act, null); else if (!this.showWayOut(near, act)) this.atLarge(t.work);
  }
  atLarge(id) {
    const s = this.game.state, t = this.game.folk.touches.find((q) => q.work === id); if (!t) return; this.stopChopping(); this.face(t); const p0 = s.player; if (Math.hypot(p0.x - t.x, p0.z - t.z) > 6) this.world.lookAt(t.x + 0.5, t.z + 0.5, true);
    if (s.folk.works[id]) { this.ui.showContext('large', { t, use: WORK_BY_ID[id].use }); return; }
    const p = partNow(s); this.ui.showContext('large', p ? { t, part: p } : { t, word: workWord(s) });
  }
  // Something you made, in use (systems/uses.js).
  goUse(t) { if (t.kind === 'water') { this.select(null); return this.atUse(t.use); } this.select(null); this.ui.hideContext(); this.walkNear(t.x, t.z, { type: 'use', use: t.use }); }
  atUse(who) {
    const folk = this.game.folk, t = folk.touches.find((q) => q.use === who), r = t && folk.look(who); if (!r) return; this.stopChopping(); const p = this.world.folk.placeOf(t); this.face({ x: Math.floor(p.x), z: Math.floor(p.z) });
    if (r.fresh) { this.haptic('success'); this.audio.success(); this.world.character.cheer = 0.9; this.world.particles.sparkle(new THREE.Vector3(p.x, p.y + 0.6, p.z), '#ffe9a8', 14); this.save(); folk.layout(); this.ui.refreshGoal(); } else this.haptic('light');
    this.ui.showContext('use', { t, r });
  }
  // The green door (systems/door.js). One walks down to the shore first.
  goDoor(t) {
    this.select(null); this.ui.hideContext(); const p = this.game.state.player, near = []; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (this.game.walkable(t.x + a, t.z + b)) near.push([Math.hypot(a, b), [t.x + a, t.z + b]]);
    near.sort((a, b) => a[0] - b[0]); const goals = near.slice(0, 8).map((e) => e[1]), path = Math.hypot(p.x - t.x - 0.5, p.z - t.z - 0.5) < 3.4 ? null : goals.length ? this.game.path(p.x, p.z, goals) : null;
    if (path) this.setPath(path, { type: 'door' }, null); else this.atDoor();
  }
  atDoor(did = null, to = null) {
    const g = this.game, s = g.state, t = g.folk.touches.find((q) => q.door); if (!t) return; this.stopChopping(); this.face(t); this.world.lookAt(t.x + 0.8, t.z + 0.8, true); let r = null; const c = this.world.character;
    if (did === 'knock') { r = knock(g); this.audio.thud(); if (r?.open) { this.audio.success(); c.cheer = 1.2; } }
    if (did === 'leave') { if (leave(g, to)) { r = { line: DOOR.still }; this.audio.pickup(2); } }
    if (did === 'take') { r = takeBack(g); if (r) { this.audio.success(); c.cheer = 1; this.world.particles.sparkle(new THREE.Vector3(t.x + 0.5, 0.9, t.z + 0.5), '#ffe9a8', 14); } }
    if (did === 'answer') { r = answerCall(g, +to); if (r) this.audio.pickup(+to); }
    if (did) { this.haptic(r?.open || did === 'take' ? 'success' : 'light'); this.save(); this.ui.refreshGoal(); }
    this.ui.showContext('door', { t, r, step: onStep(s), choosing: did === 'choose' });
  }
  // What came of the note on your door (systems/note.js).
  goTrace(t) { this.select(null); this.ui.hideContext(); this.walkNear(t.x, t.z, { type: 'trace' }); if (!this.path && !this.action) this.openTrace(); }
  openTrace() { const q = lookAtTrace(this.game); if (!q) return; this.audio.pickup(1); this.save(); this.ui.showContext('trace', { q }); }
  accuse(id) {
    const r = accuse(this.game, id); if (!r) return null;
    if (r.yes) { this.audio.success(); this.haptic('success'); this.world.character.nod?.(); } else { this.audio.ui(); this.haptic('light'); } this.save(); return r;
  }
  // Something in one of your yards (systems/yards.js).
  goYard(t) { this.select(null); this.ui.showContext('yard', t); this.walkNear(t.x, t.z, null); }
  answerYard(t, i) {
    const w = answerYard(this.game, t.yard, i); if (!w) return null; this.game.folk.layout();
    this.audio.build(); this.haptic('success'); this.world.character.cheer = 1; this.save(); this.ui.refreshGoal(); return w;
  }
  // Ember’s cabin (systems/ember.js): walk up to it, and a few strokes of the hammer.
  goMend(way) {
    const at = this.game.terrain.pois.old_cabin, m = nextMend(this.game.state); if (!m || !hasAll(this.game.state, m.ways[way]?.cost ?? {})) return;
    this.select(null); this.ui.hideContext(); this.walkNear(at.x, at.z, { type: 'mend', way });
  }
  // The notch on the doorpost and the leg of the horse: a few strokes, as there.
  goByHand(what, sp) {
    const id = what === 'horse' ? HORSE_AT : 'old_cabin', at = this.game.terrain.pois[id], s = this.game.state; if (!at || !(what === 'horse' ? canMendHorse(s) && legWoods(s).includes(sp) : mayNotch(s))) return;
    this.select(null); this.ui.hideContext(); this.walkNear(at.x, at.z, { type: 'mend', what, sp, id });
  }
  // The table by Ember’s cabin (systems/supper.js): one walks up, sits down, and listens.
  goSupper(t) { this.select(null); this.ui.showContext('supper', { step: 0 }); this.walkNear(t.x, t.z, null); }
  supperDo(step) {
    const g = this.game, s = g.state, at = s.supper?.at, p = s.player; if (!at) return;
    if (step === 1 && Math.hypot(p.x - at[0] - 0.5, p.z - at[1] - 0.5) > 2.4) { this.walkNear(at[0], at[1], { type: 'supper' }); if (this.path || this.action) { this.ui.hideContext(); return; } }
    this.stopChopping(); this.stopFishing(); if (this.carry) this.setDownLog(); const c = this.world.character;
    if (step === 4) { if (haveSupper(g)) { this.audio.success(); this.haptic('success'); g.checkGoals(); this.ui.refreshGoal(); this.save(); } this.ui.hideContext(); return; }
    this.resting = { kind: 'fire', x: p.x, z: p.z, heading: Math.atan2(at[0] + 0.5 - p.x, at[1] + 0.5 - p.z) }; c.setRest('fire'); c.targetHeading = this.resting.heading; c.seat = null;
    if (step === 3) this.audio.discover?.(); else this.audio.pickup(step); this.haptic('light'); this.ui.showContext('supper', { step });
    // Close by, for as long as one sits there (stepBack), and clear of the card below.
    const w = this.world, back = innerWidth < innerHeight ? 1.6 : 0.6; this.closeUp = { zoom: w.zoomTarget }; w.zoomTarget = Math.max(w.zoomTarget, 1.45); w.lookAt(at[0] + 0.5 + back, at[1] + 0.5 + back);
  }
  // The old yard (systems/oldyard.js): up to it, and what one does there by hand.
  goOld(id) { this.select(null); this.ui.showContext('old', id); const p = placeOfOld(this.game, id); this.walkNear(Math.floor(p.x), Math.floor(p.z), null); }
  doOld(what, id) {
    const g = this.game, p = placeOfOld(g, id);
    if (what === 'feed') { if (feedFire(g)) { this.audio.tapWood(); this.haptic('light'); this.save(); this.ui.showContext('old', id); } return; }
    this.ui.hideContext(); this.walkNear(Math.floor(p.x), Math.floor(p.z), { type: 'mend', what, id, old: true });
  }
  // A building on its old stones: there, and not where one happens to stand.
  raiseOld(id, sp) {
    const g = this.game, r = RUIN_BY_ID[id], p = g.terrain.yard[id]; const q = place(g, r.type, p.x, p.z, 0, sp); if (!q.ok) { this.ui.toastNote(q.reason); return; }
    this.ui.hideContext(); this.haptic('success'); this.save(); this.ui.refreshGoal();
  }
  // The first evening with something to burn: said once, and the light stands by it.
  updateDusk(dt) {
    if ((this.duskWait = (this.duskWait ?? 2) - dt) > 0) return; this.duskWait = 1; const s = this.game.state;
    if (s.shown.dusk || this.home || !duskNow(this.game) || this.ui.panel || this.quiet || this.mode !== 'normal') return;
    s.shown.dusk = 1; this.ui.tell('ember', PILE.told.kicker, PILE.told.title, PILE.told.line, { still: () => mayLight(this.game.state) }); this.save();
  }
  updateMending(dt) {
    if (this.yes && (this.yes.left -= dt) <= 0) { if (this.ui.ctx === this.yes.card) this.ui.hideContext(); this.yes = null; }
    if (this.toldFor > 0 && (this.toldFor -= dt) <= 0 && this.ui.ctx?.classList.contains('told')) this.ui.hideContext();
    { const k = this.ui.ctx, o = k?.isConnected && k.dataset.kind === 'supper' ? this.ui.ctxObj : null; if (o && !o.step && !!k.querySelector('.go') !== tableReady(this.game)) this.ui.showContext('supper', { step: 0 }); }
    const q = this.mending; if (!q) return; const id = q.id ?? 'old_cabin', at = q.old ? placeOfOld(this.game, id) : this.game.terrain.pois[id], c = this.world.character;
    if (this.path || !at) { this.mending = null; return; } // walked away: nothing has been used
    this.face(at); q.t += dt;
    if (q.t > q.n * 0.62 + 0.25 && q.n < 4) { q.n++; if (c.swing < 0) c.startSwing(1.1); this.audio.tapWood(); this.haptic('light'); }
    if (q.old) {
      if (q.t < (q.what === 'fire' ? 1.4 : 2.9)) return; this.mending = null; const m = q.what === 'fire' ? lightFire(this.game) : workOld(this.game, id); if (!m) return;
      if (q.what === 'fire') this.audio.pluck?.(392, 0.05, this.audio.sfx, 0.3); else this.audio.build(); this.haptic('success'); c.cheer = 0.8; this.save(); this.ui.refreshGoal(); this.ui.showContext('old', id, { told: m }); if (m.gives || q.what === 'fire') this.toldFor = 9; return;
    }
    if (q.t < 2.9) return; this.mending = null; const m = q.what === 'horse' ? mendHorse(this.game, q.sp) : q.what ? notch(this.game) : mend(this.game, q.way); if (!m) return;
    if (!this.raising && !q.what) this.audio.build(); else if (q.what) this.audio.pluck?.(523, 0.05, this.audio.sfx, 0.3); this.haptic('success'); c.cheer = 1.2; this.save(); this.ui.refreshGoal(); this.ui.showContext('poi', id, { told: m }); this.toldFor = 9; // what it brought to light, long enough to read
  }
  goNote(t) { this.select(null); this.ui.hideContext(); this.walkNear(t.x, t.z, { type: 'note' }); }
  atNote() {
    const g = this.game, t = g.folk.touches.find((q) => q.note), r = t && lookNote(g); if (!r) return; this.stopChopping(); this.face(t);
    if (r.fresh) { this.haptic('success'); this.audio.success(); this.world.character.cheer = 1; this.world.particles.sparkle(new THREE.Vector3(t.x + 0.5, this.world.heightAt(t.x + 0.5, t.z + 0.5) + 0.6, t.z + 0.5), '#ffe9a8', 14); const v = g.folk.list.find((o) => o.patron === r.by); if (v) v.wave = 1.6; this.save(); this.ui.refreshGoal(); }
    this.ui.showContext('note', { t, r });
  }
  lendHand(way = null) {
    const g = this.game, t = g.folk.touches.find((q) => q.work === g.state.folk.work?.id), r = t && lendHand(g, way); if (!r || r.ways) return;
    const c = this.world.character; this.face(t); c.cheer = 1.2; for (const v of g.folk.list) if (Math.hypot(v.x - t.x, v.z - t.z) < 7) v.wave = 1.6;
    this.save(); this.ui.showContext('large', { t, line: r.line, next: r.next, done: r.done, id: r.id }); this.ui.refreshGoal();
  }
  useLarge(id) {
    this.stopChopping(); this.stopFishing(); this.path = null; this.action = null; this.walkTarget = null; if (this.carry) this.setDownLog(); this.standUp();
    const line = useWork(this.game.state, id); if (!line) return;
    if (!this.aloft) this.aloft = { id, zoom: this.world.zoomTarget }; this.world.folk.aloft = id; this.world.zoomTarget = { balloon: 0.4, lighthouse: 0.55 }[id] ?? 1.15;
    this.audio.discover?.(); this.save(); this.ui.showContext('large', { t: { work: id, says: WORK_BY_ID[id].name }, up: true, line });
  }
  comeDown() { if (!this.aloft) return; this.world.zoomTarget = this.aloft.zoom; this.aloft = null; this.world.perch = null; this.world.folk.aloft = null; if (this.ui.ctx?.dataset.kind === 'large') this.ui.hideContext(); }
  goToday(t) { this.select(null); this.ui.hideContext(); this.walkNear(t.x, t.z, { type: 'today', key: t.key }); }
  // At whatever is going on today (systems/days.js). `way`: which one you take.
  touchToday(key, way = null) {
    const folk = this.game.folk, t = folk.touches.find((q) => q.key === key), r = t && folk.tapToday(t, way); if (!r) return;
    const at = new THREE.Vector3(t.x + 0.5, this.world.heightAt(t.x + 0.5, t.z + 0.5) + 0.35, t.z + 0.5), P = this.world.particles, c = this.world.character;
    this.face(t);
    if (r.line !== 'The tracks go on.' && !r.old && !r.ways) {
      this.haptic(r.done ? 'success' : 'light');
      if (r.fx === 'leaves') { for (const col of ['#c98a45', '#b9543a', '#d9a441']) P.leafBurst(at, col, 12, 1.4); this.audio.step('grass'); } else if (r.fx === 'snow') { P.dustPuff(at, '#f2f6fa', 14, 0.35); this.audio.thud(); } else if (r.fx === 'stone') this.audio.thud(); else P.sparkle(at, r.fx === 'glow' ? '#ffb347' : '#ffe9a8', 14);
      if (r.jump) c.cheer = 0.8;
      if (r.done) { this.audio.success(); c.cheer = 1.2; if (r.by) { const v = folk.list.find((o) => o.patron === r.by); if (v) v.wave = 1.6; } }
      else this.audio.pickup(r.line.length % 5);
      this.save(); this.ui.refreshGoal();
    }
    this.ui.showContext('today', { t, r });
  }
  lookAt([x, z]) { this.ui.hideContext(); this.world.lookAt(x + 0.5, z + 0.5, true); }
  // Into the ring round the fire, until you walk away.
  dance() { this.stopChopping(); this.stopFishing(); this.path = null; this.action = null; this.walkTarget = null; if (this.carry) this.setDownLog(); this.ui.hideContext(); this.game.folk.joined = true; this.world.follow = true; }
  petCat() {
    const line = this.game.cat.stroke(), p = this.game.state.player, c = this.game.cat;
    if (!line) return;
    this.select(null);
    if (!this.fishing && Math.hypot(p.x - c.x, p.z - c.z) > 1.7) this.walkNear(Math.floor(c.x), Math.floor(c.z), null);
    this.audio.purr(); for (let i = 0; i < 5; i++) setTimeout(() => this.haptic('light'), i * 420);
    this.save(); this.ui.showContext('cat', { line });
  }
  // Something from the pot, for whoever is here.
  offer(v, id) {
    const line = offer(this.game, v, id) ?? give(this.game, v, id);
    if (!line) return;
    this.haptic('medium'); this.audio.pickup(2); this.save();
    this.ui.showContext('person', { patron: v.patron, line, v });
  }
  // A guest leaves a painted stone where they stand; the code goes to the host.
  leaveGreeting(line) {
    if (!this.home) return null;
    const there = this.game.state, code = writeGreeting(there, line, this.home.state.forestName, this.settings, this.home.tune);
    there.greetings.length = 0; layGreeting(this.game, code);
    return code;
  }
  // An entry from the "Around you" list (systems/nearby.js), as if tapped.
  goNear({ kind, ref }) {
    if (kind === 'person') return this.talk(ref);
    if (kind === 'cat') return this.petCat();
    if (this.home && kind !== 'brook') { const at = kind === 'poi' ? this.game.terrain.pois[ref] : ref; this.walkNear(at.x, at.z, null); return; }
    if (kind === 'tree') { this.onTreeTap(ref); this.ui.ctx?.querySelector('.go')?.focus({ preventScroll: true }); return; }
    if (kind === 'today') return this.goToday(ref);
    if (kind === 'touch') { if (ref.old) return this.goOld(ref.old); if (ref.supper) return this.goSupper(ref); if (ref.trace) return this.goTrace(ref); if (ref.stage) return this.goStage(ref); this.select(null); this.ui.showContext('touch', ref); this.walkNear(ref.x, ref.z, null); return; }
    if (kind === 'use') return this.goUse(ref);
    if (kind === 'door') return this.goDoor(ref);
    if (kind === 'note') return this.goNote(ref);
    if (kind === 'yard') return this.goYard(ref);
    if (kind === 'large') return this.goLarge(ref);
    this.select(null);
    if (kind === 'water') return this.goFishing(ref);
    if (kind === 'plant') return this.walkTo(ref.x, ref.z, { type: 'gather', patch: ref });
    if (kind === 'building' || kind === 'stone' || (kind === 'module' && !ref.lv)) this.walkNear(ref.x, ref.z, null);
    if (kind === 'poi') { const p = this.game.terrain.pois[ref]; this.walkNear(p.x, p.z, null); if (!this.game.state.poi[ref]) return; }
    if (kind === 'site' || kind === 'frame') this.walkTo(ref.x, ref.z);
    if (kind === 'brook') { const W = this.game.terrain.W; this.walkNear(ref.i % W, Math.floor(ref.i / W), null); }
    this.ui.showContext(kind, ref);
  }
  touchIce(hit) {
    const i = hit.tile && iceAt(this.game, ...hit.tile, this.world.seasonVals.snow), s = this.game.state; if (!i) return;
    this.world.sing(hit.point?.x ?? i.x + 0.5, hit.point?.z ?? i.z + 0.5); this.audio.ice(NOTES[i.note]); this.haptic('light');
    if (s.journal['ice:sings'] === undefined) { s.journal['ice:sings'] = s.time.day; this.ui.toastNote('The ice answers. Somewhere it sounds deeper'); }
  }
  // A tree you do not know is something to look at first; one you know well is
  // felled at a tap, unless you like it otherwise (systems/reading.js).
  onTreeTap(tree, held = false) {
    const again = this.selected === tree && this.ui.ctx?.dataset.kind === 'tree' && !tree.kept, c = canFell(this.game.state, tree);
    const means = this.game.guest ? 'card' : tapMeans(this.game, tree, this.settings.felling);
    if (tree.stump) { this.select(tree); this.ui.showContext('tree', tree); this.walkNear(tree.x, tree.z, { type: 'clear', tree }); return; }
    if (means === 'mark' && c.ok && !held) return this.startMarking(tree);
    if (c.ok && !this.game.guest && !held && (again || means === 'fell')) return this.fellTree(tree);
    this.select(tree);
    this.ui.showContext('tree', tree);
    this.walkNear(tree.x, tree.z, null);
  }
  fellTree(tree) {
    if (this.game.guest || !canFell(this.game.state, tree).ok) return;
    this.select(tree); this.ui.showContext('tree', tree, { chosen: true });
    this.walkNear(tree.x, tree.z, { type: 'chop', tree });
  }
  goLook(tree) { this.walkNear(tree.x, tree.z, { type: 'look', tree }); }
  atLook(tree) {
    if (tree.stump || !this.game.state.trees.includes(tree)) return;
    this.face(tree); lookClosely(this.game, tree); this.select(tree); this.ui.showContext('tree', tree, { near: true });
    const w = this.world; this.closeUp = { zoom: w.zoomTarget }; w.zoomTarget = Math.max(w.zoomTarget, 1.55); const back = innerWidth < innerHeight ? 2.1 : 0.6; w.lookAt(tree.x + 0.5, tree.z + 0.5, true); w.targetGoal.x += Math.sin(w.azimuth) * back; w.targetGoal.z += Math.cos(w.azimuth) * back; // above the card
    this.audio.pickup(1); this.haptic('light');
  }
  // Whatever closes the card also takes you a step back from the tree.
  stepBack() { const c = this.closeUp; if (!c) return; this.closeUp = null; this.world.zoomTarget = c.zoom; this.world.recenter(); }
  keep(tree) {
    const on = keepTree(this.game, tree), name = SPECIES_BY_ID[tree.sp].short.toLowerCase();
    this.select(null); this.audio.pickup(on ? 3 : 0); this.haptic('light'); this.save();
    this.ui.toastNote(on ? `A ribbon round the trunk. This ${name} stays.` : `The ribbon is off the ${name}`);
  }
  select(tree) { this.selected = tree; if (!tree) this.ui?.hideContext(); }
  treeHp(t) { return treeHp(t); }

  // ---------- Movement
  // The woods are in the way: walk up to the tree that is, and say so.
  pointOut(goals) {
    const p = this.game.state.player, tree = this.home ? null : this.game.treeInTheWay(p.x, p.z, goals);
    const beside = tree && [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dz]) => [tree.x + dx, tree.z + dz]).filter(([x, z]) => this.game.walkable(x, z));
    const path = beside?.length ? this.game.path(p.x, p.z, beside) : null;
    if (!path) return false;
    this.select(tree); this.ui.showContext('tree', tree);
    this.setPath(path, null, null);
    this.ui.banner('', 'The woods are too thick here', `This ${SPECIES_BY_ID[tree.sp].short.toLowerCase()} is in the way. Fell it to get through.`);
    return true;
  }
  // Built yourself in: say so, and light what to take down (systems/shutin.js).
  // What stands in the yard one simply climbs over; walls are another matter.
  showWayOut(goals = [], action = null, target = null) {
    const o = this.home ? null : wayOut(this.game), thing = o && (o.building ?? o.module);
    if (!thing) return false;
    const p = this.game.state.player, over = goals.length ? this.game.climb(p.x, p.z, goals) : null;
    if (over) { this.setPath(over, action, target); this.ui.toastNote(o.building ? `You climb over the ${BUILDING_BY_ID[o.building.type].name.toLowerCase()}` : 'You climb out'); return true; }
    this.select(null); this.path = null; this.walkTarget = null; this.wayOut = thing;
    this.ui.showContext(o.building ? 'building' : 'module', thing);
    const name = BUILDING_BY_ID[thing.type ?? thing.m].name.toLowerCase();
    this.ui.banner('', 'You have built yourself in', `Take down the ${name} that is lit, and you can walk out. You get back what it was made of.`);
    return true;
  }
  walkTo(x, z, action = null, lv = 0) {
    this.stopChopping();
    const p = this.game.state.player;
    const path = this.game.path(p.x, p.z, [[x, z, lv]], p.lv);
    if (!path) {
      if (this.showWayOut(this.game.walkable(x, z) ? [[x, z]] : [], action, [x + 0.5, z + 0.5])) return;
      if (!p.lv && !lv && this.game.walkable(x, z) && this.pointOut([[x, z]])) return;
      const slip = !p.lv && !lv && this.game.walkable(x, z) ? this.game.squeeze(p.x, p.z, [[x, z]]) : null;
      if (slip) { this.setPath(slip, action, [x + 0.5, z + 0.5]); this.ui.toastNote('You squeeze through between the trunks'); return; }
      // Unreachable (water, across the stream, inside closed walls): walk as
      // close as we can. One search over nearby tiles; never recurses.
      const near = this.nearbyWalkable(x, z);
      const alt = near.length ? this.game.path(p.x, p.z, near, p.lv) : null;
      if (alt) this.setPath(alt, null, null);
      return;
    }
    this.setPath(path, action, [x + 0.5, z + 0.5]);
  }
  walkNear(x, z, action) {
    this.stopChopping();
    const p = this.game.state.player;
    const goals = this.game.roundabout(x, z), shut = goals.length && !this.game.walkable(...goals[0]);
    const px = Math.floor(p.x), pz = Math.floor(p.z);
    if (!p.lv && Math.max(Math.abs(px - x), Math.abs(pz - z)) <= 1 && !(px === x && pz === z)) { this.path = null; this.action = action; this.walkTarget = null; return; }
    goals.sort((a, b) => Math.hypot(a[0] - px, a[1] - pz) - Math.hypot(b[0] - px, b[1] - pz));
    const path = goals.length ? this.game.path(p.x, p.z, goals, p.lv) : null;
    if (!path) {
      if (this.showWayOut(goals, action)) return;
      if (!p.lv && this.pointOut([[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dz]) => [x + dx, z + dz]))) return;
      const slip = !p.lv && goals.length ? this.game.squeeze(p.x, p.z, goals) : null;
      if (slip) { this.setPath(slip, action, null); this.ui.toastNote('You squeeze through between the trunks'); return; }
      // Shut in by a bit of everything: over your own things, then.
      const over = !p.lv && goals.length ? this.game.climb(p.x, p.z, goals) : null;
      if (over) { this.setPath(over, action, null); this.ui.toastNote('You climb over what is in the way'); return; }
      if (action) this.ui.banner('', 'You can’t reach that from here', this.game.regionAt(x, z) === 1 ? 'It’s across the stream. A footbridge would help.' : '');
      return;
    }
    this.setPath(path, action, null);
  }
  setPath(path, action, target) {
    // Already there: no way to go is null, not an empty one, or the game believes one is walking for ever.
    const way = path.slice(1).map(([x, z, lv = 0]) => [x + 0.5, z + 0.5, lv]); this.path = way.length ? way : null;
    if (target && this.path) { const last = this.path[this.path.length - 1]; last[0] = target[0]; last[1] = target[1]; }
    this.action = action;
    this.walkTarget = this.path ? this.path[this.path.length - 1] : null;
    this.world.follow = true;
  }
  // Walkable tiles on the player's side of the stream near (x, z), closest first.
  nearbyWalkable(x, z) {
    const p = this.game.state.player;
    const region = this.game.regionAt(p.x, p.z);
    const out = [];
    for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) {
      const tx = x + dx, tz = z + dz;
      if ((dx || dz) && this.game.walkable(tx, tz) && this.game.regionAt(tx, tz) === region) out.push([tx, tz, Math.hypot(dx, dz)]);
    }
    return out.sort((a, b) => a[2] - b[2]).slice(0, 48).map(([tx, tz]) => [tx, tz]);
  }

  // Carrying a log home and sitting down to rest (systems/rest.js). Purely
  // for the look of it: nothing here changes what the player has or can do.
  updateLife(dt) {
    const p = this.game.state.player, c = this.world.character, s = this.game.state;
    this.updateWork(c, s, dt);
    const busy = !!(this.working || this.lathe || this.pot || this.puppets || this.path || this.action || this.chopping || this.fishing || c.swing >= 0 || c.cheer > 0 || this.mode !== 'normal');
    if (this.carry) {
      this.carry.t += dt;
      if (this.chopping || this.carry.t > CARRY_FOR || (!this.path && inYard(s, p.x, p.z)) || this.resting) this.setDownLog();
    }
    // Whoever sits down gets company, if there is a cat.
    const sat = this.fishing ?? (this.resting?.kind === 'bed' ? null : this.resting);
    if (sat !== this.sat) { this.sat = sat; this.game.cat.company = sat ? { kind: this.fishing ? 'fish' : 'rest', x: p.x, z: p.z } : null; }
    this.idle = busy ? 0 : (this.idle || 0) + dt;
    if (busy && this.resting) { this.resting = null; c.setRest(null); c.seat = null; }
    if (!this.resting && this.idle > REST_AFTER) {
      const spot = restSpot(s, p.x, p.z, p.lv || 0, this.game.visitors?.people().map((v) => v.fire));
      if (spot) {
        if (this.carry) this.setDownLog();
        this.resting = spot; c.setRest(spot.kind); c.targetHeading = spot.heading;
        c.seat = spot.kind === 'bench' ? { x: spot.x, z: spot.z, y: spot.y } : null;
      }
    }
  }
  // ---------- At the bench
  // Whoever orders something made goes to the bench and works there. Walk away
  // and it is finished without you: nothing here can hold a job up.
  atRest() { return !(this.home || this.path || this.action || this.chopping || this.fishing || this.playing || this.mode !== 'normal'); }
  benches(station) {
    const s = this.game.state, p = s.player;
    return [...s.buildings.map((b) => { const def = BUILDING_BY_ID[b.type], [w, d] = footprint(def, b.rot); return { def, x: b.x, z: b.z, w, d }; }),
      ...(s.modules ?? []).filter((m) => !m.lv).map((m) => ({ def: BUILDING_BY_ID[m.m], x: m.x, z: m.z, w: 1, d: 1 }))]
      .filter((b) => b.def?.station === station).map((b) => ({ ...b, at: { x: b.x + b.w / 2, z: b.z + b.d / 2 } }))
      .sort((a, b) => Math.hypot(a.at.x - p.x, a.at.z - p.z) - Math.hypot(b.at.x - p.x, b.at.z - p.z));
  }
  goWork(station, back = false) {
    const p = this.game.state.player;
    if (!this.atRest() || p.lv) return;
    if (this.working?.station === station || (back && !this.jobAt(station))) return;
    const follow = this.world.follow; // the picture stays where you are looking
    if (station === 'hand') { this.working = { station, at: null }; return; }
    for (const b of this.benches(station).slice(0, 3)) {
      const round = [];
      for (let x = b.x - 1; x <= b.x + b.w; x++) for (let z = b.z - 1; z <= b.z + b.d; z++) if ((x < b.x || x >= b.x + b.w) !== (z < b.z || z >= b.z + b.d) && this.game.walkable(x, z)) round.push([x, z]);
      const path = round.length ? this.game.path(p.x, p.z, round, 0) : null;
      if (!path || path.length > 40) continue;
      this.working = null;
      const action = { type: 'work', station, at: b.at };
      if (path.length < 2) { this.path = null; this.walkTarget = null; this.action = action; } else { this.setPath(path, action, null); this.world.follow = follow; }
      return;
    }
  }
  jobAt(station) { return this.game.state.jobs.some((j) => RECIPE_BY_ID[j.recipe]?.station === station); }
  // A log rack beside the bench (data/neighbours.js: at_hand): now and then the
  // next log is fetched from it.
  fetchLog(w) {
    const s = this.game.state, p = s.player, bench = s.buildings.find((b) => BUILDING_BY_ID[b.type].station === w.station && Math.hypot(b.x + footprint(BUILDING_BY_ID[b.type], b.rot)[0] / 2 - w.at.x, b.z + footprint(BUILDING_BY_ID[b.type], b.rot)[1] / 2 - w.at.z) < 0.1);
    const rack = bench && neighboursOf(s, bench).find((n) => n.pair.id === 'at_hand')?.other;
    if (!rack || rack.type !== 'log_rack') return;
    const beside = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dz]) => [rack.x + dx, rack.z + dz]).filter(([x, z]) => this.game.walkable(x, z) && !(x === Math.floor(p.x) && z === Math.floor(p.z)));
    const path = beside.length ? this.game.path(p.x, p.z, beside, 0) : null, follow = this.world.follow;
    if (!path || path.length < 2 || path.length > 12) return;
    this.setPath(path, { type: 'fetch', station: w.station, rack }, null); this.world.follow = follow;
  }
  // What one is close to just now, for the view to lean in over (world.js updateLean).
  // Something goes up: the view leans in, those who are near and free come and lend a hand, and the others look on.
  raise(at, secs, tiles, live) {
    const g = this.game; this.raising = { ...at, live }; const hands = tiles ? lendHands(g, at, tiles) : [], waits = g.across?.a?.over ? null : g.across?.v;
    if (tiles || at.r >= 2) this.raising.seen = lookOn((g.visitors?.people() ?? []).filter((v) => !hands.includes(v)), at, secs, waits);
  }
  stands() { const seen = this.raising.seen ?? []; for (const v of seen) v.wave = 1.6; if (seen.length) this.audio.clap(3 + seen.length * 3); this.raising = null; }
  handsOn() {
    if (this.raising && !this.raising.live()) this.raising = null; // taken down again, or done
    if (this.chopping) return this.chopping.tree; if (this.mending) return { near: 1.34 };
    if (this.ui.panel) return null; if (this.raising) return { near: this.raising.r > 2 ? 1.05 : 1.2, at: this.raising };
    if (this.mode !== 'normal') return null;
    return this.ui.ctx?.dataset.kind === 'person' && this.atRest() ? { near: 1.15 } : this.working?.at ? { near: 1.05 } : null;
  }
  updateWork(c, s, dt) {
    if (this.working && (!this.atRest() || !this.jobAt(this.working.station))) this.working = null;
    // Back at a bench where something is being made: take it up again.
    if (!this.working && s.jobs.length && !s.player.lv && this.idle > 0.8 && this.atRest()) {
      for (const st of new Set(s.jobs.map((j) => RECIPE_BY_ID[j.recipe]?.station))) {
        const b = this.benches(st)[0];
        if (b && Math.abs(b.at.x - s.player.x) <= b.w / 2 + 0.8 && Math.abs(b.at.z - s.player.z) <= b.d / 2 + 0.8) { this.working = { station: st, at: b.at, t: 0 }; break; }
      }
    }
    const w = this.working;
    c.work = w ? (w.station === 'cooking' ? 'stir' : w.station === 'hand' ? 'hands' : 'bench') : null;
    if (!w) { const r = this.raising; if (r && this.atRest() && Math.hypot(r.x - s.player.x, r.z - s.player.z) < r.r / 2 + 6) { c.work = 'raise'; c.targetHeading = Math.atan2(r.x - s.player.x, r.z - s.player.z); } return; }
    if (this.carry) this.setDownLog();
    w.t = (w.t || 0) + dt;
    if (w.t > 7 && w.at) { w.t = 0; this.fetchLog(w); if (this.path) { this.working = null; c.work = null; return; } }
    if (w.at) c.targetHeading = Math.atan2(w.at.x - s.player.x, w.at.z - s.player.z);
    if (c.tapped) {
      c.tapped = false;
      this.audio.tapWood();
      if (w.at && !this.settings.reducedMotion) {
        const V = c.group.position.constructor, k = 0.62, x = s.player.x + Math.sin(c.heading) * k, z = s.player.z + Math.cos(c.heading) * k;
        this.world.particles.chipsBurst(new V(x, this.game.heightAt(x, z) + 0.62, z), '#d9b77c', 2, new V(0, 0, 0), 0.4);
      }
    }
  }
  // ---------- The kantele (systems/playing.js)
  // Sit down by `b`, or right where one is, and play.
  // Off to a market or a fair (ui/fairView.js). The valley waits meanwhile.
  goToFair(id, ids) { if (this.fair) return; this.stopWalk?.(); this.select(null); this.fair = new FairView(this, id, ids); }
  fairDone() { this.fair = null; this.last = performance.now(); this.save(); this.ui.open('trade'); }
  goPlay(b = null) {
    if (!canPlay(this.game)) return;
    this.stopFishing(); this.stopPlaying(); this.stopChopping();
    if (b) { this.walkNear(b.x, b.z, { type: 'play' }); if (!this.path && !this.action) this.startPlaying(); }
    else { this.path = null; this.action = null; this.startPlaying(); }
  }
  startPlaying() {
    const s = this.game.state, p = s.player, c = this.world.character;
    if (this.carry) this.setDownLog();
    const spot = restSpot(s, p.x, p.z, p.lv || 0, this.game.visitors?.people().map((v) => v.fire)) ?? { kind: 'fire', x: p.x, z: p.z, heading: c.heading };
    this.playing = new Playing(this.game); this.playing.hands = [0, 0];
    this.resting = spot; c.setRest(spot.kind); c.targetHeading = spot.heading; c.playing = this.playing;
    c.seat = spot.kind === 'bench' ? { x: spot.x, z: spot.z, y: spot.y } : null;
    c.setTool('kantele'); this.audio.setAccompany(true);
    this.select(null); this.ui.showContext('playing', this.playing);
  }
  standUp() { this.resting = null; const c = this.world.character; c.setRest(null); c.seat = null; }
  stopPlaying() {
    if (!this.playing) return;
    const c = this.world.character;
    this.playing = null; c.playing = null; c.setTool(bestTool(this.game.state).id); this.audio.setAccompany(false);
    if (this.ui.ctx?.dataset.kind === 'playing') this.ui.hideContext();
    this.save();
  }
  updatePlaying(dt) {
    const y = this.playing;
    if (!y) return;
    if (this.path || this.action || this.chopping || this.mode !== 'normal' || this.ui.panel || this.ui.ctx?.dataset.kind !== 'playing') { this.stopPlaying(); return; }
    y.hands = y.hands.map((h) => Math.max(0, h - dt * 4));
    y.update(dt, this.audio.eighth);
  }
  // ---------- Fishing (systems/fishing.js)
  // `at`: a water tile. Walk to the bank nearest to it and sit down.
  goFishing([x, z]) {
    if (!canFish(this.game)) return;
    this.stopFishing(); this.stopChopping();
    const spot = fishingSpot(this.game, x, z);
    if (!spot) { this.ui.banner('', 'You can’t reach that water from here', 'Try nearer the bank.'); return; }
    this.setPath(spot.path, { type: 'fish', float: spot.float }, null);
  }
  startFishing(float) {
    const p = this.game.state.player, c = this.world.character;
    if (this.carry) this.setDownLog();
    this.fishing = new Fishing(this.game, float);
    c.setTool('fishing_rod'); c.setRest('fish'); c.lift = 0;
    c.targetHeading = Math.atan2(float[0] - p.x, float[1] - p.z);
    this.ui.showContext('fishing', this.fishing);
  }
  stopFishing() {
    if (!this.fishing) return;
    const c = this.world.character;
    this.fishing = null; c.setRest(null); c.setTool(bestTool(this.game.state).id);
    if (this.ui.ctx?.dataset.kind === 'fishing') this.ui.hideContext();
    this.save();
  }
  updateFishing(dt) {
    if (!this.fishing) return;
    if (this.path || this.action || this.chopping || this.mode !== 'normal') { this.stopFishing(); return; }
    const c = this.world.character;
    c.lift = (c.lift || 0) + ((this.fishing.phase === 'show' ? 1 : 0) - (c.lift || 0)) * Math.min(1, dt * 5);
    this.fishing.update(dt);
  }
  setDownLog() {
    const p = this.game.state.player;
    this.carry = null;
    this.world.character.setCarry(null);
    this.audio.setDown();
    this.world.particles.dustPuff(new (this.world.character.group.position.constructor)(p.x, this.game.heightAt(p.x, p.z), p.z), '#8a6a48', 5, 0.1);
  }

  updateMovement(dt) {
    const p = this.game.state.player, c = this.world.character, folk = this.game.folk;
    if (this.aloft && (this.path || this.action || this.mode !== 'normal')) this.comeDown();
    if (this.aloft) { const v = this.aloft, w = this.world, b = w.folk.large.get(v.id); if (!b) return this.comeDown(); const y = { balloon: w.folk.up + 0.42, treehouse: 1.52, lighthouse: 2.95, ship: 0.22, mill: 0.3 }[v.id], [ox, oz] = { treehouse: [0.62, 0.62], lighthouse: [0.36, 0.36], mill: [0.72, 0.72] }[v.id] ?? [0, 0]; w.perch = { x: b.t.x + 0.5 + ox, z: b.t.z + 0.5 + oz, y }; c.targetHeading = Math.PI / 4; c.moving = false; this.idle = 0; return; }
    if (folk?.joined) { if (this.path || this.action || this.mode !== 'normal') folk.joined = false; else { c.targetHeading = folk.facing ?? c.targetHeading; c.moving = true; this.idle = 0; return; } }
    if (this.path && this.path.length) {
      const [tx, tz, tl = 0] = this.path[0];
      // Going up, take the new storey as the climb starts; going down, keep
      // the old one until the foot of the stairs (see standHeight).
      if (tl > p.lv) p.lv = tl;
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      const speed = WALK_SPEED * walkMultiplier(this.game.state);
      const step = speed * dt;
      c.targetHeading = Math.atan2(dx, dz);
      c.moving = true;
      if (d <= step) { p.x = tx; p.z = tz; p.lv = tl; this.path.shift(); }
      else { p.x += dx / d * step; p.z += dz / d * step; }
      this.footTimer = (this.footTimer || 0) - dt;
      if (this.footTimer <= 0) { this.footTimer = 0.32; this.audio.step(this.surface()); }
      if (!this.path.length) { this.path = null; this.walkTarget = null; }
      return;
    }
    c.moving = false;
    if (this.action) {
      const a = this.action; this.action = null;
      if (a.type === 'chop') this.startChopping(a.tree);
      if (a.type === 'look') this.atLook(a.tree);
      if (a.type === 'clear') { this.face(a.tree); if (clearStump(this.game, a.tree)) { this.audio.chop(3, 'stone'); this.select(null); } }
      if (a.type === 'gather' && gather(this.game, a.patch)) { this.audio.step('grass'); this.haptic('light'); this.save(); }
      if (a.type === 'fish') this.startFishing(a.float);
      if (a.type === 'play') this.startPlaying();
      if (a.type === 'lathe') this.startLathe(a.b);
      if (a.type === 'trace') this.openTrace();
      if (a.type === 'stage') this.openStage(a.t);
      if (a.type === 'pot') this.startPot(a.b);
      if (a.type === 'work') this.working = { station: a.station, at: a.at, t: 0 };
      if (a.type === 'fetch') { this.face(a.rack); this.carry = { t: 0 }; c.setCarry(SPECIES_BY_ID[a.rack.mat]?.bark ?? '#7c5238'); this.audio.pickup(1); this.goWork(a.station, true); }
      if (a.type === 'use') this.atUse(a.use);
      if (a.type === 'large') this.atLarge(a.work);
      if (a.type === 'today') this.touchToday(a.key);
      if (a.type === 'door') this.atDoor();
      if (a.type === 'mend') this.mending = { way: a.way, what: a.what, sp: a.sp, id: a.id, old: a.old, t: 0, n: 0 };
      if (a.type === 'note') this.atNote();
      if (a.type === 'supper') this.supperDo(1);
      if (a.type === 'sleep') this.sleep(a.bed, true);
      if (a.type === 'plant') this.doPlant(a.sp, a.x, a.z);
    }
  }
  surface() {
    const p = this.game.state.player;
    const b = this.game.buildingAt(Math.floor(p.x), Math.floor(p.z));
    if (b && BUILDING_BY_ID[b.type].walkable) return 'wood';
    if (this.world.seasonVals.snow > 0.4) return 'snow';
    return this.game.tileAt(Math.floor(p.x), Math.floor(p.z)) === TILE.SAND ? 'sand' : 'grass';
  }
  face(tree) { const p = this.game.state.player; this.world.character.targetHeading = Math.atan2(tree.x + 0.5 - p.x, tree.z + 0.5 - p.z); }

  // ---------- Chopping
  startChopping(tree) {
    if (tree.stump || !this.game.state.trees.includes(tree)) return;
    const c = canFell(this.game.state, tree);
    if (!c.ok) return;
    this.face(tree);
    const tool = bestTool(this.game.state);
    this.chopping = { tree, tool, t: 0, interval: tool.interval, tap: null, resolved: false };
    this.world.character.startSwing(tool.interval * 0.96);
  }
  stopChopping() { this.chopping = null; this.ui?.hideStrike(); }
  updateChopping(dt) {
    const ch = this.chopping;
    if (!ch) { this.ui.hideStrike(); this.ringPos = null; return; }
    if (ch.tree.stump || !this.game.state.trees.includes(ch.tree)) { this.stopChopping(); return; }
    ch.t += dt;
    const impact = ch.interval * (ch.tool.motion === 'saw' ? 0.5 : 0.66);
    const win = cleanWindow(this.game.state) * ch.interval;
    // Ring position above the notch
    const mesh = this.world.forest.meshes.get(ch.tree.id);
    if (mesh) {
      const pos = mesh.position.clone(); pos.y += 0.6;
      this.ringPos = this.world.project(pos);
      const k = (impact - ch.t) / (impact * 0.9);
      const inWin = ch.t >= impact - win && ch.t <= impact;
      this.ui.showStrike(this.ringPos.x, this.ringPos.y, ch.resolved ? -1 : k, inWin || (ch.resolved && ch.wasClean));
    }
    if (!ch.resolved && ch.t >= impact) {
      ch.resolved = true;
      const clean = ch.tap !== null && ch.tap >= impact - win && ch.tap <= impact + 0.06;
      ch.wasClean = clean;
      const res = strike(this.game, ch.tree, clean);
      if (res.felled) { this.chopping = null; this.ui.hideStrike(); return; }
    }
    if (ch.t >= ch.interval) {
      ch.t = 0; ch.tap = null; ch.resolved = false; ch.wasClean = false;
      this.face(ch.tree);
      this.world.character.startSwing(ch.interval * 0.96);
    }
  }

  // ---------- Planting
  startPlanting(spId) {
    this.exitMode();
    this.mode = 'plant'; this.plantSp = spId;
    this.select(null);
    this.renderPlantBar();
  }
  renderPlantBar(msg = '', bad = false) {
    const sp = SPECIES_BY_ID[this.plantSp];
    const n = count(this.game.state, `${sp.id}_seed`);
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">Planting ${this.escape(sp.short.toLowerCase())}</span><span class="modebar-h${bad ? ' bad' : ''}">${this.escape(msg || `${n} ${n === 1 ? 'seed' : 'seeds'} left · tap open ground`)}</span></div>
      <div class="modebar-row"><button class="pill" data-m="here" ${n ? '' : 'disabled'}>Plant near me</button><span class="spacer"></span><button class="pill go" data-m="done">${glyph('check', 16)} Done</button></div>`, (m) => {
      if (m === 'done') this.exitMode();
      if (m === 'here') { const at = plantingSpot(this.game, canPlant); if (at) this.plantAt(...at); else this.renderPlantBar('No open ground close by', true); }
    });
  }
  plantAt(x, z) {
    const c = canPlant(this.game, x, z);
    if (!c.ok) { this.renderPlantBar(c.reason, true); return; }
    this.walkNear(x, z, { type: 'plant', sp: this.plantSp, x, z });
    if (!this.path && !this.action) this.doPlant(this.plantSp, x, z);
  }
  doPlant(sp, x, z) {
    const r = plant(this.game, sp, x, z);
    if (!r.ok) { if (this.mode === 'plant') this.renderPlantBar(r.reason, true); return; }
    this.world.character.targetHeading = Math.atan2(x + 0.5 - this.game.state.player.x, z + 0.5 - this.game.state.player.z);
    this.world.character.startSwing(1.4, 'plant');
    if (this.mode === 'plant') { if (count(this.game.state, `${sp}_seed`) <= 0) this.exitMode(); else this.renderPlantBar(); }
  }

  // When a chapter opens: a look at what one is now working towards, as soon as
  // the hands are free. A tap, a step or a drag ends it.
  // `said`: somebody is telling about it, and what they say stays on the screen.
  showAim(id, said = false) { this.aim = this.settings.showGoals && !this.home ? { id, said, left: 20 } : null; }
  // And when one ends: the buttons step aside for a moment, and one sees what
  // has changed. Then, and not before, the next chapter is told about.
  showEnd(line, id, then) { this.ending = { line, id, then, left: 25 }; }
  get quiet() { return !!(this.ending || this.moment || this.coming); } // other news waits
  endMoment() { const m = this.moment; if (!m) return; this.moment = null; this.ui.quiet(null); this.world.buildings.hearth = null; this.world.endGlide(); m.then(true); }
  handsFree() { return this.mode === 'normal' && !this.path && !this.chopping && !this.fishing && !this.playing && !this.resting && !this.sailing && !this.mending && this.world.follow && !this.ui.root.querySelector('.modal, .ctx.ember'); }
  updateAim(dt) {
    if (this.moment && (!this.world.gliding || this.ui.panel || this.mode !== 'normal')) this.endMoment();
    const e = this.ending;
    if (e && !document.hidden && !this.ui.panel) {
      if (this.ui.talking) return; // whoever is talking is heard first
      const at = endAt(this.game, e.id);
      if (!at || (e.left -= dt) <= 0) { this.ending = null; e.then(false); }
      else if (this.handsFree() && !this.ui.bannerBusy) {
        this.ending = null; this.moment = e; this.ui.hideContext(); this.world.glide(at.x, at.z, 4.2, 1.45); this.ui.quiet(e.line); this.world.buildings.hearth = { roof: 'cabin', people: at.type }[e.id] ?? null; this.audio.sparkle(); this.haptic('light');
        this.world.particles.sparkle(new THREE.Vector3(at.x, this.world.heightAt(at.x, at.z) + 0.8, at.z), '#ffe9a8', 18);
      }
      return;
    }
    const a = this.aim; if (!a || this.moment || document.hidden || this.ui.panel) return; if ((a.left -= dt) <= 0) { this.aim = null; return; }
    if (!this.handsFree() || this.ui.talking) return;
    this.aim = null; const p = this.game.state.player, at = aimAt(this.game, a.id); if (!at || Math.hypot(at.x - p.x, at.z - p.z) < 7) return;
    if (!a.said) this.ui.hideContext(); this.world.glide(at.x + 0.5, at.z + 0.5, a.said ? 4 : 2.6);
  }
  // ---------- Placement
  startPlacement(type, mat) {
    this.exitMode();
    this.select(null);
    const def = BUILDING_BY_ID[type];
    const p = this.game.state.player;
    if (def.module) {
      // Free building: pieces snap to the tile (and edge) you point at.
      this.mode = 'place';
      this.placing = { type, module: true, mat: mat || this.lastModuleMat || def.slot.options[0], rot: 0, side: 0, x: Math.floor(p.x) + 1, z: Math.floor(p.z) - 1 };
      // Furniture starts on the nearest floor with room for it.
      if (def.role === 'furniture') {
        const at = nearestSpot((x, z) => planModule(this.game, type, x, z, 0, this.placing.mat).ok, Math.floor(p.x), Math.floor(p.z), [0], 40);
        if (at) { this.placing.x = at.x; this.placing.z = at.z; this.faceIt(); if (Math.hypot(at.x - p.x, at.z - p.z) > 2) { this.world.follow = false; this.world.targetGoal.set(at.x + 0.5, this.game.heightAt(at.x + 0.5, at.z + 0.5), at.z + 0.5); } }
      }
      this.updateGhost();
      return;
    }
    this.mode = 'place';
    this.placing = { type, mat: def.slot ? (mat || def.slot.options[0]) : null, rot: 0, x: Math.floor(p.x) + 2, z: Math.floor(p.z) + 1 };
    // Bridges & docks: start the ghost near the closest water. Anything else
    // starts on the nearest free spot, so "Build here" is ready to tap.
    const o = this.outline?.type === type ? this.outline : null; // where one has seen it stand
    if (o) { this.placing = { ...this.placing, x: o.x, z: o.z, rot: o.rot }; if (Math.hypot(o.x - p.x, o.z - p.z) > 4) { this.world.follow = false; this.world.targetGoal.set(o.x + 1, 0, o.z + 1); } }
    else if (def.place) this.placing = { ...this.placing, ...this.findWaterSpot(type) };
    else this.placing = { ...this.placing, ...(startsOn(this.game, type) ?? this.besideNeighbour(type) ?? this.findFreeSpot(type, this.placing.x, this.placing.z)) };
    const { x, z } = this.placing; if (Math.hypot(x - p.x, z - p.z) > 5) { this.world.follow = false; this.world.targetGoal.set(x + 0.5, 0, z + 0.5); }
    this.updateGhost();
  }
  // Pairs you know of (data/neighbours.js) are offered straight away: beside the
  // nearest partner. Those you have not found are yours to find, but for the
  // first one, which a goal asks for.
  besideNeighbour(type) {
    const s = this.game.state, p = s.player, asked = this.game.currentGoal()?.id === 'g_near' && type === 'log_rack';
    for (const pair of NEIGHBOURS) {
      const kinds = pair.a.includes(type) ? pair.b : pair.b.includes(type) ? pair.a : null;
      if (!kinds || !(isFound(s, pair.id) || (asked && pair.id === 'at_hand'))) continue;
      const free = s.buildings.filter((b) => kinds.includes(b.type) && !neighboursOf(s, b).some((n) => n.pair === pair)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      for (const b of free.slice(0, 3)) {
        if (Math.hypot(b.x - p.x, b.z - p.z) > 14) break;
        const at = nearestSpot((x, z, rot) => canPlace(this.game, type, x, z, rot).ok && neighboursOf(s, { type, x, z, rot }).some((n) => n.pair === pair), b.x, b.z, [0], 5);
        if (at) return at;
      }
    }
    return null;
  }
  // Take a building up and look for a better place for it.
  startMoving(b) {
    this.exitMode(); this.select(null);
    this.mode = 'place'; this.placing = { type: b.type, mat: b.mat, rot: b.rot, x: b.x, z: b.z, moving: b };
    this.world.buildings.lift(b, true);
    this.world.follow = false; this.world.targetGoal.set(b.x + 0.5, 0, b.z + 0.5);
    this.updateGhost();
  }
  // ---------- Whole houses, from a plan
  startHouse(plan, mat) {
    this.exitMode(); this.select(null);
    const p = this.game.state.player;
    this.mode = 'place';
    this.placing = { house: true, plan, mat, rot: 0, x: 0, z: 0 };
    this.centreHouse(p.x, p.z);
    const { x, z } = this.placing;
    // The nearest place where it fits, but not around the forester.
    const covers = (hx, hz) => p.x > hx - 1 && p.x < hx + plan.w + 1 && p.z > hz - 1 && p.z < hz + plan.d + 1;
    search: for (let r = 0; r <= 14; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || covers(x + dx, z + dz) || !planHouse(this.game, plan, x + dx, z + dz).ok) continue;
      this.placing.x += dx; this.placing.z += dz; break search;
    }
    const c = { x: this.placing.x + plan.w / 2, z: this.placing.z + plan.d / 2 };
    this.world.follow = false; this.world.targetGoal.set(c.x, this.game.heightAt(c.x, c.z), c.z);
    this.updateGhost();
  }
  centreHouse(x, z) { const p = turnPlan(this.placing.plan, this.placing.rot); this.placing.x = Math.round(x - p.w / 2); this.placing.z = Math.round(z - p.d / 2); }
  updateHouseGhost() {
    const pl = this.placing, s = this.game.state;
    const plan = inWood(turnPlan(pl.plan, pl.rot), pl.mat);
    const site = planHouse(this.game, plan, pl.x, pl.z), cost = planCost(s, plan), afford = hasAll(s, cost), ok = site.ok && afford;
    this.world.modules.showHouse(`${pl.plan.name}|${pl.rot}|${pl.mat}|${plan.pieces.length}`, plan, pl.x, site.y, pl.z, site.ok);
    const woods = ['pine', 'birch', 'oak', 'cedar', 'silverwood', 'spruce', 'willow', 'cherry'].filter((sp) => s.seen[`${sp}_log`]);
    const chip = (sp, name, dot = '') => `<button class="mat-chip${(pl.mat || '') === sp ? ' on' : ''}" data-m="mat:${sp}">${dot}${name}</button>`;
    const msg = !site.ok ? `${site.reason} · tap the ground to move it` : !afford ? 'It fits here · build it bit by bit' : 'Tap to move · tap twice to build';
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">${this.escape(pl.plan.name)}</span><span class="modebar-h${site.ok ? '' : ' bad'}">${this.escape(msg)}</span></div>
      <div class="modebar-row scrollrow">${chip('', 'As drawn')}${woods.map((sp) => chip(sp, SPECIES_BY_ID[sp].short, `<i style="background:${SPECIES_BY_ID[sp].wood}"></i>`)).join('')}</div>
      <div class="reqs">${this.ui.costChips(cost)}</div>
      <div class="modebar-row"><button class="pill" data-m="cancel">${glyph('close', 15)} Cancel</button><button class="pill" data-m="rot">${glyph('rotate', 15)} Turn</button><span class="spacer"></span>${!site.ok ? `<button class="pill go" data-m="spot">${glyph('pin', 15)} Find a place</button>` : !afford ? `<button class="pill go" data-m="mark">${glyph('pin', 15)} Mark it out</button>` : `<button class="pill go" data-m="place" ${ok ? '' : 'disabled'}>${glyph('check', 15)} Build here</button>`}</div>`,
    (m) => {
      if (m === 'cancel') this.exitMode();
      else if (m === 'mark') this.markHouse();
      else if (m === 'spot') this.findSpot();
      else if (m === 'rot') this.placeRotate();
      else if (m.startsWith('mat:')) { pl.mat = m.slice(4) || null; this.updateGhost(); }
      else if (m === 'place') this.confirmPlace();
    });
  }
  keepHouse(piece) {
    const name = prompt('Name these plans', `House ${this.game.state.plans.length + 1}`);
    if (name === null) return;
    const r = keepPlan(this.game, drawPlan(this.game.state, piece, name));
    this.ui.hideContext();
    this.ui.toastNote(r.ok ? 'Plans kept · Build › House plans' : r.reason);
    if (r.ok) this.save();
  }
  findFreeSpot(type, x, z, rots = [0], reach = 8) { return nearestSpot((a, b, rot) => canPlace(this.game, type, a, b, rot).ok, x, z, rots, reach) ?? {}; }
  findWaterSpot(type) {
    const p = this.game.state.player, x = Math.floor(p.x), z = Math.floor(p.z), all = [0, 1, 2, 3];
    return (type === 'bridge' && this.acrossFrom(x, z)) || this.findFreeSpot(type, x, z, all, 120);
  }
  // The nearest bridge that leads to the other side of the water.
  acrossFrom(x, z) { return nearestSpot((a, b, r) => canPlace(this.game, 'bridge', a, b, r).ok && leadsAcross(this.game, a, b, r), x, z, [0, 1], 120); }
  // "Find a place": the nearest one that works, keeping the way it is turned
  // if that is possible, and the view follows.
  findSpot() {
    const pl = this.placing, rots = [0, 1, 2, 3].map((r) => (pl.rot + r) % 4);
    let best;
    if (pl.house) {
      const turned = rots.map((r) => turnPlan(pl.plan, r));
      best = nearestSpot((x, z, r) => planHouse(this.game, turned[rots.indexOf(r)], x, z).ok, pl.x, pl.z, rots, 40);
    } else best = (pl.type === 'bridge' && this.acrossFrom(pl.x, pl.z)) || nearestSpot((x, z, r) => canPlace(this.game, pl.type, x, z, r).ok, pl.x, pl.z, rots, 120);
    if (!best) { this.ui.toastNote('No room for it here. Clearing a few trees may help.'); return; }
    Object.assign(pl, best);
    this.world.follow = false; this.world.targetGoal.set(best.x + 1, this.game.heightAt(best.x + 1, best.z + 1), best.z + 1);
    this.updateGhost();
  }
  moveGhostTo(cx, cy, hit) {
    hit = hit || this.world.pick(cx, cy);
    if (this.placing.house) { this.centreHouse(hit.point.x, hit.point.z); this.updateGhost(); return; }
    if (this.placing.module) {
      const at = this.world.floorAt(cx, cy, this.game.state.player.lv || 0) ?? hit.point, px = at.x, pz = at.z;
      const pl = this.placing;
      pl.x = Math.floor(px); pl.z = Math.floor(pz);
      if (BUILDING_BY_ID[pl.type].module === 'edge') {
        // The edge nearest to where you pointed: N, E, S or W.
        const fx = px - pl.x, fz = pz - pl.z;
        const d = [fz, 1 - fx, 1 - fz, fx];
        pl.side = d.indexOf(Math.min(...d));
      }
      this.faceIt();
      this.updateGhost();
      return;
    }
    const def = BUILDING_BY_ID[this.placing.type];
    const [w, d] = footprint(def, this.placing.rot);
    this.placing.x = Math.round(hit.point.x - w / 2);
    this.placing.z = Math.round(hit.point.z - d / 2);
    // What belongs by the water turns to it by itself.
    if (def.place === 'brookside') this.placing.rot = facing(def, this.placing.x, this.placing.z, this.placing.rot, (x, z, rot) => canPlace(this.game, def.id, x, z, rot, this.placing.moving?.id).ok) ?? this.placing.rot;
    this.updateGhost();
  }
  faceIt() { const pl = this.placing; pl.side = wayToFace(this.game, pl.type, pl.x, pl.z) ?? pl.side; }
  placeRotate() {
    if (this.placing.house) {
      const pl = this.placing, p = turnPlan(pl.plan, pl.rot), cx = pl.x + p.w / 2, cz = pl.z + p.d / 2;
      pl.rot = (pl.rot + 1) % 4; this.centreHouse(cx, cz);
    } else if (this.placing.module) this.placing.side = (this.placing.side + 1) % 4; // edge side, or roof slope
    else this.placing.rot = (this.placing.rot + 1) % 4;
    this.updateGhost();
  }
  updateModuleGhost() {
    const pl = this.placing, def = BUILDING_BY_ID[pl.type], s = this.game.state;
    const plan = planModule(this.game, pl.type, pl.x, pl.z, pl.side, pl.mat);
    const { cost } = moduleCost(s, def, pl.mat);
    const afford = hasAll(s, cost);
    const piece = plan.piece;
    piece.y ??= this.game.heightAt(pl.x + 0.5, pl.z + 0.5);
    this.world.modules.showGhost(piece, plan.ok && afford);
    const ok = plan.ok && afford;
    const mats = def.slot.options.filter((sp) => s.seen[`${sp}_log`]).map((sp) => { const c = moduleCost(s, def, sp).cost; return `<button class="mat-chip${sp === pl.mat ? ' on' : ''}${hasAll(s, c) ? '' : ' short'}" data-m="mat:${sp}"><i style="background:${SPECIES_BY_ID[sp].wood}"></i>${SPECIES_BY_ID[sp].short} <small>${count(s, `${sp}_${def.slot.tag}`)}/${c[`${sp}_${def.slot.tag}`]}</small></button>`; }).join('');
    const pieces = BUILDINGS.filter((b) => b.module && b.category === def.category && isKnown(s, b)).map((b) => `<button class="mat-chip${b.id === pl.type ? ' on' : ''}" data-m="piece:${b.id}">${this.escape(b.name)}</button>`).join('');
    const where = plan.ok ? (piece.lv ? `storey ${piece.lv + 1}` : 'ground floor') : '';
    const msg = !plan.ok ? plan.reason : !afford ? 'Not enough materials' : plan.note ? `${plan.note} · ${where}` : `Tap to move · ${where}`;
    const turn = def.module === 'edge' || (def.role === 'furniture' && plan.ok) ? 'Turn' : def.role === 'roof' ? 'Turn slope' : def.role === 'stairs' ? 'Turn stairs' : '';
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">${this.escape(def.name)}</span><span class="modebar-h${ok ? '' : ' bad'}">${this.escape(msg)}</span></div>
      <div class="modebar-row scrollrow">${pieces}</div>
      <div class="modebar-row scrollrow">${mats}</div>
      <div class="modebar-row"><button class="pill" data-m="cancel">${glyph('close', 15)} Done</button>${turn ? `<button class="pill" data-m="rot">${glyph('rotate', 15)} ${turn}</button>` : ''}${plan.better ? '<button class="pill" data-m="better">Better spot</button>' : ''}<span class="spacer"></span><button class="pill go" data-m="place" ${ok ? '' : 'disabled'}>${glyph('check', 15)} Build</button></div>`,
    (m) => {
      if (m === 'cancel') this.exitMode();
      else if (m === 'rot') this.placeRotate();
      else if (m === 'better') { pl.x = plan.better.x; pl.z = plan.better.z; pl.side = plan.better.dir; this.updateGhost(); }
      else if (m.startsWith('mat:')) { pl.mat = m.slice(4); this.lastModuleMat = pl.mat; this.updateGhost(); }
      else if (m.startsWith('piece:')) { pl.type = m.slice(6); this.faceIt(); this.updateGhost(); }
      else if (m === 'place') this.confirmPlace();
    });
    for (const el of this.ui.modebar?.querySelectorAll('.scrollrow .on') ?? []) el.parentElement.scrollLeft = Math.max(0, el.offsetLeft - 12);
  }
  updateGhost() {
    if (this.placing.house) return this.updateHouseGhost();
    if (this.placing.module) return this.updateModuleGhost();
    const pl = this.placing, def = BUILDING_BY_ID[pl.type];
    const c = canPlace(this.game, pl.type, pl.x, pl.z, pl.rot, pl.moving?.id);
    const cost = pl.moving ? {} : costOn(this.game, def, pl.mat, pl.x, pl.z, pl.rot);
    const afford = hasAll(this.game.state, cost);
    // Whoever it would stand beside: a trail of dots, and a word about it.
    const it = { id: pl.moving?.id, type: pl.type, x: pl.x, z: pl.z, rot: pl.rot }, near = c.ok ? neighboursOf(this.game.state, it) : [];
    // And whom it would do well beside: small lights where that is close enough.
    const would = this.home ? [] : wouldHelp(this.game.state, it), good = would.flatMap(({ other }) => within(other)).filter(([x, z]) => !this.game.buildingAt(x, z) && !this.game.treeAt(x, z)), called = (b) => BUILDING_BY_ID[b.type].name.toLowerCase();
    const meets = near.map(({ pair, other }) => (isFound(this.game.state, pair.id) ? pair.name : pair.id === TOLD ? `Within reach of the ${called(other)}` : 'Something may come of this'))[0], yard = c.ok && !this.home ? yardFor(this.game.state, { id: pl.moving?.id, type: pl.type, x: pl.x, z: pl.z, rot: pl.rot }) : null;
    this.world.buildings.showGhost(pl.type, pl.mat, pl.x, pl.z, pl.rot, c.ok && afford, [...near.map((n) => n.other), ...(yard && !yard.own && !near.some((n) => n.other === yard.heart) ? [yard.heart] : [])], good);
    const s = this.game.state;
    const mats = def.slot && !pl.moving ? def.slot.options.filter((sp) => s.seen[`${sp}_log`]).map((sp) => `<button class="mat-chip${sp === pl.mat ? ' on' : ''}${hasAll(s, buildingCost(def, sp)) ? '' : ' short'}" data-m="mat:${sp}"><i style="background:${SPECIES_BY_ID[sp].wood}"></i>${SPECIES_BY_ID[sp].short} <small>${count(s, `${sp}_${def.slot.tag}`)}/${def.slot.count}</small></button>`).join('') : '';
    const msg = !c.ok ? `${c.reason} · tap the ground to move it` : !afford ? 'Not enough materials' : meets ? meets : stonesAt(this.game, pl.type, pl.x, pl.z, pl.rot) ? STONES.on : would.length ? `It helps closer to the ${called(would[0].other)}` : yard && !yard.own ? `Part of ${nameOf(this.game, yard.kind).replace('The ', 'the ')}` : def.place === 'bridge' ? (leadsAcross(this.game, pl.x, pl.z, pl.rot) ? 'It reaches across' : 'Both ends are on the same side') : 'Tap to move · tap twice to build';
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">${this.escape(def.name)}</span><span class="modebar-h${c.ok && afford ? '' : ' bad'}">${this.escape(msg)}</span></div>
      ${mats ? `<div class="modebar-row">${mats}</div>` : ''}
      <div class="modebar-row"><button class="pill" data-m="cancel">${glyph('close', 15)} Cancel</button><button class="pill" data-m="rot">${glyph('rotate', 15)} Rotate</button><span class="spacer"></span>${c.ok ? `<button class="pill go" data-m="place" ${afford ? '' : 'disabled'}>${glyph('check', 15)} ${pl.moving ? 'Put it here' : 'Build here'}</button>` : `<button class="pill go" data-m="spot">${glyph('pin', 15)} Find a place</button>`}</div>`,
    (m) => {
      if (m === 'cancel') this.exitMode();
      else if (m === 'spot') this.findSpot();
      else if (m === 'rot') this.placeRotate();
      else if (m.startsWith('mat:')) { pl.mat = m.slice(4); this.updateGhost(); }
      else if (m === 'place') this.confirmPlace();
    });
  }
  // Chalk the house on the ground, and fill it in piece by piece.
  markHouse() {
    const pl = this.placing, r = markOut(this.game, inWood(turnPlan(pl.plan, pl.rot), pl.mat), pl.x, pl.z);
    if (!r.ok) { this.updateGhost(); return; }
    this.audio.plant(); this.haptic('light'); this.exitMode();
    this.buildOnHouse(true);
  }
  buildOnHouse(first = false) {
    const r = buildOn(this.game);
    if (r.built) { this.audio.build(); this.haptic('success'); }
    this.save();
    if (r.done) { this.ui.hideContext(); return; }
    this.ui.showContext('frame', this.game.state.frame, { said: r.built ? `${r.built} ${r.built === 1 ? 'piece' : 'pieces'} set.` : first ? 'Marked out.' : r.reason === 'Not enough materials' ? 'Not enough timber for the next piece yet.' : `${r.reason}.` });
  }
  unmarkHouse() { unmark(this.game); this.ui.hideContext(); this.save(); }
  confirmPlace() {
    const pl = this.placing, def = BUILDING_BY_ID[pl.type];
    if (pl.house) {
      const r = buildHouse(this.game, inWood(turnPlan(pl.plan, pl.rot), pl.mat), pl.x, pl.z);
      if (!r.ok) { this.updateGhost(); return; }
      if (!this.raising) this.audio.build(); this.haptic('success'); this.save(); this.exitMode();
      return;
    }
    if (pl.module) {
      // Stay in free-build mode: the ghost re-plans, so walls stack course by course.
      const r = placeModule(this.game, pl.type, pl.x, pl.z, pl.side, pl.mat);
      if (r.ok) { this.audio.build(); this.haptic('light'); this.save(); }
      this.updateGhost();
      return;
    }
    if (pl.moving) {
      const b = pl.moving;
      if (!moveBuilding(this.game, b.id, pl.x, pl.z, pl.rot).ok) { this.updateGhost(); return; }
      this.exitMode(); this.audio.setDown(); this.haptic('light'); this.save(); this.ui.showContext('building', b);
      return;
    }
    const r = place(this.game, pl.type, pl.x, pl.z, pl.rot, pl.mat);
    if (!r.ok) { this.updateGhost(); return; }
    // Paths and fences are often laid in runs; stay in placement for small decor.
    if (def.category === 'garden' && hasAll(this.game.state, buildingCost(def, pl.mat))) { const [w] = footprint(def, pl.rot); pl.x += pl.rot % 2 ? 0 : w; this.updateGhost(); }
    else this.exitMode();
  }
  turnFurniture(m) { this.idle = 0; if (this.resting) { this.resting = null; this.world.character.setRest(null); this.world.character.seat = null; } turnFurniture(this.game, m); this.audio.chop(3); this.save(); }
  removeModule(m) {
    if (this.resting && m.m === 'f_chair') { this.idle = 0; this.resting = null; this.world.character.setRest(null); this.world.character.seat = null; }
    const r = removeModule(this.game, m.id);
    if (!r.ok) { this.ui.banner('', r.reason, ''); return; }
    this.ui.hideContext(); this.audio.thud(); this.save();
  }
  rotateBuilding(b) {
    if (rotateBuilding(this.game, b.id)) { this.ui.showContext('building', b); this.audio.chop(3); }
    else this.ui.toastNote('There is no room to turn it here.');
  }
  demolish(b) { demolish(this.game, b.id); this.ui.hideContext(); this.audio.thud(); this.save(); }

  exitMode() {
    if (this.placing?.moving) this.world.buildings.lift(this.placing.moving, false);
    if (this.mode === 'place') { this.world.buildings.hideGhost(); this.world.modules.hideGhost(); }
    if (this.mode === 'photo') this.exitPhoto();
    this.mode = 'normal'; this.placing = null; this.ui.modeWords = null;
    this.ui.hideModebar();
  }

  // ---------- Photo mode
  enterPhoto() {
    this.world.setSharpness(1); // pictures are taken at full sharpness
    this.ui.close(true); this.exitMode(); this.select(null);
    this.mode = 'photo';
    for (const el of $('#ui').children) if (!el.classList.contains('photo-bar')) el.classList.add('photo-hide', 'hidden');
    const bar = document.createElement('div');
    bar.className = 'photo-bar';
    bar.innerHTML = `<button class="icon-btn" data-p="exit" aria-label="Leave photo mode">${glyph('close', 18)}</button>
      <label style="display:flex;align-items:center;gap:8px;font-size:calc(12px * var(--ts))">${glyph('sun', 16)}<input type="range" min="0" max="1" step="0.005" value="${this.game.state.time.t}" aria-label="Time of day"></label>
      <button class="shutter" data-p="snap" aria-label="Take photo"></button>
      <button class="icon-btn" data-p="rot" aria-label="Rotate">${glyph('rotate', 18)}</button>
      <button class="last-pic hidden" data-p="album" aria-label="Open the album"></button>`;
    bar.querySelector('input').addEventListener('input', (e) => { this.world.photoTime = +e.target.value; });
    bar.addEventListener('click', (e) => {
      const p = e.target.closest('[data-p]')?.dataset.p;
      if (p === 'exit') this.exitMode();
      if (p === 'rot') this.world.rotate(1);
      if (p === 'snap') this.snap();
      if (p === 'album') { this.exitMode(); this.ui.tab.journal = 'album'; this.ui.picture = null; this.ui.open('journal'); }
    });
    $('#ui').appendChild(bar);
    this.photoBar = bar; this.showLastPicture();
    this.world.zoomTarget = Math.min(this.world.zoomTarget, 1);
  }
  // The latest picture, in the photo bar: a way into the album.
  showLastPicture() {
    const b = this.photoBar?.querySelector('.last-pic'), p = this.album.list[0];
    if (!b) return;
    b.classList.toggle('hidden', !p || !!this.home);
    if (p) b.style.backgroundImage = `url("${p.src}")`;
  }
  snap() {
    const st = this.game.state, p = this.album.add({ src: this.world.capture(), name: st.forestName, place: placeOf(st).name, season: this.game.season.name, day: st.time.day + 1, t: this.world.photoTime ?? st.time.t });
    if (!p) { this.ui.toastNote(`The album is full (${ALBUM_SIZE} pictures) · let one go first`); return; }
    this.showLastPicture();
    this.ui.say('Picture taken. It is in your album.');
    const f = document.createElement('div'); f.className = 'flash'; $('#ui').appendChild(f); setTimeout(() => f.remove(), 600);
    this.audio.pluck(1400, 0.05, this.audio.sfx, 0.2);
  }
  exitPhoto() {
    this.world.setSharpness(this.sharp.scale);
    this.photoBar?.remove(); this.photoBar = null;
    this.world.photoTime = null;
    for (const el of $('#ui').querySelectorAll('.photo-hide')) el.classList.remove('photo-hide', 'hidden');
    this.ui.refreshGoal();
  }

  // The same view, once every season (core/views.js).
  takeView() {
    const s = this.game.state; if (this.home || this.sailing || this.mode !== 'normal' || this.ui.panel || this.chopping || this.world.perch || !this.views.album.kept) return;
    const at = viewDue(s, this.views.of(s)); if (!at) return;
    this.views.add(s, at, this.world.view(at, VIEW_HOUR, VIEW_SIDE)); const list = this.views.of(s);
    if (list.length > 1) this.ui.tell('legend', 'The same view', `${viewName(list.at(-1))}, and now`, 'What it looked like then is in Journal › Story.', { go: ['journal', 'stats'] });
  }

  // ---------- Bookmarks
  addBookmark() {
    const p = this.game.state.player;
    const name = prompt('Name this place', `Favourite spot ${this.game.state.bookmarks.length + 1}`);
    if (!name) return;
    this.game.state.bookmarks.push({ name: name.slice(0, 40), x: p.x, z: p.z });
    this.save();
  }
  bookmarkGo(i) { const b = this.game.state.bookmarks[i]; if (b) this.walkTo(Math.floor(b.x), Math.floor(b.z)); }

  // ---------- Settings & saves
  applySettings() {
    saveSettings(this.settings);
    this.game.settings = this.settings;
    this.audio.applyVolumes();
    if (this.world.quality !== this.settings.quality) { this.sharp.reset(); this.world.sharp = 1; this.world.applyQuality(this.settings.quality); }
    this.world.character.setLook(this.settings);
    applyComfort(this.settings);
    this.ui.refreshGoal();
  }
  // True when the world was written.
  save() {
    if (!this.game || this.leaving || this.home) return false;
    if (isElsewhere()) {
      if (!this.toldElsewhere) { this.toldElsewhere = true; this.ui.banner('Open in another window', 'This one no longer saves', 'Close it, and go on in the other.'); this.ui.toastStays('Open in another window. This one no longer saves.'); }
      return false;
    }
    return saveGame(this.game.state);
  }
  // Reload into whatever is now stored. The page saves on its way out, which
  // would write the old world over the new one, so saving stops first.
  leave(view = null) { this.leaving = true; if (view) try { sessionStorage.setItem('timbervalley.title', view); } catch { /* the front page, then */ } location.href = location.pathname; }
  toTitle(view = null) { this.save(); this.leave(view); }
  nameForester(name) { this.settings.forester = this.game.state.forester = cleanName(name); saveSettings(this.settings); this.save(); }
  copyHere() { this.save(); return copyWorld(listWorlds().find((w) => w.current)?.key); }
  importSave(str) {
    try { const s = parseImport(str); this.save(); if (!bringWorld(s)) throw new Error('There is no room for another world. Remove one first, under Your worlds.'); this.leave('list'); }
    catch (e) { this.ui.banner('Import failed', String(e.message || e), ''); }
  }
  newWorld() { this.toTitle('new'); }
  restore(key) {
    this.save();
    if (restoreSnapshot(key)) this.leave(); else this.ui.toastNote('That copy could not be read');
  }

  // ---------- Storeys
  // Keep the forester on something solid (a piece under them may have been
  // taken away) and cut away the house above them when they are inside.
  updateStorey() {
    const g = this.game, p = g.state.player;
    let tx = Math.floor(p.x), tz = Math.floor(p.z);
    if (p.lv > 0 && !this.path && standHeight(g, p.x, p.z, p.lv) === null) {
      p.lv = 0;
      if (!g.walkable(tx, tz)) { const [nx, nz] = this.nearbyWalkable(tx, tz)[0] ?? [tx, tz]; p.x = nx + 0.5; p.z = nz + 0.5; }
    }
    // Furnishing: look into the house being furnished, not the one you are in.
    if (this.mode === 'place' && BUILDING_BY_ID[this.placing?.type]?.role === 'furniture') { tx = this.placing.x; tz = this.placing.z; }
    const mods = g.state.modules;
    let hide = new Set(), room = null;
    if (mods.length) {
      const over = mods.find((m) => BUILDING_BY_ID[m.m].module === 'tile' && m.x === tx && m.z === tz && m.lv > p.lv);
      if (over) {
        // The house: every piece joined to this one through neighbouring tiles.
        const near = (a, b) => touchedTiles(a).some(([ax, az]) => touchedTiles(b).some(([bx, bz]) => Math.abs(ax - bx) <= 1 && Math.abs(az - bz) <= 1));
        const house = new Set([over]);
        const queue = [over];
        while (queue.length) { const a = queue.pop(); for (const b of mods) if (!house.has(b) && near(a, b)) { house.add(b); queue.push(b); } }
        for (const m of house) if (m.lv > p.lv) hide.add(m.id);
        const xs = [...house].map((m) => m.x), zs = [...house].map((m) => m.z);
        room = { x: Math.min(...xs), z: Math.min(...zs), w: Math.max(...xs) - Math.min(...xs) + 1, d: Math.max(...zs) - Math.min(...zs) + 1, y: over.y + p.lv * LEVEL_H };
      }
    }
    this.world.modules.setCut(hide);
    this.world.room = room; // plants in front of it thin out
  }

  // ---------- Loop
  restful(now) {
    if (this.path || this.chopping || this.coming || this.moment || this.fishing || this.playing || this.lathe || this.pot || this.stage || this.sailing || this.world.gliding || this.mode !== 'normal') return false;
    return !!this.ui.panel || now - (this.touched ??= now) > RESTFUL;
  }
  loop(now) {
    if (this.paused || this.fair) { this.last = now; requestAnimationFrame((t) => this.loop(t)); return; }
    // Easy on the battery: every other picture is enough. A little early
    // counts, since frames never arrive exactly on time.
    const gap = now - this.last;
    // A screen that shows more than sixty gets sixty, and half of it is enough
    // while a panel is open or nobody has touched anything for a while.
    const still = this.restful(now);
    if (gap < (this.settings.saver || still ? 29 : 12)) { requestAnimationFrame((t) => this.loop(t)); return; }
    if (!still && !document.hidden && !this.ui.panel && this.mode === 'normal') {
      this.meter.frame(gap, `${this.home ? 'visit' : { vale: 'vale', alpine: 'high valley', meadow: 'water meadows' }[this.game.terrain.place]}, ${this.game.isNight ? 'night' : 'day'}`);
      if (this.sharp.frame(gap, 1000 / (this.settings.saver ? 30 : 60))) this.world.setSharpness(this.sharp.scale);
    }
    if (now - this.beganAt < 60000 && !document.hidden) this.began.frame(gap, (now - this.beganAt) / 1000);
    const dt = Math.min(0.1, gap / 1000);
    this.last = now;
    try {
      this.game.update(dt);
      this.updateMovement(dt);
      this.updateLife(dt);
      // Somebody plays all through the evening, loudest by the fire.
      if (this.revels) { const [hx, hz] = this.game.folk.hearth(), q = this.game.state.player; if (this.game.folk.party !== 'on') this.revels = null; else if (Math.hypot(hx - q.x, hz - q.z) < 13) this.revels.update(dt, 0.34); }
      this.updateFishing(dt); this.updatePlaying(dt); this.updateLathe(dt); this.updatePot(dt); this.updateStage(dt);
      this.updateChopping(dt); this.updateRound(dt); this.updateAim(dt); this.updateArrival(dt); this.updateLessons(dt); this.updateGoalCard(dt); this.updateMending(dt); this.updateLight(dt); this.updateDusk(dt);
      this.hintTimer = (this.hintTimer || 0) - dt;
      if (this.hintTimer <= 0) {
        this.hintTimer = 0.4;
        this.updateStorey();
        if (this.wayOut) { const o = this.home ? null : wayOut(this.game); this.wayOut = o && (o.building ?? o.module); }
        this.outline = this.settings.showGoals && !this.home ? outlineFor(this.game) : null; this.world.buildings.showOutline(this.mode === 'normal' ? this.outline : null);
        this.shimmer = this.home ? null : [...shimmerSpots(this.game), ...oldGlints(this.game)];
        this.hint = this.settings.showGoals && !this.home ? guideFor(this.game, { panel: this.ui.panel, mode: this.mode, choppingId: this.chopping?.tree.id, prevTree: this.hint?.tree, ask: this.asked, seed: this.plantSp }) : null;
        this.ui.applyHint(this.hint);
        this.updateGiving(); if (!this.giving) this.pointAtKind();
        // Asked, and nothing to point at: say so on the card.
        const h = this.hint, still = !!this.asked && !!h && !this.fishing && !this.playing && this.mode === 'normal' && !this.ui.panel && !this.chopping && !h.tree && !h.dock;
        const waiting = still && (h.say ?? 'Nothing to show just now: some things only take time.');
        if (waiting !== (this.waiting ?? false)) { this.waiting = waiting; this.ui.refreshGoal(); }
      }
      if ((this.viewTimer = (this.viewTimer ?? 6) - dt) <= 0) { this.viewTimer = 5; this.takeView(); }
      const p = this.game.state.player;
      const t = this.game.terrain;
      const active = new Set();
      const slots = {};
      for (const j of this.game.state.jobs) { const st = RECIPE_BY_ID[j.recipe]?.station; slots[st] = (slots[st] || 0) + 1; active.add(st); }
      if (this.lathe?.piece && !this.lathe.done) active.add('lathe');
      const onBridge = this.world.groundLift(p.x, p.z, p.lv);
      this.world.update(dt, { realDt: dt, busy: this.handsOn(), photo: this.mode === 'photo', fishing: this.fishing, shimmer: this.shimmer, selected: this.selected && !this.selected.stump ? this.selected : this.selected, walkTarget: this.walkTarget, activeStations: active, onBridge, hintTree: this.wayOut ?? this.hint?.tree });
      // Audio context
      const wd = this.waterDist[Math.floor(p.z) * t.W + Math.floor(p.x)] ?? 99;
      let fire = 0, chimes = 0;
      for (const b of this.game.state.buildings) {
        const d = Math.hypot(b.x + 0.5 - p.x, b.z + 0.5 - p.z);
        if (b.type === 'campfire') fire = Math.max(fire, 1 - d / 7);
        if (b.type === 'pavilion') chimes = Math.max(chimes, 1 - d / 12);
      }
      for (const m of this.game.state.modules) if (m.m === 'f_stove' && m.lv === (p.lv || 0)) fire = Math.max(fire, 0.7 - Math.hypot(m.x + 0.5 - p.x, m.z + 0.5 - p.z) / 6);
      const company = this.game.visitors?.people().some((v) => v.state === 'sit' && Math.hypot(v.x - p.x, v.z - p.z) < 9);
      const wf = this.game.terrain.pois.waterfall;
      const dfall = wf ? Math.hypot(wf.x - p.x, wf.z - p.z) : 99;
      this.game.beat = this.audio.eighth;
      this.audio.update(dt, {
        sky: this.world.sky.id, night: this.world.night, weather: this.game.state.weather.type, season: this.game.season.id, place: this.game.terrain.place, company,
        waterNear: Math.max(Math.max(0, 1 - wd / 6), this.brookNear(p), Math.max(0, 1.6 - dfall / 6)), fireNear: Math.max(0, fire), chimesNear: Math.max(0, chimes),
        birds: this.game.state.buildings.filter((b) => b.type === 'birdhouse').length,
        onOwl: () => { if (Math.random() < 0.5) this.game.seeWildlife('owl'); },
      });
      this.ui.showToward((this.mode === 'normal' || this.mode === 'plant') && !this.ui.panel && !this.path && !this.chopping ? this.world.lightAt() : null);
      this.hudTimer -= dt;
      if (this.hudTimer <= 0) { this.hudTimer = 1; this.ui.refreshHud(); if (!this.home) this.notes.tick(1, this.game.currentGoal()?.id ?? null, this.touched > now - 1500, !!(this.path || this.chopping)); }
      this.ui.tick();
      // Panel pictures, one at a time, while the forester stands still.
      this.aheadTimer = (this.aheadTimer ?? 9) - dt;
      if (this.aheadTimer <= 0 && this.mode === 'normal' && !this.home && !this.ui.panel && !this.path && !this.chopping && !this.coming && !this.world.gliding && now - (this.touched ?? 0) > 700) this.aheadTimer = this.ui.drawAhead() ? 1.2 : 6;
      this.saveTimer += dt;
      if (this.saveTimer > 15) { this.saveTimer = 0; this.save(); }
    } catch (e) {
      console.error(e);
      logError(e, 'loop');
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

Object.assign(App.prototype, leading, turnery, dyeing, staging, marking);
const app = new App();
app.boot();
