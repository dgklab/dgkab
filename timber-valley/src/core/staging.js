// On the little stage (systems/play.js): you play yourself, more or less.
// A mixin for App.
import { script, endPlay } from '../systems/play.js';
import { PLAY, END } from '../data/play.js';
import { drawStage } from '../ui/stageDraw.js';
import { lookOf } from '../data/look.js';
import { lookOfPerson } from '../data/hedvig.js';

const STICK = { p: '4555554444566654', w: 'birch' };
export const staging = {
  stageUp({ again }) { const w = again ? PLAY.again : PLAY.up; this.ui.tell('friends', w.kicker, w.title, w.line, { still: () => this.game.state.folk.play?.up }); this.save(); },
  goStage(t) { this.stopFishing(); this.stopPlaying(); this.stopChopping(); this.walkNear(t.x, t.z, { type: 'stage', t }); if (!this.path && !this.action) this.openStage(t); },
  openStage(t) {
    const s = this.game.state; if (this.game.guest || !s.folk.play) return; if (this.carry) this.setDownLog(); this.select(null);
    const own = s.turned.slice(-3).reverse(); this.stage = { t, at: { x: t.x + 0.5, z: t.z + 0.5 }, list: script(s), i: -1, k: 0, x: 0.2, y: 0, vx: 0, lean: 0, want: 0.2, open: 0, t: 0, me: own[0] ?? STICK, own, done: false, said: null, clap: 0, hat: lookOf(this.settings).hat, crowd: Object.keys(s.folk.who).map((id) => lookOfPerson(id)?.hat ?? '#8a6440') };
    this.ui.showContext('stage', this.stage);
  },
  stopStage() { if (!this.stage) return; this.stage = null; if (this.ui.ctx?.dataset.kind === 'stage') this.ui.hideContext(); },
  stageDo(what, to) {
    const l = this.stage; if (!l) return;
    if (what === 'part') { l.me = l.own[+to] ?? STICK; this.audio.setDown(); }
    if (what === 'begin') { l.i = 0; this.setScene(); this.audio.brush(); }
    if (what === 'next') { l.i++; this.setScene(); this.audio.setDown(); }
    if (what === 'end') { l.said = endPlay(this.game, to); l.clap = 6; this.audio.clap(this.settings.reducedMotion ? 10 : 26); this.haptic('success'); this.save(); }
    if (what === 'more') { l.i = -1; l.said = null; l.open = 0; }
    this.ui.showContext('stage', l);
  },
  setScene() {
    const l = this.stage, q = l.list[l.i]; l.k = 0; l.done = false; const right = l.i % 2 === 0;
    l.scene = q ? { ...q, x: right ? 0.74 : 0.27 } : { id: 'end', prop: END.prop, a: END.a, x: 0.5 }; l.want = q ? (right ? 0.17 : 0.83) : 0.24; if (!q) l.done = true;
  },
  stageTouch(canvas, e, down) {
    const l = this.stage, r = canvas.getBoundingClientRect(); if (!l || l.i < 0) return; l.want = Math.max(0.08, Math.min(0.92, (e.clientX - r.left) / r.width)); l.high = Math.max(0, Math.min(r.height * 0.3, r.height * 0.45 - (e.clientY - r.top))); l.held = true; if (down) this.haptic('light');
  },
  stageKey(e) {
    const l = this.stage, d = { ArrowLeft: -0.12, ArrowRight: 0.12 }[e.key]; if (!l || l.i < 0) return; if (d) l.want = Math.max(0.08, Math.min(0.92, l.want + d)); else if (e.key === 'ArrowUp' || e.key === ' ') { l.hop = 1; } else return; e.preventDefault();
  },
  updateStage(dt) {
    const l = this.stage; if (!l) return; const c = this.world.character, p = this.game.state.player;
    if (this.path || this.action || this.chopping || this.mode !== 'normal' || this.ui.panel || this.ui.ctx?.dataset.kind !== 'stage') { this.stopStage(); return; }
    c.targetHeading = Math.atan2(l.at.x - p.x, l.at.z - p.z); const calm = this.settings.reducedMotion; l.t += calm ? dt * 0.3 : dt;
    l.open += ((l.i >= 0 ? 1 : 0.12) - l.open) * Math.min(1, dt * 3); const was = l.x; l.x += (l.want - l.x) * Math.min(1, dt * 7); const v = (l.x - was) / Math.max(dt, 0.001);
    if (l.hop) l.hop = Math.max(0, l.hop - dt * 2.2); const up = Math.max(l.held ? l.high ?? 0 : 0, l.hop ? Math.sin(l.hop * Math.PI) * 26 : 0, calm ? 0 : Math.abs(Math.sin(l.t * 11)) * Math.min(7, Math.abs(v) * 9)); l.y += (up - l.y) * Math.min(1, dt * 14); l.lean += (Math.max(-0.35, Math.min(0.35, v * 0.35)) - l.lean) * Math.min(1, dt * 9);
    if (l.scene && !l.done && Math.abs(l.x - l.scene.x) < 0.24) { l.done = true; this.stageSound(l.scene); this.haptic('medium'); this.ui.stageLine(l); }
    if (l.done) l.k = Math.min(1, l.k + dt * (calm ? 4 : 1.3)); l.clap = Math.max(0, l.clap - dt);
    const canvas = this.ui.ctx.querySelector('canvas'); if (canvas) drawStage(canvas, { ...l, curtain: this.game.state.paint.last ?? '#93352a', paint: this.game.state.paint.last });
  },
  stageSound(q) {
    const a = this.audio, b = this.game.state.brook?.bells ?? {}, own = Object.values(b);
    if (q.prop === 'tree') { a.chop(null, 'stone', true, 0, 0.6); this.stageT(() => a.setDown(), 420); } else if (q.prop === 'cat') a.purr(1.6); else if (q.prop === 'spring' || q.prop === 'boat' || q.prop === 'lake') { a.plop(0.8); a.plop(0.3, 0.2); }
    else if (q.prop === 'bells') own.slice(0, 8).forEach((n, i) => this.stageT(() => a.waterChime(n, 0.7), i * 260)); else if (q.prop === 'cog') for (let i = 0; i < 4; i++) this.stageT(() => a.tick('tok', 0.8), i * 240); else if (q.prop === 'house') a.brush(); else if (q.prop === 'gift') a.pickup(3); else a.setDown();
    if (['cat', 'gift', 'lake', 'house'].includes(q.prop)) this.stageT(() => a.clap(7), 700);
  },
  stageT(f, ms) { setTimeout(() => { if (this.stage) f(); }, ms); },
};
