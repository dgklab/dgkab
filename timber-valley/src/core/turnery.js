// Standing at the lathe (systems/lathe.js): what the finger does there.
// A mixin for App, like leading.js.
import { begin, cut, begun, finish, codeOf } from '../systems/lathe.js';
import { PLACES, THICK, THIN, TAKERS, toneOf } from '../data/lathe.js';
import { drawLathe, drawThing, EDGE } from '../ui/latheDraw.js';
import { sendPart, letStand, pairNow, noteOf } from '../systems/pair.js';
import { PAIR, BECAME } from '../data/pair.js';
import { isTurned, middle } from '../systems/turning.js';

export const turnery = {
  goLathe(b) {
    this.stopFishing(); this.stopPlaying(); this.stopChopping(); this.walkNear(b.x, b.z, { type: 'lathe', b }); if (!this.path && !this.action) this.startLathe(b);
  },
  startLathe(b) {
    const [x, z] = middle(b); if (this.carry) this.setDownLog(); this.select(null); this.lathe = { b, at: { x, z }, piece: null, spin: 0, pace: 0, curls: [], tool: null, k: 8, done: false, brook: isTurned(this.game.state, b) };
    this.ui.showContext('lathe', this.lathe);
  },
  stopLathe() { if (!this.lathe) return; this.lathe = null; this.world.character.work = null; if (this.ui.ctx?.dataset.kind === 'lathe') this.ui.hideContext(); },
  latheDo(what, to) {
    const l = this.lathe; if (!l) return;
    if (what === 'wood') { l.piece = begin(to); l.done = false; this.audio.setDown(); }
    if (what === 'again') { l.piece = begin(l.piece.w); l.done = false; this.audio.setDown(); }
    if (what === 'other') l.piece = null;
    if (what === 'ready' && begun(l.piece)) { l.done = true; l.tool = null; this.audio.pickup(3); this.haptic('light'); }
    if (what === 'more') l.done = false;
    if (what === 'down') {
      const q = sendPart(this.game, l.piece); if (!q) return; this.stopLathe(); this.game.fleet.launch('sail', true); this.audio.plop(0.7); this.haptic('success'); this.save();
      this.ui.tell('friends', 'Down the brook', PAIR.sent.title, PAIR.sent.line); return;
    }
    if (what === 'give') {
      const q = finish(this.game, l.piece, to || null); if (!q) return; this.stopLathe(); this.audio.success(); this.haptic('success'); this.world.character.cheer = 0.8; this.save();
      if (q.who) this.ui.showContext('person', { patron: q.who, line: TAKERS[q.who].thanks, v: this.game.folk.list.find((v) => v.patron === q.who), said: {} }); else this.ui.toastNote('It stands by your cabin now. You do not have to know what it is.'); return;
    }
    this.ui.showContext('lathe', l);
  },
  // Something between two.
  pairBack() { this.ui.tell('friends', PAIR.back.kicker, PAIR.back.title, PAIR.back.line, { still: () => pairNow(this.game.state)?.at === 'home' }); this.audio.plop(0.8); this.save(); },
  pairBecame({ as }) { this.ui.tell('friends', 'This morning', BECAME[as].title, BECAME[as].line); this.save(); },
  pairDo(what, t) {
    if (what === 'next') { const b = this.game.state.buildings.find((q) => q.type === 'lathe'); if (b) { this.ui.hideContext(); this.goLathe(b); } else this.ui.toastNote('It wants a lathe. There is one under Build'); return; }
    if (what === 'stand' && letStand(this.game)) { this.audio.setDown(); this.haptic('success'); this.world.character.cheer = 0.8; this.save(); this.ui.showContext('touch', { ...t, pair: this.game.state.pairs.at(-1) }); }
  },
  // A finger on the log: which place along it, and how far from the middle.
  latheTouch(canvas, e) {
    const l = this.lathe, r = canvas.getBoundingClientRect(); if (!l?.piece || l.done) return; const x = e.clientX - r.left, y = e.clientY - r.top, u = (x - EDGE) / (r.width - EDGE * 2);
    l.tool = { x, y, i: u < -0.02 || u > 1.02 ? -9 : Math.max(0, Math.min(PLACES - 1, Math.floor(u * PLACES))), to: Math.abs(y - r.height * 0.5) / (r.height * 0.44) * THICK };
  },
  latheKey(e) {
    const l = this.lathe; if (!l?.piece || l.done) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) l.k = Math.max(0, Math.min(PLACES - 1, l.k + d)); else if (e.key === 'ArrowDown' || e.key === ' ') { this.shaved(cut(l.piece, l.k, l.piece.r[l.k] - 1, 1), l.k, null); } else return;
    e.preventDefault(); e.currentTarget.setAttribute('aria-valuenow', l.k + 1); e.currentTarget.setAttribute('aria-valuetext', `Place ${l.k + 1} of ${PLACES}, ${Math.round(l.piece.r[l.k])} of ${THICK} thick`); this.latheReady();
  },
  latheReady() { const b = this.ui.ctx?.querySelector('[data-to=ready]'); if (b && this.lathe?.piece) b.disabled = !begun(this.lathe.piece); },
  shaved(off, i, tool) {
    const l = this.lathe; if (off < 0.004) return; l.fed = (l.fed ?? 0) + off; const r = l.piece.r[i];
    if (l.fed > 0.45) {
      l.fed = 0; this.audio.shave(1 - (r - THIN) / (THICK - THIN)); if ((l.felt = (l.felt ?? 0) + 1) % 3 === 0) this.haptic('light');
      if (tool && l.curls.length < 26) l.curls.push({ x: tool.x, y: tool.y, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 60, a: Math.random() * 6, l: 6 + Math.random() * 7, t: 0, c: toneOf(l.piece.w, r + 0.4) });
      if (!this.settings.reducedMotion) { const V = this.world.character.group.position.constructor, { x, z } = l.at; this.world.particles.chipsBurst(new V(x, this.game.heightAt(x, z) + 0.85, z), toneOf(l.piece.w, r), 1, new V(0, 0, 0), 0.4); }
    }
  },
  updateLathe(dt) {
    const l = this.lathe; if (!l) return; const c = this.world.character, p = this.game.state.player;
    if (this.path || this.action || this.chopping || this.mode !== 'normal' || this.ui.panel || this.ui.ctx?.dataset.kind !== 'lathe') { this.stopLathe(); return; }
    c.targetHeading = Math.atan2(l.at.x - p.x, l.at.z - p.z); c.work = l.piece && !l.done ? 'bench' : null; c.tapped = false;
    const canvas = this.ui.ctx.querySelector('canvas'); if (!canvas || !l.piece) return; if (l.done) { if (!l.shown) { l.shown = true; drawThing(canvas, l.piece); } return; } l.shown = false;
    const want = l.brook ? 1 : 0.8; l.pace += (want - l.pace) * Math.min(1, dt * 2); l.spin += dt * l.pace * (this.settings.reducedMotion ? 0.25 : 1.7);
    if (l.tool && l.tool.i >= 0) { this.shaved(cut(l.piece, l.tool.i, l.tool.to, dt, l.brook ? 11 : 8), l.tool.i, l.tool); this.latheReady(); }
    for (const q of l.curls) { q.t += dt * 1.1; q.x += q.vx * dt; q.vy += 260 * dt; q.y += q.vy * dt; q.a += dt * 5; } l.curls = l.curls.filter((q) => q.t < 1);
    drawLathe(canvas, l.piece, l.spin, this.settings.reducedMotion ? [] : l.curls, l.tool);
  },
  latheCode() { return this.lathe?.piece ? codeOf(this.lathe.piece.r) : null; },
};
