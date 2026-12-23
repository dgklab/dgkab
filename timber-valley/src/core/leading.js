// Leading the water: what the finger does in the two modes of the brook,
// “dig” and “chime”. A mixin for App, so that main.js stays readable.
import { saveGame } from './storage.js';
import { wayTo, wayToLake, whyNot, dig, fill, chime, bedOf, hasBrook, snapshot, restore, reachesLake, lengthOf } from '../systems/brook.js';
import { VESSEL, SPRING, CHIME_COLORS, MOST } from '../data/brook.js';
import { mailNow, readIt, hangTheirs, answerMail, sendOn, letterOf } from '../systems/downstream.js';
import { ARRIVES } from '../data/downstream.js';
import { TILE } from './worldgen.js';
import { tunesOf, hangTune, runOf, tuneOf, keepTune, sameTune } from '../systems/hums.js';

const NAMES = ['longest and lowest', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'shortest and highest'];
export const leading = {
  brookAt(x, z) { return hasBrook(this.game, x, z) ? z * this.game.terrain.W + x : null; },
  // ---------- Digging
  startLeading() {
    this.exitMode(); this.select(null); this.mode = 'dig'; this.past = []; this.filling = false; this.world.riding = null;
    this.renderDigBar();
  },
  renderDigBar(msg = '', bad = false) {
    const b = this.game.state.brook, n = lengthOf(b);
    const words = msg || (this.filling ? 'Tap where the brook should end' : n >= MOST ? 'That is all the water there is' : n ? 'Draw on from the water, or tap where it should go' : 'Draw from the spring, or tap where the water should go');
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">${this.filling ? 'Fill in' : 'Lead the water'}</span><span class="modebar-h${bad ? ' bad' : ''}">${this.escape(words)}</span></div>
      <div class="modebar-row"><button class="pill" data-m="back" ${this.past.length ? '' : 'disabled'}>Undo</button><button class="pill" data-m="fill" aria-pressed="${this.filling}" ${n ? '' : 'disabled'}>Fill in</button>${reachesLake(this.game) || n >= MOST ? '' : '<button class="pill" data-m="lake">To the lake</button>'}<span class="spacer"></span><button class="pill go" data-m="done">Done</button></div>`, (m) => {
      if (m === 'done') { this.exitMode(); if (lengthOf(this.game.state.brook)) this.ui.showContext('brook', { i: this.game.state.brook.spring }); }
      if (m === 'back') { const was = this.past.pop(); if (was) { restore(this.game, was); this.audio.step('grass'); this.save(); } this.renderDigBar(); }
      if (m === 'fill') { this.filling = !this.filling; this.renderDigBar(); }
      if (m === 'lake') this.leadToLake();
    });
  },
  remember() { this.past.push(snapshot(this.game.state.brook)); if (this.past.length > 40) this.past.shift(); },
  lead(path) {
    const n = path ? dig(this.game, path) : 0; if (!n) return 0;
    for (let k = 0; k < Math.min(n, 5); k++) this.audio.plop(0.15 + Math.random() * 0.3, k * 0.075);
    this.haptic('light'); return n;
  },
  leadToLake() {
    const best = wayToLake(this.game);
    if (!best) { this.renderDigBar('The water finds no way there', true); return; }
    this.remember(); this.lead(best); this.renderDigBar(); this.save();
  },
  digTap([x, z]) {
    const at = this.brookAt(x, z);
    if (this.filling) { if (at === null) { this.renderDigBar('Tap on the brook itself', true); return; } this.remember(); fill(this.game, at); this.audio.thud(); this.filling = false; this.renderDigBar(); this.save(); return; }
    if (at !== null) { this.renderDigBar('Hold and draw from here to make it fork'); return; }
    const way = wayTo(this.game, x, z); if (!way) { this.renderDigBar(whyNot(this.game, x, z), true); return; }
    this.remember(); this.lead(way); this.renderDigBar(); this.save();
  },
  // A finger put down on the water, or right beside where it ends, draws; anywhere else it moves the picture.
  digDown(x, y) {
    if (this.mode !== 'dig' || this.filling) return null;
    const [tx, tz] = this.world.tileUnder(x, y), W = this.game.terrain.W, bed = bedOf(this.game.state.brook); let at = this.brookAt(tx, tz);
    if (at === null) { let bd = 1.6; for (const [i, q] of bed) { const d = Math.hypot(i % W - tx, Math.floor(i / W) - tz); if (!q.outs.length && d < bd && this.brookAt(i % W, Math.floor(i / W)) !== null) { bd = d; at = i; } } }
    return at === null ? null : { at, way: [at], n: 0 };
  },
  digMove(stroke, x, y) {
    const [tx, tz] = this.world.tileUnder(x, y), W = this.game.terrain.W, t = tz * W + tx;
    if (t === stroke.at || tx < 0 || tz < 0 || tx >= W || stroke.over) return;
    if (!stroke.n) this.remember();
    // Back the way you came: the water follows the finger home again.
    if (stroke.way.length > 1 && t === stroke.way.at(-2)) { fill(this.game, stroke.way.pop()); stroke.at = stroke.way.at(-1); this.audio.step('grass'); return; }
    const way = wayTo(this.game, tx, tz, stroke.at); if (!way || way.length > 9) return;
    const n = this.lead(way); if (!n) return;
    stroke.n += n; stroke.way.push(...way.slice(1, n + 1)); stroke.at = stroke.way.at(-1);
    if (bedOf(this.game.state.brook).get(stroke.at).outs.length || this.game.terrain.tiles[stroke.at] === TILE.WATER) stroke.over = true; // it has met other water
  },
  digEnd(stroke) { if (stroke.n) { this.renderDigBar([stroke.at, ...(bedOf(this.game.state.brook).get(stroke.at)?.outs ?? [])].some((i) => this.game.terrain.tiles[i] === TILE.WATER) ? 'And out into the lake it goes' : ''); this.save(); } },
  // ---------- Chimes
  startChimes() { this.exitMode(); this.select(null); this.mode = 'chime'; this.past = []; this.note ??= 4; this.renderChimeBar(); },
  // Tunes to hang: what you had before, and what others have made of it.
  renderTunes(msg = '') {
    const list = tunesOf(this.game), row = (t) => `<button class="tune${t.far ? ' far' : ''}" data-m="hang" data-id="${t.id}" aria-label="${this.escape(`Hang ${t.id === 'own' ? 'your own tune' : t.far ? `the tune from ${t.name}` : `it as ${t.name} hums it`}, ${t.notes.length} notes`)}"><b>${this.escape(t.name)}</b>${t.notes.map(([d, n], k) => `<i style="height:${30 - n * 3}px;background:${CHIME_COLORS[n]};margin-left:${k ? Math.min(d, 4) * 4 - 2 : 0}px"></i>`).join('')}</button>`;
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">As others have it</span><span class="modebar-h">${this.escape(msg || 'Tap one to hang it like that')}</span></div>
      <div class="tunes pick">${list.map(row).join('')}</div>
      <div class="modebar-row"><button class="pill" data-m="back" ${this.past.length ? '' : 'disabled'}>Undo</button><span class="spacer"></span><button class="pill" data-m="sail">${this.escape(VESSEL[this.game.season.id].verb)}</button><button class="pill go" data-m="done">Done</button></div>`, (m, el) => {
      if (m === 'done') this.renderChimeBar();
      if (m === 'back') { const was = this.past.pop(); if (was) { restore(this.game, was); this.audio.step('grass'); this.save(); } this.renderTunes(); }
      if (m === 'sail') this.launch(false);
      if (m === 'hang') {
        const t = tunesOf(this.game).find((q) => q.id === el.dataset.id); if (!t) return; this.remember(); const n = hangTune(this.game, t.id); if (!n) { this.past.pop(); return; }
        const b = this.game.state.brook; let g = 0; const notes = []; for (const i of runOf(this.game)) { g++; if (b.bells[i] !== undefined) { notes.push([g, i, b.bells[i]]); g = 0; } }
        this.playTune(notes); this.haptic('light'); this.save(); this.renderTunes(n < t.notes.length ? 'The brook is too short for all of it' : '');
      }
    });
  },
  renderChimeBar(msg = '', bad = false) {
    const sails = VESSEL[this.game.season.id];
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">Chimes</span><span class="modebar-h${bad ? ' bad' : ''}">${this.escape(msg || 'Tap the brook to hang one, and again to take it down')}</span></div>
      <div class="chimes" role="radiogroup" aria-label="Which chime">${CHIME_COLORS.map((c, i) => `<button data-m="note" data-n="${i}" role="radio" aria-checked="${i === this.note}" aria-label="Chime ${i + 1}, the ${NAMES[i]}"><i style="height:${36 - i * 3}px;background:${c}"></i></button>`).join('')}</div>
      <div class="modebar-row"><button class="pill" data-m="sail">${this.escape(sails.verb)}</button>${tunesOf(this.game).length ? '<button class="pill" data-m="tunes">Tunes</button>' : ''}<span class="spacer"></span><button class="pill go" data-m="done">Done</button></div>`, (m, el) => {
      if (m === 'done') this.exitMode();
      if (m === 'tunes') { this.past = []; this.renderTunes(); }
      if (m === 'note') { this.note = +el.dataset.n; this.audio.waterChime(this.note); this.renderChimeBar(); }
      if (m === 'sail') this.launch(false);
    });
  },
  chimeTap([x, z]) {
    // A finger is thicker than a brook.
    let at = this.brookAt(x, z); if (at === null) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) at ??= this.brookAt(x + a, z + b);
    if (at === null) { this.renderChimeBar('They hang over the brook', true); return; }
    if (at === this.game.state.brook.spring) { this.renderChimeBar('Not over the spring itself', true); return; }
    const n = chime(this.game, at, this.note); if (n !== null) { this.audio.waterChime(n); this.haptic('light'); } else this.audio.step('grass');
    this.save();
  },
  // ---------- What comes back (systems/downstream.js)
  mailCame({ first }) {
    const w = first ? ARRIVES.first : ARRIVES.again, b = this.game.state.brook, W = this.game.terrain.W;
    this.ui.tell('friends', w.kicker, w.title, w.line, { still: () => mailNow(this.game.state)?.read === false });
    this.world.particles.sparkle(this.world.spot(b.spring % W + 0.5, Math.floor(b.spring / W) + 0.5, 0.3), '#cfeef0', 16); this.audio.plop(0.8); this.ui.refreshGoal(); this.save();
  },
  mailDo(did, id = null) {
    const g = this.game, m = mailNow(g.state), i = g.state.brook.spring; if (!m) return; let line = null;
    if (did === 'hear') { this.playTune(m.theirs); return; }
    if (did === 'hang') { hangTheirs(g); this.playTune(m.was ? m.theirs : m.mine); }
    if (did === 'say') { line = answerMail(g, id); this.audio.pickup(1); }
    if (did === 'send') { if (!sendOn(g)) return; this.stopTune(); this.launch(true, 'sail'); return; }
    this.save(); this.ui.showContext('brook', { i, line });
  },
  stopTune() { for (const t of this.tuneT ?? []) clearTimeout(t); this.tuneT = []; },
  playTune(notes) {
    this.stopTune(); let at = 80; const step = this.audio.eighth * 1000 || 470;
    notes.forEach(([gap, i, n], k) => { if (k) at += Math.min(gap, 3) * step; this.tuneT.push(setTimeout(() => { this.audio.waterChime(n); if (this.game.state.brook?.bells[i] !== undefined) this.world.brook?.rings.set(i, 1); this.ui.ctx?.querySelectorAll?.('.tune.theirs i')[k]?.animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(4px)' }, { transform: 'translateY(0)' }], 260); }, at)); });
  },
  mailCard() { const g = this.game, m = mailNow(g.state); if (!m) return null; if (readIt(g)) { this.playTune(m.theirs); this.save(); this.ui.refreshGoal(); } return { m, l: letterOf(m, g.state.brook.told), told: g.state.brook.told }; },
  // ---------- Their tune, your brook (a visit, or a greeting)
  theirTune() { const t = tuneOf(this.game), n = this.game.state.forestName; return { notes: t, had: this.home?.state.tunes?.some((q) => q.name === n && sameTune(q.notes, t)) }; },
  takeTune() { if (!this.home) return; const t = tuneOf(this.game); if (keepTune(this.home.state, this.game.state.forestName, t)) { saveGame(this.home.state); this.hearTune(t); this.haptic('success'); } this.ui.showContext('brook', { i: this.game.state.brook.spring }); },
  hearTune(notes) { this.playTune(notes.map(([g, n]) => [g, -1, n])); },
  // ---------- Boats
  launch(ride = true, kind = null) {
    const g = this.game, o = g.fleet.launch(kind ?? VESSEL[g.season.id].id);
    if (!o) { this.ui.toastNote(lengthOf(g.state.brook) ? 'There is hardly room for one more just now' : 'The water has nowhere to go yet'); return; }
    this.audio.plop(0.7); this.haptic('light'); if (ride) { this.ui.hideContext(); this.world.riding = o; } this.save();
  },
  // How near the brook is, for the sound of it.
  brookNear(p) {
    const b = this.game.state.brook; if (!b) return 0; if ((this.brookT = (this.brookT ?? 0) - 1) > 0) return this.brookN;
    this.brookT = 20; const W = this.game.terrain.W; let d = 99; for (const i of bedOf(b).keys()) d = Math.min(d, Math.hypot(i % W + 0.5 - p.x, Math.floor(i / W) + 0.5 - p.z)); return this.brookN = Math.max(0, 0.8 - d / 6);
  },
  toldSpring() { const b = this.game.state.brook, W = this.game.terrain.W; this.ui.tell('answer', SPRING.kicker, SPRING.title, SPRING.line, { still: () => !this.game.state.brook?.met }); this.world.particles.sparkle(this.world.spot(b.spring % W + 0.5, Math.floor(b.spring / W) + 0.5, 0.3), '#cfeef0', 24); this.audio.plop(0.9); this.audio.plop(0.5, 0.2); },
};
