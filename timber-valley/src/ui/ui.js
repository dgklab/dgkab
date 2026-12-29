// The interface: HUD, dock, context card, toasts, banners and the panels
// (bag, craft, build, plant, journal, settings). Plain DOM, no framework.
import { NOTES, write, mayWrite } from '../systems/note.js';
import { ITEM_BY_ID, ITEMS, itemName } from '../data/items.js';
import { treeCard } from './treeCard.js';
import { HarvestView } from './harvest.js';
import { FindCards, materialsPage } from './materialsView.js';
import { cardFor } from '../systems/materials.js';
import { FELLING, RANKS, canMark, knownKinds, knows, rankOf } from '../systems/reading.js';
import { SPECIES, SPECIES_BY_ID, STAGES, RARITY_LABEL } from '../data/species.js';
import { DISH_BY_ID } from '../data/dishes.js';
import { JOBS } from '../data/hands.js';
import { idle } from '../systems/hands.js';
import { LEGEND, LETTER_END, VERSIONS, partsKnown, truthOf as legendTruth } from '../data/legend.js';
import { TALE_BY_ID } from '../data/tales.js';
import { ARC_BY_ID } from '../data/arcs.js';
import { USES } from '../data/uses.js';
import { WORK_BY_ID } from '../data/works.js';
import { telling, truthOf } from '../systems/tales.js';
import { part } from '../systems/arcs.js';
import { marginFor } from '../systems/margins.js';
import { PAGES, PAGE_AT, LAST_PAGE, pagesFound, wholeNotebook } from '../data/notebook.js';
import { canPlay } from '../systems/playing.js';
import { STRINGS } from '../data/strings.js';
import { canAsk, likelyMaterial } from '../systems/guide.js';
import { onHomeScreen, canKeep } from '../core/home.js';
import { SETTLERS, ROOM } from '../data/settlers.js';
import { FEAST } from '../data/moments.js';
import { invite, livesHere, neighbours as folkHere } from '../systems/folk.js';
import { canGive, giftsFor, keptBy } from '../systems/gifts.js';
import { whittledId } from '../data/whittling.js';
import { chronicle, asText } from '../systems/chronicle.js';
import { CROPS, CROP_BY_ID, STAGE_WORDS } from '../data/garden.js';
import { stageOf, sow, pickAround } from '../systems/garden.js';
import { CAT_NAMES } from '../data/cat.js';
import { dishesIn, canOffer, eat } from '../systems/table.js';
import { RECIPES, STATIONS, RECIPE_BY_ID } from '../data/recipes.js';
import { PLACES, PLACE_BY_ID } from '../data/places.js';
import { frameStatus } from '../systems/outline.js';
import { writeInvitation, readInvitation } from '../systems/visits.js';
import { placeOf, otherPlaces } from '../systems/travel.js';
import { BUILDINGS, BUILDING_BY_ID, CATEGORIES, buildingCost } from '../data/buildings.js';
import { FISH, LETTERS, LETTER_FROM, WATERS } from '../data/fish.js';
import { waterAt } from '../systems/fishing.js';
import { POIS, WILDLIFE, SKILLS } from '../data/world.js';
import { toSetOut, setOut } from '../systems/shelf.js';
import { bedtime } from '../systems/sleep.js';
import { GREETINGS, isGreeting, layGreeting, letGo } from '../systems/greetings.js';
import { ALBUM_SIZE, captionOf } from '../core/album.js';
import { DOOR, OPEN } from '../data/door.js';
import { callNow, couldLeave, mayKnock } from '../systems/door.js';
import { viewName } from '../core/views.js';
import { drawPostcard } from './postcard.js';
import { copyText, selectAll, BY_HAND } from './copy.js';
import { News, toolsReady, quietStart } from '../systems/news.js';
import { WISHES, wishKey } from '../data/wishes.js';
import { GOALS } from '../data/goals.js';
import { howKnown, inBook, standing, track } from '../systems/buildbook.js';
import { WOOD, TRAITS } from '../data/wood.js';
import { mayWear } from '../systems/great.js';
import { GROW } from '../data/great.js';
import { renderTrade, tradeClick } from './tradeView.js';
import { CUSTOMERS, GOODS, WAYS } from '../data/trade.js';
import { buildCard, buildPage, laterCard } from './buildPage.js';
import { GRADES, bestStock } from '../systems/quality.js';
import { TOOLS } from '../data/tools.js';
import { itemIcon, glyph } from './icons.js';
import { needChip, showTrees } from './needs.js';
import { thumbnail, hasThumbnail, readyThumbnail, drawingThumbnail, portraitOf } from '../world/world.js';
import { YES, PEOPLE, TIER_NAMES } from '../data/people.js';
import { SITES, SITE_BY_ID } from '../data/restoration.js';
import { siteStatus } from '../systems/restoration.js';
import { tierOf, mayAsk, askOver, ASK_MAX } from '../systems/visitors.js';
import { count, hasAll, levelProgress, isKnown } from '../systems/progress.js';
import { NEIGHBOURS } from '../data/neighbours.js';
import { yardFor, nameOf as yardName, namesOf, whyOf, callYard, askOf } from '../systems/yards.js';
import { YARDS, YARD_IDS } from '../data/yards.js';
import { cardDue, stepNow } from '../systems/steps.js';
import { goalPic } from './goalCard.js';
import { trunk, trunkSvg } from '../systems/rings.js';
import { cardOf, costOn } from '../systems/oldyard.js';
import { RUIN_BY_ID } from '../data/oldyard.js';
import { supperCard } from '../systems/supper.js';
import { nextMend, waitsForDark, placeText, mayNotch } from '../systems/ember.js';
import { HORSE_AT, canMendHorse, legWoods } from '../systems/horse.js';
import { HORSE, NOTCH } from '../data/horse.js';
import { atHome, isTimber, stackLine } from '../systems/stack.js';
import { DARK, HOME } from '../data/ember.js';
import { neighboursOf, isFound } from '../systems/neighbours.js';
import { canMove } from '../systems/construction.js';
import { needs, canCraft, maxCraftable, stationCount, enqueue, cancelJob, scaled, jobSeconds } from '../systems/crafting.js';
import { exportSave } from '../core/state.js';
import { nearby, whereIs, growsElsewhere } from '../systems/nearby.js';
import { SEASONAL } from '../data/seasonal.js';
import { READY_PLANS, MAX_PLANS, decodePlan, keepPlan, planCost, inWood } from '../systems/blueprints.js';
import { boardOf, canFulfil, gradedOk, fulfil, setAside, PATRONS } from '../systems/commissions.js';
import { summary } from '../systems/diary.js';
import { ASKS } from '../systems/notes.js';
import { HEDVIG, aboutHedvig, whoIs, lookOfPerson } from '../data/hedvig.js';
import { errorLog, errorReport, clearErrors } from '../core/errlog.js';
import { choices, choose, currentChapter, openChapters, progress, letterHome, chapterOf } from '../systems/chapters.js';
import { askNow } from '../systems/callers.js';
import { WISH, WROTE_ALL } from '../data/chapters.js';
import { guideFor, aboutCabin } from '../systems/guide.js';
import { FIGURES, SKINS, HAIR_COLORS, HAIR, BEARDS, HATS, HAT_COLORS, JACKET_COLORS, TROUSER_COLORS, FACES, NECKS, SCARF_COLORS, COATS, PACKS, PAINTS, lookOf } from '../data/look.js';
import { FOLEY } from '../data/foley.js';
import { listSnapshots } from '../core/storage.js';
import { VERSION } from '../data/version.js';
import { GATHER_BY_ID } from '../data/gathers.js';
import { metAll } from '../systems/gathers.js';
import { VESSEL, CHIME_COLORS } from '../data/brook.js';
import { lettersSoFar, knowsRound } from '../systems/downstream.js';
import { hum } from '../systems/hums.js';
import { logsFor, begun, inUseNow, wordOf } from '../systems/lathe.js';
import { LATHE, TAKERS } from '../data/lathe.js';
import { PLAY, END, TOUR } from '../data/play.js';
import { TRACE } from '../data/traces.js';
import { mayAccuse, cluesOf, besideOf, traceLine } from '../systems/traces.js';
import { isPlay, openPlay } from '../systems/play.js';
import { showTour } from './tour.js';
import { dyesFor, stirred, nameOf } from '../systems/paint.js';
import { POT, HANDFULS } from '../data/paint.js';
import { maySend, noteOf, became } from '../systems/pair.js';
import { PAIR, MOST_PARTS } from '../data/pair.js';
import { drawPair } from './latheDraw.js';
import { isWheel, isCog, drinks, turned, paceOf, turnedSoFar } from '../systems/turning.js';
import { PACE as PACE_WORDS } from '../data/turning.js';
import { LEAST } from '../data/hums.js';
import { reachesLake } from '../systems/brook.js';
import { clueFor, since } from '../systems/clues.js';
// Something one has seen a sign of, in pencil. At most one on a page: a notebook is of what one has met.
// Ember’s hand, in the margin of your own page (systems/margins.js).
const inkOf = (t) => (t ? `<p class="margin">${esc(t)} <span>E.</span></p>` : '');
const pencil = (t) => (t ? `<p class="clue">${esc(t)}</p>` : '');

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (t) => { const m = Math.floor(t * 24 * 60); const hh = Math.floor(m / 60), mm = m % 60; return `${String(hh).padStart(2, '0')}:${String(mm - (mm % 10)).padStart(2, '0')}`; };

const BAG_TABS = [
  // Timber lies in a stack at home, and everything else is carried (systems/stack.js).
  { id: 'all', name: 'In the bag', test: () => true },
  { id: 'timber', name: 'At home', home: true, test: () => true },
  { id: 'materials', name: 'Materials', test: (it) => it.tags.includes('material') || it.tags.includes('component') || it.tags.includes('relic') },
  { id: 'seeds', name: 'Seeds', test: (it) => it.tags.includes('seed') },
  { id: 'crafted', name: 'Crafted', test: (it) => ['furniture', 'food', 'carving', 'masterwork', 'tool'].some((t) => it.tags.includes(t)) },
];

const blobOf = (src) => { const [head, body] = src.split(','), bin = atob(body); return new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], { type: head.slice(5, head.indexOf(';')) }); };
const fileName = (p) => `${p.name.replace(/[^\p{L}\p{N}_-]+/gu, '-')}-day${p.day}.jpg`;
const UNLOCK_FOLD = { group: 'unlock', k: 'New plans & recipes', s: 'Find them in Build and at your stations.' };

// A house seen from above: ground-floor rooms, walls, windows, doors, stairs.
function planSvg(plan) {
  const at0 = plan.pieces.filter((m) => m.lv === 0), wood = (m) => SPECIES_BY_ID[m.mat].wood;
  const line = (m, extra) => (m.side === 0 ? `<line x1="${m.x}" y1="${m.z}" x2="${m.x + 1}" y2="${m.z}" ${extra}/>` : `<line x1="${m.x}" y1="${m.z}" x2="${m.x}" y2="${m.z + 1}" ${extra}/>`);
  const LINE = { m_wall: 'stroke="#4a3a2c" stroke-width=".16"', m_window: 'stroke="#7fb4c4" stroke-width=".16"', m_door: 'stroke="#c98a3a" stroke-width=".16" stroke-dasharray=".25 .13"', m_rail: 'stroke="#8c7a63" stroke-width=".07"' };
  const tiles = at0.filter((m) => m.m === 'm_floor').map((m) => `<rect x="${m.x + 0.02}" y="${m.z + 0.02}" width=".96" height=".96" fill="${wood(m)}"/>`);
  const things = at0.filter((m) => m.m.startsWith('f_') && m.m !== 'f_rug').map((m) => `<rect x="${m.x + 0.24}" y="${m.z + 0.24}" width=".52" height=".52" rx=".1" fill="#6b5236" opacity=".55"/>`);
  const steps = at0.filter((m) => m.m === 'm_stairs').map((m) => `<g transform="translate(${m.x + 0.5} ${m.z + 0.5}) rotate(${(m.dir ?? 0) * 90})">${[-0.4, -0.2, 0, 0.2, 0.4].map((y, i) => `<rect x="-.45" y="${y - 0.1}" width=".9" height=".17" fill="#6b5236" opacity="${1 - i * 0.17}"/>`).join('')}</g>`);
  return `<svg viewBox="-.6 -.6 ${plan.w + 1.2} ${plan.d + 1.2}" aria-hidden="true">${tiles.join('')}${things.join('')}${steps.join('')}${at0.filter((m) => LINE[m.m]).map((m) => line(m, `stroke-linecap="square" ${LINE[m.m]}`)).join('')}</svg>`;
}

const canShare = () => !!navigator.share && matchMedia('(pointer: coarse)').matches;
const canKeepHere = () => { try { return canKeep(); } catch { return false; } };
export class UI {
  constructor(root, app) {
    this.root = root; this.app = app; this.game = app.game;
    this.panel = null; this.tab = {}; this.selItem = null; this.search = '';
    this.fresh = new Set(); // recipes and plans not yet tried, marked NEW
    this.news = new News(this.game.state); this.tools = {};
    this.build();
    this.bind();
  }

  build() {
    const r = this.root;
    r.innerHTML = '';
    this.hudTL = h(`<div class="hud-tl"><div class="chip"><div class="place-name serif"></div><div class="place-meta"></div></div></div>`);
    this.hudTR = h(`<div class="hud-tr">
      <button class="icon-btn near-btn" data-act="near" aria-label="Around you: a list of what is near">${glyph('target')}</button>
      <button class="icon-btn" data-act="journal" aria-label="Journal">${glyph('book')}<span class="dot hidden"></span></button>
      <button class="icon-btn" data-act="settings" aria-label="Settings">${glyph('gear')}</button>
      <button class="icon-btn" data-act="menu" aria-label="Menu: main menu, your worlds">${glyph('menu')}</button></div>`);
    this.cam = h(`<div class="cam-ctrl">
      <button class="icon-btn" data-cam="in" aria-label="Zoom in">${glyph('zoomIn', 18)}</button>
      <button class="icon-btn" data-cam="out" aria-label="Zoom out">${glyph('zoomOut', 18)}</button>
      <button class="icon-btn" data-cam="rot" aria-label="Rotate view">${glyph('rotate', 18)}</button>
      <button class="icon-btn" data-cam="home" aria-label="Centre on forester">${glyph('target', 18)}</button></div>`);
    this.goal = h(`<div class="goal chip"><span class="leaf">${glyph('leaf', 18)}</span><img class="goal-pic" alt="" hidden><div><div class="goal-b" role="button" tabindex="0" aria-expanded="false"><div class="goal-k">Something to do</div><div class="goal-c"></div><div class="goal-steps"></div><div class="goal-t"></div><div class="goal-now"><i class="goal-bar" aria-hidden="true"><b></b></i><span></span></div><div class="goal-h"></div></div></div></div>`);
    this.goalMore = h('<button class="pill goal-more hidden">Another idea</button>');
    this.goalMore.addEventListener('click', (e) => { e.stopPropagation(); this.app.audio.ui(); const g = this.game; if (g.aim()?.of) g.anotherWish(); else { choose(g, null); this.app.asked = null; this.app.save(); } this.refreshGoal(); });
    this.goalWays = h('<div class="goal-ways hidden"></div>');
    this.goalWays.addEventListener('click', (e) => { const b = e.target.closest('[data-way]'); e.stopPropagation(); if (b) this.takeWay(b.dataset.way); });
    this.showMe = h('<button class="pill goal-more hidden" aria-pressed="false">Show me</button>');
    this.showMe.addEventListener('click', (e) => { e.stopPropagation(); this.app.audio.ui(); this.app.askTheWay(); this.refreshGoal(); });
    this.goalNeeds = h('<div class="goal-needs hidden"></div>');
    this.goalAbout = h('<button class="pill goal-more hidden"></button>');
    this.goalAbout.addEventListener('click', (e) => { e.stopPropagation(); this.app.audio.ui(); const a = this.game.aim(); if (!a?.build) return; this.goal.classList.remove('open'); if (a.st.ready) { this.close(true); this.app.startPlacement(a.build, this.game.state.track.mat ?? a.st.mat); } else this.open('build', a.build); });
    this.goal.querySelector('.goal-b').after(this.goalNeeds, this.goalWays, this.goalMore, this.showMe, this.goalAbout); // beside the card's own button, not inside it
    this.dock = h(`<nav class="dock" aria-label="Actions">
      <button data-panel="bag">${glyph('bag')}<span>Bag</span></button>
      <button data-panel="craft">${glyph('hammer')}<span>Craft</span><span class="badge hidden"></span></button>
      <button data-panel="build">${glyph('house')}<span>Build</span></button>
      <button data-panel="plant">${glyph('sprout')}<span>Plant</span></button>
      <button data-panel="trade" class="hidden"><span class="tg">${glyph('cart')}</span><span>Trade</span><span class="badge hidden"></span></button>
      <button data-act="photo">${glyph('camera')}<span>Photo</span></button></nav>`);
    this.toasts = h(`<div class="toasts" aria-live="polite"></div>`); this.harvest = new HarvestView(this); this.finds = new FindCards(this);
    this.strike = h(`<div class="strike hidden"><div class="r-out"></div><div class="r-in"></div></div>`);
    this.layer = h(`<div class="layer"></div>`);
    this.live = h(`<div class="sr-only" role="status" aria-live="polite"></div>`); // read out, never seen
    for (const el of [this.strike, this.hudTL, this.hudTR, this.cam, this.goal, this.toasts, this.dock, this.layer, this.live]) r.appendChild(el);
    if (this.game.guest) {
      for (const act of ['journal', 'settings', 'menu']) this.hudTR.querySelector(`[data-act=${act}]`).remove();
      this.dock.setAttribute('aria-label', 'Visiting');
      this.dock.innerHTML = `<button data-act="home">${glyph('house')}<span>Go home</span></button><button data-panel="greet">${glyph('leaf')}<span>Greeting</span></button><button data-act="photo">${glyph('camera')}<span>Photo</span></button>`;
    }
    this.ctx = null; this.modebar = null; this.bannerBusy = false;
    // The goal hangs under the name of the valley, however tall that is.
    const under = () => r.style.setProperty('--tl', `${Math.round(this.hudTL.offsetTop + this.hudTL.offsetHeight + 8)}px`);
    under(); new ResizeObserver(under).observe(this.hudTL);
    // And a panel that comes up from below stops under it.
    const low = () => r.style.setProperty('--gl', `${this.goal.offsetHeight ? Math.round(this.goal.offsetTop + this.goal.offsetHeight + 8) : 0}px`);
    low(); { const o = new ResizeObserver(low); o.observe(this.goal); o.observe(this.hudTL); }
    this.refreshHud(); this.refreshGoal();
  }

  bind() {
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest('button,[data-act],[role=button]');
      if (!b) return;
      if (b.dataset.panel) { this.app.audio.ui(); this.toggle(b.dataset.panel); }
      else if (b.dataset.act === 'near') { this.app.audio.ui(); this.toggle('near'); }
      else if (b.dataset.act === 'journal') { this.app.audio.ui(); this.toggle('journal'); }
      else if (b.dataset.act === 'menu') { this.app.audio.ui(); this.toggle('menu'); }
      else if (b.dataset.act === 'settings') { this.app.audio.ui(); this.toggle('settings'); }
      else if (b.dataset.act === 'home') { this.app.audio.ui(); this.app.goHome(); }
      else if (b.dataset.act === 'photo') { this.app.audio.ui(); this.app.enterPhoto(); }
      else if (b.dataset.cam) { const w = this.app.world; ({ in: () => w.zoomBy(1.25), out: () => w.zoomBy(0.8), rot: () => w.rotate(1), home: () => w.recenter() })[b.dataset.cam](); }
    });
    // Whatever is needed, wherever it is written: a tap shows the trees that give it.
    this.root.addEventListener('click', (e) => { const b = e.target.closest('[data-need]'); if (!b) return; e.stopPropagation(); e.preventDefault(); this.app.audio.ui(); this.app.showGiving(b.dataset.need, b.dataset.n ? +b.dataset.n : null); }, true);
    this.lit = h('<button class="lit-pill hidden" aria-label="Stop showing trees"></button>'); this.root.appendChild(this.lit); this.lit.addEventListener('click', () => { this.app.audio.ui(); this.app.stopGiving(); });
    const openGoal = () => { this.refreshGoal(); const on = this.goal.classList.toggle('open'); if (on && !this.app.fishing && !this.app.playing) this.hideContext(); this.goal.querySelector('.goal-b').setAttribute('aria-expanded', on); };
    this.goal.addEventListener('click', openGoal);
    this.goal.querySelector('.goal-b').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openGoal(); } });
    const g = this.game;
    g.on('thinned', ({ by, logs, n }) => { if (logs && by && n === 1) this.toastNote(`${PATRONS[by.patron].name.replace('Old ', '')} has seen to a tree that stood in the way`); });
    g.on('item', (e) => { if (e.first) { const c = cardFor(g, e.id); if (c) this.harvest.wait(() => this.finds.show(c)); } if (e.source === 'thinned' || e.source === 'fell') { this.refreshDockBadges(); return; } if (e.source !== 'refund' || true) this.toastItem(e.id, e.n, e.source); if (this.panel) this.rerender(); this.refreshDockBadges(); });
    const again = () => { if (g.state.track && !this.goalSoon) this.goalSoon = setTimeout(() => { this.goalSoon = 0; this.refreshGoal(); }, 60); };
    for (const k of ['item', 'inventory', 'unlock', 'built', 'commission', 'track']) g.on(k, again);
    g.on('built', ({ def }) => { if (g.state.track?.id === def.id) { track(g, null); this.refreshGoal(); } });
    for (const k of ['delivered', 'batchDone', 'yard', 'order', 'sold', 'piece', 'tradeMorning', 'rank', 'cart']) g.on(k, () => { if (this.panel === 'trade' && !this.tradeSoon) this.tradeSoon = setTimeout(() => { this.tradeSoon = 0; if (this.panel === 'trade') this.rerender(); }, 80); });
    g.on('offer', () => { this.refreshDock(); this.tell('friends', 'By the door', 'Two letters', 'Two people have heard about your timber. Both have ideas.', { go: ['trade'], sound: () => this.app.audio.success() }); });
    g.on('way', ({ way, first, both }) => { this.refreshDock(); this.tell('answer', both ? 'Both under one roof' : first ? 'A trade of your own' : 'Another day, another way', WAYS[way].name, WAYS[way].first && first ? WAYS[way].first : 'Everything is where you left it.', { go: ['trade', 'path'], sound: () => this.app.audio.success() }); });
    g.on('rank', ({ way, rank }) => { this.tell('plans', WAYS[way].title, rank.name, `It opens: ${rank.gives.join(' · ')}`, { go: ['trade', 'path'], sound: () => this.app.audio.success() }); this.app.haptic('success'); });
    g.on('delivered', ({ coins, done }) => { const w = done.find((d) => d.ontime) ?? done[0]; this.toastNote(`The cart is back: ${coins} coins${w ? `. ${CUSTOMERS[w.c].name} ${w.pleased ? 'noticed the wood' : w.ontime ? 'got it in good time' : 'got it all'}` : ''}`); });
    g.on('batchDone', ({ sp, kind, n }) => this.toastNote(`${n} ${SPECIES_BY_ID[sp].short.toLowerCase()} ${GOODS[kind].name}, ready in the yard`));
    g.on('tradeMorning', ({ coins, sp, logs }) => this.toastNote([coins ? `Fetched this morning: ${coins} coins` : '', logs ? `${logs} ${SPECIES_BY_ID[sp].short.toLowerCase()} logs from the crew` : ''].filter(Boolean).join(' · ')));
    g.on('great', ({ name, line }) => { this.tell('plans', 'People will talk about this', name, line, { go: ['trade', 'great'], sound: () => this.app.audio.success() }); this.app.haptic('success'); });
    g.on('buildReady', ({ id }) => { const b = BUILDING_BY_ID[id]; this.harvest.wait(() => this.tell('answer', 'Everything is here', b.name, 'You have all it needs. Where shall it stand?', { go: ['build', b.category, id], sound: () => this.app.audio.success() })); this.app.haptic('success'); this.refreshGoal(); });
    g.on('inventory', () => { if (this.panel) this.rerender(); });
    const discoverSound = () => this.app.audio.discover(), successSound = () => this.app.audio.success();
    g.on('unlock', (e) => {
      this.fresh.add(e.id);
      const def = BUILDING_BY_ID[e.id], go = e.kind === 'recipe' ? ['craft', RECIPE_BY_ID[e.id].station] : ['build', def.category];
      // Free-build pieces unlock together: one banner for the lot.
      if (def?.role === 'furniture') {
        if (e.id === 'f_table') this.tell('build', 'Furniture', 'Make yourself at home', 'Tables, beds and chairs for the houses you raise. Find them in Build › Furniture.', { go: ['build', 'furnish'], sound: discoverSound });
        return;
      }
      if (def?.module) {
        if (this.freeBuildAnnounced) return;
        this.freeBuildAnnounced = true;
        this.tell('build', 'Free building', 'Raise your own house', 'Whole or piece by piece: Build › House plans.', { go: ['build', 'plans'], sound: discoverSound });
        return;
      }
      if (e.from) { this.tell('keepsake', 'A keepsake', e.name, `${PATRONS[e.from].name} leaves you the plans. Find them in Build › Garden.`, { go, sound: discoverSound }); return; }
      if (e.kind === 'recipe') this.tell('recipe', 'New recipe', e.name, `Find it under ${STATIONS[RECIPE_BY_ID[e.id].station].name}.`, { go, sound: discoverSound, fold: UNLOCK_FOLD });
      else this.tell('plans', 'New plans', e.name, 'Find them in Build.', { go, sound: discoverSound, fold: UNLOCK_FOLD });
    });
    g.on('journal', (e) => {
      if (['building', 'season', 'species', 'figured'].includes(e.kind)) { if (e.kind === 'species' || e.kind === 'figured') this.markJournal(true); return; } // their cards say it
      if (['fish', 'letter', 'favourite', 'keeps', 'cat'].includes(e.kind)) { this.markJournal(true); return; } // the card by the water says it
      const k = { species: 'New species', figured: 'Rare timber', grade: 'Exquisite timber', ancient: 'Ancient tree', poi: 'Landmark discovered', site: 'A worn place', plant: 'In season', fish: 'A fish you had not met', letter: 'In the reeds', neighbour: 'Side by side', by: 'By the brook', turns: 'The brook turns something' }[e.kind] || 'Journal';
      this.markJournal(true);
      if (e.kind === 'wildlife') { if (!this.game.guest) this.toastNote(`Spotted: ${e.title}`); return; } // said quietly: it is there to be looked at
      if (e.kind === 'glory' || (e.kind === 'figured' && this.game.state.forage?.met && this.game.state.journal[`glory:${this.game.season.id}`] === e.day)) return;
      const sub = e.kind === 'figured' ? 'A rare grain. A masterwork awaits in a carving studio.' : e.kind === 'grade' ? 'Set aside for your next build in this wood.' : e.kind === 'poi' ? POIS.find((p) => `poi:${p.id}` === e.key)?.found : e.kind === 'species' ? SPECIES_BY_ID[e.key.split(':')[1]]?.epithet : e.kind === 'neighbour' || e.kind === 'turns' ? e.text : e.kind === 'by' ? GATHER_BY_ID[e.key.split(':')[1]]?.line : e.kind === 'site' ? 'Nothing grows here unless you plant it.' : '';
      const tab = { species: 'species', figured: 'timber', grade: 'timber', ancient: 'species', poi: 'places', wildlife: 'wildlife', site: 'places', plant: 'seasons', fish: 'wildlife', letter: 'wildlife', by: 'wildlife', neighbour: 'goals', turns: 'goals' }[e.kind];
      this.tell(e.kind, k, e.kind === 'plant' ? itemName(e.title) : e.title, e.kind === 'plant' ? 'They grow back overnight, and return every year.' : sub, tab ? { go: ['journal', tab] } : {});
    });
    g.on('knows', ({ sp, first, master }) => {
      const name = SPECIES_BY_ID[sp].short.toLowerCase(), own = this.app.settings.felling === 'look';
      if (master) this.tell('rank', RANKS[2], 'You can plan a felling', 'Mark the trees you want, for today or another day, and see to them in one round. Hold a finger on a tree, or open Plant.', { go: ['journal', 'species'], sound: successSound });
      else if (first) this.tell('rank', RANKS[1], `You know ${name} now`, own ? 'You see its age at a glance.' : 'One tap is enough now. Hold a finger on a tree to look first.', { go: ['journal', 'species'], sound: successSound });
      else this.toastNote(`You know ${name} now`, true);
    });
    g.on('ripened', ({ tree, age }) => { const n = SPECIES_BY_ID[tree.sp].short.toLowerCase(), says = { prime: 'has come into its prime', old: 'has grown old', ancient: 'has become ancient' }[age.id]; if (says) this.tell('ripe', 'One you left to grow', `The ${n} with the ribbon ${says}`, '', { fold: { group: 'ripe', k: 'Trees you left to grow', s: 'They have come into their own.', name: n[0].toUpperCase() + n.slice(1) } }); });
    g.on('version', () => this.markJournal(true));
    g.on('legend', ({ part }) => {
      this.markJournal(true); this.app.save();
      if (part.letter) { const wait = () => (this.panel || this.root.querySelector('.modal') ? setTimeout(wait, 1500) : this.root.isConnected && this.showLetter(part)); wait(); return; }
      this.tell('legend', 'The legend of Ember Stillwood', part.title, 'Journal › Story', { go: ['journal', 'stats'], sound: () => this.app.audio.discover?.() });
    });
    g.on('levelup', (e) => { const name = SKILLS.find((s) => s.id === e.skill).name; this.tell('level', `${name} · level ${e.level}`, e.perk || 'Your hands grow surer.', '', { go: ['journal', 'mastery'], sound: successSound, fold: { group: 'level', k: 'Mastery grows', s: '', name: `${name} ${e.level}` } }); });
    g.on('goal', (e) => {
      this.refreshGoal();
      const next = e.next ? `Next, perhaps: ${e.next.title[0].toLowerCase()}${e.next.title.slice(1)}.` : 'The vale is yours. Build whatever you dream of.';
      // The first big goals come as cards (ui/goalCard.js), and their steps are only ticked off.
      const c = chapterOf(e.goal.id), to = e.ends ? e.opens : c; if (c?.card && this.app.settings.showGoals && (!e.ends || (to?.card && !g.state.shown[to.id]))) {
        this.app.audio.success(); this.tick(e.goal.title); return;
      }
      // A question has just been asked at the table: nothing is said on top of it.
      if (e.goal.id === 'g_supper' && !e.ends) { this.tick(e.goal.title); return; }
      if (e.ends) { // what has changed, and then how the next one begins
        const o = e.opens, wrote = e.ends.wrote, all = letterHome(g.state).at(-1), line = all === WROTE_ALL ? all : wrote;
        this.app.showEnd(line, e.ends.id, (seen) => {
          const k = seen ? (o ? (o.by ? PATRONS[o.by].name : 'What next?') : e.ways ? 'It is up to you' : 'Whenever you like') : 'You write to Aunt Hedvig', t = seen ? o?.title ?? (e.ways ? 'Which way now?' : 'The valley is yours') : `“${line}”`;
          this.tell('goal', k, t, o?.says ? (o.by && seen ? `“${o.says}”` : o.by ? `${PATRONS[o.by].name}: “${o.says}”` : o.says) : e.ways ? 'Have a look at the leaf when you like.' : next, { go: ['journal', 'goals'], sound: () => { if (o) this.app.showAim(o.id); } });
        });
      } else if (this.tell('goal', 'Done', e.goal.title, next, { fold: { group: 'goal', k: 'Done', s: next } })) this.app.audio.success();
      // Folded goals keep the newest "next" hint.
      // A home to show: from now on this is the first tab after Goals.
      if (e.goal.id === 'g_cabin') this.tell('friends', 'A home to show', 'Invite a friend', 'They can walk about here and leave everything as it is. Open Journal › Friends.', { go: ['journal', 'friends'] });
    });
    g.on('ring', ({ ring }) => { this.ringAt = null; this.showRing(ring); });
    g.on('houseDone', ({ name }) => { this.tell('built', 'The last piece', name, 'It stands. Go in and have a look around.'); this.app.audio.success(); });
    g.on('gloryMet', ({ def, gift }) => { this.tell('gloryMet', 'A rare sight', def.tree.name, `It has shed one branch: ${itemName(gift)}.`); this.app.audio.discover(); });
    g.on('restored', ({ def }) => { this.tell('restored', 'A place restored', def.name, `The ground is alive again, and a ${WILDLIFE.find((w) => w.id === def.brings).name.toLowerCase()} has moved in.`); this.app.audio.success(); });
    g.on('crafted', () => { this.refreshDockBadges(); });
    g.on('jobStarted', () => this.refreshDockBadges());
    g.on('notice', (e) => this.banner('', e.text, ''));
    g.on('visitor', ({ patron, evening, chair, other }) => this.toastNote(other ? `${PATRONS[patron].name} and ${PATRONS[other].name} are on the way to sit ${chair ? 'at your table' : 'by your fire'}` : chair ? `${PATRONS[patron].name} is on the way to sit at your table` : evening ? `${PATRONS[patron].name} is on the way to sit by your fire` : `${PATRONS[patron].name} has come ashore`));
    g.on('caller', ({ patron }) => this.tell('friends', 'Somebody has come ashore', PATRONS[patron].name, 'On the way to your cabin, with something to ask you.', { sound: () => this.app.audio.discover?.(), still: () => !!askNow(g.state) }));
    g.on('family', () => this.tell('family', 'Somebody has come ashore', HEDVIG.name, 'She is walking up to your cabin, and stays until the evening.', { sound: () => this.app.audio.discover?.() }));
    g.on('cup', () => this.tell('gift', 'From Aunt Hedvig', 'The second cup', 'Set it out on a table or a bookshelf, if you like.'));
    g.on('letters', ({ from }) => { const first = !folkHere(g.state).length; this.tell('friends', 'By the door', first ? 'Letters for you' : 'More letters', `${from.map((id) => PATRONS[id].name.replace('Old ', '')).join(', ').replace(/, ([^,]*)$/, ' and $1')} would like to live here.`, { go: ['letters'] }); });
    g.on('asks', ({ id, by }) => { this.tell('friends', 'Somebody to talk to', `${PATRONS[by].name} has something to ask you`, id === 'feast' ? 'It is about an evening for everybody.' : id === 'work' ? 'It is about something large.' : id === 'clear' ? 'It is about the wood by the houses.' : id === 'what' ? 'It is about what the brook turns.' : 'Go and hear what it is, when you like. Any answer will do.'); this.refreshGoal(); });
    g.on('traceUp', (e) => { const w = TRACE.up; this.tell('friends', w.kicker, w.title, `${e.says[0].toUpperCase()}${e.says.slice(1)}. Nobody says whose doing it is.`, { still: () => !!g.state.folk.trace && !g.state.folk.trace.seen }); this.app.save(); });
    g.on('stageUp', (e) => this.app.stageUp(e));
    g.on('paintedToo', (e) => this.app.paintedToo(e)); g.on('knownBy', (e) => this.app.knownBy(e));
    g.on('pairBack', () => this.app.pairBack()); g.on('pairBecame', (e) => this.app.pairBecame(e));
    g.on('turnedUsed', ({ who, took, line }) => this.tell('friends', `${PATRONS[who].name.replace('Old ', '')} has found out what it is`, `It is ${took}`, `“${line}”`));
    g.on('whatNext', ({ name, line }) => { this.tell('friends', 'They took you at your word', name, line); this.refreshGoal(); });
    g.on('tale', ({ by, k }) => { this.tell('friends', 'They are talking about you', `${PATRONS[by].name.replace('Old ', '')} has heard something`, k ? 'It has grown a little since the last time.' : 'It may even be true.'); this.refreshGoal(); });
    g.on('arc', ({ id, by, k }) => { this.tell('friends', k ? 'To be continued' : 'Something has happened', k ? ARC_BY_ID[id].title : `${PATRONS[by].name.replace('Old ', '')} would like to tell you something`, k ? `${PATRONS[by].name.replace('Old ', '')} knows how it goes on.` : 'Go and hear it, when you like.'); this.refreshGoal(); });
    g.on('arcTold', ({ id, done }) => { if (done) this.tell('legend', 'The end', ARC_BY_ID[id].title, 'And something has been left standing. All of it is in Journal › Story.', { go: ['journal', 'stats'] }); this.refreshGoal(); });
    g.on('taleTold', ({ id, done }) => { if (done) this.tell('legend', 'The story post', TALE_BY_ID[id].title, 'Finished, and carved into the post. All of it is in Journal › Story.', { go: ['journal', 'stats'] }); this.refreshGoal(); });
    g.on('inUse', ({ who }) => { if (g.state.stats.uses) this.toastNote(`${USES[who].name}: something there looks familiar.`); else this.tell('friends', 'Is that not yours?', USES[who].name, 'Something there looks familiar.'); this.refreshGoal(); });
    g.on('workPart', ({ id, alone, line, done }) => { if (done) this.tell('friends', 'It is finished', `${WORK_BY_ID[id].name[0].toUpperCase()}${WORK_BY_ID[id].name.slice(1)}`, 'Everybody has had a hand in it. Go and try it, when you like.'); else if (alone) this.toastNote(line); this.refreshGoal(); });
    g.on('door', ({ known }) => { this.tell('legend', 'By the shore', known ? DOOR.known : DOOR.title, known ? DOOR.knownText : DOOR.text); this.refreshGoal(); });
    g.on('sky', ({ sky }) => this.tell('legend', 'Not like other days', sky.title, sky.text));
    g.on('omen', ({ by, line }) => { const w = PATRONS[by]?.name; this.toastNote(w ? `${w}: “${line}”` : line); this.say(w ? `${w}: ${line}` : line); });
    g.on('today', ({ day }) => { this.tell('friends', !day.sky ? (g.state.time.t < 0.42 ? 'This morning' : 'Today') : day.kind === 'find' ? 'After the night' : 'While it lasts', day.title, day.hint); this.refreshGoal(); });
    g.on('answered', ({ id, way }) => { if (way.says && id !== 'feast') this.toastNote(`From now on: ${way.says}`); this.refreshGoal(); });
    g.on('feast', ({ kind }) => this.tell('friends', 'This evening', FEAST.ways.find((w) => w.key === kind).says, 'Everybody is on their way to the fire. Come as you are.'));
    g.on('movedIn', ({ id }) => this.tell('friends', 'A new neighbour', `${PATRONS[id].name} has moved in`, 'They are at home from now on. Go and say hello when you like.'));
    g.on('yardAsks', ({ kind, ask }) => { this.toastNote(`By the ${YARDS[kind].by}: ${ask.says}`); this.refreshGoal(); });
    g.on('yardGrew', ({ kind, step }) => { if (step === 3) this.tell('places', 'A place of its own', yardName(g, kind), whyOf(g, kind) ?? ''); else if (step === 2) this.toastNote(YARDS[kind].seen); });
    g.on('grew', ({ id, touch }) => { if (touch?.says) this.toastNote(`At ${PATRONS[id].name.replace('Old ', '')}’s: ${touch.says}`); });
    g.on('doorstep', ({ id, says }) => this.toastNote(`${PATRONS[id].name.replace('Old ', '')} ${says}`));
    g.on('catCame', () => this.toastNote('Somebody is sitting by your door'));
    g.on('note', ({ note }) => { this.toastNote(`${PATRONS[note.patron].name} pinned a note`); if (this.panel === 'board') this.rerender(); });
    g.on('commission', (e) => {
      this.tell('commission', 'Commission fulfilled', `${e.patron.name} sends thanks`, e.rare ? `…and a gift: ${ITEM_BY_ID[e.rare].name}.` : '');
      this.app.audio.success();
      if (this.panel === 'board') this.rerender();
    });
    g.on('season', (e) => this.tell('season', 'A new season', e.season.name, { spring: 'Buds and birdsong return.', summer: 'Long golden evenings. Fireflies over the water.', autumn: 'The birches and oaks turn to fire.', winter: 'Snow settles on the branches. The forest rests.' }[e.season.id]));
  }

  // ---------- HUD
  // Buttons come to the dock as there is a use for them.
  refreshDock() {
    const s = this.game.state, ready = toolsReady(s), first = !Object.keys(this.tools).length;
    for (const [id, on] of Object.entries(ready)) {
      if (this.tools[id] === on) continue;
      const b = this.dock.querySelector(id === 'photo' ? '[data-act=photo]' : `[data-panel=${id}]`);
      if (!b) continue; b.classList.toggle('hidden', !on);
      if (on && !first) b.classList.add('arrives');
    }
    this.tools = ready; this.dock.classList.toggle('six', !!ready.trade); if (ready.trade) { const w = s.trade.way; this.dock.querySelector('.tg').innerHTML = glyph(w === 'artisan' && !s.trade.both ? 'bowl' : 'cart'); const d = this.dock.querySelector('[data-panel=trade] .badge'); d.classList.toggle('hidden', !!w || !!this.lettersRead); d.textContent = '2'; }
    this.dock.classList.toggle('hidden', !!this.modebar || this.app.mode === 'photo' || !Object.values(ready).some(Boolean));
  }
  // Something new in the journal: a dot, once the first roof is up (systems/news.js).
  markJournal(on = this.unread) {
    this.unread = on; const show = !!on && !quietStart(this.game.state), b = this.hudTR.querySelector('[data-act=journal]'); if (!b) return;
    b.querySelector('.dot').classList.toggle('hidden', !show); b.setAttribute('aria-label', show ? 'Journal, something new' : 'Journal');
  }
  isNew(id) { return this.fresh.has(id) && !quietStart(this.game.state); }
  refreshHud() {
    const g = this.game, s = g.state;
    if (!g.guest) { this.refreshDock(); this.markJournal(); }
    this.hudTL.querySelector('.place-name').textContent = placeOf(s).id === 'vale' ? s.forestName : placeOf(s).name.replace('The ', '');
    const w = s.weather.type;
    const night = g.isNight;
    const wg = w === 'rain' ? 'rain' : w === 'snow' ? 'snow' : w === 'cloudy' ? 'cloud' : night ? 'moon' : 'sun';
    this.hudTL.querySelector('.place-meta').innerHTML = `${glyph(wg, 15)}<span>${g.season.name} · Day ${s.time.day + 1} · ${fmtTime(s.time.t)}</span>`;
  }
  refreshGoal() {
    const g = this.game, goal = g.guest ? null : g.aim(), wish = goal && !!goal.of, own = goal?.build, ways = goal?.ways, step = goal && !wish && !own && !ways ? progress(g.state) : null;
    const show = goal && this.app.settings.showGoals && !this.modebar && !cardDue(g.state)?.first; // its card comes first
    this.goal.classList.toggle('hidden', !show);
    if (!goal) return;
    const [n, of] = wish ? goal.of(g.state) : [0, 1];
    this.goal.querySelector('.goal-k').textContent = own ? 'What you are building towards' : wish ? 'Whenever you like' : ways ? 'It is up to you' : 'What you are working towards';
    this.goal.classList.toggle('chapter', !!step); this.goal.querySelector('.goal-c').textContent = step ? currentChapter(g.state).title : '';
    this.goal.querySelector('.goal-steps').innerHTML = step ? this.renderSteps(step) : '';
    // Folded up: what one is on the way to, how it looks, and how far it is (systems/steps.js).
    const pic = this.goal.querySelector('.goal-pic'), ch = step && currentChapter(g.state); pic.hidden = !ch?.pic; if (pic.classList.contains('ring')) pic.hidden = false; else if (ch?.pic && pic.dataset.of !== ch.id) { pic.dataset.of = ch.id; pic.src = goalPic(ch.pic); }
    this.stepShown = null; this.refreshStep();
    this.goalWays.innerHTML = ways ? this.renderWays(ways) : ''; this.goalWays.classList.toggle('hidden', !ways);
    this.goal.querySelector('.goal-t').innerHTML = `${esc(goal.title)}${step ? `<span class="goal-n" aria-label="${step.n} of ${step.of} steps taken">${step.n}/${step.of}</span>` : ''}`;
    this.goal.querySelector('.goal-h').textContent = `${goal.hint}${of > 1 ? ` ${Math.min(n, of)} of ${of} so far.` : ''}${this.app.asked === goal.id && this.app.waiting ? ` ${this.app.waiting}` : ''}`;
    this.goal.classList.toggle('own', !!own); this.goal.classList.toggle('ready', !!own && goal.st.ready);
    this.goalNeeds.innerHTML = own ? goal.st.rows.map((r) => needChip(r.id, r.have, r.need)).join('') : '';
    this.goalNeeds.classList.toggle('hidden', !own); this.goalAbout.classList.toggle('hidden', !own); if (own) this.goalAbout.textContent = goal.st.ready ? 'Build it' : 'About it';
    const asked = this.app.asked === goal.id;
    this.showMe.classList.toggle('hidden', !canAsk(goal.id) || !!(own && goal.st.ready)); this.showMe.textContent = asked ? 'I’ll find it myself' : 'Show me'; this.showMe.setAttribute('aria-pressed', asked);
    this.goalMore.textContent = wish ? 'Another idea' : 'Another way'; this.goalMore.classList.toggle('hidden', wish ? g.openWishes().length < 2 : !step || openChapters(g.state).length < 2);
  }
  // Only what changes while one gathers. Called now and then (App.loop).
  refreshStep() {
    const g = this.game, q = !g.guest && this.goal.classList.contains('chapter') ? stepNow(g) : null, key = q ? `${q.say}|${q.part}` : ''; if (key === this.stepShown) return; this.stepShown = key; if (!q) return;
    this.goal.querySelector('.goal-now span').innerHTML = `${q.id ? itemIcon(q.id) : ''}${esc(q.say)}`; this.goal.querySelector('.goal-bar b').style.width = `${Math.round(q.part * 100)}%`;
  }
  // A step is taken: the label says so itself, for a moment.
  // A new ring: for a moment the picture on the label is one's own trunk. No words:
  // they are in the journal, for whoever wonders.
  showRing(ring) {
    clearTimeout(this.ringing); if (this.app.quiet || this.big || this.panel || this.goal.offsetParent === null) { if (this.app.settings.showGoals) this.ringing = setTimeout(() => { this.ringing = null; this.showRing(ring); }, 900); return; } // when the label can be seen
    const n = trunk(this.game.state).length, pic = this.goal.querySelector('.goal-pic');
    pic.src = `data:image/svg+xml,${encodeURIComponent(trunkSvg(n, n - 1, { close: true }))}`; pic.dataset.of = 'ring'; pic.classList.add('ring'); pic.hidden = false;
    this.ringing = setTimeout(() => { this.ringing = null; pic.classList.remove('ring'); this.refreshGoal(); }, 4200); this.say(`A new ring in your trunk: ${ring.name}`);
  }
  // One's own trunk in the journal: ring by ring, and what each of them gave.
  renderRings() {
    const l = trunk(this.game.state), n = l.length; if (!n) return ''; const at = Math.max(0, Math.min(n - 1, this.ringAt ?? n - 1)), r = l[at], last = at === n - 1;
    return `<div class="section-t">Your rings</div><div class="trunk">${trunkSvg(n, at)}<div><h4>${esc(r.name)}</h4><small>Day ${r.day}</small><p>${esc(r.gives)}</p>${last ? `<p class="q">${esc(r.asks)}</p>` : ''}
      ${n < 2 ? '' : `<div class="row-btns"><button class="pill" data-a="ring" data-id="${at - 1}" aria-label="The ring inside it"${at ? '' : ' disabled'}>Inwards</button><button class="pill" data-a="ring" data-id="${at + 1}" aria-label="The ring outside it"${last ? ' disabled' : ''}>Outwards</button></div>`}</div></div>`;
  }
  tick(title) { const el = this.goal; el.classList.remove('ticked'); void el.offsetWidth; el.classList.add('ticked'); clearTimeout(this.ticks); this.ticks = setTimeout(() => el.classList.remove('ticked'), 2600); this.say(`Done: ${title}`); }
  // The steps of the chapter one is in, one on each line. Three marks of different
  // shape (style.css: .goal-steps), so that nobody has to go by the colours.
  renderSteps(p) { return `<ul role="list">${p.steps.map((q) => `<li class="${q.done ? 'did' : q.now ? 'now' : 'to'}"${q.now ? ' aria-current="step"' : ''}><i aria-hidden="true">${q.done ? '✓' : ''}</i><span>${q.done ? '<span class="sr-only">done: </span>' : ''}${esc(q.name)}</span></li>`).join('')}</ul>`; }
  renderWays(ways, attr = 'data-way') { return ways.map((c) => { const p = progress(this.game.state, c); return `<button class="way" ${attr}="${c.id}"${attr === 'data-id' ? ' data-a="way"' : ''}><b>${esc(c.ask)}</b><span>${c.by ? `${PATRONS[c.by].name}: “${esc(c.says)}”` : esc(c.why)}${p.n ? ` ${p.n} of ${p.of} steps taken.` : ''}</span></button>`; }).join(''); }
  takeWay(id) { this.app.audio.ui(); if (choose(this.game, id)) { this.app.showAim(id); this.app.asked = null; this.app.haptic('light'); this.app.save(); } this.refreshGoal(); if (!this.panel) this.goal.querySelector('.goal-b').focus({ preventScroll: true }); }
  refreshDockBadges() {
    if (this.game.guest) return;
    this.refreshDock();
    const n = this.game.state.jobs.length;
    const b = this.dock.querySelector('[data-panel=craft] .badge');
    b.textContent = n; b.classList.toggle('hidden', !n);
  }

  // ---------- Toasts
  // One line of several things.
  toastLine(html, ms) {
    const el = h(`<div class="toast line">${html}</div>`); this.toasts.appendChild(el);
    while (this.toasts.children.length > 5) this.toasts.querySelector('.toast:not(.stays)').remove();
    el._t = setTimeout(() => this.dropToast(el), ms);
  }
  toastItem(id, n, source) {
    const it = ITEM_BY_ID[id];
    const rare = it.tags.includes('figured') || it.tags.includes('relic') || it.tags.includes('masterwork') || it.tags.includes('tool');
    const existing = [...this.toasts.children].find((t) => t.dataset.id === id && !t.classList.contains('out'));
    if (existing) {
      existing.dataset.n = +existing.dataset.n + n;
      existing.querySelector('b').textContent = `+${existing.dataset.n}`;
      clearTimeout(existing._t); existing._t = setTimeout(() => this.dropToast(existing), 2600);
      return;
    }
    const el = h(`<div class="toast${rare ? ' rare' : ''}" data-id="${id}" data-n="${n}"><span class="ti">${itemIcon(id)}</span><span><b>+${n}</b> ${esc(it.name)}</span></div>`);
    this.toasts.appendChild(el);
    while (this.toasts.children.length > 5) this.toasts.querySelector('.toast:not(.stays)').remove();
    el._t = setTimeout(() => this.dropToast(el), rare ? 4200 : 2600);
    if (rare) this.app.audio.sparkle();
  }
  // A plain text toast (timber grades and the like).
  // While trees are lit up: what for, and a way to put it out again.
  showLit(src, says = '') { this.lit.classList.toggle('hidden', !src); if (src) { this.lit.innerHTML = `<span class="mini">${itemIcon(src.id)}</span><span>${esc(says)}</span>${glyph('close', 14)}`; this.lit.setAttribute('aria-label', `${says}. Stop showing them`); } }
  toastNote(text, rare = false) {
    const el = h(`<div class="toast${rare ? ' rare' : ''}"><span class="ti">${glyph('leaf', 18)}</span><span>${esc(text)}</span></div>`);
    this.toasts.appendChild(el);
    while (this.toasts.children.length > 5) this.toasts.querySelector('.toast:not(.stays)').remove();
    el._t = setTimeout(() => this.dropToast(el), rare ? 4200 : 3000);
  }
  // Something one has to know, however long one was looking elsewhere.
  toastStays(text) { this.toastNote(text, true); const el = this.toasts.lastElementChild; clearTimeout(el._t); el.classList.add('stays'); }
  dropToast(el) { el.classList.add('out'); setTimeout(() => el.remove(), 500); }

  // Banners show one at a time; systems/news.js decides which and when.
  // A plain banner() is a reply to something the player just did.
  banner(k, t, s) { return this.tell('answer', k, t, s); }
  // Tobben fells what is marked (systems/across.js), so one can mark from his card.
  marksFor(obj) { const g = this.game; return obj.patron === 'tobben' && !!g.state.across?.over && !g.guest && !obj.evening && canMark(g.state); }
  // What he can be asked to do (systems/hands.js), and a bowl in the evening.
  jobsFor(obj) { const g = this.game, a = g.state.across; return obj.patron === 'tobben' && !!a?.over && !g.guest && !obj.evening && !obj.v?.evening && !obj.q && !obj.said && g.folk?.party !== 'on'; }
  jobRow() { const now = this.game.state.across.job; return `<div class="says" role="group" aria-label="What do you ask of him?">${JOBS.map((j) => `<button class="pill${j.id === now ? ' on' : ''}" data-ctx="job" data-to="${j.id}" aria-pressed="${j.id === now}">${esc(j.say)}</button>`).join('')}</div>`; }
  tell(kind, k, t, s, extra = {}) {
    if (this.game.guest && kind !== 'arrival') return false; // a guest is told nothing about their own journal
    const alone = this.news.offer({ kind, k, t, s, ...extra }, performance.now() / 1000);
    if (!this.bannerBusy) this.nextBanner();
    return alone;
  }
  // The end of a chapter: everything steps aside but one line (App.showEnd).
  quiet(line, kicker = 'You write to Aunt Hedvig') {
    this.root.classList.toggle('quiet', !!line); this.still?.remove(); this.still = null; if (!line) return;
    this.still = h(`<div class="still"><div class="banner-k">${esc(kicker)}</div><div class="banner-t">${kicker === 'You write to Aunt Hedvig' ? `“${esc(line)}”` : esc(line)}</div></div>`); if (!line.trim()) return; this.root.appendChild(this.still); this.say(`${kicker}: ${line}`);
  }
  // A line of help, low on the screen, that goes away by itself (systems/lessons.js).
  lesson(line) {
    if (line === (this.taught ?? null)) return; this.taught = line; this.tip?.classList.add('out'); const old = this.tip; setTimeout(() => old?.remove(), 400); this.tip = null;
    if (line) { this.tip = h(`<div class="lesson">${esc(line)}</div>`); this.root.appendChild(this.tip); this.say(line); }
  }
  nextBanner() {
    clearTimeout(this.bannerWait); this.bannerBusy = false;
    // News waits while a panel or a letter is open, rather than covering its heading, and
    // while everything is dark.
    const b = this.panel || this.app.sailing || this.app.quiet || this.app.raising || (this.ctx?.dataset.kind === 'supper' && this.ctxObj?.step) || this.root.querySelector('.modal') ? null : this.news.take(performance.now() / 1000);
    if (!b) { if (this.news.queue.length) this.bannerWait = setTimeout(() => this.nextBanner(), 300); return; }
    this.bannerBusy = true;
    b.sound?.();
    const el = h(`<div class="banner"><div class="banner-k">${esc(b.k)}</div><div class="banner-t">${esc(b.t)}</div>${b.s ? `<div class="banner-s">${esc(b.s)}</div>` : ''}</div>`);
    // On wide screens the open suggestion card hangs from the top: stay below it.
    const card = this.goal.getBoundingClientRect();
    if (this.goal.matches('.open:not(.hidden)') && card.top < innerHeight / 3) el.style.top = `${card.bottom + 10}px`;
    this.root.appendChild(el); this.finds.under();
    this.say([b.k, b.t, b.s].filter(Boolean).join('. '));
    // A longer queue moves along a little faster.
    const hold = (b.s ? 3600 : 2600) * (this.news.queue.length > 1 ? 0.65 : 1);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextBanner(); }, 600); }, hold);
  }

  // For screen readers. The same words twice in a row are still read out.
  say(text) { this.live.textContent = this.live.textContent === text ? `${text}\u00a0` : text; }

  // ---------- Strike ring
  showStrike(x, y, k, hit) {
    this.strike.classList.remove('hidden');
    this.strike.style.transform = `translate(${x}px, ${y}px)`;
    this.strike.querySelector('.r-out').style.transform = `translate(-50%, -50%) scale(${1 + Math.max(0, k) * 1.6})`;
    this.strike.querySelector('.r-out').style.opacity = k < -0.05 ? 0 : 1;
    this.strike.classList.toggle('hit', !!hit);
  }
  hideStrike() { this.strike.classList.add('hidden'); }
  // Somebody is talking to you: news, finds and the next thing to look at wait until the card is closed.
  get talking() { return !!this.ctx?.isConnected && !this.ctx.classList.contains('hidden') && this.ctx.matches('.person'); }
  // The light is somewhere outside the picture: a small lamp at the edge, on
  // the way there. A tap looks that way.
  showToward(at) {
    const card = this.ctx?.isConnected && !this.ctx.classList.contains('hidden') ? this.ctx : null; // a question is answered first; other cards leave room for the lamp
    const W = innerWidth, H = innerHeight, out = at && (at.x < 4 || at.x > W - 4 || at.y < 60 || at.y > H - 96);
    if (!out || this.app.world.gliding || card && !card.matches('.told, .yes, .treecard, .mini')) { if (this.toward) this.toward.hidden = true; return; }
    if (!this.toward) {
      this.toward = h('<button class="toward" aria-label="Look towards the light"><i></i></button>');
      this.toward.addEventListener('click', () => { const t = this.hint?.tree; if (t) this.app.world.lookAt(t.x + 0.5, t.z + 0.5); });
      this.root.appendChild(this.toward);
    }
    let x = Math.max(30, Math.min(W - 30, at.x));
    // Never on top of what the label says.
    const now = performance.now(); if (!(now - this.towardAt < 500) || this.towardCard !== card) { this.towardAt = now; this.towardCard = card; const c = card?.getBoundingClientRect(); const q = this.root.querySelector('[data-cam]')?.parentElement.getBoundingClientRect(); this.sideOf = q?.height ? [q.left, q.top, q.bottom] : null; this.towardLow = c?.height ? [c.left - 30, c.right + 30, c.top - 30] : null; const r = this.goal.getBoundingClientRect(); this.towardTop = r.width && r.top < H / 2 ? [r.right + 26, r.bottom + 30] : [0, 0]; }
    let y = Math.max(x < this.towardTop[0] ? Math.max(112, this.towardTop[1]) : 112, Math.min(H - 190, at.y));
    const low = this.towardLow; if (low && x > low[0] && x < low[1]) y = Math.min(y, Math.max(90, low[2]));
    // Below the news, where the two would meet.
    const news = this.root.querySelector('.banner')?.getBoundingClientRect();
    if (news && y - 30 < news.bottom && y + 30 > news.top && x + 30 > news.left && x - 30 < news.right) y = news.bottom + 30;
    // Nor on the buttons at the side, where there are any.
    const side = this.sideOf; if (side && x + 30 > side[0] && y + 26 > side[1] && y - 26 < side[2]) x = side[0] - 30;
    this.toward.hidden = false; this.toward.style.transform = `translate(${x}px, ${y}px)`;
    this.toward.firstChild.style.transform = `rotate(${Math.atan2(at.y - y, at.x - x)}rad)`;
  }
  strikeWord(x, y, text) {
    const el = h(`<div class="strike" style="transform:translate(${x}px,${y}px)"><div class="strike-word">${esc(text)}</div></div>`);
    this.root.appendChild(el); setTimeout(() => el.remove(), 1000);
  }

  // ---------- Context card
  showContext(kind, obj, opts = {}) {
    this.goal.classList.remove('open'); this.goal.querySelector('.goal-b').setAttribute('aria-expanded', false); // they share the corner
    this.hideContext();
    if (this.app.mode !== 'normal') return;
    let html = '';
    const g = this.game;
    if (kind === 'tree') {
      html = treeCard(g, obj, { ...opts, picture: thumbnail('tree', obj.sp) });
    } else if (kind === 'building' && obj.type === 'garden_bed' && (opts.sow || !obj.crop)) {
      html = `<div class="ctx tall"><div class="ctx-body"><div class="ctx-t">Kitchen Bed</div><div class="ctx-s">What shall grow here? It comes back by itself.</div>
        <div class="modebar-row offers">${CROPS.map((c) => `<button class="mat-chip${obj.crop === c.id ? ' on' : ''}" data-ctx="sow" data-to="${c.id}"><span class="mini">${itemIcon(c.id)}</span>${c.name}</button>`).join('')}</div>
        ${obj.crop ? '' : `<div class="ctx-actions"><button class="pill" data-ctx="rotate" aria-label="Rotate">${glyph('rotate', 16)}</button><button class="pill warn" data-ctx="demolish" aria-label="Take down">${glyph('trash', 16)}</button></div>`}</div></div>`;
    } else if (kind === 'building') {
      const def = BUILDING_BY_ID[obj.type];
      const sp = obj.mat ? SPECIES_BY_ID[obj.mat] : null;
      html = `<div class="ctx"><div class="ctx-ico"><img alt="" src="${thumbnail('building', obj.up ? `${obj.type}+${obj.up}` : obj.type, obj.mat)}"></div><div class="ctx-body">
        <div class="ctx-t">${esc(def.name)}</div><div class="ctx-s">${sp && stageOf(obj) < 0 ? `${obj.grade ? `${GRADES[obj.grade]} ` : ''}${esc(sp.short.toLowerCase())} · ` : ''}${stageOf(obj) >= 0 ? `${CROP_BY_ID[obj.crop].name}, ${STAGE_WORDS[stageOf(obj)]}` : `built on day ${obj.day + 1}`}</div>${this.neighbourLine(obj)}</div>
        <div class="ctx-actions">${obj.type === 'dye_pot' && !g.guest ? `<button class="pill go" data-ctx="gopot">Make a colour</button>${g.state.paint.pots.length ? '<button class="pill" data-ctx="painting">Paint</button>' : ''}` : ''}${GROW[obj.type] && !g.guest ? `<button class="pill go" data-ctx="trade">${(obj.up || 0) < 2 ? 'Build it out' : 'Your trade'}</button>` : ''}${obj.type === 'lathe' && !g.guest ? '<button class="pill go" data-ctx="golathe">Turn something</button>' : ''}${obj.type === 'cabin' && (g.state.folk.offer.length || g.state.folk.next) ? '<button class="pill go" data-ctx="letters">Letters</button>' : ''}${obj.type === 'cabin' && !g.guest && mayWrite(g.state) ? '<button class="pill" data-ctx="note">A note on the door</button>' : ''}${stageOf(obj) === 3 ? '<button class="pill go" data-ctx="pickbed">Pick</button>' : ''}${stageOf(obj) >= 0 ? '<button class="pill" data-ctx="sowing">Sow</button>' : ''}${def.bed && bedtime(g.state) ? '<button class="pill go" data-ctx="sleep">Sleep</button>' : ''}${def.station ? `<button class="pill go" data-ctx="craft">${def.station === 'cooking' ? 'Cook' : 'Craft'}</button>` : ''}${canPlay(g) && (obj.type === 'campfire' || obj.type === 'bench' || def.seat) ? '<button class="pill" data-ctx="play">Play</button>' : ''}${obj.type === 'dock' ? this.sailButtons() : ''}${obj.type === 'notice_board' ? `<button class="pill go" data-ctx="board">Read${boardOf(g.state).open.length ? ` · ${boardOf(g.state).open.length}` : ''}</button>` : ''}
        ${canMove(def) ? '<button class="pill" data-ctx="move">Move</button>' : ''}<button class="pill" data-ctx="rotate" aria-label="Rotate">${glyph('rotate', 16)}</button>
        ${def.settler ? '' : `<button class="pill warn" data-ctx="demolish" aria-label="Take down">${glyph('trash', 16)}</button>`}</div></div>`;
    } else if (kind === 'module') {
      const def = BUILDING_BY_ID[obj.m];
      const sp = SPECIES_BY_ID[obj.mat];
      if (opts.choose) html = `<div class="ctx tall"><div class="ctx-body"><div class="ctx-t">${esc(def.name)}</div><div class="ctx-s">What shall stand here?</div>
        <div class="modebar-row scrollrow">${toSetOut(g.state).map((it) => `<button class="mat-chip" data-ctx="puton" data-to="${it.id}"><span class="mini">${itemIcon(it.id)}</span>${esc(it.name)}</button>`).join('') || '<span class="ctx-s">Nothing in your bag to set out yet. Flowers, wreaths, carvings, masterworks or something to eat will do.</span>'}</div>
        <div class="ctx-actions">${obj.on ? '<button class="pill" data-ctx="putaway">Put away</button>' : ''}<span class="spacer"></span><button class="pill" data-ctx="chosen">Done</button></div></div></div>`;
      else html = `<div class="ctx"><div class="ctx-ico"><img alt="" src="${thumbnail('building', obj.m, obj.mat)}"></div><div class="ctx-body">
        <div class="ctx-t">${esc(def.name)}</div><div class="ctx-s">${esc(sp.short)} · ${obj.on ? esc(itemName(obj.on).toLowerCase()) : obj.lv ? `storey ${obj.lv + 1}` : 'ground floor'}</div></div>
        <div class="ctx-actions">${def.bed && bedtime(g.state) ? '<button class="pill go" data-ctx="sleep">Sleep</button>' : def.station ? '<button class="pill go" data-ctx="craft">Cook</button>' : def.holds ? '<button class="pill go" data-ctx="choose">Set out</button>' : '<button class="pill go" data-ctx="freebuild">Build</button>'}
        ${def.role === 'furniture' ? `<button class="pill" data-ctx="turn" aria-label="Turn">${glyph('rotate', 16)}</button>` : '<button class="pill" data-ctx="keep" aria-label="Keep the plans of this house">Plans</button>'}
        <button class="pill warn" data-ctx="unbuild" aria-label="Take down">${glyph('trash', 16)}</button></div></div>`;
    } else if (kind === 'person') {
      const p = whoIs(obj.patron) ?? { name: 'Your host', role: `forester of ${g.state.forestName}` };
      html = `<div class="ctx person${obj.chosen ? ' yes' : ''}"><div class="ctx-ico"><img alt="" src="${portraitOf(lookOfPerson(obj.patron) ?? g.state.host.look)}"></div><div class="ctx-body">
        <div class="ctx-t">${esc(p.name)}</div><div class="ctx-s">${esc(p.role)}${PATRONS[obj.patron] ? ` · ${livesHere(g.state, obj.patron) ? 'lives here' : esc(TIER_NAMES[tierOf(g.state, obj.patron)].toLowerCase())}` : ''}</div>
        <p class="ctx-say">“${esc(obj.line)}”</p>${obj.saw ? `<p class="ctx-say">“${esc(obj.saw)}”</p>` : ''}${obj.taste ? `<p class="ctx-say">${esc(obj.taste)}</p>` : ''}${obj.q ? `<div class="says" role="group" aria-label="What do you say?">${obj.q.ways.map((w, i) => `<button class="pill" data-ctx="say" data-to="${i}">${esc(w.say)}</button>`).join('')}</div>` : ''}${obj.said?.at ? '<div class="ctx-actions"><button class="pill go" data-ctx="lookthere">Show me</button></div>' : ''}${this.mayDance(obj) ? '<div class="ctx-actions"><button class="pill go" data-ctx="dance">Join the ring</button></div>' : ''}${obj.answer ? `<p class="ctx-say"><b>${esc(PATRONS[obj.answer.patron].name)}:</b> “${esc(obj.answer.line)}”</p>` : ''}
        ${this.jobsFor(obj) && !obj.chosen && (obj.jobs || !g.state.across.job || (!g.across.busy && idle(g))) ? this.jobRow() : opts.offer ? `<div class="modebar-row offers">${[...(canOffer(g, obj.v) ? dishesIn(g.state).map((d) => d.id) : []), ...(canGive(g, obj.v) ? giftsFor(g.state, obj.patron).map((w) => whittledId(w.of)) : [])].map((id) => `<button class="mat-chip" data-ctx="offer" data-to="${id}" aria-label="${esc(itemName(id))}"><span class="mini">${itemIcon(id)}</span>${esc(itemName(id).replace('Whittled ', ''))}</button>`).join('')}</div>`
          : !obj.q && !obj.said && !this.mayDance(obj) && !obj.chosen && (this.jobsFor(obj) || this.marksFor(obj) || obj.hums || mayAccuse(g, obj.patron) || canOffer(g, obj.v) || canGive(g, obj.v) || this.canAsk(obj)) ? `<div class="ctx-actions">${this.jobsFor(obj) ? `${g.across.hasBowl() ? '<button class="pill go" data-ctx="bowl">A bowl, please</button>' : ''}<button class="pill" data-ctx="jobs">Something else to do?</button>` : ''}${this.marksFor(obj) && !g.state.across.pot ? '<button class="pill" data-ctx="marks">Mark trees</button>' : ''}${mayAccuse(g, obj.patron) ? `<button class="pill go" data-ctx="wasit">${TRACE.ask}</button>` : ''}${obj.hums ? '<button class="pill" data-ctx="hum">Hum it again</button>' : ''}${canOffer(g, obj.v) || canGive(g, obj.v) ? '<button class="pill" data-ctx="offering">Offer something</button>' : ''}${this.canAsk(obj) ? '<button class="pill" data-ctx="askover">Ask over for an evening</button>' : ''}</div>` : ''}</div></div>`;
    } else if (kind === 'large') {
      const { t, part, use, word, line, next, up, done } = obj, cap = (q) => q[0].toUpperCase() + q.slice(1), n = g.state.folk.work?.n ?? 0;
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(part ? part.title : cap(t.says))}</div>${part || word ? `<div class="ctx-s">${n ? `${['', 'One part', 'Two parts', 'Three parts', 'Four parts'][n]} of five done` : 'About to begin'}</div>` : ''}
        ${line || part ? `<p class="ctx-say">${esc(line ?? part.hint)}</p>` : ''}${next || word ? `<p class="ctx-say"><b>${esc(next || word)}.</b></p>` : ''}
        ${part?.pick ? `<div class="says" role="group" aria-label="What do you say?">${part.pick.map((w, i) => `<button class="pill" data-ctx="lend" data-to="${i}">${esc(w.say)}</button>`).join('')}</div>` : part ? '<div class="ctx-actions"><button class="pill go" data-ctx="lend">Lend a hand</button></div>' : ''}
        ${use || done ? `<div class="ctx-actions"><button class="pill go" data-ctx="uselarge" data-to="${t.work}">${esc((use ?? WORK_BY_ID[t.work].use).label)}</button></div>` : up ? '<div class="ctx-actions"><button class="pill" data-ctx="comedown">That was good</button></div>' : ''}</div></div>`;
    } else if (kind === 'use') {
      const { r } = obj;
      html = `<div class="ctx person"><div class="ctx-ico"><img alt="" src="${portraitOf(lookOfPerson(r.who))}"></div><div class="ctx-body"><div class="ctx-t">${esc(r.says[0].toUpperCase() + r.says.slice(1))}</div><div class="ctx-s">${esc(PATRONS[r.who].name)}</div><p class="ctx-say">“${esc(r.line)}”</p></div></div>`;
    } else if (kind === 'door') {
      // The green door: what is on its step, and what one can do there.
      const { r, step, choosing } = obj, s = g.state, d = s.folk.door, call = callNow(s), inside = d.open !== null, gift = r?.gift ? Object.entries(r.gift).map(([id, n]) => `${n} × ${ITEM_BY_ID[id].name}`).join(', ') : '';
      const line = r?.line ?? (r?.note ? 'On the step lies a note, and something beside it.' : choosing ? 'What do you put on the step?' : step === 'back' ? `Where your ${d.out.id === 'star' ? 'star' : itemName(d.out.id).toLowerCase()} stood there is something else.` : call ? call.left : d.out ? DOOR.wait : inside ? 'It stands ajar. There is a light on, and nobody in.' : DOOR.hint);
      const acts = r?.open || r?.note ? '' : choosing ? `<div class="modebar-row offers">${couldLeave(s).map((o) => `<button class="mat-chip" data-ctx="door" data-did="leave" data-to="${o.id}"><span class="mini">${o.id === 'star' ? glyph('star') : itemIcon(o.id)}</span>${o.id === 'star' ? 'The star' : esc(itemName(o.id))}</button>`).join('')}</div>`
        : call && !r ? `<div class="says" role="group" aria-label="What do you put back?">${call.ways.map((w, i) => `<button class="pill" data-ctx="door" data-did="answer" data-to="${i}">${esc(w.say)}</button>`).join('')}</div>`
          : `<div class="ctx-actions">${step === 'back' ? '<button class="pill go" data-ctx="door" data-did="take">See what it is</button>' : ''}${mayKnock(s) && !call ? `<button class="pill${step ? '' : ' go'}" data-ctx="door" data-did="knock">${inside ? 'Go in' : 'Knock'}</button>` : ''}${couldLeave(s).length && !r ? '<button class="pill" data-ctx="door" data-did="choose">Leave something</button>' : ''}</div>`;
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${r?.open ? esc(OPEN.title) : 'The green door'}</div><p class="ctx-say">${esc(line)}</p>${r?.note ? `<p class="ctx-say"><i>${esc(r.note)}</i></p>` : ''}${gift ? `<div class="ctx-s">${esc(gift)}</div>` : ''}${acts}</div></div>`;
    } else if (kind === 'yard') {
      const cap = (t) => t[0].toUpperCase() + t.slice(1), r = g.state.yards[obj.yard], q = obj.ask ? askOf(g.state, obj.yard) : null, why = whyOf(g, obj.yard) ?? 'Your own name for it.';
      if (obj.sign) html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(yardName(g, obj.yard))}</div>${opts.naming ? `<div class="modebar-row offers">${Object.entries(namesOf(g, obj.yard)).filter(([, [n]]) => n !== yardName(g, obj.yard)).map(([k, [n]]) => `<button class="mat-chip name" data-ctx="yardname" data-to="${k}">${esc(n)}</button>`).join('')}<button class="mat-chip name" data-ctx="yardname">Another name…</button></div>` : `${why ? `<p class="ctx-say">${esc(why)}</p>` : ''}<div class="ctx-actions"><button class="pill" data-ctx="yardnaming">Call it something else</button></div>`}</div></div>`;
      else html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(cap(obj.says))}</div>${obj.line ? `<p class="ctx-say">${esc(obj.line)}</p>` : ''}${q ? `<div class="says" role="group" aria-label="What do you do?">${q.ways.map((w, i) => `<button class="pill" data-ctx="yardway" data-to="${i}">${esc(w.say)}</button>`).join('')}</div>` : ''}</div></div>`;
    } else if (kind === 'note') {
      const { t, r } = obj, gift = r.gift ? Object.entries(r.gift).map(([id, n]) => `${n} × ${itemName(id)}`).join(', ') : '';
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(t.says[0].toUpperCase() + t.says.slice(1))}</div><p class="ctx-say">${esc(r.line)}</p>${gift ? `<div class="ctx-s">${esc(gift)}</div>` : ''}${g.state.folk.note ? '' : '<div class="ctx-actions"><button class="pill" data-ctx="note">Write another note</button></div>'}</div></div>`;
    } else if (kind === 'today') {
      const { t, r } = obj, who = r.by && PATRONS[r.by];
      html = `<div class="ctx${who ? ' person' : ''}">${who ? `<div class="ctx-ico"><img alt="" src="${portraitOf(lookOfPerson(r.by))}"></div>` : ''}<div class="ctx-body"><div class="ctx-t">${esc(who ? who.name : t.says)}</div>
        <p class="ctx-say">${who ? `“${esc(r.line)}”` : esc(r.line)}</p>${r.ways ? `<div class="says" role="group" aria-label="Which one do you take?">${r.ways.map((w, i) => `<button class="pill" data-ctx="taketoday" data-to="${i}">${esc(w.say)}</button>`).join('')}</div>` : ''}</div></div>`;
    } else if (kind === 'touch' && obj.pair) {
      const q = obj.pair, b = became(g.state, q), full = q.parts.length >= MOST_PARTS, says = b ? b.twin : q.at === 'up' ? PAIR.up : noteOf(q), theirs = b || q.at === 'home';
      html = `<div class="ctx tall turnery"><div class="ctx-body"><div class="ctx-t">${esc(b ? b.says[0].toUpperCase() + b.says.slice(1) : 'Something between two')}</div><canvas class="pair" role="img" aria-label="${q.parts.length} parts, one on top of the other"></canvas><p class="ctx-say">${theirs ? `“${esc(says)}”` : esc(says)}</p>
        ${q.at === 'home' && !g.guest ? `<p class="ctx-s">${full ? PAIR.full : PAIR.yours}</p><div class="ctx-actions"><button class="pill${full ? ' go' : ''}" data-ctx="pair" data-do="stand">Let it stand</button>${full ? '' : '<button class="pill go" data-ctx="pair" data-do="next">To the lathe</button>'}</div>` : ''}</div></div>`;
    } else if (kind === 'touch' && obj.stack) {
      const all = atHome(g.state).sort((a, b) => b[1] - a[1]);
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">Your timber stack</div><div class="reqs">${all.slice(0, 6).map(([id, n]) => `<span class="req"><span class="mini">${itemIcon(id)}</span><b>${n}</b> ${esc(ITEM_BY_ID[id].name)}</span>`).join('')}</div><div class="ctx-s">It is fetched by itself, wherever you build.</div></div>${all.length > 6 ? '<div class="ctx-actions"><button class="pill" data-ctx="stack">All of it</button></div>' : ''}</div>`;
    } else if (kind === 'touch' && obj.horse) {
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">The wooden horse</div><p class="ctx-say">${esc(HORSE.home(SPECIES_BY_ID[obj.opts.sp].short.toLowerCase()))}</p></div></div>`;
    } else if (kind === 'touch') {
      // Something that stands by somebody’s home, or that you had a say in.
      const cap = (t) => t && t[0].toUpperCase() + t.slice(1);
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(cap(obj.says) ?? 'Something new')}</div><div class="ctx-s">${obj.what ? esc(obj.line) : obj.turned ? esc(inUseNow(g.state, obj.turned) ? `${PATRONS[obj.turned.who].name.replace('Old ', '')}: “${wordOf(obj.turned)}”` : obj.turned.who ? `${PATRONS[obj.turned.who].name.replace('Old ', '')} is thinking about what it is.` : 'You made it. Nobody else has one.') : obj.feast ? 'For one evening' : obj.post ? `${obj.opts.signs.length} ${obj.opts.signs.length === 1 ? 'tale' : 'tales'} about you, carved by whoever told ${obj.opts.signs.length === 1 ? 'it' : 'them'}` : obj.arc ? `From “${esc(ARC_BY_ID[obj.arc].title)}”` : obj.across ? 'Across the stream' : obj.mark || obj.clear ? `You said “${esc(obj.said.replace(/[“”]/g, ''))}” on day ${obj.day + 1}` : `At ${esc(PATRONS[obj.id].name)}’s`}</div>${obj.opts?.words ? `<p class="ctx-say">${esc(obj.opts.words)}</p>` : ''}</div></div>`;
    } else if (kind === 'cat') {
      const c = g.state.cat;
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(c.name ?? 'A cat')}</div><div class="ctx-s">${g.guest ? 'Lives here, and has seen visitors before' : c.name ? `Moved in on day ${c.day + 1}` : 'Nobody knows where it came from. It seems to live here now.'}</div>
        ${opts.naming ? `<div class="modebar-row offers">${CAT_NAMES.map((n) => `<button class="mat-chip name" data-ctx="catname" data-to="${n}">${n}</button>`).join('')}<button class="mat-chip name" data-ctx="catname">Another name…</button></div>`
          : `<p class="ctx-say cat">${esc(obj.line)}</p>${c.name || g.guest ? '' : '<div class="ctx-actions"><button class="pill go" data-ctx="naming">Give it a name</button></div>'}${mayAccuse(g, 'cat') ? `<div class="ctx-actions"><button class="pill" data-ctx="wasitcat">${TRACE.ask}</button></div>` : ''}`}</div></div>`;
    } else if (kind === 'playing') {
      html = `<div class="ctx tall playing"><div class="ctx-body"><div class="strings" role="group" aria-label="Strings">${STRINGS.map((_, i) => `<button data-string="${i}" aria-label="String ${i + 1}"><i></i></button>`).join('')}</div>
        <div class="ctx-actions"><span class="ctx-s">Any string, in any order</span><span class="spacer"></span><button class="pill" data-ctx="byitself" aria-pressed="false">Just listen</button><button class="pill" data-ctx="putaway2">Get up</button></div></div></div>`;
    } else if (kind === 'trace') {
      const { q } = obj, t = traceLine(q), seen = cluesOf(q), who = (id) => PATRONS[id].name.replace('Old ', '');
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(t.says[0].toUpperCase() + t.says.slice(1))}</div><p class="ctx-say">${esc(t.line)} ${esc(besideOf(q))}</p>
        ${seen.length ? `<div class="ctx-s">${TRACE.heard}</div><ul class="clues">${seen.map(([id, l]) => `<li><b>${esc(who(id))}:</b> “${esc(l)}”</li>`).join('')}</ul>` : ''}<p class="ctx-s">${q.done ? esc(TRACE.done(q.by === 'cat' ? g.state.cat?.name ?? 'the cat' : who(q.by))) : seen.length ? '' : TRACE.hint}</p></div></div>`;
    } else if (kind === 'stage') {
      const l = obj, end = l.i >= l.list.length, btn = (did, text, to = '', go = false) => `<button class="pill${go ? ' go' : ''}" data-ctx="stage" data-do="${did}" data-to="${to}">${esc(text)}</button>`;
      const say = l.i < 0 ? PLAY.part : l.said ?? (l.done && !end ? l.scene.b : l.scene.a);
      const acts = l.i < 0 ? `${l.own.length > 1 ? `<div class="modebar-row offers" role="radiogroup" aria-label="Who plays the forester">${l.own.map((q, i) => `<button class="mat-chip name" role="radio" aria-checked="${q === l.me}" data-ctx="stage" data-do="part" data-to="${i}">${esc(`${q.who ? `${PATRONS[q.who].name.replace('Old ', '')}’s` : 'The one'} of ${SPECIES_BY_ID[q.w].short.toLowerCase()}`)}</button>`).join('')}</div>` : ''}<div class="ctx-actions"><span class="spacer"></span>${btn('begin', PLAY.begin, '', true)}</div>`
        : l.said ? `<p class="ctx-s">${PLAY.after}</p><div class="ctx-actions"><span class="spacer"></span>${btn('more', PLAY.more)}${btn('send', TOUR.send)}</div>` : end ? `<div class="says" role="group" aria-label="${PLAY.asks}">${END.ways.map((w) => btn('end', w.say, w.id)).join('')}</div>`
          : `<div class="ctx-actions"><span class="ctx-s stagehint"${l.i || l.done ? ' hidden' : ''}>${PLAY.hint}</span><span class="spacer"></span><button class="pill go" data-ctx="stage" data-do="next" ${l.done ? '' : 'disabled'}>${PLAY.next}</button></div>`;
      html = `<div class="ctx tall turnery staged"><div class="ctx-body"><canvas class="stage" tabindex="0" role="img" aria-label="The stage. Left and right move the forester"></canvas><p class="ctx-say stageline" aria-live="polite">${esc(say)}</p>${acts}</div></div>`;
    } else if (kind === 'pot') {
      const { pot } = obj, own = dyesFor(g.state), full = pot.of.length >= HANDFULS;
      html = `<div class="ctx tall turnery"><div class="ctx-body"><div class="ctx-t">${POT.title}</div><canvas class="pot" tabindex="0" role="img" aria-label="The pot, with ${pot.of.length ? esc(nameOf(pot)) : 'only water'} in it. The arrow keys stir"></canvas>
        <p class="ctx-s">${!pot.of.length ? (own.length ? POT.empty : POT.none) : full ? POT.hint : `${POT.hint} ${POT.more}`}</p>${full ? '' : `<div class="modebar-row scrollrow dyes">${own.map((d) => `<button class="mat-chip" data-ctx="pot" data-do="put" data-to="${d.id}"><span class="mini">${itemIcon(d.id)}</span>${esc(d.name[0].toUpperCase() + d.name.slice(1))}</button>`).join('')}</div>`}
        <div class="ctx-actions">${pot.of.length ? '<button class="pill" data-ctx="pot" data-do="pour">Pour it out</button>' : g.state.paint.pots.length ? '<button class="pill" data-ctx="painting">Paint</button>' : ''}<span class="spacer"></span>${pot.of.length ? `<button class="pill go" data-ctx="pot" data-do="ready" ${stirred(pot) ? '' : 'disabled'}>That is the one</button>` : ''}</div></div></div>`;
    } else if (kind === 'lathe') {
      const l = obj, s = g.state, logs = logsFor(s), who = Object.keys(s.folk.who).filter((id) => TAKERS[id]);
      const body = !l.piece ? `<p class="ctx-say">${logs.length ? LATHE.choose : LATHE.none}</p><div class="modebar-row offers">${logs.map((id) => `<button class="mat-chip" data-ctx="lathe" data-do="wood" data-to="${id}"><span class="mini">${itemIcon(`${id}_log`)}</span>${esc(SPECIES_BY_ID[id].short)}</button>`).join('')}</div>`
        : l.done ? `<canvas class="thing" role="img" aria-label="What you have made"></canvas><p class="ctx-say">${who.length || maySend(g) ? LATHE.done : LATHE.alone}</p><div class="modebar-row offers">${who.map((id) => `<button class="mat-chip name" data-ctx="lathe" data-do="give" data-to="${id}">${esc(PATRONS[id].name.replace('Old ', ''))}</button>`).join('')}<button class="mat-chip name" data-ctx="lathe" data-do="give" data-to="">Me</button>${maySend(g) ? `<button class="mat-chip name" data-ctx="lathe" data-do="down">${maySend(g) === 'on' ? PAIR.on : PAIR.to}</button>` : ''}</div><div class="ctx-actions"><button class="pill" data-ctx="lathe" data-do="more">A little more</button></div>`
          : `<canvas class="lathe" tabindex="0" role="slider" aria-label="The log. Left and right to move along it, down to cut" aria-valuemin="1" aria-valuemax="16" aria-valuenow="${l.k + 1}"></canvas><p class="ctx-s">${l.brook ? LATHE.brook : LATHE.hint}</p><div class="ctx-actions"><button class="pill" data-ctx="lathe" data-do="other">Other wood</button><button class="pill" data-ctx="lathe" data-do="again">Start again</button><span class="spacer"></span><button class="pill go" data-ctx="lathe" data-do="ready" data-to="ready" ${begun(l.piece) ? '' : 'disabled'}>That is it</button></div>`;
      html = `<div class="ctx tall turnery"><div class="ctx-body"><div class="ctx-t">${LATHE.title}</div>${body}</div></div>`;
    } else if (kind === 'water') {
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${WATERS[waterAt(g, ...obj)]}</div><div class="ctx-s">Sit down for a while, and let everything go again.</div></div><div class="ctx-actions"><button class="pill go" data-ctx="fish">Fish here</button></div></div>`;
    } else if (kind === 'fishing') {
      const c = obj.phase === 'show' ? obj.catch : null, bite = obj.phase === 'bite', rec = c?.fish && g.state.fishing.kinds[c.fish.id];
      const [t, line] = c?.letter ? ['A letter in a bottle', `“${LETTERS[c.letter - 1]}” ${LETTER_FROM}`]
        : c ? [`${c.fish.name}, ${c.cm} cm`, c.first ? c.fish.desc : c.longest ? 'The longest of its kind you have met.' : `You have met ${rec[0]}. The longest was ${rec[1]} cm.`]
          : bite ? ['A bite!', 'Tap anywhere to lift, or let it find its own way up.'] : [WATERS[obj.water], 'The line is out. There is no hurry.'];
      html = `<div class="ctx${bite ? ' bite' : ''}"><div class="ctx-body"><div class="ctx-t">${esc(t)}</div><div class="ctx-s">${esc(line)}</div></div><div class="ctx-actions">${bite ? '<button class="pill go" data-ctx="lift">Lift</button>' : c ? '' : '<button class="pill" data-ctx="packup">Get up</button>'}</div></div>`;
    } else if (kind === 'brook' && obj.i === g.state.brook.spring && this.app.mailCard?.()) {
      const { m, l, told } = this.app.mailCard(), row = (q, who, cls) => `<div class="tune ${cls}" role="img" aria-label="${who}: ${q.length} ${q.length === 1 ? 'note' : 'notes'}"><b>${who}</b>${q.map(([d, , n], k) => `<i style="height:${30 - n * 3}px;background:${CHIME_COLORS[n]};margin-left:${k ? Math.min(d, 3) * 5 - 3 : 0}px"></i>`).join('')}</div>`;
      html = `<div class="ctx tall mail"><div class="ctx-body"><div class="ctx-t">On the sail</div><p class="ctx-say">“${esc(l.text)}”</p>${obj.line ? `<p class="ctx-s">${esc(obj.line)}</p>` : ''}
        <div class="tunes">${m.mine.length ? row(m.mine, 'You', 'mine') : ''}${row(m.theirs, 'They', 'theirs')}</div>
        ${l.ways && !told ? `<div class="ctx-actions brook">${l.ways.map((w) => `<button class="pill" data-ctx="mail" data-do="say" data-id="${w.id}">${esc(w.say)}</button>`).join('')}</div></div></div>` : `<div class="ctx-actions brook"><button class="pill" data-ctx="mail" data-do="hear">Listen</button><button class="pill" data-ctx="mail" data-do="hang">${m.was ? 'As it was before' : 'Hang it like that'}</button><button class="pill go" data-ctx="mail" data-do="send">Send it on</button></div></div></div>`}`;
    } else if (kind === 'brook' && g.guest) {
      const b = g.state.brook, n = b.links.length, { notes, had } = this.app.theirTune(), tune = notes.length >= LEAST;
      html = `<div class="ctx tall"><div class="ctx-body"><div class="ctx-t">${n ? 'Their brook' : 'Their spring'}</div><p class="ctx-say">${!n ? 'The spring wells up and stays where it is.' : had ? 'You have their tune with you. At home it is under Chimes, Tunes.' : tune ? 'Something hangs over the water. A boat would let you hear it.' : 'It runs here as well. One could sit by it for a while.'}</p><div class="ctx-actions brook">${n ? `<button class="pill go" data-ctx="launch">${VESSEL[g.season.id].verb}</button>` : ''}${tune && !had ? '<button class="pill" data-ctx="taketune">Take the tune home</button>' : ''}</div></div></div>`;
    } else if (kind === 'brook') {
      const b = g.state.brook, n = b.links.length, chimes = Object.keys(b.bells).length, spring = obj.i === b.spring && !b.met;
      const line = spring ? 'Clear, cold water, straight up out of the grass. It is waiting to hear where it should go.' : !n ? 'The spring wells up and stays where it is.' : knowsRound(g.state) && obj.i === b.spring ? 'It comes from under a flat stone, in somebody’s garden.' : b.away ? `${b.away === 1 ? 'One boat has' : `${b.away} boats have`} sailed out on the lake${chimes ? '' : '. Something hung over the water would sound when they pass'}.` : reachesLake(g) ? 'It runs all the way to the lake.' : 'It ends in a little pool. A boat would stay there.';
      html = `<div class="ctx tall"><div class="ctx-body"><div class="ctx-t">${n ? 'The brook' : 'The spring'}</div><p class="ctx-say">${line}</p>${g.gathered?.length ? `<p class="ctx-s">${g.gathered.map((q) => `${GATHER_BY_ID[q.id].name}: ${GATHER_BY_ID[q.id].line[0].toLowerCase()}${GATHER_BY_ID[q.id].line.slice(1)}`).map(esc).join('<br>')}</p>` : ''}<div class="ctx-actions brook">${n ? `<button class="pill go" data-ctx="launch">${VESSEL[g.season.id].verb}</button><button class="pill" data-ctx="chimes">${chimes ? 'Chimes' : 'Hang chimes'}</button>` : ''}<button class="pill${n ? '' : ' go'}" data-ctx="lead">Lead the water</button></div></div></div>`;
    } else if (kind === 'stone') {
      html = `<div class="ctx person"><div class="ctx-ico"><img alt="" src="${portraitOf(obj.look)}"></div><div class="ctx-body"><div class="ctx-t">A painted stone</div><div class="ctx-s">Left by the forester of ${esc(obj.name)}</div>
        <p class="ctx-say">“${esc(GREETINGS[obj.line])}”</p><div class="ctx-actions">${obj.tune ? '<button class="pill go" data-ctx="heartune">Hear their tune</button>' : ''}<button class="pill" data-ctx="unstone">Let go</button></div></div></div>`;
    } else if (kind === 'frame') {
      const f = frameStatus(g);
      html = `<div class="ctx tall"><div class="ctx-body"><div class="ctx-t">${esc(f.name)}</div><div class="ctx-s">${opts.said ? `${esc(opts.said)} ` : ''}${f.left} of ${f.total} pieces to go</div><div class="ctx-bar"><i style="width:${Math.round((1 - f.left / f.total) * 100)}%"></i></div>
        <div class="reqs">${this.costChips(f.cost)}</div><div class="ctx-actions"><button class="pill" data-ctx="unmark">Rub out</button><span class="spacer"></span><button class="pill go" data-ctx="buildon">Build on</button></div></div></div>`;
    } else if (kind === 'site') {
      const def = SITE_BY_ID[obj.id];
      html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${esc(def.name)}</div><div class="ctx-s">${esc(this.siteLine(obj))}</div><div class="ctx-bar"><i style="width:${Math.round(obj.heal * 100)}%"></i></div></div><div class="ctx-actions"><button class="pill go" data-ctx="plant">Plant</button></div></div>`;
    } else if (kind === 'old') {
      html = this.oldCard(obj, opts);
    } else if (kind === 'supper') {
      html = this.supperCard(obj.step ?? 0);
    } else if (kind === 'poi') {
      const def = POIS.find((p) => p.id === obj);
      const known = g.state.poi[obj];
      if (obj === 'old_cabin' && known && !g.guest) html = this.emberCard(opts); else if (obj === HORSE_AT && known && !g.guest && (opts.told || canMendHorse(g.state))) html = this.horseCard(def, opts); else html = `<div class="ctx"><div class="ctx-body"><div class="ctx-t">${known ? esc(def.name) : 'Something here…'}</div><div class="ctx-s">${!known ? '' : PAGE_AT[obj] ? '' : esc(def.desc)}</div>${known && PAGE_AT[obj] ? `<p class="ctx-say cat">“${esc(PAGE_AT[obj].text)}”</p><div class="ctx-s">From a notebook · ${PAGE_AT[obj].when.toLowerCase()}</div>` : ''}</div>${def.kind === 'landing' && known ? `<div class="ctx-actions">${this.sailButtons()}</div>` : ''}</div>`;
    }
    if (!html) return;
    this.ctx = h(html);
    this.ctx.dataset.kind = kind;
    this.ctxObj = obj; this.wasStump = !!obj?.stump;
    this.ctx.addEventListener('click', (e) => {
      if (e.target.closest('.ctx-x')) { this.app.audio.ui(); this.app.select(null); return; }
      const b = e.target.closest('[data-ctx]'); if (!b) return;
      this.app.audio.ui();
      const a = b.dataset.ctx;
      if (a === 'sowing') { this.showContext('building', obj, { sow: true }); return; }
      if (a === 'sow') { sow(this.game, obj, b.dataset.to); this.app.save(); this.showContext('building', obj); return; }
      if (a === 'pickbed') { if (pickAround(this.game, obj)) { this.app.audio.pickup(3); this.app.haptic('light'); this.app.save(); } this.showContext('building', obj); return; }
      if (a === 'yardway') { const w = this.app.answerYard(obj, +b.dataset.to); if (w) this.showContext('yard', { ...obj, ask: false, says: w.says, line: w.reply }); return; }
      if (a === 'yardnaming') { this.showContext('yard', obj, { naming: true }); return; }
      if (a === 'yardname') { const key = b.dataset.to, name = key ? null : prompt('What do you call this place?', yardName(g, obj.yard)); if ((key || name) && callYard(g, obj.yard, { key, name })) { this.app.audio.success(); this.app.save(); } this.showContext('yard', obj); return; }
      if (a === 'naming') { this.showContext('cat', obj, { naming: true }); return; }
      if (a === 'catname') { const n = b.dataset.to ?? prompt('What is it called?', ''); if (n && this.game.cat.call(n)) { this.app.audio.purr(2.8); this.app.save(); this.showContext('cat', { line: `${this.game.state.cat.name}. It turns one ear. That will do.` }); } return; }
      if (a === 'wasit') { const r = this.app.accuse(obj.patron); if (r) { obj.v.talk = Math.max(obj.v.talk, 14); this.showContext('person', { ...obj, line: r.line, saw: r.saw, answer: null }); } return; }
      if (a === 'askover') { if (askOver(this.game, obj.patron)) { this.app.audio.success(); this.app.save(); this.showContext('person', { ...obj, line: YES[obj.patron], answer: null }); } return; }
      if (a === 'jobs') { if (obj.v) obj.v.talk = Math.max(obj.v.talk || 0, 14); this.showContext('person', { ...obj, line: this.game.across.again(), jobs: true, answer: null }); return; }
      if (a === 'job') { this.app.giveJob(b.dataset.to, obj); return; }
      if (a === 'bowl') { this.app.takeBowl(obj); return; }
      if (a === 'offering') { this.showContext('person', obj, { offer: true }); return; }
      if (a === 'offer') { this.app.offer(obj.v, b.dataset.to); return; }
    if (a === 'play') { this.hideContext(); this.app.goPlay(obj); return; }
    if (a === 'pair') { this.app.pairDo(b.dataset.do, obj); return; }
    if (a === 'wasitcat') { const r = this.app.accuse('cat'); if (r) this.showContext('cat', { line: r.line }); return; }
    if (a === 'stage') { this.app.stageDo(b.dataset.do, b.dataset.to); return; }
    if (a === 'gopot') { this.hideContext(); this.app.goPot(obj); return; }
    if (a === 'painting') { this.hideContext(); this.app.startPainting(); return; }
    if (a === 'pot') { this.app.potDo(b.dataset.do, b.dataset.to); return; }
    if (a === 'golathe') { this.hideContext(); this.app.goLathe(obj); return; }
    if (a === 'lathe') { this.app.latheDo(b.dataset.do, b.dataset.to); return; }
      if (a === 'byitself') { const on = obj.toggle(); b.setAttribute('aria-pressed', on); b.classList.toggle('go', on); return; }
      if (a === 'putaway2') { this.app.stopPlaying(); this.app.idle = -20; this.app.standUp(); return; }
      if (a === 'fish') { this.hideContext(); this.app.goFishing(obj); return; }
      if (a === 'lift') { this.app.fishing?.lift(); return; }
      if (a === 'packup') { this.app.stopFishing(); return; }
      if (a === 'buildon') { this.app.buildOnHouse(); return; }
      if (a === 'unstone') { if (b.dataset.sure) { letGo(this.game, obj); this.app.save(); this.hideContext(); } else { b.dataset.sure = 1; b.textContent = 'Let it go?'; } return; }
      if (a === 'unmark') { if (b.dataset.sure) this.app.unmarkHouse(); else { b.dataset.sure = 1; b.textContent = 'Rub out the marks?'; } return; }
      if (a === 'sail') { this.app.sail(b.dataset.to); return; }
      if (a === 'clear') this.app.goClear(obj);
      if (a === 'fell') { this.app.fellTree(obj); return; }
      if (a === 'tobben') { this.app.askTobben(obj); return; }
      if (a === 'leave') { this.app.leaveTree(obj, b.dataset.to || null); return; }
      if (a === 'closer') { this.app.goLook(obj); return; }
      if (a === 'mark') { this.app.startMarking(obj); return; }
    if (a === 'marks') { this.app.startMarking(); return; }
      if (a === 'keep') { this.app.keep(obj); return; }
      if (a === 'craft') { this.tab.craft = BUILDING_BY_ID[obj.type ?? obj.m].station; this.open('craft'); }
      if (a === 'board') this.open('board');
      if (a === 'letters') this.open('letters');
      if (a === 'trade') { this.tab.trade = 'great'; this.open('trade'); return; }
      if (a === 'say') { this.app.say(+b.dataset.to, obj.v, obj.tale); return; }
      if (a === 'lookthere') { this.app.lookAt(obj.said.at); return; }
      if (a === 'lend') { this.app.lendHand(b.dataset.to === undefined ? null : +b.dataset.to); return; }
      if (a === 'uselarge') { this.app.useLarge(b.dataset.to); return; }
      if (a === 'comedown') { this.app.comeDown(); return; }
      if (a === 'door') { this.app.atDoor(b.dataset.did, b.dataset.to); return; }
      if (a === 'taketoday') { this.app.touchToday(obj.t.key, +b.dataset.to); return; }
      if (a === 'dance') { this.app.dance(); return; }
      if (a === 'plant') { this.hideContext(); this.open('plant'); }
      if (a === 'move') { this.app.startMoving(obj); return; }
      if (a === 'rotate') this.app.rotateBuilding(obj);
      if (a === 'choose' || a === 'chosen') { this.showContext('module', obj, { choose: a === 'choose' }); return; }
      if (a === 'mendways') { this.showContext('poi', obj, { ways: true }); this.ctx?.querySelector('.mendway')?.focus({ preventScroll: true }); return; }
      if (a === 'mend') { if (b.getAttribute('aria-disabled') === 'true') this.app.audio.ui(); else this.app.goMend(+b.dataset.to); return; }
      if (a === 'leg' || a === 'notch') { this.app.goByHand(a === 'leg' ? 'horse' : 'notch', b.dataset.to); return; }
      if (a === 'old' || a === 'fire' || a === 'feed') { this.app.doOld(a, obj); return; }
      if (a === 'raiseold') { if (b.getAttribute('aria-disabled') === 'true') this.app.audio.ui(); else this.app.raiseOld(obj, b.dataset.to || null); return; }
      if (a === 'supper') { this.app.supperDo(+b.dataset.to); return; }
      if (a === 'stack') { this.hideContext(); this.tab.bag = 'timber'; this.open('bag'); return; }
      if (a === 'puton' || a === 'putaway') { if (setOut(this.game, obj, a === 'puton' ? b.dataset.to : null)) { this.app.haptic('light'); this.app.save(); } this.showContext('module', obj); return; }
      if (a === 'note') { this.hideContext(); this.open('menu'); return; }
      if (a === 'launch') { this.app.launch(); return; }
      if (a === 'mail') { this.app.mailDo(b.dataset.do, b.dataset.id); return; }
      if (a === 'lead') { this.app.startLeading(); return; }
      if (a === 'chimes') { this.app.startChimes(); return; }
      if (a === 'taketune') { this.app.takeTune(); return; }
      if (a === 'heartune') { this.app.hearTune(obj.tune); return; }
      if (a === 'hum') { hum(this.game, obj.v); obj.v.talk = Math.max(obj.v.talk, 14); return; }
      if (a === 'sleep') { this.app.sleep(kind === 'module' ? obj : null); return; }
      if (a === 'turn') { this.app.turnFurniture(obj); return; }
      if (a === 'freebuild') { this.hideContext(); this.app.startPlacement(obj.m, obj.mat); return; }
      if (a === 'keep') { this.app.keepHouse(obj); return; }
      if (a === 'unbuild') { if (b.dataset.sure) this.app.removeModule(obj); else { b.dataset.sure = 1; b.innerHTML = 'Take down?'; } }
      if (a === 'demolish') { if (b.dataset.sure) this.app.demolish(obj); else { b.dataset.sure = 1; b.innerHTML = 'Take down?'; } }
    });
    if (kind === 'touch' && obj.pair) drawPair(this.ctx.querySelector('canvas'), obj.pair.parts);
    if (kind === 'stage') this.wireStage(this.ctx.querySelector('canvas'));
    if (kind === 'pot') this.wirePot(this.ctx.querySelector('canvas.pot'));
    if (kind === 'lathe') this.wireLathe(this.ctx.querySelector('canvas.lathe'));
    if (kind === 'playing') this.wireStrings(this.ctx.querySelector('.strings'), obj);
    // Something to read rather than to do: it can be put away.
    if (['poi', 'site', 'stone', 'person', 'large', 'today', 'use', 'door', 'note', 'brook', 'yard'].includes(kind)) { this.ctx.classList.add('reads'); this.ctx.appendChild(h(`<button class="ctx-x" aria-label="Close">${glyph('close', 15)}</button>`)); }
    this.ctx.setAttribute('role', 'region');
    this.ctx.setAttribute('aria-label', this.ctx.querySelector('.ctx-t')?.textContent ?? (kind === 'playing' ? 'Kantele' : 'Selected'));
    this.root.appendChild(this.ctx);
    this.say([...this.ctx.querySelectorAll('.ctx-t, .ctx-s, .ctx-say')].map((e) => e.textContent).join('. '));
  }
  // Ember’s cabin (systems/ember.js): what one sees there now, and the one
  // thing that can be done about it, in two ways.
  // The old yard: brambles, a ruin, its stones, or the fire (systems/oldyard.js).
  oldCard(id, { told = null } = {}) {
    const g = this.game, s = g.state, r = RUIN_BY_ID[id], def = r && BUILDING_BY_ID[r.type], sp = def && likelyMaterial(s, def), c = cardOf(g, id, def && isKnown(s, def) ? buildingCost(def, sp) : null);
    if (told && (told.gives || id === 'fire')) return `<div class="ctx ember told"><div class="ctx-body"><div class="ctx-t">${esc(told.title)}</div>${told.gives ? `<div class="reqs">${Object.entries(told.gives).map(([k, n]) => `<span class="req"><span class="mini">${itemIcon(k)}</span><b>+${n}</b> ${esc(ITEM_BY_ID[k].name)}</span>`).join('')}</div>` : ''}<p class="ctx-say">${esc(told.told)}</p></div></div>`;
    let act = c.do ? `<div class="ctx-actions"><button class="pill go" data-ctx="${c.do[0]}">${esc(c.do[1])}</button></div>` : '';
    if (c.up) {
      const at = g.terrain.yard[id], cost = costOn(g, def, sp, at.x, at.z, 0), ok = hasAll(s, cost);
      act = isKnown(s, def) ? `<div class="says"><button class="pill mendway${ok ? '' : ' dim'}" data-ctx="raiseold" data-to="${sp ?? ''}" aria-disabled="${!ok}"><span class="what"><img alt="" src="${thumbnail('building', c.up, sp)}">${esc(c.act)}</span><span class="reqs">${this.costChips(cost, true)}</span></button></div>` : '';
    }
    return `<div class="ctx ember${act ? '' : ' told'}"><div class="ctx-body"><div class="ctx-t">${esc(c.name)}</div><p class="ctx-say">${esc(c.line)}</p>${act}</div></div>`;
  }
  // The table by Ember’s cabin (systems/supper.js), a step at a time.
  supperCard(step) {
    const c = supperCard(this.game, step), go = c.do ? `<div class="ctx-actions"><button class="pill go" data-ctx="supper" data-to="${c.do[0]}">${esc(c.do[1])}</button></div>` : '';
    if (c.by) return `<div class="ctx person"><div class="ctx-ico"><img alt="" src="${portraitOf(lookOfPerson(c.by))}"></div><div class="ctx-body"><div class="ctx-t">${esc(whoIs(c.by).name)}</div><p class="ctx-say">“${esc(c.line)}”</p>${go}</div></div>`;
    return `<div class="ctx ember${go ? '' : ' told'}"><div class="ctx-body"><div class="ctx-t">${esc(c.name)}</div><p class="ctx-say">${esc(c.line)}</p>${go}</div></div>`;
  }
  horseCard(def, { told = null } = {}) {
    if (told) return this.emberCard({ told });
    const woods = legWoods(this.game.state);
    return `<div class="ctx ember"><div class="ctx-body"><div class="ctx-t">${esc(def.name)}</div><p class="ctx-say">${esc(HORSE.ask)} ${esc(woods.length ? HORSE.which : HORSE.none)}</p>${woods.length ? `<div class="says woods" role="group" aria-label="${esc(HORSE.which)}">${woods.map((sp) => `<button class="pill" data-ctx="leg" data-to="${sp}"><i style="background:${SPECIES_BY_ID[sp].wood}"></i>${esc(SPECIES_BY_ID[sp].short)}</button>`).join('')}</div>` : ''}</div></div>`;
  }
  // While the goal is something else, what the cabin needs is one tap away and is
  // not asked for: one thing to do at a time.
  emberCard({ told = null, ways = false } = {}) {
    if (told) return `<div class="ctx ember told"><div class="ctx-body"><div class="ctx-t">${esc(told.title)}</div><p class="ctx-say">${esc(told.told)}</p></div></div>`;
    const s = this.game.state, m = nextMend(s), whole = !!s.mend?.hearth, q = placeText(s, 'old_cabin');
    const goal = this.app.settings.showGoals ? this.game.aim() : null, folded = m && !ways && goal && !goal.of && (goal.build || goal.ways || !aboutCabin(goal.id));
    const line = m ? m.ask : waitsForDark(s) ? DARK : whole ? HOME : q.desc;
    const way = (w, i) => { const ok = hasAll(s, w.cost); return `<button class="pill mendway${ok ? '' : ' dim'}" data-ctx="mend" data-to="${i}" aria-disabled="${!ok}"><span>${esc(w.say)}</span><span class="reqs">${this.costChips(w.cost, true)}</span></button>`; };
    return `<div class="ctx ember"><div class="ctx-body"><div class="ctx-t">${esc(q.name)}</div><p class="ctx-say">${esc(line)}</p>${folded ? `<div class="ctx-actions"><button class="pill" data-ctx="mendways">See ${esc(m.id)} options</button></div>` : m ? `<div class="says" role="group" aria-label="What do you do?">${m.ways.map(way).join('')}</div>` : ''}${(!m && mayNotch(s)) || (whole && bedtime(s)) ? `<div class="ctx-actions">${!m && mayNotch(s) ? `<button class="pill" data-ctx="notch">${NOTCH.say}</button>` : ''}${whole && bedtime(s) ? '<button class="pill go" data-ctx="sleep">Sleep</button>' : ''}</div>` : ''}</div></div>`;
  }
  // The family legend (data/legend.js): what you know so far, and where to look next.
  legend() {
    const s = this.game.state, known = partsKnown(s), next = LEGEND.find((c) => s.legend[c.id] === undefined);
    if (!known.length) return '';
    const part = (c) => `<details class="tale"${c === known.at(-1) && known.length < LEGEND.length || c.id === 'you' ? ' open' : ''}><summary>${esc(c.title)}</summary>${this.telling(c)}</details>`;
    return `<div class="section-t">The legend of Ember Stillwood</div>${known.map(part).join('')}${next ? `<p class="jnote"><b>Next:</b> ${esc(next.hint ?? '')}</p>` : ''}`;
  }
  telling(c) {
    const s = this.game.state;
    if (c.letter) return `<div class="letter">${c.letter(s.forester, s).map((l) => `<p>${esc(l)}</p>`).join('')}<p class="sign">— ${esc(LETTER_END)}</p></div>`;
    return `<p class="q">They say: ${esc(c.tale)}</p><p>${esc(legendTruth(s, c))}</p>${s.heard.filter((k) => VERSIONS[k].of === c.id).map((k) => `<p><b>${esc(PATRONS[k].name)}:</b> “${esc(VERSIONS[k].line)}”</p>`).join('')}`;
  }
  // A letter comes by itself: at the very start, and at the very end.
  showLetter(c, done) {
    const el = h(`<div class="modal"><div class="modal-card post" role="dialog" aria-modal="true" aria-label="${esc(c.title)}">${this.telling(c)}<button class="btn-primary">${c.id === 'letter' ? 'Into the forest' : 'Put it in the journal'}</button></div></div>`);
    const shut = () => { el.remove(); done?.(); };
    el.addEventListener('click', (e) => { if (e.target.closest('button')) { this.app.audio?.ui(); shut(); } });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    this.root.appendChild(el); el.querySelector('button').focus({ preventScroll: true });
  }
  // For testers: the whole text, to read and then share (systems/diary.js).
  renderWent() {
    const { meter, sharp } = this.app, r = meter.of(Object.keys(meter.kinds).filter((w) => meter.of(w)).sort((a, b) => meter.kinds[b].n - meter.kinds[a].n)[0]);
    const text = summary(this.game, { version: VERSION, speed: r ? `${r.fps} pictures a second, ${r.low} at the slowest${sharp.scale < 1 ? `, sharpness ${Math.round(sharp.scale * 100)} %` : ''}` : '', errors: errorLog().reduce((n, e) => n + (e.n || 1), 0) }) + [...this.app.notes.lines(), '', ...ASKS.map((q) => `${q}\n`)].map((l) => `\n${l}`).join('');
    return { title: 'How it went', tabs: [], html: `<div class="menu-list"><p class="jnote">This is all of it. There are no names in it, and nothing is sent until you do it yourself. If you like, answer the questions at the end in your own words.</p>
      <textarea class="save-box went" aria-label="How it went">${esc(text)}</textarea><button class="btn-primary" data-a="wentshare">${canShare() ? 'Share' : 'Copy'}</button><button class="btn-quiet" data-a="open" data-id="menu">Back</button></div>` };
  }
  mayDance(obj) { const f = this.game.folk; return obj.v?.state === 'dance' && f.party === 'on' && !f.joined; }
  // Who would like to live here (data/settlers.js).
  renderLetters() {
    const s = this.game.state, f = s.folk, here = folkHere(s), left = ROOM - here.length;
    const card = (id) => `<div class="letter-card"><img alt="" src="${portraitOf(lookOfPerson(id))}"><div><b>${esc(PATRONS[id].name)}</b><span class="lr">${esc(PATRONS[id].role)}</span></div>
      <p class="q">“${esc(SETTLERS[id].letter)}”</p><p>${esc(SETTLERS[id].becomes)}</p><p class="lw">${esc(SETTLERS[id].asks)}</p>
      ${f.next === id ? `<div class="lbtns"><button class="btn-quiet" data-a="uninvite">Think again</button><button class="btn-primary" data-a="findplace" data-id="${id}">Find a place for the house</button></div>` : `<button class="btn-primary" data-a="invite" data-id="${id}">Ask ${esc(PATRONS[id].name.replace('Old ', ''))} to come</button>`}</div>`;
    const list = f.next ? [f.next] : f.offer;
    const word = ['no', 'one', 'two', 'three'][left];
    return { title: 'Letters', tabs: [], html: list.length ? `<p class="jnote">${f.next ? 'They come as soon as the house stands. You can change your mind until then.' : `There is room for ${word} ${here.length ? 'more ' : ''}to live here for good. ${left > 1 ? 'You choose one now; the others will ask again.' : 'This is the last house. The others will go on visiting, as they always have.'} There is no hurry.`}</p>${list.map(card).join('')}`
      : `<p class="jnote">No letters just now.</p>` };
  }
  // What the note on your door says while you are gone (data/note.js).
  doorNote() {
    const s = this.game.state; if (this.game.guest || !mayWrite(s)) return ''; const on = s.folk.note;
    return `<div class="section-t">A note on your door</div><p class="jnote">${on ? 'It hangs there. If you are gone for a few hours, somebody will have done something about it.' : 'What shall it say while you are gone? Somebody will read it.'}</p><div class="says" role="group" aria-label="What does the note say?">${NOTES.map((n) => `<button class="pill" data-a="note" data-id="${n.id}" aria-pressed="${on === n.id}">${esc(n.say)}</button>`).join('')}</div>`;
  }
  renderMenu() {
    const s = this.game.state;
    return { title: 'Menu', tabs: [], html: `<div class="menu-list"><p class="jnote">${esc(s.forestName)} is saved as you go. You can leave at any time.</p>
      <button class="btn-primary" data-a="keepon">Keep playing</button><button class="btn-quiet" data-a="totitle">Main menu</button>${this.doorNote()}<button class="btn-quiet" data-a="worlds">Your worlds</button><button class="btn-quiet" data-a="open" data-id="settings">Settings</button>${this.tools.photo ? '' : '<button class="btn-quiet" data-a="photo">Take a picture</button>'}<button class="btn-quiet" data-a="howitwent">How it went</button>
      <p class="jnote">For the maker of the game: how long you have played and how far you have come. You see all of it before you send it.</p></div>` };
  }
  // What they say about you (data/tales.js), next to what really happened.
  tales() {
    const s = this.game.state, list = Object.entries(s.folk.tales ?? {}).sort((a, b) => b[1].day - a[1].day); if (!list.length) return '';
    return `<details class="book"${list.length > 3 ? '' : ' open'}><summary>What they say about you · ${list.length} ${list.length === 1 ? 'tale' : 'tales'}</summary>${list.map(([id, r]) => `<div class="jentry"><div><p class="q">${esc(TALE_BY_ID[id].title)}${r.said.length < 3 ? ' · still going round' : ''}</p><p>${esc(truthOf(id, r))}</p>${r.said.map((_, k) => `<p><i>${esc(PATRONS[r.by[k]].name.replace('Old ', ''))}: “${esc(telling(id, r, k))}”</i></p>`).join('')}</div></div>`).join('')}</details>`;
  }
  // The same view, then and now (core/views.js): drag across it.
  thenAndNow() {
    const list = this.app.views?.of(this.game.state) ?? []; if (list.length < 2) return '';
    const now = list[0], then = list.find((v) => v.id === this.then && v !== now) ?? list.at(-1), at = this.wipe ?? 50;
    return `<div class="section-t">The same view</div><div class="wipe" style="--at:${at}%"><img alt="${esc(`The valley in ${viewName(now)}`)}" src="${now.src}"><img class="before" alt="${esc(`The valley in ${viewName(then)}`)}" src="${then.src}"><i></i><input type="range" min="0" max="100" value="${at}" data-wipe aria-label="Between then and now"><span>${esc(viewName(then))}</span><span>${esc(viewName(now))}</span></div>
      ${list.length > 2 ? `<div class="chips-row wipes" role="group" aria-label="Compare with">${list.slice(1).reverse().map((v) => `<button class="pill" data-a="then" data-id="${v.id}" aria-pressed="${v === then}">${esc(viewName(v))}</button>`).join('')}</div>` : ''}`;
  }
  // Stories from the valley (data/arcs.js), as far as they have come.
  // Who has come to the brook (data/gathers.js): those you have met, and not a word about others.
  byTheBrook() { const list = metAll(this.game.state); return list.length ? `<div class="section-t">By the brook</div>${list.map((q) => `<div class="jentry"><div><h4>${esc(q.name)}</h4><p>${esc(q.line)}</p></div></div>`).join('')}` : ''; }
  // What has come up out of the spring (data/downstream.js).
  downstream() {
    const list = lettersSoFar(this.game.state); if (!list.length) return '';
    return `<details class="book"><summary>On the sails · ${list.length} ${list.length === 1 ? 'letter' : 'letters'}</summary>${list.map((l) => `<div class="jentry"><div><p class="q">“${esc(l.text)}”</p>${l.told ? `<p>${esc(l.told)}</p>` : ''}</div></div>`).join('')}</details>`;
  }
  stories() {
    const s = this.game.state, list = Object.entries(s.folk.arcs ?? {}).filter(([, r]) => r.said.length).sort((a, b) => b[1].day - a[1].day); if (!list.length) return '';
    return `<details class="book"${list.length > 2 ? '' : ' open'}><summary>Stories from the valley · ${list.length}</summary>${list.map(([id, r]) => `<div class="jentry"><div><p class="q">${esc(ARC_BY_ID[id].title)}${r.said.length < 4 ? ' · to be continued' : ''}</p>${r.said.map((i, k) => `<p><i>${esc(PATRONS[r.who[ARC_BY_ID[id].turn?.[k] ?? 0]].name.replace('Old ', ''))}: “${esc(part(id, r, k))}”</i></p>${k < 3 ? `<p>You said: ${esc(ARC_BY_ID[id].ways[k][i].say.replaceAll('{b}', PATRONS[r.who[1]].name.replace('Old ', '')))}.</p>` : ''}`).join('')}</div></div>`).join('')}</details>`;
  }
  // The notebook of whoever lived here before, in the right order.
  notebook() {
    const s = this.game.state, n = pagesFound(s);
    if (!n) return '';
    const page = (p) => `<div class="jentry"><div><p class="q">${p.when}</p><p><i>${esc(p.text)}</i></p></div></div>`;
    return `<details class="book"${n > 3 ? '' : ' open'}><summary>${s.legend.axe === undefined ? 'Somebody’s' : 'Ember’s'} notebook</summary>${wholeNotebook(s) ? page(LAST_PAGE) : ''}${PAGES.filter((p) => s.poi[p.poi]).map(page).join('')}${n < PAGES.length ? '<p class="jnote">The other pages are out there, at places worth stopping at.</p>' : `<p class="jnote">The pages are signed with an E. There is a drawing of a bench on the back: see Build › Garden.</p>`}</details>`;
  }
  // What the forester has met in the water, and the letters that came with it.
  waterPages() {
    const s = this.game.state, f = s.fishing ?? { kinds: {}, letters: 0 };
    if (!s.known.fishing_rod && !f.n) return '';
    return `<div class="section-t">In the water</div>${pencil(clueFor(s, 'fish'))}<div class="jgrid">${FISH.filter((q) => f.kinds[q.id]).map((q) => `<div class="jcard"><div class="thumb low"><img alt="" loading="lazy" src="${thumbnail('fish', q.id)}"></div><h5>${esc(q.name)}</h5><small>${esc(q.desc)} <i>Longest ${f.kinds[q.id][1]} cm.</i></small></div>`).join('')}</div>`
      + (f.letters ? `<div class="section-t">Letters from the water</div>${LETTERS.slice(0, f.letters).map((t) => `<div class="jentry"><div><p><i>“${esc(t)}”</i> ${LETTER_FROM}</p></div></div>`).join('')}` : '');
  }
  sailButtons() { return otherPlaces(this.game.state).map((p) => `<button class="pill go" data-ctx="sail" data-to="${p.id}" aria-label="Sail to ${esc(p.name)}">${p.id === 'vale' ? 'Sail home' : otherPlaces(this.game.state).filter((q) => q.landing).length > 1 || this.game.state.place !== 'vale' ? esc(p.name.replace('The ', '')) : 'Set sail'}</button>`).join(''); }
  updateContext() {
    if (!this.ctx || this.ctx.dataset.kind !== 'tree') return;
    const tree = this.ctxObj;
    // Somebody else may have felled it meanwhile: then there is nothing left to say, or to press.
    if (this.game.treeAt(tree.x, tree.z) !== tree || !!tree.stump !== this.wasStump) { this.app.select(null); return; }
    const bar = this.ctx.querySelector('.ctx-bar i');
    const chop = this.game.chop.get(tree.id);
    if (bar && chop) bar.style.width = `${Math.min(100, chop.dmg / this.app.treeHp(tree) * 100)}%`;
    else if (!bar && chop && !this.ctx.querySelector('[data-ctx=leave]')) this.showContext('tree', tree);
  }
  // How far a worn place has come, in words.
  // Asking somebody over who stands before you, unless it is evening already and they are here for it.
  canAsk({ patron, v }) { const s = this.game.state; return !this.game.guest && !v?.evening && mayAsk(s, patron) && !s.asked.includes(patron) && s.asked.length < ASK_MAX; }
  askRow(id) {
    const s = this.game.state, on = s.asked.includes(id), name = esc(PATRONS[id].name.split(' ')[0]);
    if (!mayAsk(s, id) || this.game.guest) return '';
    const seat = this.game.visitors.chairs().length || this.game.visitors.fires().length || (s.place ?? 'vale') !== 'vale';
    return `${on ? `<p class="q">“${esc(YES[id])}”</p><p>${seat ? `${name} comes the next evening you are at home.` : `${name} will come once there is somewhere to sit: a campfire, or a chair at a table.`}</p>` : ''}
      ${on || s.asked.length < ASK_MAX ? `<div class="row-btns"><button class="pill${on ? '' : ' go'}" data-a="askover" data-id="${id}" aria-label="${on ? `Another time, ${name}` : `Ask ${name} over for an evening`}">${on ? 'Another time' : 'Ask over'}</button></div>` : ''}`;
  }
  siteLine(c) {
    if (c.done) return SITE_BY_ID[c.id].healed;
    const t = siteStatus(this.game, c);
    if (!t.trees) return `Bare ground. ${t.needTrees} trees of at least ${t.needKinds} kinds would bring it back.`;
    const kinds = t.kinds >= t.needKinds ? `${t.kinds} kinds` : `${t.kinds} of ${t.needKinds} kinds`;
    if (t.trees >= t.needTrees && t.kinds >= t.needKinds) return `${t.trees} trees, ${t.kinds} kinds. Now it only needs time.`;
    return `${t.trees} of ${t.needTrees} trees · ${kinds}`;
  }
  // A finger drawn across the strings sounds each one it passes.
  wireStrings(el, playing) {
    let last = -1;
    const at = (e) => { const r = el.getBoundingClientRect(); return e.clientY < r.top - 30 || e.clientY > r.bottom + 30 ? -1 : Math.max(0, Math.min(STRINGS.length - 1, Math.floor((e.clientX - r.left) / r.width * STRINGS.length))); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); last = at(e); playing.pluck(last); try { el.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    el.addEventListener('pointermove', (e) => {
      if (last < 0 || !(e.buttons || e.pointerType === 'touch')) return;
      const i = at(e); if (i < 0) return;
      while (last !== i) { last += Math.sign(i - last); playing.pluck(last); }
    });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { last = -1; });
    // The keyboard, and screen readers, press a button without a pointer.
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-string]'); if (b && e.detail === 0) playing.pluck(+b.dataset.string); });
  }
  wireStage(el) {
    let on = false; const app = this.app, stop = () => { on = false; if (app.puppets) app.puppets.held = false; };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); on = true; app.stageTouch(el, e, true); try { el.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    el.addEventListener('pointermove', (e) => { if (on) app.stageTouch(el, e); }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, stop); el.addEventListener('keydown', (e) => app.stageKey(e));
  }
  // The second line of a scene, in place, so that the finger keeps its hold.
  stageLine(l) { const p = this.ctx?.querySelector('.stageline'); if (!p) return; p.textContent = l.scene.b; const b = this.ctx.querySelector('[data-do=next]'); if (b) b.disabled = false; const h = this.ctx.querySelector('.stagehint'); if (h) h.hidden = true; }
  wirePot(el) {
    let on = false; const app = this.app, stop = () => { on = false; if (app.pot) app.pot.ladle = null; };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); on = true; app.potTouch(el, e, true); try { el.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    el.addEventListener('pointermove', (e) => { if (on) app.potTouch(el, e, false); }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, stop);
    el.addEventListener('keydown', (e) => { if (/^Arrow| /.test(e.key) && app.pot) { e.preventDefault(); app.stir(e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1.5 : 1.5); } });
  }
  wireLathe(el) {
    if (this.app.lathe) this.app.lathe.shown = false; if (!el) return; let on = false; const l = this.app.lathe, stop = () => { on = false; l.tool = null; };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); on = true; this.app.latheTouch(el, e); try { el.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    el.addEventListener('pointermove', (e) => { if (on) this.app.latheTouch(el, e); }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, stop);
    el.addEventListener('keydown', (e) => this.app.latheKey(e));
  }
  stringRings(i) {
    const b = this.ctx?.querySelector(`[data-string="${i}"]`); if (!b) return;
    b.classList.remove('rings'); void b.offsetWidth; b.classList.add('rings');
  }
  // Whatever you go on with takes the place of the card about something new.
  hideContext() { this.finds?.close(); this.ctx?.remove(); this.ctx = null; this.ctxObj = null; this.app.stepBack?.(); }

  // ---------- Mode bar (placement / planting)
  showModebar(html, onClick) {
    const held = this.modebar?.contains(document.activeElement) ? document.activeElement.dataset.m : null;
    this.hideModebar(); this.finds.close();
    this.modebar = h(`<div class="modebar">${html}</div>`);
    this.modebar.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { this.app.audio.ui(); onClick(b.dataset.m, b); } });
    this.root.appendChild(this.modebar);
    if (held) this.modebar.querySelector(`[data-m="${CSS.escape(held)}"]`)?.focus({ preventScroll: true });
    const words = [...this.modebar.querySelectorAll('.modebar-t, .modebar-h')].map((e) => e.textContent).join('. ');
    if (words !== this.modeWords) { this.modeWords = words; this.say(words); }
    this.dock.classList.add('hidden'); this.goal.classList.add('hidden');
  }
  hideModebar() { this.modebar?.remove(); this.modebar = null; this.dock.classList.remove('hidden'); this.refreshGoal(); }

  // ---------- Panels
  // Gentle first-steps highlights (see systems/guide.js).
  applyHint(hint) {
    this.hint = hint;
    for (const b of this.dock.querySelectorAll('[data-panel]')) b.classList.toggle('hint', hint?.dock === b.dataset.panel);
    if (!this.panel || !this.layer) return;
    const want = hint?.plan ? `[data-a=house][data-id="${hint.plan}"]` : hint?.card ? `[data-a=place][data-id="${hint.card}"]` : hint?.recipe ? `[data-a=craft][data-id="${hint.recipe}"]` : hint?.seed ? `[data-a=plant][data-id="${hint.seed}"]` : null;
    const cur = this.layer.querySelector('.hint');
    // On another tab? Then that tab is what to press.
    const tab = hint?.plan ? 'plans' : hint?.recipe ? RECIPE_BY_ID[hint.recipe].station : hint?.card ? BUILDING_BY_ID[hint.card].category : null;
    const el = want ? this.layer.querySelector(want)?.closest('.bcard,.recipe,.slot') ?? (tab && this.layer.querySelector(`.tab[data-tab="${tab}"]:not(.on)`)) : null;
    if (cur !== el) { cur?.classList.remove('hint'); el?.classList.add('hint'); }
    if (el && this.hintScrolled !== el.dataset.tab && this.hintScrolled !== true) this.bringHint(el);
  }
  // What is marked is seen as the panel opens, and again on another tab; after
  // that the panel stays where one has put it. At once, and not on the way
  // there: a panel that is drawn again in the middle of it would stop half way.
  bringHint(el) {
    const tab = el.dataset.tab, box = el.closest(tab ? '.tabs' : '.sheet-b'); if (!box?.clientHeight) return; const v = box.getBoundingClientRect(), r = el.getBoundingClientRect(); this.hintScrolled = tab ?? true;
    if (tab) { if (r.left < v.left + 16 || r.right > v.right - 16) box.scrollLeft += r.left - v.left - 40; return; }
    // Taller than the panel: the end of it, where its button is.
    const b = el.querySelector('[data-a=place], [data-a=craft], [data-a=house], [data-a=plant]')?.getBoundingClientRect() ?? r, tall = r.height > v.height, gap = tall ? 10 : Math.min(10, (v.height - r.height) / 2);
    if (tall) { if (b.bottom > v.bottom - gap || b.top < v.top + gap) box.scrollTop += b.bottom - v.bottom + gap; }
    else if (r.bottom > v.bottom - gap) box.scrollTop += r.bottom - v.bottom + gap; else if (r.top < v.top + gap) box.scrollTop -= v.top + gap - r.top;
  }

  toggle(name) { if (this.panel === name) this.close(); else this.open(name); }
  open(name, about = null) { this.aboutBuilding = name === 'build' ? about : null; if (name === 'trade') { this.lettersRead = true; this.refreshDock(); } this.finds.close(); this.harvest.end();
    if (this.game.guest !== (name === 'greet') && !(this.game.guest && name === 'near')) return;
    this.close(true);
    this.opener = document.activeElement;
    this.panel = name; this.speedText = null;
    // Open on the tab the guide is pointing into, with what it points at marked and in view.
    this.hintScrolled = !!about; this.goal.classList.remove('open');
    const lead = this.app.settings.showGoals && !this.game.guest ? guideFor(this.game, { panel: name, ask: this.app.asked }) : null, toHere = this.hint?.dock === name;
    if (lead) this.hint = lead;
    if (toHere && lead) {
      if (name === 'craft' && lead.recipe) this.tab.craft = RECIPE_BY_ID[lead.recipe].station;
      if (name === 'build' && lead.card) this.tab.build = BUILDING_BY_ID[lead.card].category;
      if (lead.plan) this.tab.build = 'plans';
    }
    if (name === 'journal') this.markJournal(false);
    this.dock.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.panel === name));
    this.scrim = h(`<div class="scrim"></div>`);
    this.scrim.addEventListener('click', () => this.close());
    this.sheet = h(`<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheet-h"><h2 id="sheet-title" tabindex="-1"></h2><button class="icon-btn" data-close aria-label="Close">${glyph('close', 18)}</button></div><div class="tabs" role="tablist"></div><div class="sheet-b"></div></section>`);
    this.sheet.querySelector('[data-close]').addEventListener('click', () => { this.app.audio.ui(); this.close(); });
    this.sheet.addEventListener('click', (e) => this.onSheetClick(e));
    this.sheet.addEventListener('input', (e) => this.onSheetInput(e));
    this.sheet.addEventListener('toggle', (e) => { if (e.target.matches?.('.more') && e.target.isConnected) this.moreCraft = e.target.open; }, true); // stays as you left it when the panel is drawn again
    this.layer.append(this.scrim, this.sheet); this.root.classList.add('paneled');
    this.root.querySelector('.banner')?.classList.add('out');
    this.hideContext();
    this.rerender();
    this.sheet.querySelector('h2').focus({ preventScroll: true });
  }
  close(silent) {
    if (!this.panel) return;
    const inside = this.sheet?.contains(document.activeElement);
    this.scrim?.remove(); this.sheet?.remove(); this.panel = null; this.root.classList.remove('paneled');
    if (inside && this.opener?.isConnected) this.opener.focus({ preventScroll: true });
    this.dock.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
    if (!silent) this.app.onPanelClosed?.();
  }
  rerender() {
    if (!this.panel) return;
    const body = this.sheet.querySelector('.sheet-b');
    if (document.activeElement?.classList.contains('out-box') && body.contains(document.activeElement) && this.panel === 'settings') return; // somebody is copying by hand
    const scroll = body.scrollTop;
    const fn = { bag: this.renderBag, craft: this.renderCraft, build: this.renderBuild, plant: this.renderPlant, journal: this.renderJournal, settings: this.renderSettings, menu: this.renderMenu, went: this.renderWent, board: this.renderBoard, letters: this.renderLetters, near: this.renderNear, greet: this.renderGreet, trade: renderTrade }[this.panel];
    const { title, tabs, html } = fn.call(this);
    this.sheet.querySelector('h2').textContent = title;
    const tabEl = this.sheet.querySelector('.tabs');
    tabEl.innerHTML = (tabs || []).map((t) => `<button class="tab${t.on ? ' on' : ''}" role="tab" aria-selected="${!!t.on}" data-tab="${t.id}">${esc(t.name)}${t.n !== undefined ? `<span class="n">${t.n}</span>` : ''}</button>`).join('');
    tabEl.classList.toggle('hidden', !tabs?.length);
    // The chosen tab may be further along the row than fits.
    const on = tabEl.querySelector('.on');
    if (on && (on.offsetLeft < tabEl.scrollLeft || on.offsetLeft + on.offsetWidth > tabEl.scrollLeft + tabEl.clientWidth)) tabEl.scrollLeft = on.offsetLeft - 16;
    const active = document.activeElement;
    // Rebuilding the panel must not throw the reader back to the top: find the
    // same button again afterwards.
    const d = active && body.contains(active) ? active.dataset : null;
    const keepSearch = active?.classList?.contains('search');
    const pasted = body.dataset.for === title && this.sheet.querySelector('.save-box:not(.out-box)')?.value; // half-written codes stay
    body.innerHTML = html; body.dataset.for = title;
    if (pasted) { const box = body.querySelector('.save-box:not(.out-box)'); if (box) box.value = pasted; }
    body.scrollTop = scroll;
    for (const el of body.querySelectorAll('.scrollrow .on')) if (el.offsetLeft + el.offsetWidth > el.parentElement.clientWidth) el.parentElement.scrollLeft = el.offsetLeft - 12;
    if (keepSearch) { const s = body.querySelector('.search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }
    else if (d?.a) [...body.querySelectorAll(`[data-a="${d.a}"]`)].find((b) => b.dataset.id === d.id && b.dataset.mat === d.mat && b.dataset.n === d.n && b.dataset.c === d.c)?.focus({ preventScroll: true });
    if (this.hint) this.applyHint(this.hint);
  }
  tick() {
    // Live progress for crafting jobs without rebuilding the whole panel.
    if (this.panel === 'craft') {
      for (const job of this.game.state.jobs) {
        const bar = this.sheet.querySelector(`[data-job="${job.id}"] .job-bar i`);
        if (bar) bar.style.width = `${(1 - job.left / job.total) * 100}%`;
      }
    }
    this.updateContext();
  }

  onSheetInput(e) {
    if (e.target.classList.contains('search')) { this.search = e.target.value; this.rerender(); }
    if ('wipe' in e.target.dataset) { this.wipe = +e.target.value; e.target.parentNode.style.setProperty('--at', `${this.wipe}%`); return; }
    if (e.target.dataset.vol) { this.app.settings[e.target.dataset.vol] = +e.target.value; this.app.applySettings(); }
    if (e.target.dataset.set === 'dayLength') { this.app.settings.dayLength = +e.target.value; this.app.applySettings(); this.rerender(); }
  }
  // Hand a text over: the phone's own list of ways to share, or a copy.
  handOver(text, copied, failed = 'This browser would not copy it. Please try again', box = null) {
    const copy = () => copyText(text, box).then((ok) => this.toastNote(ok ? copied : failed));
    if (canShare()) navigator.share({ text }).catch((e) => { if (e.name !== 'AbortError') copy(); }); else copy();
  }
  // The text is in a box one can see: copied, or selected and ready to be.
  copyBox(box, copied) { copyText(box.value, box).then((ok) => { if (!ok && box.isConnected) { box.scrollIntoView({ block: 'nearest' }); selectAll(box); } this.toastNote(ok ? copied : BY_HAND); }); }
  onSheetClick(e) {
    if (e.target.closest('button') && document.activeElement?.classList.contains('out-box')) document.activeElement.blur(); // Safari leaves it there
    const t = e.target.closest('[data-tab]');
    if (t) { this.aboutBuilding = null; this.app.audio.ui(); this.tab[this.panel] = t.dataset.tab; this.selItem = null; this.hintScrolled = false; this.sheet.querySelector('.sheet-b').scrollTop = 0; this.rerender(); this.sheet.querySelector('.tab.on')?.focus({ preventScroll: true }); return; }
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a, id = b.dataset.id;
    this.app.audio.ui();
    const g = this.game;
    if (a === 'photo') { this.close(); this.app.enterPhoto(); return; }
    if (a === 'item') { this.selItem = this.selItem === id ? null : id; this.rerender(); }
    if (a === 'craft') {
      const r = enqueue(g, id, +b.dataset.n || 1);
      if (r.ok) { this.fresh.delete(id); this.app.audio.chop(4, 'stone'); this.app.save(); }
      this.rerender();
    }
    if (a === 'cancel') { cancelJob(g, +id); this.rerender(); }
    if (tradeClick(this, a, id, b)) return;
    if (a === 'about') { const from = this.aboutBuilding; this.aboutBuilding = id || null; this.rerender(); this.sheet.querySelector('.sheet-b').scrollTop = id ? 0 : this.wasAt ?? 0; (id ? this.sheet.querySelector('.b-back') : this.sheet.querySelector(`[data-a=about][data-id="${from}"]`))?.focus({ preventScroll: true }); return; }
    if (a === 'track') { const on = g.state.track?.id !== id; track(g, on ? id : null, b.dataset.mat || null); this.app.asked = null; this.app.save(); this.refreshGoal(); this.toastNote(on ? `${BUILDING_BY_ID[id].name}: kept in sight at the top` : 'No longer tracked'); this.rerender(); return; }
    if (a === 'makeit') { const r = enqueue(g, id, Math.min(+b.dataset.n, maxCraftable(g.state, RECIPE_BY_ID[id]))); if (r.ok) { this.app.audio.chop(4, 'stone'); this.app.save(); } this.toastNote(r.ok ? 'At work on it' : 'Not enough for that yet'); this.rerender(); return; }
    if (a === 'place') { this.fresh.delete(id); this.close(true); this.app.startPlacement(id, b.dataset.mat); }
    if (a === 'fold') { this.tab[id] = !this.tab[id]; this.rerender(); }
    if (a === 'mat') { if (g.state.track?.id === id) g.state.track.mat = b.dataset.mat; this.tab.mat = { ...(this.tab.mat || {}), [id]: b.dataset.mat }; this.rerender(); }
    if (a === 'play') { this.close(true); this.app.goPlay(); return; }
    if (a === 'invite') { invite(g, id); this.app.audio.success(); this.app.save(); this.rerender(); this.sheet.querySelector('.sheet-b').scrollTop = 0; return; }
    if (a === 'uninvite') { invite(g, null); this.app.audio.ui(); this.app.save(); this.rerender(); return; }
    if (a === 'findplace') { this.close(); this.app.startPlacement(`home_${id}`, this.woodFor(BUILDING_BY_ID[`home_${id}`]).mat); return; }
    if (a === 'eat') { const line = eat(this.game, id); if (line) { this.toastNote(line); this.say(line); this.app.haptic('light'); this.app.save(); this.rerender(); } return; }
    if (a === 'plant') { this.close(true); this.app.startPlanting(id); }
    if (a === 'toggle') { this.app.settings[id] = !this.app.settings[id]; this.app.applySettings(); this.rerender(); }
    if (a === 'quality') { this.app.settings.quality = id; this.app.applySettings(); this.rerender(); }
    if (a === 'textsize') { this.app.settings.textSize = Number(id); this.app.applySettings(); this.rerender(); }
    if (a === 'look') { this.app.settings[id] = b.dataset.c; this.app.applySettings(); this.rerender(); }
    if (a === 'rename') { const v = prompt('Name your forest', g.state.forestName); if (v && v.trim()) { g.state.forestName = v.trim().slice(0, 40); this.refreshHud(); this.app.save(); this.rerender(); } }
    if (a === 'storycopy') { copyText(asText(g.state)).then((ok) => this.toastNote(ok ? 'The story is copied' : 'This browser would not copy it. Please try again')); return; }
    if (a === 'export') { const box = this.sheet.querySelector('.save-box:not(.out-box)'); box.value = exportSave(g.state); this.copyBox(box, 'Save copied · keep it somewhere safe'); }
    if (a === 'voice') { this.app.audio.chop(FOLEY[id], 'steel', true); this.toastNote(FOLEY[id].note); }
    if (a === 'speed') {
      const r = this.app.world.renderer, size = r.domElement;
      this.speedText = this.app.meter.report({ version: VERSION, graphics: `${this.app.settings.quality}${this.app.settings.saver ? ', easy on the battery' : ''}`, picture: `${size.width} × ${size.height}, sharpness ${this.app.sharp.scale}`, built: `${g.state.buildings.length} buildings, ${g.state.modules.length} pieces`, device: navigator.userAgent }, this.app.began.lines());
      document.activeElement?.blur?.(); this.rerender(); this.copyBox(this.sheet.querySelector('.out-box'), 'Report copied');
    }
    if (a === 'errcopy') { const box = this.sheet.querySelector('.save-box:not(.out-box)'); box.value = errorReport({ version: VERSION, seed: g.state.seed, device: navigator.userAgent }); this.copyBox(box, 'Error log copied'); }
    if (a === 'errclear') { clearErrors(); this.rerender(); }
    if (a === 'import') { const box = this.sheet.querySelector('.save-box:not(.out-box)'); this.app.importSave(box.value); }
    if (a === 'note') { write(g, g.state.folk.note === id ? null : id); this.app.audio.ui(); this.app.haptic('light'); this.app.save(); this.rerender(); return; }
    if (a === 'keepon') { this.app.audio.ui(); this.close(); return; }
    if (a === 'open') { this.open(id); return; }
    if (a === 'way') { this.takeWay(id); this.rerender(); return; }
    if (a === 'marks') { this.app.startMarking(); return; }
    if (a === 'felling') { this.app.settings.felling = id; this.app.applySettings(); this.rerender(); return; }
    if (a === 'page') { this.page = this.page === id ? null : id; this.rerender(); return; }
    if (a === 'callme') { const v = prompt('What is your forester called?', g.state.forester); if (v !== null) { this.app.nameForester(v); this.rerender(); } }
    if (a === 'newworld') this.app.newWorld();
    if (a === 'worlds') this.app.toTitle('list');
    if (a === 'totitle') this.app.toTitle();
    if (a === 'savenow') { const ok = this.app.save(); this.app.audio.ui(); this.rerender(); this.toastNote(ok ? 'Saved' : 'It could not be saved'); return; }
    if (a === 'savecopy') { const ok = this.app.copyHere(); this.app.audio.ui(); this.toastNote(ok ? 'A copy is among your worlds' : 'There is no room for another world'); return; }
    if (a === 'restore') { if (b.dataset.sure) this.app.restore(id); else { b.dataset.sure = 1; b.textContent = 'Tap again to restore'; } }
    if (a === 'goto') { this.close(); this.app.bookmarkGo(+id); }
    if (a === 'near') { const e = this.around[+id]; this.close(); if (e) this.app.goNear(e); return; }
    if (a === 'showwish') { this.close(); this.app.askFor(id); this.refreshGoal(); this.goal.classList.add('open'); return; }
    if (a === 'house') { const plan = this.planBy(id); if (plan) { this.close(true); this.app.startHouse(plan, this.tab.wood || null); } }
    if (a === 'invite') {
      const box = this.sheet.querySelector('.save-box:not(.out-box)'), code = this.invitation;
      if (!code) { this.toastNote('One moment, please try again'); return; }
      box.value = code; this.copyBox(box, 'Invitation copied · send it to a friend');
    }
    if (a === 'howitwent') { this.open('went'); return; }
    if (a === 'wentshare') { { const box = this.sheet.querySelector('.went'); this.handOver(box.value, 'Copied · paste it in a message', BY_HAND, box); } return; }
    if (a === 'greet') {
      const code = this.app.leaveGreeting(+id); this.close();
      if (!code) return;
      this.handOver(code, 'Greeting copied · send it to your friend');
      return;
    }
    if (a === 'visit' && isGreeting(this.sheet.querySelector('.save-box:not(.out-box)').value)) {
      const box = this.sheet.querySelector('.save-box:not(.out-box)'), r = layGreeting(g, box.value);
      if (!r.ok) { this.toastNote(r.reason); return; }
      box.value = ''; this.app.save(); this.close(); this.app.goNear({ kind: 'stone', ref: r.stone }); return;
    }
    if (a === 'visit' && isPlay(this.sheet.querySelector('.save-box:not(.out-box)').value)) { const play = openPlay(this.sheet.querySelector('.save-box:not(.out-box)').value); if (!play) { this.toastNote(TOUR.bad); return; } this.close(); showTour(this.app, play, true); return; }
    if (a === 'visit') readInvitation(this.sheet.querySelector('.save-box:not(.out-box)').value).then((r) => { if (r.ok) this.app.visit(r.state); else this.toastNote(r.reason); });
    if (a === 'wood') { this.tab.wood = id; this.rerender(); }
    if (a === 'plancopy') { const box = this.sheet.querySelector('.save-box:not(.out-box)'); box.value = g.state.plans[+id].code; this.copyBox(box, 'Code copied · send it to a friend'); }
    if (a === 'plandrop') { if (b.dataset.sure) { g.state.plans.splice(+id, 1); this.app.save(); this.rerender(); } else { b.dataset.sure = 1; b.textContent = 'Sure?'; } }
    if (a === 'planadd') {
      const box = this.sheet.querySelector('.save-box:not(.out-box)'), r = decodePlan(box.value), kept = r.ok ? keepPlan(g, r.plan) : r;
      if (kept.ok) { this.app.save(); box.value = ''; this.rerender(); }
      this.toastNote(kept.ok ? `${r.plan.name} is among your plans` : kept.reason);
    }
    if (a === 'pic') { this.picture = +id; this.rerender(); this.sheet.querySelector('.sheet-b').scrollTop = 0; }
    if (a === 'picback') { this.picture = null; this.rerender(); }
    if (a === 'then') { this.then = +id; this.rerender(); return; }
    if (a === 'picdrop') { if (b.dataset.sure) { this.app.album.remove(this.picture); this.picture = null; if (!this.app.album.list.length) this.tab.journal = 'goals'; this.rerender(); } else { b.dataset.sure = 1; b.textContent = 'Sure?'; } }
    if (a === 'picsend') { const p = this.app.album.get(this.picture); if (p) this.sendOut(blobOf(p.src), fileName(p)); }
    if (a === 'cardnext') { const l = this.ownPictures(); this.cardPic = l[(l.findIndex((p) => p.id === this.card?.id) + 1) % l.length].id; this.rerender(); }
    if (a === 'cardsend') {
      if (!this.card?.blob || !this.invitation) { this.toastNote('One moment, please try again'); return; }
      this.sendOut(this.card.blob, fileName(this.app.album.get(this.card.id) ?? { name: 'Postcard', day: 1 }), this.invitation);
    }
    if (a === 'alllately') { this.allLately = !this.allLately; this.rerender(); }
    if (a === 'ring') { this.ringAt = +id; this.rerender(); return; }
    if (a === 'lately') { const [panel, tab] = g.state.lately[+id]?.go ?? []; if (['craft', 'build', 'journal', 'trade'].includes(panel)) { this.tab[panel] = tab; this.open(panel, g.state.lately[+id].go[2]); } return; }
    if (a === 'site') { const c = this.game.state.sites[+id]; this.close(); this.app.walkTo(c.x, c.z); }
    if (a === 'askover') { if (askOver(this.game, id)) this.app.audio.success(); else this.app.audio.ui(); this.app.save(); this.rerender(); return; }
    if (a === 'bookmark') { this.app.addBookmark(); this.rerender(); }
    if (a === 'deliver') { const r = fulfil(g, +id); if (r.ok) this.app.save(); this.rerender(); }
    if (a === 'aside') { if (b.dataset.sure) { setAside(g, +id); this.app.save(); this.rerender(); } else { b.dataset.sure = 1; b.textContent = 'Set aside?'; } }
  }

  // --- A guest's greeting
  renderGreet() {
    const html = `<p class="jnote">Leave a painted stone where you are standing. Choose a line for it, and send the greeting back to your friend: when they open it, the stone lies there.${this.app.home?.tune?.length >= LEAST ? ' The tune of your brook goes with it.' : ''}</p>
      <div class="goal-list">${GREETINGS.map((t, i) => `<div class="goal-row"><div style="flex:1">“${esc(t)}”</div><button class="pill" data-a="greet" data-id="${i}" aria-label="${esc(`Leave: ${t}`)}">Leave</button></div>`).join('')}</div>`;
    return { title: 'A greeting', tabs: [], html };
  }

  // --- Around you
  renderNear() {
    const list = this.around = nearby(this.game);
    const html = list.length ? list.map((e, i) => `<div class="jentry near"><div style="flex:1"><h4>${esc(e.name)}</h4><p>${esc([whereIs(e), e.note].filter(Boolean).join(' · '))}</p></div><button class="pill go" data-a="near" data-id="${i}" aria-label="${esc(`${e.verb}: ${e.name}, ${whereIs(e)}`)}">${e.verb}</button></div>`).join('')
      : '<div class="empty">Only grass and quiet here.</div>';
    return { title: 'Around you', tabs: [], html };
  }

  // --- Notice board
  renderBoard() {
    const s = this.game.state, b = boardOf(s);
    const need = (id, n) => needChip(id, count(s, id), n);
    const notes = b.open.map((c) => {
      const p = PATRONS[c.patron];
      const graded = c.graded ? `<span class="req${gradedOk(s, c) ? '' : ' short'}"><span class="mini">${itemIcon(`${c.graded[0]}_log`)}</span>${GRADES[c.graded[1]]} ${esc(SPECIES_BY_ID[c.graded[0]].short.toLowerCase())} or better</span>` : '';
      const gift = Object.entries(c.gift || {}).map(([id, n]) => `${n} × ${esc(ITEM_BY_ID[id].name)}`).join(', ');
      const ok = canFulfil(s, c);
      return `<div class="note"><div class="note-from">${esc(p.name)}, <i>${esc(p.role)}</i></div><p class="note-t">“${esc(c.text)}”</p>
        <div class="reqs">${Object.entries(c.wants).map(([id, n]) => need(id, n)).join('')}${graded}</div>${this.growsNote({ ...c.wants, ...(c.graded && !gradedOk(s, c) ? { [`${c.graded[0]}_log`]: 1 } : {}) })}
        <div class="note-r">Thanks: ${esc(SKILLS.find((k) => k.id === c.skill).name.toLowerCase())} +${c.xp}${gift ? ` · ${gift}` : ''}</div>
        <div class="row-btns"><button class="pill go" data-a="deliver" data-id="${c.id}" ${ok ? '' : 'disabled'}>Deliver</button><button class="pill" data-a="aside" data-id="${c.id}">Set aside</button></div></div>`;
    }).join('');
    const left = 3 - (b.done % 3);
    const html = `<p class="intro">Notes from beyond the vale. Nothing here expires; set aside anything you don’t fancy and another will come along.</p>
      ${notes || '<p class="intro"><i>The board is empty for now. New notes arrive while you work.</i></p>'}
      <p class="intro">${b.done} fulfilled · ${left === 3 && b.done ? 'a rare gift just arrived' : `a gift of rare timber after ${left} more`}</p>`;
    return { title: 'Notice Board', html };
  }

  // --- Bag
  renderBag() {
    const s = this.game.state;
    const tab = this.tab.bag || 'all';
    const owned = ITEMS.filter((it) => count(s, it.id) > 0);
    const tabs = BAG_TABS.map((t) => ({ id: t.id, name: t.name, on: t.id === tab, n: owned.filter((it) => isTimber(it.id) === !!t.home && t.test(it)).length })), now = BAG_TABS.find((t) => t.id === tab), wood = stackLine(s);
    const list = owned.filter((it) => isTimber(it.id) === !!now.home && now.test(it));
    let html = '';
    if (this.selItem && count(s, this.selItem)) {
      const it = ITEM_BY_ID[this.selItem];
      const uses = RECIPES.filter((r) => r.in[it.id] && isKnown(s, r)).map((r) => r.name);
      const bUses = BUILDINGS.filter((b) => isKnown(s, b) && (b.cost[it.id] || (b.slot && it.species && it.tags.includes(b.slot.tag) && b.slot.options.includes(it.species)))).map((b) => b.name);
      html += `<div class="detail"><div class="ico">${itemIcon(it.id)}</div><div><h3>${esc(it.name)} <small style="color:var(--muted);font-family:var(--sans);font-size:calc(13px * var(--ts))">× ${count(s, it.id)}</small></h3><p>${esc(it.desc)}</p>
        ${uses.length || bUses.length ? `<p><b>Used in:</b> ${esc([...uses, ...bUses].slice(0, 6).join(', '))}${uses.length + bUses.length > 6 ? '…' : ''}</p>` : ''}${showTrees(it.id)}
        ${it.tags.includes('seed') ? `<p><button class="pill go" data-a="plant" data-id="${it.species}">Plant</button></p>` : ''}${it.id === 'kantele' && canPlay(this.game) ? '<p><button class="pill go" data-a="play">Sit down and play</button></p>' : ''}${it.tags.includes('food') ? `<p><button class="pill go" data-a="eat" data-id="${it.id}">Have ${it.kind === 'cup' ? 'a cup' : 'some'}</button></p>` : ''}</div></div>`;
    }
    html += list.length ? `<div class="grid">${list.map((it) => `<button class="slot${it.tags.includes('figured') || it.tags.includes('masterwork') ? ' rare' : ''}${this.selItem === it.id ? ' sel' : ''}" data-a="item" data-id="${it.id}"><div class="ico">${itemIcon(it.id)}</div><div class="nm">${esc(it.name)}</div><div class="ct">${count(s, it.id)}</div></button>`).join('')}</div>`
      : `<div class="empty">${now.home ? 'No timber yet.<br>Every tree you fell is stacked up at home.' : 'Nothing here yet.'}</div>`;
    if (tab === 'all' && wood) html = `<button class="pill bag-home" data-tab="timber">At home: ${esc(wood)}</button>${html}`; else if (now.home && wood) html += '<p class="intro bag-says">It is fetched by itself, wherever you build.</p>';
    return { title: 'Bag', tabs, html };
  }

  // --- Craft
  renderCraft() {
    const s = this.game.state;
    const stations = Object.keys(STATIONS);
    const tab = this.tab.craft || (stationCount(s, 'workbench') ? 'workbench' : 'hand');
    const tabs = stations.map((id) => ({ id, name: STATIONS[id].name, on: id === tab, n: s.jobs.filter((j) => RECIPE_BY_ID[j.recipe]?.station === id).length || undefined }));
    let html = '';
    const jobs = s.jobs.filter((j) => RECIPE_BY_ID[j.recipe]?.station === tab);
    if (jobs.length) {
      const slots = stationCount(s, tab);
      html += `<div class="section-t">At work</div><div class="jobs">${jobs.map((j, i) => {
        const r = RECIPE_BY_ID[j.recipe]; const out = Object.keys(r.out)[0];
        return `<div class="job${i >= slots ? ' waiting' : ''}" data-job="${j.id}"><div class="ico">${itemIcon(out)}</div><div><div>${esc(r.name)} <span style="color:var(--muted)">× ${j.times}</span>${i >= slots ? ' · <i>waiting</i>' : ''}</div><div class="job-bar"><i style="width:${(1 - j.left / j.total) * 100}%"></i></div></div><button class="pill" data-a="cancel" data-id="${j.id}" aria-label="Cancel">${glyph('close', 14)}</button></div>`;
      }).join('')}</div>`;
    }
    if (tab !== 'hand' && !stationCount(s, tab)) {
      const def = BUILDINGS.find((b) => b.station === tab);
      html += `<div class="station-missing"><img alt="" src="${thumbnail('building', def.id, 'pine')}" style="width:72px;height:54px;object-fit:contain">${isKnown(s, def) ? `Build a <b>${esc(def.name)}</b> to work here.` : 'You have not discovered how to build this yet.'}</div>`;
    }
    const many = RECIPES.filter((r) => r.station === tab && isKnown(s, r)).length > 6;
    if (many || this.search) html += `<input class="search" placeholder="Search recipes" value="${esc(this.search)}" aria-label="Search recipes">`;
    const q = this.search.trim().toLowerCase();
    const list = RECIPES.filter((r) => r.station === tab && (q ? (r.name + Object.keys(r.out).map(itemName).join(' ')).toLowerCase().includes(q) : true));
    const known = list.filter((r) => isKnown(s, r));
    if (tab === 'furnish') html = `<p class="jnote">Furniture stands on the floors you have laid, on the storey you are on. Plans you share bring it along.</p>` + html;
    const hidden = list.length - known.length;
    known.sort((a, b) => (canCraft(s, b).ok - canCraft(s, a).ok));
    // What you can make now comes first, with whatever is lit. The rest is folded away, unless that is all there is.
    const lit = this.app.hint?.recipe, now = known.filter((r) => canCraft(s, r).ok || r.id === lit || this.fresh.has(r.id)), later = q || !now.length || known.length - now.length < 2 ? [] : known.filter((r) => !now.includes(r));
    const card = (r) => {
      const ok = canCraft(s, r).ok;
      const max = maxCraftable(s, r);
      const out = Object.entries(r.out)[0];
      const sawn = Object.entries(needs(s, r).sawn).map(([id, n]) => `${n} ${itemName(id).toLowerCase()}`).join(', ');
      const reqs = Object.entries(r.in).map(([id, n]) => needChip(id, count(s, id), n)).join('');
      return `<div class="recipe${ok ? '' : ' locked'}"><div class="ico">${itemIcon(out[0])}</div><div><div class="recipe-t">${esc(r.name)} ${out[1] > 1 ? `<span class="x">→ ${out[1]}</span>` : ''}${this.isNew(r.id) ? '<span class="new-tag">NEW</span>' : ''}</div>
        <div class="reqs">${reqs}</div>${sawn ? `<div class="wish-h">Boards sawn from ${esc(sawn)}</div>` : ''}${this.growsNote(r.in)}<div class="recipe-m">${Math.max(1, Math.round(jobSeconds(s, r)))} s</div></div>
        <div class="recipe-a"><button class="pill go" data-a="craft" data-id="${r.id}" data-n="1" ${ok ? '' : 'disabled'}>Make</button>${max >= 3 ? `<button class="pill" data-a="craft" data-id="${r.id}" data-n="${max}">× ${max}</button>` : ''}</div></div>`;
    };
    html += (later.length ? now : known).map(card).join('');
    if (later.length) html += `<details class="more"${this.moreCraft ? ' open' : ''}><summary>${later.length} missing something</summary>${later.map(card).join('')}</details>`;
    if (hidden && !known.length) html += `<div class="empty">More will come to you as you work.</div>`; // not how much: nothing counts what is to come
    if (!known.length && !hidden) html += `<div class="empty">No recipes match.</div>`;
    return { title: 'Craft', tabs, html };
  }

  // --- Build
  // The wood a card shows: the one chosen, else one there is enough of.
  woodFor(b) {
    const s = this.game.state, options = b.slot ? b.slot.options.filter((sp) => s.seen[`${sp}_log`]) : [];
    let mat = this.tab.mat?.[b.id];
    if (b.slot && (!mat || !options.includes(mat))) mat = options.find((sp) => hasAll(s, buildingCost(b, sp))) || options[0] || b.slot.options[0];
    return { options, mat };
  }
  // Pictures for the panels are drawn one at a time while nothing else is
  // going on, so opening Build or the journal for the first time is smooth.
  // Only what a panel would show now: there is no hurry with an animal nobody has
  // met. Returns false when there was nothing left to draw.
  drawAhead() {
    const s = this.game.state, next = (kind, id, mat) => { if (hasThumbnail(kind, id, mat)) return false; readyThumbnail(kind, id, mat); return true; };
    if (drawingThumbnail()) return true;
    for (const b of this.firstBuilds()) if (next('building', b.id, this.woodFor(b).mat)) return true;
    for (const sp of SPECIES) if (sp.inSlice && s.journal[`species:${sp.id}`] !== undefined && next('tree', sp.id)) return true;
    for (const w of WILDLIFE) if (s.journal[`wildlife:${w.id}`] !== undefined && next('animal', w.id)) return true;
    return false;
  }
  // Before the first thing stands the book is open at the first page: what can be built now. The rest of it opens after that.
  firstBuilds() {
    const s = this.game.state, all = BUILDINGS.filter((b) => isKnown(s, b)), can = s.buildings.length || s.goalsDone.g_workbench ? [] : all.filter((b) => standing(s, b, this.woodFor(b).mat).ready);
    return can.length ? can : all;
  }
  renderBuild() {
    const s = this.game.state;
    const free = BUILDINGS.some((b) => b.module && isKnown(s, b));
    const cats = CATEGORIES.filter((c) => (c.id === 'modular' ? free : c.id === 'furnish' ? s.known.f_table : true)).flatMap((c) => (c.id === 'modular' ? [{ id: 'plans', name: 'House plans' }, c] : [c]));
    const tab = cats.some((c) => c.id === this.tab.build) ? this.tab.build : 'craft';
    const tabs = cats.map((c) => ({ id: c.id, name: c.name, on: c.id === tab }));
    if (tab === 'plans') return { title: 'Build', tabs, html: this.renderPlans() };
    if (this.aboutBuilding) return { title: 'Build', tabs: [], html: buildPage(this, this.aboutBuilding) };
    // Before the first thing stands the book is open at the first page: what can be built now. The rest of it opens after that.
    const list = BUILDINGS.filter((b) => b.category === tab), all = list.filter((b) => isKnown(s, b)), can = s.buildings.length || s.goalsDone.g_workbench ? [] : all.filter((b) => standing(s, b, this.woodFor(b).mat).ready);
    const known = can.length ? can : all, later = can.length ? [] : list.filter((b) => !isKnown(s, b) && inBook(s, b));
    let html = `<div class="bcards">${known.map((b) => buildCard(this, b)).join('')}</div>`;
    if (tab === 'modular' && known.length) html = `<p class="jnote">Build a home piece by piece. Point at a tile edge for walls, at a tile for floors and roofs; walls stack into storeys as you add them. Doors let you in, walls don't.</p>` + html;
    if (later.length) html += `<h4 class="section-t">Further on</h4><div class="bcards laters">${later.sort((x, y) => !!howKnown(s, x).shy - !!howKnown(s, y).shy).map((b) => laterCard(this, b)).join('')}</div>`;
    return { title: 'Build', tabs, html };
  }

  // House plans: the ready-made ones, those the player has kept, and a box for
  // codes to and from friends.
  planBy(id) { const r = READY_PLANS.find((p) => p.id === id); if (r) return r.plan; const own = this.game.state.plans[+id]; const d = own && decodePlan(own.code); return d?.ok ? d.plan : null; }
  growsNote(needs) { return growsElsewhere(this.game.state, needs).map(({ species, place }) => `<div class="note-r">${esc(species.short)} grows in ${esc(place.name.replace(/^The /, 'the '))}. Sail there, or plant some here.</div>`).join(''); }
  costChips(cost, flat = false) { const s = this.game.state; return Object.entries(cost).map(([id, n]) => needChip(id, count(s, id), n, flat)).join(''); }
  renderPlans() {
    const s = this.game.state, woods = SPECIES.filter((sp) => s.seen[`${sp.id}_log`]), wood = this.tab.wood || '';
    const card = (id, plan, desc, own) => {
      const storeys = Math.max(...plan.pieces.map((m) => (m.m === 'm_roof' || m.m === 'm_floor' ? m.lv - 1 : m.lv))) + 1;
      return `<div class="bcard"><div class="thumb plan">${planSvg(plan)}</div><div class="bc"><h4>${esc(plan.name)}</h4><p>${desc ? `${esc(desc)} ` : ''}${plan.w} × ${plan.d} tiles, ${storeys > 1 ? `${storeys} storeys` : 'one storey'}.</p>
        <div class="reqs">${this.costChips(planCost(s, inWood(plan, wood)))}</div><button class="pill go" data-a="house" data-id="${id}">Find a place</button>
        ${own ? `<div class="modebar-row"><button class="pill" data-a="plancopy" data-id="${id}">Copy code</button><button class="pill" data-a="plandrop" data-id="${id}">Let go</button></div>` : ''}</div></div>`;
    };
    const own = s.plans.map((p, i) => [i, this.planBy(String(i))]).filter(([, p]) => p);
    return `<p class="jnote">A whole house at once, in the wood you like. Find it a place, and raise it at once or mark it out and fill it in as the timber comes.</p>
      <div class="modebar-row plan-woods"><button class="mat-chip${wood ? '' : ' on'}" data-a="wood" data-id="">As drawn</button>${woods.map((sp) => `<button class="mat-chip${wood === sp.id ? ' on' : ''}" data-a="wood" data-id="${sp.id}"><i style="background:${sp.wood}"></i>${esc(sp.short)}</button>`).join('')}</div>
      <div class="bcards">${READY_PLANS.map((r) => card(r.id, r.plan, r.desc)).join('')}</div>
      <div class="section-t">Your plans ${own.length ? `· ${own.length} of ${MAX_PLANS}` : ''}</div>
      ${own.length ? `<div class="bcards">${own.map(([i, p]) => card(i, p, '', true)).join('')}</div>` : '<p class="jnote">Tap a house you have built and choose “Plans”. Then you can raise it again, or send it to a friend.</p>'}
      <textarea class="save-box" aria-label="House plan code" placeholder="Paste a friend’s house plan here"></textarea><button class="pill" data-a="planadd">Add these plans</button>`;
  }

  // --- Plant
  renderPlant() {
    const s = this.game.state;
    const seeds = SPECIES.filter((sp) => count(s, `${sp.id}_seed`) > 0);
    const plan = canMark(s) && !this.game.guest ? `<div class="setting"><label>Plan a felling<small>Mark trees by kind, by age or one by one, and fell them in one round</small></label><button class="pill" data-a="marks">Mark trees</button></div>` : '';
    const html = (seeds.length ? `<p style="color:var(--ink-2);font-size:calc(13.5px * var(--ts));line-height:1.5;margin:0 4px 12px">What you plant never withers.</p>
      <div class="grid">${seeds.map((sp) => `<button class="slot" data-a="plant" data-id="${sp.id}"><div class="ico">${itemIcon(`${sp.id}_seed`)}</div><div class="nm">${esc(sp.short)}</div><div class="ct">${count(s, `${sp.id}_seed`)}</div></button>`).join('')}</div>`
      : `<div class="empty">You have no seeds yet.<br>Felled trees often drop them.</div>`) + plan;
    return { title: 'Plant', tabs: [], html };
  }

  // --- Album and postcards
  renderAlbum() {
    const { list, kept } = this.app.album, p = this.app.album.get(this.picture);
    if (p) return `<div class="picture"><img alt="${esc(`${p.name}: ${captionOf(p)}`)}" src="${p.src}"><h4>${esc(p.name)}</h4><p>${esc(captionOf(p))}</p>
      <div class="row-btns"><button class="pill" data-a="picback">${glyph('camera', 14)} All pictures</button><button class="pill" data-a="picsend">Save or send</button><button class="pill" data-a="picdrop">Let go</button></div></div>`;
    if (!list.length) return '<div class="empty">No pictures yet. Take one with Photo.</div>';
    return `<p class="jnote">${kept ? `${list.length} of ${ALBUM_SIZE} pictures, kept on this device.` : 'This browser does not let the game keep pictures. Save the ones you like before you close it.'}</p>
      <div class="album">${list.map((x) => `<button data-a="pic" data-id="${x.id}" aria-label="${esc(`${x.name}, ${captionOf(x)}`)}"><img alt="" loading="lazy" src="${x.src}"></button>`).join('')}</div>`;
  }
  // A postcard to go with the invitation: the picture is chosen in advance and
  // drawn ahead of the tap, since sharing is only allowed in the tap itself.
  ownPictures() { return this.app.album.list.filter((p) => p.name === this.game.state.forestName); } // not those taken on a visit
  renderCard() {
    const list = this.ownPictures(), p = list.find((x) => x.id === this.cardPic) ?? list[0];
    if (!p) return '<div class="section-t">With a postcard</div><p class="jnote">Take a picture of your valley with Photo, and it can go with the invitation as a postcard.</p>';
    if (this.card?.id !== p.id) {
      this.card = { id: p.id };
      drawPostcard(p).then((blob) => { if (this.card?.id !== p.id) return; const f = new FileReader(); f.onload = () => { this.card = { id: p.id, blob, src: f.result }; const i = this.sheet?.querySelector('.postcard img'); if (i) { i.src = f.result; i.classList.remove('wait'); } }; f.readAsDataURL(blob); }, () => { this.card = null; });
    }
    return `<div class="section-t">With a postcard</div><div class="postcard"><img alt="${esc(`Postcard from ${p.name}: ${captionOf(p)}`)}" ${this.card?.src ? `src="${this.card.src}"` : 'class="wait"'}></div>
      <div class="row-btns">${list.length > 1 ? '<button class="pill" data-a="cardnext">Another picture</button>' : ''}<span style="flex:1"></span><button class="pill go" data-a="cardsend">Send with invitation</button></div>`;
  }
  // Hand a picture (and some text) to the phone's share sheet, or save it as a
  // file and copy the text where there is none.
  async sendOut(blob, name, text) {
    const file = new File([blob], name, { type: blob.type }), data = { files: [file], ...(text ? { text } : {}) };
    if (navigator.canShare?.(data)) {
      try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const copied = text ? await copyText(text) : false;
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    this.toastNote(!text ? 'Picture saved' : copied ? 'Postcard saved and invitation copied · send them together' : 'Postcard saved · copy the invitation below it');
  }

  // --- Journal
  // What has happened lately, with a way to it.
  renderLately() {
    const list = this.game.state.lately.slice(0, this.allLately ? undefined : 3);
    if (!list.length) return '';
    return `<div class="section-t">Lately</div><div class="goal-list lately">${list.map((n, i) => `<div class="goal-row"><div style="flex:1"><small>${esc(n.k)}</small><div>${esc(n.t)}</div></div>${n.go ? `<button class="pill" data-a="lately" data-id="${i}" aria-label="${esc(`Show: ${n.t}`)}">Show</button>` : ''}</div>`).join('')}</div>${this.game.state.lately.length > 3 ? `<button class="pill" data-a="alllately">${this.allLately ? 'Fewer' : 'More'}</button>` : ''}<div class="section-t">Goals</div>`;
  }
  // What is done is folded away, and stays open if you opened it.
  fold(key, rows) {
    if (!rows.length) return '';
    const open = !!this.tab[key];
    return `<button class="fold" data-a="fold" data-id="${key}" aria-expanded="${open}">${rows.length} done</button>${open ? `<div class="goal-list">${rows.join('')}</div>` : ''}`;
  }
  // What a building does together with those beside it, on its card.
  neighbourLine(b) {
    const s = this.game.state, near = neighboursOf(s, b).filter(({ pair }) => isFound(s, pair.id));
    const own = b.sown !== undefined ? `<div class="ctx-s own">Of ${esc(SPECIES_BY_ID[b.mat].short.toLowerCase())} you planted on day ${b.sown + 1}</div>` : '';
    const yard = yardFor(s, b), place = yard && s.yards[yard.kind].step >= 2 && !this.game.guest ? `<div class="ctx-s near">${esc(yardName(this.game, yard.kind))}</div>` : '';
    return own + place + this.turnLine(b) + (near.length ? `<div class="ctx-s near">${near.map(({ pair, other }) => `${esc(pair.name)} · ${esc(BUILDING_BY_ID[other.type].name.toLowerCase())}`).join('<br>')}</div>` : '');
  }
  // How the wheel goes, and what it does to this.
  turnLine(b) {
    const m = this.game.machine, v = m?.speed.get(b.id) ?? 0; if (!isWheel(b) && !isCog(b)) return v ? `<div class="ctx-s near">${esc(turned(b.type).says)}</div>` : b.type === 'garden_bed' && drinks(this.game.state, b, this.game.terrain.W) ? '<div class="ctx-s near">It drinks from the brook by itself.</div>' : '';
    const with_ = m.things.filter((t) => t.by === b).map((t) => BUILDING_BY_ID[t.b.type].name.toLowerCase());
    return `<div class="ctx-s near">${PACE_WORDS[paceOf(v)]}${v ? '' : isWheel(b) ? '. It needs running water' : '. It needs a wheel, or a cog that turns'}${with_.length ? ` · ${esc([...new Set(with_)].join(', '))}` : v && isWheel(b) && !this.game.machine.cogs.length ? '. Put something beside it' : ''}</div>`;
  }
  renderTurned() { const l = turnedSoFar(this.game.state); return l.length ? `<div class="section-t">What the brook has turned</div><div class="goal-list">${l.map((q) => `<div class="goal-row"><span class="g-c">✓</span><div style="flex:1;min-width:0"><div>${esc(q.name)}</div><div class="wish-h">${esc(q.says)}</div></div></div>`).join('')}</div>` : ''; }
  // Pairs found, and questions about the others once you have one half of them.
  renderNeighbours() {
    const s = this.game.state, has = (kinds) => kinds.some((t) => s.buildings.some((b) => b.type === t));
    const found = NEIGHBOURS.filter((n) => isFound(s, n.id)), open = NEIGHBOURS.filter((n) => !found.includes(n) && (has(n.a) || has(n.b)));
    if (!found.length && !open.length) return '';
    const row = (n, known) => `<div class="goal-row"><span class="g-c">${known ? '✓' : '?'}</span><div style="flex:1;min-width:0"><div>${esc(known ? n.name : n.ask)}</div>${known ? `<div class="wish-h">${esc(n.says)}</div>` : ''}</div></div>`;
    const more = NEIGHBOURS.length - found.length - open.length;
    return `<div class="section-t">Side by side</div><p class="jnote">Some things do more when they stand within two steps of each other. Tap a building to move it: it costs nothing.</p><div class="goal-list">${open.map((n) => row(n, false)).join('')}${found.map((n) => row(n, true)).join('')}</div>${more ? '<p class="jnote">Other questions come with what you build.</p>' : ''}`;
  }
  renderWishes() {
    const s = this.game.state, now = this.game.currentWish(), row = (w) => {
      const done = !!s.goalsDone[wishKey(w)], [n, of] = w.of(s), count = done || of < 2 ? '' : `<small>${Math.min(n, of)} of ${of}</small>`;
      const show = !done && now && this.app.settings.showGoals ? `<button class="pill" data-a="showwish" data-id="${w.id}" aria-label="Show me: ${esc(w.title)}">Show</button>` : '';
      return `<div class="goal-row${done ? ' done' : ''}${w === now ? ' cur' : ''}"><span class="g-c">${done ? '✓' : w === now ? '›' : '·'}</span><div style="flex:1;min-width:0"><div>${esc(w.title)}</div>${done ? '' : `<div class="wish-h">${esc(w.hint)}</div>`}</div>${count || show ? `<div class="g-side">${show}${count}</div>` : ''}</div>`;
    };
    const left = WISHES.filter((w) => !s.goalsDone[wishKey(w)]);
    return `<div class="section-t">Whenever you like</div><p class="jnote">Things one might like to do. In any order, or not at all.</p><div class="goal-list">${left.map(row).join('')}</div>${this.fold('doneWishes', WISHES.filter((w) => !left.includes(w)).map(row))}`;
  }
  renderJournal() {
    const g = this.game, s = g.state, J = s.journal;
    const tab = this.tab.journal || 'goals';
    const friends = ['friends', 'Friends'], home = !!s.goalsDone.g_cabin; // beside Goals once there is a home to show
    const pics = this.app.album?.list.length ? [['album', 'Album']] : [];
    const tabs = [['goals', 'Goals'], ['stats', 'Story'], ...pics, ...(home ? [friends] : []), ['species', 'Trees'], ['materials', 'Materials'], ['timber', 'Timber'], ['places', 'Places'], ['people', 'People'], ['wildlife', 'Wildlife'], ['seasons', 'Seasons'], ['mastery', 'Mastery'], ...(home ? [] : [friends])].map(([id, name]) => ({ id, name, on: id === tab }));
    let html = '';
    if (tab === 'goals') {
      const cur = g.currentGoal();
      const row = (x) => `<div class="goal-row${s.goalsDone[x.id] ? ' done' : ''}${cur === x ? ' cur' : ''}"><span class="g-c">${s.goalsDone[x.id] ? '✓' : cur === x ? '›' : '·'}</span><div><div>${esc(x.title)}</div>${cur === x ? `<div style="color:var(--ink-2);font-size:calc(12.5px * var(--ts));margin-top:3px">${esc(x.hint)}</div>` : ''}</div></div>`;
      const ways = choices(s), ch = cur && !ways ? currentChapter(s) : null;
      const wrote = letterHome(s), home = s.legend.letter === undefined ? '' : `<div class="section-t">What it is all for</div><div class="letter home"><p class="q">“${esc(WISH)}” <span>— ${esc(LETTER_END)}</span></p>${wrote.length ? `<p>Dear Aunt Hedvig,</p>${wrote.map((l) => `<p>${esc(l)}</p>`).join('')}` : '<p class="to">Your answer is not begun yet. There will be a line in it for everything you finish.</p>'}</div>`;
      html = `${ways ? `<div class="section-t">Which way now?</div><div class="goal-ways">${this.renderWays(ways, 'data-id')}</div>` : ''}${ch ? `<div class="section-t">${esc(ch.title)}</div><p class="jnote">${esc(ch.why)}</p><div class="goal-steps">${this.renderSteps(progress(s, ch))}</div><div class="goal-list">${row(cur)}</div><p class="jnote">What comes after that shows itself when you get there.</p>` : ''}${this.renderRings()}${home}${this.renderLately()}${this.fold('doneGoals', GOALS.filter((x) => s.goalsDone[x.id]).map(row))}${this.renderNeighbours()}${this.renderTurned()}${cur ? '' : this.renderWishes()}
        <p class="empty" style="padding:20px">Goals are only suggestions. The vale has no clock and no ending.</p>`;
    } else if (tab === 'species') {
      const kn = knownKinds(s).length;
      html = `<div class="section-t">${RANKS[rankOf(s)]}</div><p class="jnote">${kn ? `You know ${kn} ${kn === 1 ? 'kind of tree' : 'kinds of tree'} by heart.` : 'A tree is known by working with it. Look closely, and fell a few.'}</p><div class="jgrid">${SPECIES.filter((sp) => J[`species:${sp.id}`] !== undefined).map((sp) => {
        return `<div class="jcard"><div class="thumb"><img alt="" loading="lazy" src="${thumbnail('tree', sp.id)}"></div>
          <h5>${esc(sp.name)}</h5><small class="rar ${sp.rarity}">${RARITY_LABEL[sp.rarity]}</small>
          <small>Since ${since(J[`species:${sp.id}`])}. ${s.stats.felled[sp.id] || 0} felled${knows(s, sp.id) ? ', and known by heart' : ''}</small></div>`;
      }).join('')}</div>${pencil(clueFor(s, 'species'))}${inkOf(marginFor(s, 'species'))}
      <div class="section-t">Field notes</div>${SPECIES.filter((sp) => J[`species:${sp.id}`] !== undefined).map((sp) => `<div class="jentry"><div class="ico">${itemIcon(`${sp.id}_log`)}</div><div><h4>${esc(sp.name)}</h4><p class="q">${esc(sp.epithet)}</p><p>${esc(sp.desc)}</p><p><b>Uses:</b> ${esc(sp.uses)}</p>${WOOD[sp.id] ? `<p><b>The wood:</b> ${esc(WOOD[sp.id].note)}</p><div class="t-traits">${Object.keys(TRAITS).map((k) => `<span>${TRAITS[k]} <b>${WOOD[sp.id][k]}</b></span>`).join('')}</div>` : ''}</div></div>`).join('') || '<div class="empty">Fell a tree to begin your field notes.</div>'}`;
    } else if (tab === 'materials') {
      html = materialsPage(g, this.page);
    } else if (tab === 'timber') {
      const graded = SPECIES.filter((sp) => sp.inSlice).map((sp) => {
        const best = s.stats.bestGrade?.[sp.id] || 0, st = s.graded?.[sp.id] || [0, 0];
        if (!s.stats.felled[sp.id]) return '';
        return `<div class="goal-row"><span class="g-c"><i class="sw" style="background:${sp.wood}"></i></span><div style="flex:1">${esc(sp.short)}<div style="color:var(--ink-2);font-size:calc(12.5px * var(--ts));margin-top:2px">Best felled: ${GRADES[best]}</div></div><div class="grade-stock">${st[0] ? `<span class="g1">${st[0]} fine</span>` : ''}${st[1] ? `<span class="g2">${st[1]} exquisite</span>` : ''}${!st[0] && !st[1] ? '<span>none set aside</span>' : ''}</div></div>`;
      }).join('');
      html = `<div class="section-t">Timber quality</div><p class="jnote">Clean strikes and old trees give Fine or Exquisite timber. It is set aside and goes into your next building of that wood, giving it a richer colour.</p>${graded || '<div class="empty">Fell a tree to see its grade.</div>'}`
        + `<div class="section-t">Figured timber</div>` + (graded ? '' : '<p class="jnote">Some trees hide a rare grain. It shows when they are felled.</p>') + SPECIES.filter((sp) => J[`figured:${sp.id}`] !== undefined).map((sp) => {
        const mw = ITEMS.find((it) => it.tags.includes('masterwork') && it.species === sp.id);
        return `<div class="jentry"><div class="ico">${itemIcon(`${sp.id}_figured`)}</div><div><h4>${esc(sp.figured.name)}</h4><p>${esc(sp.figured.desc)}</p>${mw ? `<p><b>Masterwork:</b> ${s.stats.crafted[mw.id] ? '✓ ' : ''}${esc(mw.name)}</p>` : ''}</div></div>`;
      }).join('') + (graded && SPECIES.some((sp) => s.stats.felled[sp.id] && sp.figured && J[`figured:${sp.id}`] === undefined) ? pencil('Some trunks hide a rare grain. A clean strike rings differently on one of those.') : '') + `<div class="section-t">Ancient trees</div>` + `<div class="jentry"><div><p>${SPECIES.filter((sp) => J[`ancient:${sp.id}`] !== undefined).map((sp) => `Ancient ${esc(sp.short)}`).join(', ') || 'None found yet. Very old trees sometimes become ancient; they are huge, and always hold figured timber.'}</p></div></div>`;
    } else if (tab === 'places') {
      const card = (p) => { const q = placeText(s, p.id); return `<div class="jentry"><div><h4>${esc(q.name)}</h4><p>${esc(q.desc)}</p>${[q.found].flat().map((t) => `<p class="q">${esc(t)}</p>`).join('')}</div></div>`; };
      // What is left to find is one line, not a row of empty cards.
      const rest = (all, known, text) => all.length > known.length ? pencil(text) : '';
      const inside = (id) => { const all = POIS.filter((p) => (p.place ?? 'vale') === id), known = all.filter((p) => s.poi[p.id]); return known.map(card).join('') + rest(all, known, 'Somewhere you have not walked yet.'); };
      const worn = (s.sites || []).filter((c) => J[`site:${c.id}`] !== undefined);
      const here = placeOf(s), been = PLACES.filter((p) => !p.landing || s.poi[p.landing]);
      html = [here, ...been.filter((p) => p !== here)].map((pl) => `<div class="section-t">${esc(pl.name)}${pl === here && been.length > 1 ? ' · you are here' : ''}</div>${inside(pl.id)}`).join('');
      if (been.length < PLACES.length) html += `<div class="section-t">Beyond the water</div><div class="jentry unknown"><div><h4>${been.length > 1 ? 'Somewhere low and green' : 'Another valley'}</h4><p>${been.length > 1 ? 'From the High Valley you could see it to the south: water, and willows. A boat will take you from any dock.' : 'On clear mornings there are mountains to the north. Build a dock and a boat will take you.'}</p></div></div>`;
      const yards = here.id === 'vale' ? YARD_IDS.filter((k) => s.yards?.[k]?.step >= 3) : [];
      html += inkOf(marginFor(s, 'places'));
      if (yards.length) html = `<div class="section-t">Yours</div>${yards.map((k) => `<div class="jentry"><div><h4>${esc(yardName(this.game, k))}</h4><p>${esc(whyOf(this.game, k) ?? '')}</p></div></div>`).join('')}` + html;
      html += `<div class="section-t">Worn places</div><p class="jnote">Bare patches where nothing seeds itself. Plant them, and they come back to life for good.</p>${(s.sites || []).map((c, i) => { const def = SITE_BY_ID[c.id];
        return !worn.includes(c) ? '' : `<div class="jentry"><div style="flex:1"><h4>${esc(def.name)}${c.done ? ' ✓' : ''}</h4><p>${esc(def.desc)}</p><p class="q">${esc(this.siteLine(c))}</p><div class="ctx-bar"><i style="width:${Math.round(c.heal * 100)}%"></i></div></div><button class="pill" data-a="site" data-id="${i}">Go</button></div>`; }).join('')}${rest(s.sites || [], worn, 'Bare ground shows from a long way off.')}`;
      html += `<div class="section-t">Favourite places</div>${s.bookmarks.map((b, i) => `<div class="goal-row"><span class="g-c">${glyph('pin', 16)}</span><div style="flex:1">${esc(b.name)}</div><button class="pill" data-a="goto" data-id="${i}">Go</button></div>`).join('')}<div class="row-btns"><button class="pill" data-a="bookmark">${glyph('pin', 14)} Save this spot</button></div>`;
    } else if (tab === 'album') {
      html = this.renderAlbum();
    } else if (tab === 'friends') {
      html = `<div class="section-t">Come and see</div><p class="jnote">Send a friend an invitation to ${esc(placeOf(s).id === 'vale' ? s.forestName : placeOf(s).name)} as it is now, or open one of theirs. Guests can walk about and take pictures, and leave everything as it is.</p>
        <textarea class="save-box" aria-label="Invitation" placeholder="Paste a friend’s invitation, greeting or play here"></textarea><div class="row-btns"><button class="pill" data-a="invite">Copy invitation</button><span style="flex:1"></span><button class="pill go" data-a="visit">Open</button></div>${this.renderCard()}`;
      // Made ready now, since some browsers only copy in the moment of the tap.
      this.invitation = null; writeInvitation(s, this.app.settings).then((c) => { this.invitation = c; }, () => {});
    } else if (tab === 'people') {
      const by = boardOf(s).by || {};
      const aunt = s.hedvig.n ? `<div class="jentry"><div class="ico who"><img alt="" src="${portraitOf(HEDVIG.look)}"></div><div><h4>${HEDVIG.name}</h4><p class="q">${s.hedvig.n === 1 ? 'Has been to see you' : `Has been to see you ${s.hedvig.n} times`}</p><p>${aboutHedvig(s)}</p></div></div>` : '';
      const met = Object.entries(PEOPLE).filter(([id]) => by[id]);
      html = aunt + met.map(([id, who]) => {
        const n = by[id], p = PATRONS[id];
        return `<div class="jentry"><div class="ico who"><img alt="" src="${portraitOf(who.look)}"></div><div><h4>${esc(p.name)}</h4><p class="q">${esc(p.role)} · ${esc(TIER_NAMES[tierOf(s, id)].toLowerCase())}</p><p>${esc(who.about)}</p><p>${n} ${n === 1 ? 'commission' : 'commissions'} fulfilled${n >= 3 ? ` · gave you the plans for: ${esc(BUILDINGS.find((b) => b.from === id).name)}` : ''}.</p>${J[`favourite:${id}`] !== undefined ? `<p>Would cross the water for: ${esc(Object.values(DISH_BY_ID).find((d) => d.fan === id).name.toLowerCase())}.</p>` : ''}${keptBy(s, id).length ? `<p class="kept">${keptBy(s, id).map((a) => `<span class="mini">${itemIcon(whittledId(a))}</span>`).join('')}<span>Keeps your whittled ${esc(keptBy(s, id).join(', ').replace(/, (?=[^,]*$)/, ' and '))}.</span></p>` : ''}${this.askRow(id)}</div></div>`;
      }).join('') + (met.length < Object.keys(PEOPLE).length ? pencil('Somebody you do not know has read your notice board. People get to know you by what you do for them.') : '');
    } else if (tab === 'seasons') {
      html = `<p class="jnote">Each season has a plant of its own, and one tree in its glory. They come back every year.</p>${inkOf(marginFor(s, 'seasons'))}${[...SEASONAL].sort((a, b) => (b.season === g.season.id) - (a.season === g.season.id)).map((d) => {
        const now = g.season.id === d.season, plant = J[`plant:${d.plant}`] !== undefined, tree = J[`glory:${d.season}`] !== undefined;
if (!now && !plant && !tree) return ''; // the other seasons say what they have when they come
        return `<div class="section-t">${d.season}${now ? ' · now' : ''}</div>${plant ? `<div class="jentry"><div class="ico">${itemIcon(d.plant)}</div><div><h4>${esc(itemName(d.plant))}</h4><p>${esc(ITEM_BY_ID[d.plant].desc)}</p></div></div>` : now ? pencil(d.where) : ''}${tree ? `<div class="jentry"><div><h4>${esc(d.tree.name)}</h4><p>${esc(d.tree.desc)}</p></div></div>` : now && plant ? pencil(`One of the ${SPECIES_BY_ID[d.sp].short.toLowerCase().replace(/ch$/, 'che').replace(/y$/, 'ie')}s is not like the others just now.`) : ''}`; }).join('')}`;
    } else if (tab === 'wildlife') {
      const met = WILDLIFE.filter((w) => J[`wildlife:${w.id}`] !== undefined).sort((a, b) => J[`wildlife:${b.id}`] - J[`wildlife:${a.id}`]);
      html = `${met.length ? '' : '<p class="jnote">You have not met anybody yet. They have met you.</p>'}${pencil(clueFor(s, 'wildlife'))}<div class="jgrid">${met.map((w) => `<div class="jcard"><div class="thumb"><img alt="" loading="lazy" src="${thumbnail('animal', w.id)}"></div><h5>${esc(w.name)}</h5><small>${esc(w.desc)}</small><small class="since">Since ${since(J[`wildlife:${w.id}`])}</small></div>`).join('')}</div>${inkOf(marginFor(s, 'wildlife'))}${this.byTheBrook()}${this.waterPages()}`;
    } else if (tab === 'mastery') {
      html = SKILLS.map((k) => {
        const p = levelProgress(s, k.id);
        return `<div class="skill"><div class="skill-h"><h4>${esc(k.name)}</h4><span class="skill-lv">Level ${p.level}</span></div><div style="font-size:calc(12.5px * var(--ts));color:var(--ink-2)">${esc(k.desc)}</div>
          <div class="skill-bar"><i style="width:${Math.round(p.frac * 100)}%"></i></div><div class="perks">${k.perks.slice(1, p.level).map((perk) => `<span class="got">${esc(perk)}</span>`).join('')}${k.perks[p.level] ? `<span>Coming to you: ${esc(k.perks[p.level][0].toLowerCase() + k.perks[p.level].slice(1))}</span>` : ''}</div></div>`;
      }).join('');
    } else if (tab === 'stats') {
      const felled = Object.values(s.stats.felled).reduce((a, b) => a + b, 0);
      const rows = [['Days in the vale', s.time.day + 1], ['Time spent', `${Math.floor(s.playTime / 3600)}h ${Math.floor(s.playTime / 60) % 60}m`], ['Trees felled', felled], ['Trees planted', s.stats.planted], ['Trees standing', s.trees.filter((t) => !t.stump).length], ['Clean strikes', s.stats.cleanStrikes], ['Figured timber found', s.stats.figured], ['Things crafted', s.stats.craftedTotal], ['Buildings standing', s.buildings.length], ['Journal entries', Object.keys(J).length]];
      html = `${this.thenAndNow()}${this.legend()}${this.notebook()}${this.stories()}${this.tales()}${this.downstream()}<div class="section-t">Your own story</div><article class="story">${chronicle(s).map((c) => (c.title ? `<h4>${c.title}</h4><p>${esc(c.lines.join(' '))}</p>` : `<p class="q">${esc(c.lines[0])}</p>`)).join('')}</article><div class="row-btns"><button class="pill" data-a="storycopy">Copy the story</button></div><div class="section-t">In numbers</div><div class="stats">${rows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div>`;
    }
    return { title: 'Journal', tabs, html };
  }

  // --- Settings
  // Measured while you play, not while a panel is open.
  speedLine() {
    const { meter, sharp } = this.app, all = Object.keys(meter.kinds).map((w) => [w, meter.of(w)]).filter(([, r]) => r);
    if (!all.length) return 'Play for a little while, then look again';
    return `${all.map(([w, r]) => `${w}: ${r.fps} pictures a second, ${r.low} at the slowest`).join(' · ')}${sharp.scale < 1 ? ` · drawn at ${Math.round(sharp.scale * 100)} % sharpness to keep up` : ''}`;
  }
  renderSettings() {
    const st = this.app.settings, s = this.game.state;
    const slider = (key, label, hint) => `<div class="setting"><label for="v-${key}">${label}${hint ? `<small>${hint}</small>` : ''}</label><input id="v-${key}" type="range" min="0" max="1" step="0.05" value="${st[key]}" data-vol="${key}"></div>`;
    const toggle = (key, label, hint) => `<div class="setting"><label>${label}${hint ? `<small>${hint}</small>` : ''}</label><button class="toggle${st[key] ? ' on' : ''}" role="switch" aria-checked="${!!st[key]}" data-a="toggle" data-id="${key}" aria-label="${label}"></button></div>`;
    const look = lookOf(st);
    const colors = (key, label, list) => `<div class="setting"><label>${label}</label><div class="swatches">${list.map((c, i) => `<button class="swatch${look[key] === c ? ' on' : ''}" style="background:${c}" data-a="look" data-id="${key}" data-c="${c}" aria-label="${label} ${i + 1}" aria-pressed="${look[key] === c}"></button>`).join('')}</div></div>`;
    const styles = (key, label, list) => `<div class="setting stack"><label>${label}</label><div class="seg">${list.filter(([v]) => look[key] === v || mayWear(this.game.state, key, v)).sort((p, q) => (p[0] === 'none') - (q[0] === 'none')).map(([v, n]) => `<button class="${look[key] === v ? 'on' : ''}" data-a="look" data-id="${key}" data-c="${v}" aria-pressed="${look[key] === v}">${n}</button>`).join('')}</div></div>`;
    const copies = listSnapshots();
    const when = (ms) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const html = `
      <div class="section-t">Your forest</div>
      <div class="setting"><label>${esc(s.forestName)}<small>Seed ${s.seed}</small></label><button class="pill" data-a="rename">Rename</button></div>
      <div class="setting"><label>Saved<small>It saves itself, every few seconds and when you leave</small></label><button class="pill" data-a="savenow">Save now</button></div>
      <div class="row-btns"><button class="pill" data-a="totitle">Main menu</button><button class="pill" data-a="worlds">Your worlds</button><button class="pill" data-a="savecopy">Save a copy</button><button class="pill" data-a="newworld">New world</button></div>
      <div class="section-t">Your forester</div>
      <div class="portrait"><img alt="Your forester as they look now" src="${portraitOf(st)}"></div>
      <div class="setting"><label>${s.forester ? esc(s.forester) : 'No name yet'}<small>What people call your forester</small></label><button class="pill" data-a="callme">${s.forester ? 'Rename' : 'Give a name'}</button></div>
      ${styles('figure', 'Build', FIGURES)}${colors('skin', 'Skin', SKINS)}${styles('hair', 'Hair', HAIR)}${colors('hairColor', 'Hair colour', HAIR_COLORS)}${styles('beard', 'Beard', BEARDS)}${styles('face', 'Face', FACES)}
      ${styles('hatStyle', 'Hat', HATS)}${look.hatStyle === 'none' ? '' : colors('hat', 'Hat colour', HAT_COLORS)}${styles('coat', 'Coat', COATS)}${colors('jacket', 'Coat colour', JACKET_COLORS)}${colors('trousers', 'Trousers', TROUSER_COLORS)}
      ${styles('neck', 'Neck', NECKS)}${look.neck === 'scarf' || look.hair === 'braids' || look.hair === 'plait' ? colors('scarf', look.neck === 'scarf' ? 'Scarf colour' : 'Ribbon colour', SCARF_COLORS) : ''}
      ${styles('pack', 'On your back', PACKS)}${colors('paint', 'Painted tools', PAINTS)}
      <div class="section-t">Sound</div>
      ${slider('master', 'Master')}${slider('music', 'Music')}${slider('ambience', 'Nature', 'Wind, water, rain, fire and birds. Off unless you turn it up.')}${slider('sfx', 'Effects')}
      ${toggle('asmr', 'Close listening', 'ASMR mode: the taps and footsteps come closer')}
      <div class="setting"><label>Voices of the woods<small>How each timber answers the axe</small></label></div>
      <div class="row-btns voices">${Object.keys(FOLEY).map((sp) => `<button class="pill" data-a="voice" data-id="${sp}" title="${esc(FOLEY[sp].note)}">${esc(SPECIES_BY_ID[sp].short)}</button>`).join('')}</div>
      <div class="section-t">Comfort</div>
      <div class="setting"><label>Text size</label><div class="seg">${[[1, 'Normal'], [1.15, 'Larger'], [1.3, 'Largest']].map(([v, n]) => `<button class="${(st.textSize || 1) === v ? 'on' : ''}" data-a="textsize" data-id="${v}" aria-pressed="${(st.textSize || 1) === v}">${n}</button>`).join('')}</div></div>
      ${toggle('reducedMotion', 'Reduced motion', 'No camera shake or drift, less sway and fewer particles')}
      ${toggle('nearButton', '“Around you” button', 'A list of what is near, to use without aiming in the world')}
      ${toggle('showGoals', 'Show suggestions', 'The small card with something to do')}
      <div class="setting"><label for="v-day">Length of a day<small>${Math.round(st.dayLength / 60)} minutes</small></label><input id="v-day" type="range" min="300" max="1800" step="60" value="${st.dayLength}" data-set="dayLength"></div>
      <div class="setting"><label>Graphics</label><div class="seg">${['low', 'medium', 'high'].map((q) => `<button class="${st.quality === q ? 'on' : ''}" data-a="quality" data-id="${q}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div></div>
      ${toggle('saver', 'Easy on the battery', 'Half as many pictures a second. The game runs just as fast')}
      <div class="setting"><label>Speed on this device<small>${esc(this.speedLine())}</small></label><button class="pill" data-a="speed">Copy report</button></div>
      ${this.speedText ? `<textarea class="save-box out-box" readonly aria-label="Speed report">${esc(this.speedText)}</textarea>` : ''}
      <div class="section-t">Felling</div>
      <div class="setting stack"><label>When you tap a tree<small>${{ quick: 'One you know well is felled at once. New, rare and ribboned trees are shown first.', look: 'Always look first, whichever tree it is.', mark: 'It is marked, to be felled when you say so.' }[st.felling]}</small></label><div class="seg">${FELLING.filter((f) => f !== 'mark' || canMark(s)).map((f) => `<button class="${st.felling === f ? 'on' : ''}" data-a="felling" data-id="${f}" aria-pressed="${st.felling === f}">${{ quick: 'Quick', look: 'Look first', mark: 'Mark' }[f]}</button>`).join('')}</div></div>
      <div class="section-t">Saves</div>
      <p style="font-size:calc(13px * var(--ts));color:var(--ink-2);margin:4px">Your world saves itself every few seconds on this device. Copy a save string to keep a backup or move to another device. An imported world joins your others; nothing is replaced.</p>
      ${onHomeScreen() || !canKeepHere() ? '' : `<p style="font-size:calc(13px * var(--ts));color:var(--ink-2);margin:4px"><b>On your Home Screen:</b> tap Share, then Add to Home Screen, to play in full screen and without a network. A browser may clear away what a page has saved if you stay away for a while; the app on the Home Screen keeps it. It starts with a valley of its own, so copy your save here first and import it there.</p>`}
      <textarea class="save-box" aria-label="Save string" placeholder="Paste a save string here to import"></textarea>
      <div class="row-btns"><button class="pill" data-a="export">Copy save</button><button class="pill" data-a="import">Import</button></div>
      ${copies.length ? `<div class="setting"><label>Earlier copies<small>Kept from the last days you played. Restoring one keeps your present world as a copy.</small></label></div>
      ${copies.map((c) => `<div class="setting"><label>${esc(c.name)}<small>${esc(when(c.savedAt))} · day ${c.day + 1} · ${c.buildings} built</small></label><button class="pill" data-a="restore" data-id="${c.key}">Restore</button></div>`).join('')}` : ''}
      ${errorLog().length ? `<div class="section-t">Something went wrong</div>
      <p style="font-size:calc(13px * var(--ts));color:var(--ink-2);margin:4px">The game noted ${errorLog().length === 1 ? 'a problem' : `${errorLog().length} problems`} on this device. Nothing is sent anywhere; if you are helping test, copy the log and pass it on.</p>
      <div class="row-btns"><button class="pill" data-a="errcopy">Copy error log</button><span style="flex:1"></span><button class="pill" data-a="errclear">Clear</button></div>` : ''}
      <p class="empty" style="padding:24px 10px 6px;font-size:calc(13px * var(--ts))">Kinwood · ${VERSION}</p>`;
    return { title: 'Settings', tabs: [], html };
  }
}
