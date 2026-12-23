// The title screen: the picture (world/titleScene.js), the world you were in
// last, all your other worlds, and the start of a new one.
import { TitleScene, lightFor } from '../world/titleScene.js';
import { worldPicture } from './worldPicture.js';
import { wordsOf, since } from '../core/summary.js';
import { listWorlds, openWorld, makeWay, copyWorld, removeWorld, bringWorld, roomForWorld, loadGame, saveSettings, MAX_WORLDS } from '../core/storage.js';
import { createNewState, importSave } from '../core/state.js';
import { FORESTERS, hasLook, lookOf } from '../data/look.js';
import { Choosing } from '../world/choosing.js';
import { cleanName } from '../data/legend.js';
import { VERSION } from '../data/version.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FIRST = 'Stillwood Valley';
const NAMES = ['Mossy Hollow', 'Lantern Woods', 'Birchwater', 'Quiet Pines', 'Heron’s Rest', 'Amber Glade', 'Fernlight', 'Cedar Bend', 'Snowberry Vale', 'Oxbow Wood', 'Thistledown', 'Kettle Lake', 'Larkspur Hill', 'Embers End', 'Willow Reach', 'Stillwater'];

export class Title {
  constructor(app) {
    this.app = app; this.boot = document.querySelector('#boot'); this.inner = this.boot.querySelector('.boot-inner');
    this.menu = document.createElement('div'); this.menu.className = 'title-form';
    this.boot.querySelector('#boot-msg').replaceWith(this.menu);
    this.menu.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && !this.gone) this.go(b.dataset.go, b.dataset.id, b); });
    this.menu.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') this.go(this.view === 'who' ? 'begin' : 'who'); if (e.key === 'Escape' && this.view !== 'home') this.show('home'); });
    this.boot.addEventListener('click', (e) => { if (!this.gone && !this.menu.contains(e.target)) this.scene?.hello(); });
    this.note = '';
    this.worlds = listWorlds();
  }

  picture() {
    const w = this.worlds.find((x) => !x.broken), holder = document.createElement('div');
    holder.className = 'title-scene'; this.boot.prepend(holder);
    // The words come first; the picture fades in behind them.
    setTimeout(() => {
      if (this.gone) return;
      try {
        this.scene = new TitleScene(holder, { season: w?.season ?? 'summer', light: lightFor(w?.t), look: this.app.settings, cat: w ? w.cat : 'ginger', still: !!this.app.settings.reducedMotion, plain: this.app.settings.quality === 'low' });
        this.clear(); this.onSize = () => this.clear(); window.addEventListener('resize', this.onSize);
        requestAnimationFrame(() => holder.classList.add('on'));
        setTimeout(() => this.expect(), 700);
      } catch (e) { console.warn('title picture', e); holder.remove(); this.expect(); }
    }, 60);
  }

  // On an upright screen the yard in the picture stands above the words.
  clear() {
    if (!this.scene || this.gone || this.view !== 'home') return;
    const at = this.boot.getBoundingClientRect(), top = this.menu.offsetTop + this.inner.offsetTop;
    this.scene.clear(at.width < at.height ? (top - 6) / at.height : null);
  }

  // Begin on the world that will most likely be asked for (App.prepare).
  expect() {
    if (this.gone || document.hidden) return;
    const quietly = (p) => p.catch((e) => { console.warn('getting ready', e); this.app.stage = null; });
    const w = this.worlds.find((x) => !x.broken);
    if (this.view !== 'new' && w?.current) quietly(this.app.prepare(...this.present()));
    else if (!w || this.view === 'new') quietly(this.app.prepare(...this.fresh()));
  }
  // The world as it was saved, just now: another window may have played it since,
  // and one that has waited for long is made again, so that no growing is lost.
  present() {
    const w = listWorlds().find((x) => x.current);
    return [`${w?.name} ${w?.seed} ${w?.savedAt} ${Math.floor(Date.now() / 6e5)}`, () => { const saved = loadGame(); return saved && { ...saved, fresh: false }; }];
  }
  fresh() { return ['new', () => ({ state: createNewState(), fromBackup: false, fresh: true })]; }

  show(view, focus = true) {
    this.people?.dispose(); this.people = null;
    this.view = view; this.worlds = listWorlds();
    this.boot.dataset.view = view;
    this.menu.innerHTML = this[view]();
    this.note = ''; this.clear(); if (view === 'who') this.meet();
    if (view === 'new' && this.scene) setTimeout(() => this.expect(), 300);
    if (focus) (this.menu.querySelector('[data-first]') ?? this.menu.querySelector('button'))?.focus({ preventScroll: true });
  }

  home() {
    const [w] = this.worlds.filter((x) => !x.broken), others = this.worlds.length - 1;
    if (!w) return `${this.fields()}<button class="btn-primary" data-go="who">Begin</button>
      <div class="title-row">${this.worlds.length ? '<button class="title-link" data-go="show" data-id="list">Your worlds</button>' : ''}<button class="title-link" data-go="show" data-id="bring">Bring a world from elsewhere</button></div>
      <p class="title-note">Best with sound. Tap trees to fell them, the ground to walk; drag to look around.</p>`;
    return `<button class="title-go" data-first data-go="continue" data-id="${w.key}">${worldPicture(w, lightFor(w.t))}<span><small>Continue${w.forester ? ` as ${esc(w.forester)}` : ''}</small><b>${esc(w.name)}</b><i>${esc(wordsOf(w))}</i>${w.next ? `<em class="next">${esc(w.next)}</em>` : ''}</span></button>
      <div class="title-two"><button class="title-soft" data-go="show" data-id="list">Your worlds${others > 0 ? ` <em>${this.worlds.length}</em>` : ''}</button><button class="title-soft" data-go="new">New world</button></div>
      <p class="title-note">${esc(w.name)} was saved ${esc(since(w.savedAt))} · ${VERSION}</p>`;
  }
  fields() {
    return `<label for="forest-name">Name your forest</label><div class="title-name"><input id="forest-name" maxlength="40" value="${esc(this.forest || FIRST)}" autocomplete="off"><button data-go="name" aria-label="Suggest another name" title="Suggest another name"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 0 1 14-4.6L20 8M20 3v5h-5M20 13a8 8 0 0 1-14 4.6L4 16M4 21v-5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
  }
  // Who is coming? Two people, or the one you have made your own.
  who() {
    return `<div class="who"><h2>Who is coming home?</h2>
      <div class="who-two" role="group" aria-label="Your forester"><div class="who-stage"></div>${this.sorts().map((f, i) => `<button data-go="pick" data-id="${i}" aria-pressed="false"><b>${f.name}</b></button>`).join('')}</div>
      <p class="who-line" role="status"></p>
      <label for="forester-name">Name your forester</label><div class="title-name"><input id="forester-name" maxlength="24" value="${esc(this.app.settings.forester ?? '')}" placeholder="Anything you like" autocomplete="off"></div>
      <button class="btn-primary" data-go="begin">Walk in</button><button class="title-link" data-go="back">Back</button></div>`;
  }
  // The two, and first the one you already have, if you ever changed anything.
  sorts() { const st = this.app.settings; return [...(hasLook(st) ? [{ id: 'own', name: 'As before', line: 'The one you made. Nothing is changed.', look: lookOf(st) }] : []), ...FORESTERS]; }
  meet() {
    const list = this.sorts(), at = this.menu.querySelector('.who-stage');
    try { this.people = new Choosing(at, list.map((f) => f.look), { still: !!this.app.settings.reducedMotion }); } catch (e) { console.warn('the two', e); this.menu.querySelector('.who-two').classList.add('plain'); }
    // Neither is the one that is meant: which of the two stands in front is by chance.
    this.pick(list[0].id === 'own' ? 0 : Math.floor(Math.random() * list.length));
  }
  pick(i) {
    this.picked = this.sorts()[i]; this.people?.choose(i);
    this.menu.querySelectorAll('[data-go=pick]').forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.classList.toggle('on', j === i); });
    this.menu.querySelector('.who-line').textContent = this.picked.line;
    // Their name is what one gets if one writes nothing. A name of one's own is left alone.
    const own = this.picked.id === 'own', field = this.menu.querySelector('#forester-name');
    field.placeholder = own ? 'Anything you like' : this.picked.name;
    if (!own && FORESTERS.some((f) => f.name === field.value && f !== this.picked)) field.value = '';
  }
  new() {
    const full = !roomForWorld();
    return `<div class="title-card"><h2>A new world</h2>${full ? `<p>There is room for ${MAX_WORLDS} worlds on this device. Remove one you have finished with first.</p><button class="btn-primary" data-first data-go="show" data-id="list">Your worlds</button>` : `${this.fields()}<button class="btn-primary" data-go="who">Begin</button><p>Your other worlds stay as they are.</p>`}<button class="btn-ghost" data-go="back">Back</button></div>`;
  }
  list() {
    const row = (w) => (w.broken ? `<li class="world"><span class="world-t"><b>A world that cannot be read</b><i>Its save is damaged</i></span><span class="world-b"><button data-go="remove" data-id="${w.key}">Remove</button></span></li>`
      : `<li class="world">${worldPicture(w, lightFor(w.t))}<span class="world-t"><b>${esc(w.name)}</b><i>${esc(wordsOf(w))}</i><i>${w.place === 'vale' ? '' : `In the ${esc(w.placeName.replace(/^The /, ''))} · `}${esc(since(w.savedAt))}</i></span>
        <span class="world-b"><button class="play" data-go="continue" data-id="${w.key}" aria-label="Play ${esc(w.name)}">Play</button><button data-go="copy" data-id="${w.key}" aria-label="Copy ${esc(w.name)}">Copy</button><button data-go="remove" data-id="${w.key}" aria-label="Remove ${esc(w.name)}">Remove</button></span></li>`);
    return `<div class="title-card wide"><h2>Your worlds</h2><p role="status">${esc(this.note || `${this.worlds.length} of ${MAX_WORLDS}. They save themselves, on this device.`)}</p>
      <ul>${this.worlds.map(row).join('')}</ul>
      <div class="title-two"><button class="btn-quiet" data-go="new">New world</button><button class="btn-quiet" data-go="show" data-id="bring">Bring a world</button></div><button class="btn-ghost" data-first data-go="back">Back</button></div>`;
  }
  bring() {
    return `<div class="title-card"><h2>Bring a world</h2><p>In the other game, open Settings › Saves and tap Copy save. Then paste it here. Nothing you have is replaced.</p>
      <textarea id="bring-box" data-first aria-label="Save string" placeholder="Paste the save here"></textarea><p role="alert">${esc(this.note)}</p>
      <button class="btn-primary" data-go="bringit">Bring it here</button><button class="btn-ghost" data-go="back">Back</button></div>`;
  }

  go(what, id, b) {
    if (what === 'show') return this.show(id);
    if (what === 'back') return this.show('home');
    if (what === 'who') { this.forest = this.menu.querySelector('#forest-name')?.value; return this.show('who', false); }
    if (what === 'pick') return this.pick(+id);
    if (what === 'new') { this.show('new'); return; }
    if (what === 'name') { const i = this.menu.querySelector('#forest-name'), left = NAMES.filter((n) => n !== i.value); i.value = left[Math.floor(Math.random() * left.length)]; return; }
    if (what === 'copy') { const ok = copyWorld(id); this.note = ok ? 'Copied. The two go their own ways from here.' : `There is room for ${MAX_WORLDS} worlds. Remove one first.`; return this.show('list'); }
    if (what === 'remove') {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Remove it?'; b.classList.add('sure'); return; }
      removeWorld(id); this.note = 'Removed. A copy is kept for now, under Settings › Earlier copies.';
      return this.show(listWorlds().length ? 'list' : 'home');
    }
    if (what === 'bringit') {
      const text = this.menu.querySelector('#bring-box').value;
      let s = null; try { s = importSave(text); } catch { /* told below */ }
      const name = s && bringWorld(s);
      this.note = name ? `${name} is here now.` : s ? `There is room for ${MAX_WORLDS} worlds. Remove one first.` : 'That is not a save from this game. Copy the whole text and try again.';
      return this.show(name ? 'list' : 'bring');
    }
    if (what === 'continue') return this.leave(async () => {
const ready = openWorld(id) ? await this.app.prepare(...this.present()) : null;
      if (!ready) { this.app.stage = null; this.note = 'That world could not be opened.'; return this.show('list'); }
      this.app.start(ready.state, ready.fromBackup, false, ready); return true;
    }, b);
    if (what === 'begin') return this.leave(async () => {
      const name = (this.forest || FIRST).trim().slice(0, 40) || FIRST;
      const forester = cleanName(this.menu.querySelector('#forester-name')?.value) || (this.picked && this.picked.id !== 'own' ? this.picked.name : '');
      if (!makeWay()) return this.show('new');
      const ready = await this.app.prepare(...this.fresh()), s = ready.state;
      s.forestName = name; s.forester = forester; s.createdAt = s.savedAt = Date.now();
      if (this.picked && this.picked.id !== 'own') Object.assign(this.app.settings, this.picked.look);
      ready.world.character.setLook(this.app.settings); this.app.settings.forester = forester; saveSettings(this.app.settings);
      this.app.start(s, false, true, ready); return true;
    }, this.menu.querySelector('.btn-primary'));
  }

  // Into the world. Growing it takes a moment, so say so first.
  leave(start, b) {
    this.gone = true; this.scene?.stop(); this.people?.choose(-1); this.app.tapped = performance.now();
    // Sound may only begin inside the tap itself.
    this.app.wakeAudio();
    b?.classList.add('busy'); b?.setAttribute('aria-busy', 'true');
    // Only said when there is something to wait for.
    const late = setTimeout(() => { if (b?.matches('.btn-primary')) b.textContent = 'Growing the forest…'; }, 250);
    requestAnimationFrame(() => setTimeout(async () => {
      let ok = false;
      try { ok = await start(); } catch (e) { console.error(e); this.note = 'Something went wrong on the way in. Please try again.'; this.app.stage = null; this.show('list'); }
      clearTimeout(late);
      if (ok === true) setTimeout(() => { this.scene?.dispose(); this.people?.dispose(); }, 1400);
      else this.gone = false;
    }, 30));
  }
}
