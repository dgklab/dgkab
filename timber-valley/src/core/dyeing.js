// At the dye pot, and with the brush (systems/paint.js). A mixin for App.
import { newPot, putIn, stirred, keepPot, paint, unpaint, nameOf, reachOf, whoLivesIn, colourOf } from '../systems/paint.js';
import { POT, THANKS, KNOWN, ANSWERS } from '../data/paint.js';
import { drawPot, middleOf } from '../ui/potDraw.js';
import { middle } from '../systems/turning.js';
import { PATRONS } from '../data/commissions.js';

export const dyeing = {
  goPot(b) { this.stopFishing(); this.stopPlaying(); this.stopChopping(); this.walkNear(b.x, b.z, { type: 'pot', b }); if (!this.path && !this.action) this.startPot(b); },
  startPot(b) {
    const [x, z] = middle(b); if (this.carry) this.setDownLog(); this.select(null);
    // What was in the pot is still in it, for as long as one plays.
    this.potLeft ??= newPot(); this.pot = { b, at: { x, z }, pot: this.potLeft, swirl: 0, speed: 0, ladle: null, t: 0, fed: 0 }; this.ui.showContext('pot', this.pot);
  },
  stopPot() { if (!this.pot) return; this.pot = null; this.world.character.work = null; if (this.ui.ctx?.dataset.kind === 'pot') this.ui.hideContext(); },
  potDo(what, id) {
    const l = this.pot; if (!l) return;
    if (what === 'put' && putIn(this.game, l.pot, id)) { this.audio.plop(0.5); this.haptic('light'); this.save(); }
    if (what === 'pour') { this.potLeft = l.pot = newPot(); this.audio.plop(0.9); }
    if (what === 'ready') { const q = keepPot(this.game, l.pot); if (!q) return; this.potLeft = null; this.stopPot(); this.audio.pickup(3); this.haptic('success'); this.save(); this.startPainting(q.c); return; }
    this.ui.showContext('pot', l);
  },
  potTouch(canvas, e, down) {
    const l = this.pot, r = canvas.getBoundingClientRect(); if (!l) return; const x = e.clientX - r.left, y = e.clientY - r.top, [cx, cy, R] = middleOf(r.width, r.height), a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy), k = Math.min(1, R * 0.8 / Math.max(1, d));
    if (!down && l.last !== null && d > 8) { let q = a - l.last; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; this.stir(q); }
    l.last = d > 8 ? a : null; l.ladle = { x: cx + (x - cx) * k, y: cy + (y - cy) * k };
  },
  stir(q) {
    const l = this.pot; if (Math.abs(q) > 1.6) return; l.speed += (q * 9 - l.speed) * 0.25; l.fed += Math.abs(q); if (l.pot.of.length) l.pot.turns += Math.abs(q) / (Math.PI * 2);
    if (l.fed > 2.4) { l.fed = 0; this.audio.slosh(); this.haptic('light'); }
    const b = this.ui.ctx?.querySelector('[data-do=ready]'); if (b) b.disabled = !stirred(l.pot);
  },
  updatePot(dt) {
    const l = this.pot; if (!l) return; const c = this.world.character, p = this.game.state.player;
    if (this.path || this.action || this.chopping || this.mode !== 'normal' || this.ui.panel || this.ui.ctx?.dataset.kind !== 'pot') { this.stopPot(); return; }
    c.targetHeading = Math.atan2(l.at.x - p.x, l.at.z - p.z); c.work = l.ladle ? 'stir' : null; c.tapped = false;
    l.t += this.settings.reducedMotion ? dt * 0.2 : dt; l.speed *= Math.exp(-dt * 1.1); l.swirl += l.speed * dt * (this.settings.reducedMotion ? 0.3 : 1);
    const canvas = this.ui.ctx.querySelector('canvas'); if (canvas) drawPot(canvas, l.pot, l.swirl, l.ladle, l.t);
  },
  // ---------- With the brush
  startPainting(c = null) {
    const pots = this.game.state.paint.pots; if (!pots.length) return; this.exitMode(); this.select(null); this.mode = 'paint'; this.past = []; this.brush = c ?? this.brush ?? pots.at(-1).c; if (this.brush !== 'bare' && !pots.some((q) => q.c === this.brush)) this.brush = pots.at(-1).c; this.renderPaintBar();
  },
  renderPaintBar(msg = '', bad = false) {
    const pots = this.game.state.paint.pots, sw = (c, name) => `<button data-m="colour" data-c="${c}" role="radio" aria-checked="${c === this.brush}" aria-label="${this.escape(name)}"><i style="${c === 'bare' ? '' : `background:${c}`}" class="${c === 'bare' ? 'bare' : ''}"></i></button>`;
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">Paint</span><span class="modebar-h${bad ? ' bad' : ''}" role="status">${this.escape(msg || POT.bar)}</span></div>
      <div class="chimes swatches" role="radiogroup" aria-label="Which colour">${pots.map((q) => sw(q.c, `Paint of ${nameOf(q)}`)).join('')}${sw('bare', 'Bare wood')}</div>
      <div class="modebar-row"><button class="pill" data-m="back" ${this.past.length ? '' : 'disabled'}>Undo</button><span class="spacer"></span><button class="pill go" data-m="done">Done</button></div>`, (m, el) => {
      if (m === 'done') this.exitMode();
      if (m === 'back') { const was = this.past.pop(); if (was) { unpaint(this.game, was); this.audio.brush(); this.save(); } this.renderPaintBar(); }
      if (m === 'colour') { this.brush = el.dataset.c; this.audio.brush(); const q = pots.find((o) => o.c === this.brush); this.renderPaintBar(q ? `Of ${nameOf(q)}` : 'Bare wood, as it was'); }
    });
  },
  paintTap(hit) {
    const piece = hit?.kind === 'module', what = piece ? hit.module : hit?.kind === 'building' ? hit.building : null, c = this.brush === 'bare' ? null : this.brush;
    if (!what || !reachOf(this.game.state, what, piece).length) { this.renderPaintBar(what ? POT.not : '', !!what); return; }
    const was = paint(this.game, what, piece, c); if (!was) { this.renderPaintBar('It has that colour already'); return; }
    this.past.push(was); if (this.past.length > 40) this.past.shift(); this.audio.brush(); this.haptic('medium'); this.save();
    const V = this.world.character.group.position.constructor; for (const b of was.all.slice(0, 6)) this.world.particles.chipsBurst(new V(b.x + 0.5, this.game.heightAt(b.x + 0.5, b.z + 0.5) + 0.9, b.z + 0.5), c ?? '#d9b98a', 5, new V(0, 0, 0), 0.5);
    const who = piece || !c ? null : whoLivesIn(this.game.state, what), first = this.past.length === 1;
    this.renderPaintBar(who && THANKS[who] ? `${PATRONS[who].name.replace('Old ', '')}: “${THANKS[who]}”` : first ? POT.brush : '');
  },
  paintedToo({ who, building }) { this.ui.tell('friends', 'This morning', `${PATRONS[who].name.replace('Old ', '')} has painted as well`, `“${ANSWERS[who].line}”`); this.world.particles.sparkle(this.world.spot(building.x + 1, building.z + 1, 1.2), building.paint, 14); this.save(); },
  knownBy({ word }) { this.ui.tell('friends', KNOWN.kicker, KNOWN.title, KNOWN.line.replace('{word}', word)); this.save(); },
  potColour() { return this.pot ? colourOf(this.pot.pot) : null; },
};
