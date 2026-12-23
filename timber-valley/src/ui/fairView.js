// A day at a market or a fair, over the whole screen: who has stopped, what
// they say, and what you put into their hands (systems/artisan.js, FairDay).
import { FairDay, crowd, nameOf, voiceOf, worth } from '../systems/artisan.js';
import { FAIRS, GUESTS, PRICES } from '../data/artisan.js';
import { TRADE_LOOK } from '../data/tradeFolk.js';
import { FairScene } from '../world/fairScene.js';
import { itemIcon } from './icons.js';
import { piecePic, voices } from './tradeView.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coin = (n) => `<span class="coin">${itemIcon('coin')}<b>${n}</b></span>`;
export class FairView {
  constructor(app, id, ids) {
    this.app = app; this.day = new FairDay(app.game, id, ids); this.fair = FAIRS[id]; this.phase = 'hello';
    const el = this.el = document.createElement('div'); el.className = `fair${this.fair.night ? ' night' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', this.fair.name);
    el.innerHTML = '<div class="fair-see"></div><div class="fair-say" aria-live="polite"></div>'; app.ui.root.appendChild(el);
    this.say = el.querySelector('.fair-say'); const still = !!app.settings.reducedMotion, who = new Set(crowd(app.game.state, id, this.day.table));
    try { this.scene = new FairScene(el.querySelector('.fair-see'), id, app.settings, { still, passing: GUESTS.filter((g) => !who.has(g.id)).slice(0, 3).map((g) => g.id) }); this.scene.setTable(this.day.table); } catch (e) { console.warn('the fair', e); el.classList.add('plain'); }
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b && !b.disabled) this.press(b.dataset.f, b.dataset.id); });
    this.key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } if (e.key === 'Tab') { const all = [...el.querySelectorAll('button:not([disabled])')], i = all.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === all.length - 1) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0)?.focus(); } } };
    el.addEventListener('keydown', this.key); this.draw();
  }
  head(g) { const n = this.day.again; return `<div class="fair-who"><b>${esc(g.name)}</b><small>${esc(g.role)}${n ? ' · has been here before' : ''}</small></div>`; }
  goods(act) { return `<div class="fair-goods">${this.day.table.map((p) => `<button class="t-piece" data-f="${act}" data-id="${p.id}"><img alt="" src="${piecePic(p)}"><b>${esc(nameOf(p))}</b><small>${voiceOf(p).slice(0, 3).map((q) => q.v).join(', ') || 'silent'}</small></button>`).join('')}</div>`; }
  draw() {
    const d = this.day, g = d.guest; let html = '';
    if (this.phase === 'hello') html = `<h2>${esc(this.fair.name)}</h2><p>${esc(this.fair.line)}</p><div class="b-acts"><button class="pill go" data-f="start">Set out your things</button></div>`;
    else if (this.phase === 'done' || (d.over && this.phase !== 'sold')) html = this.end();
    else if (this.phase === 'ask') html = `${this.head(g)}<p class="q">“${esc(g.says)}”</p>${d.tries ? `<p class="q again">“${esc(g.more)}”</p>` : ''}<small class="fair-tip">${d.tries ? 'One more try. What would you hand over instead?' : 'What do you put into their hands?'}</small>${this.goods('show')}<button class="b-more" data-f="bye">Wish them a good day</button>`;
    else if (this.phase === 'like') { const p = d.shown, w = worth(p, this.app.game.state) * this.fair.purse; html = `${this.head(g)}<p class="q">“${esc(this.line)}”</p><div class="fair-one"><img alt="" src="${piecePic(p)}"><div><b>${esc(nameOf(p))}</b><div class="t-voices">${voices(p)}</div></div></div><div class="fair-price">${Object.entries(PRICES).map(([id, q]) => `<button data-f="sell" data-id="${id}"><b>${esc(q.name)}</b>${coin(Math.max(1, Math.round(w * q.pay)))}<small>${esc(q.note)}</small></button>`).join('')}</div>`; }
    else if (this.phase === 'no') html = `${this.head(g)}<p class="q">“${esc(this.line)}”</p><p>They nod, and go on to the honey. You know a little more about them now.</p><div class="b-acts"><button class="pill go" data-f="next">Next</button></div>`;
    else if (this.phase === 'sold') html = `<div class="fair-who"><b>${esc(this.sold.name)}</b></div><p class="q">“${esc(this.line)}”</p>${this.asked ? `<p class="fair-ask"><b>${esc(this.sold.name)} has something to ask of you.</b> It is written down under People.</p>` : ''}<div class="fair-got">${coin(`+${this.got}`)}</div><div class="b-acts"><button class="pill go" data-f="next">${d.over ? 'Pack up' : 'Next'}</button></div>`;
    this.say.innerHTML = `<div class="fair-top"><span>${this.phase === 'done' || this.phase === 'hello' ? '' : `Visitor ${d.i + (this.phase === 'sold' ? 0 : 1)} of ${d.guests.length}`}</span>${this.phase === 'done' ? '' : `<button class="b-more" data-f="pack">${this.phase === 'hello' ? 'Turn back' : (d.id === 'home' ? 'Close up' : 'Go home')}</button>`}</div>${html}`;
    this.say.scrollTop = 0; (this.say.querySelector('.go') ?? this.say.querySelector('.fair-goods button, .fair-price button'))?.focus({ preventScroll: true });
  }
  end() {
    const d = this.day, n = d.sold.length; this.phase = 'done'; this.scene?.guest(null);
    return `<h2>${n ? (n === 1 ? 'One piece found a home' : `${n} pieces found homes`) : 'A day among people'}</h2>${n ? `<ul class="t-days">${d.log.map((l) => `<li>${esc(GUESTS.find((g) => g.id === l.g).name)} took the ${esc(nameOf(l.p).toLowerCase())}${l.feel === 2 ? ', and held it all the way down the road' : ''}.</li>`).join('')}</ul><div class="fair-got">${coin(`+${d.coins}`)}</div>` : '<p>Nothing sold, and nothing lost. What they said about your things goes home with you.</p>'}${d.table.length && n ? `<p>${d.table.length} ${d.table.length === 1 ? 'piece comes' : 'pieces come'} home again with you.</p>` : ''}<div class="b-acts"><button class="pill go" data-f="home">Home to the valley</button></div>`;
  }
  arrive() { const g = this.day.guest; this.phase = g && this.day.table.length ? 'ask' : 'done'; this.scene?.guest(this.phase === 'ask' ? TRADE_LOOK[g.id] : null); this.draw(); }
  press(a, id) {
    const d = this.day, app = this.app; app.audio.ui();
    if (a === 'start') this.arrive();
    if (a === 'show') { const r = d.show(+id); if (!r) return; this.line = r.say; if (r.feel) { this.phase = 'like'; this.scene?.setTable(d.table, d.shown.id); } else this.phase = r.last ? 'no' : 'ask'; this.draw(); }
    if (a === 'sell') { const g = d.guest, r = d.sell(id); if (!r) return; if (!r.ok) { this.line = r.say; this.draw(); return; } this.sold = g; this.got = r.n; this.asked = r.ask; this.phase = 'sold'; this.line = r.feel === 2 ? 'I will never lend it to anybody.' : 'Thank you. It has a place already.'; this.scene?.setTable(d.table); this.scene?.glad(); app.audio.success(); app.haptic('success'); app.save(); this.draw(); }
    if (a === 'next') { if (this.phase !== 'sold') d.next(); this.arrive(); }
    if (a === 'bye') { d.next(); this.arrive(); }
    if (a === 'pack') { if (this.phase === 'hello' || !d.sold.length) this.close(); else { this.phase = 'done'; this.draw(); } }
    if (a === 'home') this.close();
  }
  close() { this.scene?.dispose(); this.el.remove(); this.app.fairDone(); }
}
