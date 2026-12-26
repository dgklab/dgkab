// Persistent game state: creation, versioned migration and (de)serialisation.
//
// Rules for changing the save format:
//   1. Bump SAVE_VERSION.
//   2. Add a migration from the previous version to MIGRATIONS.
//   3. Add a test in tests/save.test.js with an old save fixture.
// Never remove a migration; old saves must always load.
import { cleanName, readLegend, readHeard } from '../data/legend.js';
import { readDiary } from '../systems/diary.js';
import { readHedvig } from '../data/hedvig.js';
import { readCallers } from '../systems/callers.js';
import { readLearnt } from '../systems/lessons.js';
import { readFolk } from '../systems/folk.js';
import { readYards } from '../systems/yards.js';
import { readWorn } from '../systems/trodden.js';
import { readBrook } from '../systems/brook.js';
import { readPaint, cleanPaint } from '../systems/paint.js';
import { readPairs } from '../systems/pair.js';
import { readTurned } from '../systems/lathe.js';
import { readHums, readTunes } from '../systems/hums.js';
import { readGrown } from '../systems/grown.js';
import { readGifts } from '../systems/gifts.js';
import { readCat } from '../systems/cat.js';
import { readTasted } from '../systems/table.js';
import { readFishing, newFishing } from '../systems/fishing.js';
import { stoneFrom, MAX_STONES } from '../systems/greetings.js';
import { PLACE_BY_ID } from '../data/places.js';
import { DEFAULT_LOOK } from '../data/look.js';
import { readGot } from '../systems/materials.js';
import { readLooked } from '../systems/reading.js';
import { readTrade } from '../systems/trade.js';
import { readAcross } from '../systems/across.js';
import { readHorse } from '../systems/horse.js';
import { readFocus } from '../systems/chapters.js';
import { readTrack } from '../systems/buildbook.js';
import { generateTerrain, generateTrees, LAY, readLay } from './worldgen.js';
import { newOld, readOld } from '../systems/oldyard.js';
import { readSupper } from '../systems/supper.js';
import { readShown } from '../systems/steps.js';
import { readRings } from '../systems/rings.js';
import { readMend, headFound } from '../systems/ember.js';

export const SAVE_VERSION = 10;

export const DEFAULT_SETTINGS = {
  forester: '', master: 0.8, music: 0.7, ambience: 0, sfx: 0.85, soundV: 2,
  asmr: false, haptics: true, reducedMotion: false, quality: 'high', saver: false, textSize: 1,
  dayLength: 720, showGoals: true, nearButton: false,
  felling: 'quick', // what a tap on a tree means (systems/reading.js)
  ...DEFAULT_LOOK,
};

// Settings saved by an older version, brought up to date.
export function upgradeSettings(saved) {
  const s = { ...DEFAULT_SETTINGS, ...saved, learnt: readLearnt(saved.learnt) };
  // 0.9: music took the place of the wind and rustle. The old levels are
  // replaced once; whatever is chosen after that is kept.
  if (!saved.soundV) Object.assign(s, { music: DEFAULT_SETTINGS.music, ambience: DEFAULT_SETTINGS.ambience, soundV: DEFAULT_SETTINGS.soundV });
  return s;
}

export function createNewState({ seed = (Math.random() * 2 ** 31) | 0, forestName = 'Stillwood Valley', forester = '' } = {}) {
  const terrain = generateTerrain(seed, 'vale', LAY);
  const { trees, nextId } = generateTrees(terrain, seed);
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    seed,
    lay: LAY,         // how the landmarks lie (core/worldgen.js)
    forestName,
    forester: cleanName(forester), // what the forester is called, or '' (data/legend.js)
    callers: {}, // who has been to ask about a chapter (systems/callers.js)
    hedvig: readHedvig(null), // Aunt Hedvig's visits (data/hedvig.js)
    diary: readDiary(null), // when goals were reached, for “How it went” (systems/diary.js)
    heard: [],        // neighbours who have told their version of it
    legend: {},       // part of the family legend -> day it was found
    named: true,      // the name has followed the game's last change of name
    createdAt: now,
    savedAt: now,
    playTime: 0,
    place: 'vale',    // where you are (data/places.js)
    elsewhere: {},    // the other places, as you left them (systems/travel.js)
    time: { day: 0, t: 0.3 }, // t: fraction of the current day (0.3 ≈ morning)
    weather: { type: 'clear', left: 240 },
    player: { x: terrain.start.x + 0.5, z: terrain.start.z + 0.5, lv: 0 },
    inventory: { hatchet: 1 },
    seen: { hatchet: true },
    trees,
    nextId,
    buildings: [],
    jobs: [],
    known: {},        // discovered recipe / building ids (only for hidden ones)
    journal: {},      // journal entry key -> day discovered
    poi: {},          // poi id -> { day }
    mastery: { forestry: 0, carpentry: 0, architecture: 0, cultivation: 0, exploration: 0 },
    stats: { felled: {}, crafted: {}, built: {}, planted: 0, craftedTotal: 0, cleanStrikes: 0, figured: 0, ancientFelled: 0 },
    goalsDone: {},
    rings: {},        // one's own trunk (systems/rings.js)
    shown: {},        // the goal cards that have been (systems/steps.js)
    focus: null,      // the chapter one has chosen (systems/chapters.js)
    wish: null,       // the idea shown when the goals are done (data/wishes.js)
    lately: [],       // the latest news, newest first: { k, t, go? } (systems/news.js)
    hums: {},         // the tune of the brook, as others hum it (systems/hums.js)
    paint: { pots: [], last: null, day: 0, known: false, on: 0 }, // colours (systems/paint.js)
    pairs: [],        // made by two, one part each (systems/pair.js)
    turned: [],       // what you have made on the lathe (systems/lathe.js)
    tunes: [],        // tunes from other valleys (systems/hums.js)
    greetings: [],    // painted stones left by guests (systems/greetings.js)
    bookmarks: [],
    folk: readFolk(null), // those who have moved in (systems/folk.js)
    worn: {},         // where people walk (systems/trodden.js)
    supper: {},       // the first supper at Ember’s cabin (systems/supper.js)
    old: terrain.yard ? newOld(terrain.yard) : null, // what is left of Ember’s yard (systems/oldyard.js)
    mend: null,       // Ember’s cabin, as far as it is mended (systems/ember.js)
    yards: {},        // places that grew from being used (systems/yards.js)
    brook: null,      // the spring and where its water goes (systems/brook.js)
    grown: {},        // species -> { day, n }: timber you planted yourself (systems/grown.js)
    got: {},          // item -> how many you have had in all
    across: null, horse: null,     // Tobben, on the other side of the stream (systems/across.js)
    trade: readTrade(null), // the two ways to make a living (systems/trade.js)
    track: null,      // the building you have set your mind on (systems/buildbook.js)
    looked: {},       // species -> close looks (systems/reading.js)
    graded: {},       // species -> [fine, exquisite] timber set aside
    modules: [],      // free-build pieces (systems/modules.js)
    fishing: newFishing(),
    asked: [],        // friends asked over for an evening (systems/visitors.js)
    cat: null,        // { coat, day, name } once one has moved in (systems/cat.js)
    tasted: {},       // patron -> dishes they have been offered
    gifts: {},        // patron -> whittled animals they keep
    commissions: { open: [], done: 0, seq: 0, wait: 0, recent: [] }, // notice board (systems/commissions.js)
    frame: null,      // a house marked out, to be filled in (systems/outline.js)
    plans: [],        // house plans kept: [{ code }] (systems/blueprints.js)
    forage: null,     // seasonal plants picked and the tree in its glory (systems/seasonal.js)
    sites: null,      // worn places to restore, chosen on first load (systems/restoration.js)
  };
}

// --- Migrations: each takes a save of version v and returns version v + 1.
export const MIGRATIONS = {
  // v1 had no bookmarks and stored weather as a string.
  1: (s) => {
    s.bookmarks = s.bookmarks ?? [];
    if (typeof s.weather === 'string') s.weather = { type: s.weather, left: 120 };
    s.weather = s.weather ?? { type: 'clear', left: 120 };
    s.stats = { felled: {}, crafted: {}, built: {}, planted: 0, craftedTotal: 0, cleanStrikes: 0, figured: 0, ancientFelled: 0, ...s.stats };
    s.version = 2;
    return s;
  },
  // v3 adds timber quality: graded timber set aside per species.
  2: (s) => {
    s.graded = s.graded ?? {};
    s.version = 3;
    return s;
  },
  // v4 adds free building: snapped floors, walls and roofs.
  3: (s) => {
    s.modules = s.modules ?? [];
    s.version = 4;
    return s;
  },
  // v5 adds commissions on the notice board.
  4: (s) => {
    s.commissions = s.commissions ?? { open: [], done: 0, seq: 0, wait: 0 };
    s.version = 5;
    return s;
  },
  // v6 adds worn places. Where they lie depends on what has been built, so
  // the game chooses them when it loads the world.
  5: (s) => {
    s.sites = null;
    s.version = 6;
    return s;
  },
  // v7 adds house plans.
  6: (s) => {
    s.plans = s.plans ?? [];
    s.version = 7;
    return s;
  },
  // v8 adds seasonal plants; the season is set up when the world is loaded.
  7: (s) => {
    s.forage = null;
    s.version = 8;
    return s;
  },
  // v9 adds a second valley. Everything so far is in the first.
  8: (s) => {
    s.place = 'vale';
    s.elsewhere = {};
    s.version = 9;
    return s;
  },
  // v10 adds houses marked out on the ground.
  9: (s) => {
    s.frame = null;
    s.version = 10;
    return s;
  },
};

export function migrate(save) {
  if (!save || typeof save !== 'object') throw new Error('Save is not an object');
  let s = save;
  if (typeof s.version !== 'number') s.version = 1;
  if (s.version > SAVE_VERSION) throw new Error(`Save is from a newer version (${s.version})`);
  while (s.version < SAVE_VERSION) {
    const m = MIGRATIONS[s.version];
    if (!m) throw new Error(`No migration from version ${s.version}`);
    s = m(s);
  }
  return s;
}

export function validate(s) {
  const problems = [];
  if (!Number.isFinite(s.seed)) problems.push('seed');
  if (!Array.isArray(s.trees)) problems.push('trees');
  if (!Array.isArray(s.buildings)) problems.push('buildings');
  if (typeof s.inventory !== 'object' || s.inventory === null) problems.push('inventory');
  if (!s.player || !Number.isFinite(s.player.x)) problems.push('player');
  if (problems.length) throw new Error(`Save is damaged (${problems.join(', ')})`);
  // Gentle repairs.
  for (const k of Object.keys(s.inventory)) if (!(s.inventory[k] > 0)) delete s.inventory[k];
  s.jobs = Array.isArray(s.jobs) ? s.jobs : [];
  s.graded = s.graded ?? {};
  s.modules = Array.isArray(s.modules) ? s.modules : [];
  if (typeof s.wish !== 'string') s.wish = null;
  s.greetings = (Array.isArray(s.greetings) ? s.greetings : []).map(stoneFrom).filter(Boolean).slice(0, MAX_STONES);
  s.lately = (Array.isArray(s.lately) ? s.lately : []).filter((n) => n && typeof n.t === 'string' && typeof n.k === 'string').slice(0, 12)
    .map((n) => ({ k: n.k.slice(0, 60), t: n.t.slice(0, 120), ...(Array.isArray(n.go) ? { go: n.go.slice(0, 3).map(String) } : {}) }));
  const frame = (f) => (f && typeof f.code === 'string' && [f.x, f.z].every(Number.isInteger) && Number.isFinite(f.y) ? { code: f.code, x: f.x, z: f.z, y: f.y } : null);
  s.frame = frame(s.frame);
  if (!PLACE_BY_ID[s.place]) s.place = 'vale';
  // A place that cannot be read is made anew; the others are kept.
  for (const p of Object.values(s.elsewhere ?? {})) if (p) { p.worn = readWorn(p.worn); p.brook = readBrook(p.brook); }
  s.elsewhere = Object.fromEntries(Object.entries(s.elsewhere ?? {}).filter(([id, p]) => PLACE_BY_ID[id] && id !== s.place && Array.isArray(p?.trees) && Number.isFinite(p.player?.x)).map(([id, p]) => [id, {
    ...p, at: Number.isFinite(p.at) ? p.at : s.playTime || 0, buildings: Array.isArray(p.buildings) ? p.buildings : [], modules: Array.isArray(p.modules) ? p.modules : [], jobs: Array.isArray(p.jobs) ? p.jobs : [], bookmarks: Array.isArray(p.bookmarks) ? p.bookmarks : [], sites: Array.isArray(p.sites) ? p.sites : null, forage: p.forage ?? null, frame: frame(p.frame) }]));
  // The storey the forester stands on (0 = ground); older saves have none.
  s.player.lv = Number.isInteger(s.player.lv) && s.player.lv >= 0 && s.player.lv <= 3 ? s.player.lv : 0;
  const c = s.commissions && typeof s.commissions === 'object' ? s.commissions : {};
  s.commissions = { done: 0, seq: 0, wait: 0, ...c, recent: Array.isArray(c.recent) ? c.recent.filter((n) => typeof n === 'string').slice(-9) : [], open: Array.isArray(c.open) ? c.open.filter((n) => n && n.wants) : [] };
  s.lay = readLay(s.lay); s.old = readOld(s.old, s.lay, s.lay >= 3 ? generateTerrain(s.seed, 'vale', s.lay).yard : null); if (!s.old) s.goalsDone = { ...s.goalsDone, g_old: 1 }; s.supper = readSupper(s.supper); if (!s.supper) s.goalsDone = { ...s.goalsDone, g_supper: 1 }; s.mend = readMend(s.mend); if (headFound(s)) s.goalsDone.g_roof ??= 1; // found before there was a roof to raise
  s.yards = readYards(s.yards); s.grown = readGrown(s.grown); s.folk = readFolk(s.folk); s.worn = readWorn(s.worn); s.brook = readBrook(s.brook); s.hums = readHums(s.hums); s.tunes = readTunes(s.tunes); s.turned = readTurned(s.turned); s.pairs = readPairs(s.pairs); s.paint = readPaint(s.paint); cleanPaint(s.buildings); cleanPaint(s.modules);
  s.fishing = readFishing(s.fishing);
  s.tasted = readTasted(s.tasted); s.gifts = readGifts(s.gifts);
  s.cat = readCat(s.cat);
  s.forester = cleanName(s.forester); s.legend = readLegend(s.legend); s.heard = readHeard(s.heard); s.diary = readDiary(s.diary); s.hedvig = readHedvig(s.hedvig); s.callers = readCallers(s.callers);
  s.asked = Array.isArray(s.asked) ? [...new Set(s.asked.filter((k) => typeof k === 'string'))].slice(0, 2) : [];
  s.forage = s.forage && Number.isInteger(s.forage.n) ? { n: s.forage.n, picked: { ...s.forage.picked }, tree: s.forage.tree ?? null, met: !!s.forage.met } : null;
  s.plans = Array.isArray(s.plans) ? s.plans.filter((p) => p && typeof p.code === 'string').map((p) => ({ code: p.code })) : [];
  s.sites = Array.isArray(s.sites) ? s.sites.filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.z)).map((c) => ({ ...c, heal: Math.min(1, Math.max(0, +c.heal || 0)) })) : null;
  s.known = s.known ?? {}; s.journal = s.journal ?? {}; s.poi = s.poi ?? {}; s.goalsDone = s.goalsDone ?? {};
  // Forests left with the old default name take the game's new name.
  // The game has been called Everwood and Timber Valley. A forest that still
  // has one of those names was never given one of its own, and follows along,
  // once: after that the name is whatever the player says.
  if (!s.named && ['Everwood', 'Timber Valley'].includes(s.forestName)) s.forestName = 'Stillwood Valley';
  s.named = true;
  s.mastery = { forestry: 0, carpentry: 0, architecture: 0, cultivation: 0, exploration: 0, ...s.mastery };
  readLooked(s); s.got = readGot(s); s.track = readTrack(s.track); s.trade = readTrade(s.trade); s.across = readAcross(s.across); s.horse = readHorse(s.horse); s.focus = readFocus(s.focus);
  if (!s.shown && s.goalsDone.g_roof) s.goalsDone.g_light ??= 1; // past it before there was a lamp to hang
  s.rings = readRings(s.rings, s);
  s.shown = readShown(s.shown, s); for (const l of [s.buildings, ...Object.values(s.elsewhere).map((p) => p.buildings)]) for (const b of l) if (b && b.up !== undefined && ![1, 2].includes(b.up)) delete b.up;
  return s;
}

export function serialize(state, now = Date.now()) {
  return JSON.stringify({ ...state, savedAt: now });
}

export function deserialize(text) {
  return validate(migrate(JSON.parse(text)));
}

// Portable save string for export/import (base64 of the JSON).
export function exportSave(state) {
  const json = serialize(state);
  return typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(json))) : Buffer.from(json, 'utf8').toString('base64');
}
export function importSave(str) {
  const json = typeof atob === 'function' ? decodeURIComponent(escape(atob(str.trim()))) : Buffer.from(str.trim(), 'base64').toString('utf8');
  return deserialize(json);
}
