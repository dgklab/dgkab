// The title screen: the picture (world/titleScene.js), the world you were in
// last, all your other worlds, and the start of a new one.
import { TitleScene } from '../world/titleScene.js';
import { lightFor, LIGHTS } from '../core/yard.js';
import { nameNext } from '../data/forestNames.js';
import { worldPicture } from './worldPicture.js';
import { wordsOf, since } from '../core/summary.js';
import { listWorlds, openWorld, makeWay, copyWorld, removeWorld, bringWorld, roomForWorld, loadGame, saveSettings, MAX_WORLDS } from '../core/storage.js';
import { createNewState, importSave } from '../core/state.js';
import { FORESTERS, hasLook, lookOf } from '../data/look.js';
import { Choosing } from '../world/choosing.js';
import { cleanName } from '../data/legend.js';
import { VERSION } from '../data/version.js';
import { loadedTo, loadingDone } from './loading.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FIRST = 'Stillwood Valley';

export class Title {
  constructor(app) {
    this.app = app; this.boot = document.querySelector('#boot'); this.inner = this.boot.querySelector('.boot-inner');
    this.menu = document.createElement('div'); this.menu.className = 'title-form';
    this.boot.querySelector('#boot-msg').replaceWith(this.menu);
    this.menu.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && !this.gone) this.go(b.dataset.go, b.dataset.id, b); });
    // What somebody writes themselves is never replaced by a suggestion on its way in.
    this.menu.addEventListener('input', (e) => { if (e.target.id === 'forest-name') { clearTimeout(this.naming); e.target.classList.remove('goes', 'comes'); } });
    this.menu.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') this.go(this.view === 'who' ? 'begin' : 'who'); if (e.key === 'Escape' && this.view !== 'home') this.show('home'); });
    this.boot.addEventListener('click', (e) => {
      if (this.hurry) return this.hurry(); // a tap on the way in is a wish to be there
      if (this.gone) return;
      this.listen(); if (e.target.closest('button')) this.app.audio?.ui(); else if (!this.menu.contains(e.target)) this.scene?.hello();
    });
    this.note = ''; this.shown = []; this.forest = this.another();
    this.worlds = listWorlds();
  }

  another() { const n = nameNext(this.shown); this.shown.push(n); return n; }
  // Sound may only begin inside a tap: with the first one here, the same wind,
  // water and tune begin that go on in the valley.
  listen() {
    if (this.app.audio) return; this.app.wakeAudio(); this.app.audio?.rise(2.5);
  }
  hear(dt) {
    const a = this.app.audio, c = this.scene; if (!a?.started) return; const night = c.light === 'night' ? 1 : c.light === 'dusk' ? 0.55 : 0;
    a.update(dt, { sky: null, night, weather: c.rain ? 'rain' : 'clear', season: c.season, place: 'vale', company: false, waterNear: 0.4, fireNear: c.rain ? 0.2 : 0.45, chimesNear: 0, birds: 1, onOwl: () => {} });
  }

  picture() {
    const w = this.worlds.find((x) => !x.broken), q = new URLSearchParams(location.search).get('sky'), light = LIGHTS.includes(q) ? q : lightFor(w?.t), holder = document.createElement('div');
    holder.className = 'title-scene'; this.boot.prepend(holder);
    // All of it is shown at once: the loading screen stays until the picture has been
    // drawn and the lettering is here. If either is very late, one can begin without it.
    let shown = false; const show = () => { if (shown) return; shown = true; clearTimeout(late); loadingDone(() => this.expect()); }, late = setTimeout(show, 15000);
    const letters = document.fonts?.load('16px "Chelsea Market"').catch(() => {});
    setTimeout(() => {
      if (this.gone) return;
      try {
        this.scene = new TitleScene(holder, { season: w?.season ?? 'summer', light, rain: w?.rain || q === 'rain', look: this.app.settings, cat: w ? w.cat : 'ginger', ...(w?.yard && { yard: w.yard }), still: !!this.app.settings.reducedMotion, plain: this.app.settings.quality === 'low' });
        this.scene.onTick = (dt) => this.hear(dt); this.boot.dataset.light = light;
        this.clear(); this.onSize = () => this.clear(); window.addEventListener('resize', this.onSize);
        loadedTo(0.88);
        // The first frame draws it, and takes its time; the one after that has it on the screen.
        requestAnimationFrame(() => { this.scene?.settled(); holder.classList.add('on'); requestAnimationFrame(async () => { await letters; show(); }); });
      } catch (e) { console.warn('title picture', e); holder.remove(); show(); }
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
    if (!w) return `${this.fields()}<button class="btn-primary" data-go="who">Begin your story</button>
      <div class="title-row">${this.worlds.length ? '<button class="title-link" data-go="show" data-id="list">Your worlds</button>' : ''}<button class="title-link" data-go="show" data-id="bring">Import saved world</button></div>
      <p class="title-note">Best enjoyed with sound</p>`;
    return `<button class="title-go" data-first data-go="continue" data-id="${w.key}">${worldPicture(w, lightFor(w.t))}<span><small>Continue your story</small><b>${esc(w.name)}</b><i>${w.forester ? `${esc(w.forester)} · ` : ''}${esc(wordsOf(w))}</i>${w.next ? `<em class="next">${esc(w.next)}</em>` : ''}</span></button>
      <div class="title-two"><button class="title-soft" data-go="show" data-id="list">Your worlds${others > 0 ? ` <em>${this.worlds.length}</em>` : ''}</button><button class="title-soft" data-go="new">New world</button></div>
      <p class="title-note">${esc(w.name)} was saved ${esc(since(w.savedAt))} · ${VERSION}</p>`;
  }
  fields() {
    return `<label for="forest-name">Every forest has a name. What’s yours?</label><div class="title-name"><input id="forest-name" maxlength="40" value="${esc(this.forest)}" autocomplete="off"><button data-go="name" aria-label="Suggest another name" title="Suggest another name"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-12 14M5 19l7-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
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
    return `<div class="title-card"><h2>A new world</h2>${full ? `<p>There is room for ${MAX_WORLDS} worlds on this device. Remove one you have finished with first.</p><button class="btn-primary" data-first data-go="show" data-id="list">Your worlds</button>` : `${this.fields()}<button class="btn-primary" data-go="who">Begin your story</button><p>Your other worlds stay as they are.</p>`}<button class="btn-ghost" data-go="back">Back</button></div>`;
  }
  list() {
    const row = (w) => (w.broken ? `<li class="world"><span class="world-t"><b>A world that cannot be read</b><i>Its save is damaged</i></span><span class="world-b"><button data-go="remove" data-id="${w.key}">Remove</button></span></li>`
      : `<li class="world">${worldPicture(w, lightFor(w.t))}<span class="world-t"><b>${esc(w.name)}</b><i>${esc(wordsOf(w))}</i><i>${w.place === 'vale' ? '' : `In the ${esc(w.placeName.replace(/^The /, ''))} · `}${esc(since(w.savedAt))}</i></span>
        <span class="world-b"><button class="play" data-go="continue" data-id="${w.key}" aria-label="Play ${esc(w.name)}">Play</button><button data-go="copy" data-id="${w.key}" aria-label="Copy ${esc(w.name)}">Copy</button><button data-go="remove" data-id="${w.key}" aria-label="Remove ${esc(w.name)}">Remove</button></span></li>`);
    return `<div class="title-card wide"><h2>Your worlds</h2><p role="status">${esc(this.note || `${this.worlds.length} of ${MAX_WORLDS}. They save themselves, on this device.`)}</p>
      <ul>${this.worlds.map(row).join('')}</ul>
      <div class="title-two"><button class="btn-quiet" data-go="new">New world</button><button class="btn-quiet" data-go="show" data-id="bring">Import a world</button></div><button class="btn-ghost" data-first data-go="back">Back</button></div>`;
  }
  bring() {
    return `<div class="title-card"><h2>Import a saved world</h2><p>In the other game, open Settings › Saves and tap Copy save. Then paste it here. Nothing you have is replaced.</p>
      <textarea id="bring-box" data-first aria-label="Save string" placeholder="Paste the save here"></textarea><p role="alert">${esc(this.note)}</p>
      <button class="btn-primary" data-go="bringit">Import</button><button class="btn-ghost" data-go="back">Back</button></div>`;
  }

  go(what, id, b) {
    if (what === 'show') return this.show(id);
    if (what === 'back') return this.show('home');
    if (what === 'who') { const i = this.menu.querySelector('#forest-name'); clearTimeout(this.naming); if (i) this.forest = i.classList.contains('goes') ? i.dataset.next : i.value; this.app.haptic?.('light'); return this.show('who', false); }
    if (what === 'pick') return this.pick(+id);
    if (what === 'new') { this.show('new'); return; }
    if (what === 'name') { // one name drifts off and the next comes in
      const i = this.menu.querySelector('#forest-name'), n = this.forest = this.another(); this.app.haptic?.('light'); b?.classList.remove('turn'); void b?.offsetWidth; b?.classList.add('turn');
      if (this.app.settings.reducedMotion) i.value = n; else { i.classList.remove('comes'); i.classList.add('goes'); clearTimeout(this.naming); i.dataset.next = n; this.naming = setTimeout(() => { i.value = n; i.classList.replace('goes', 'comes'); }, 170); }
      return;
    }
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
    if (what === 'continue') return this.leave(async (seen) => {
      const ready = openWorld(id) ? await this.app.prepare(...this.present()) : null;
      if (!ready) { this.app.stage = null; this.note = 'That world could not be opened.'; return this.show('list'); }
      await seen; this.app.start(ready.state, ready.fromBackup, false, ready); return true;
    }, b);
    if (what === 'begin') return this.leave(async (seen) => {
      const name = (this.forest ?? '').trim().slice(0, 40) || FIRST;
      const forester = cleanName(this.menu.querySelector('#forester-name')?.value) || (this.picked && this.picked.id !== 'own' ? this.picked.name : '');
      if (!makeWay()) return this.show('new');
      const ready = await this.app.prepare(...this.fresh()), s = ready.state;
      s.forestName = name; s.forester = forester; s.createdAt = s.savedAt = Date.now();
      if (this.picked && this.picked.id !== 'own') Object.assign(this.app.settings, this.picked.look);
      ready.world.character.setLook(this.app.settings); this.app.settings.forester = forester; saveSettings(this.app.settings);
      await seen; this.app.start(s, false, true, ready); return true;
    }, this.menu.querySelector('.btn-primary'));
  }

  // Into the world. The words fade, the sign is drawn up, and the picture goes
  // up to the forester by the fire; the game opens close to the same forester
  // (App.arrive), so that one never sees the seam. A tap hurries it along.
  leave(start, b) {
    this.gone = true; this.app.tapped = performance.now(); this.listen(); this.app.haptic?.('medium');
    const own = this.view === 'who', slow = this.scene?.renderer && !this.app.settings.reducedMotion && !this.scene.still;
    if (own && this.picked) this.scene?.wear(this.picked.look ?? {});
    b?.setAttribute('aria-busy', 'true'); this.people?.choose(-1);
    // Only said when there is something to wait for.
    const late = setTimeout(() => { if (b?.matches('.btn-primary') && !slow) b.textContent = 'Growing the forest…'; b?.classList.add('busy'); }, 250);
    if (slow) { this.boot.classList.add('leaving'); this.app.audio?.leaving(); }
    const seen = slow ? this.scene.enter() : Promise.resolve(); this.hurry = null;
    if (slow) setTimeout(() => { if (this.gone) this.hurry = () => { this.app.hurried = true; this.scene.enter(); }; }, 300); // not the tap that began it
    requestAnimationFrame(() => setTimeout(async () => {
      let ok = false;
      try { ok = await start(seen); } catch (e) { console.error(e); this.note = 'Something went wrong on the way in. Please try again.'; this.app.stage = null; this.show('list'); }
      clearTimeout(late); this.hurry = null;
      if (ok === true) this.scene?.stop();
      if (ok === true) setTimeout(() => { this.scene?.dispose(); this.people?.dispose(); }, 1400);
      else { this.gone = false; this.boot.classList.remove('leaving'); this.scene?.back(); }
    }, 30));
  }
}
