// Draws the visitors who are here (systems/visitors.js): one as a rule, two on
// a sociable evening. A figure is kept and dressed as whoever comes next, so
// each visitor costs two draw calls.
import * as THREE from 'three';
import { Character } from './character.js';
import { lookOfPerson } from '../data/hedvig.js';
import { asker } from '../systems/moments.js';
import { teller } from '../systems/tales.js';
import { arcTeller } from '../systems/arcs.js';
import { askNow } from '../systems/callers.js';
import { PACE } from '../systems/visitors.js';

class Figure {
  constructor(game, scene, lift) { this.game = game; this.scene = scene; this.lift = lift; this.who = null; this.patron = null; }

  update(v, dt, reduced) {
    this.v = v && !(v.later > 0) ? v : null;
    if (!this.v) { if (this.who) this.who.group.visible = false; this.patron = null; return; }
    if (!this.who) { this.who = new Character(v.look ?? lookOfPerson(v.patron), true, true); this.scene.add(this.who.group); }
    const c = this.who;
    if (this.patron !== v.patron) { this.patron = v.patron; c.setLook(v.look ?? lookOfPerson(v.patron)); c.heading = v.heading; c.swing = -1; this.state = null; }
    if (this.state !== v.state) { this.state = v.state; if (v.state === 'pin') c.startSwing(2.4, 'pin'); }
    c.group.visible = v.fade > 0.01;
    c.group.scale.setScalar(1.3 * (reduced ? 1 : 0.6 + 0.4 * v.fade));
    c.group.position.set(v.x, this.game.heightAt(v.x, v.z) + this.lift(v.x, v.z), v.z);
    if (v.state === 'dance' && !reduced) c.group.position.y += Math.abs(Math.sin((this.beat = (this.beat ?? 0) + dt * 6.7))) * 0.09;
    c.moving = v.moving; c.pace = PACE / 2.4 * (v.hurry || 1); c.targetHeading = v.heading;
    c.wave = v.wave; c.setRest(v.state !== 'sit' ? null : v.seat ? 'bench' : 'fire');
    if (v.seat && v.state === 'sit') c.group.position.set(v.seat.x, v.seat.y, v.seat.z);
    if (v.resident || v.across) { c.work = v.state === 'work' && !v.moving ? v.work : null; c.setCarry(v.carry); }
    // Somebody who sees to a tree has brought an axe (systems/clearing.js).
    const axe = c.work === 'axe'; if (axe) { c.work = null; if (c.toolId !== 'felling_axe') c.setTool('felling_axe'); if (c.swing < 0) c.startSwing(1.1); } if (c.work === 'raise' && c.toolId !== 'hatchet') c.setTool('hatchet'); if (v.resident || v.across) c.tool.visible = axe || c.work === 'raise';
    c.update(dt, reduced);
  }
}

export class VisitorView {
  constructor(game, scene, lift) { this.game = game; this.scene = scene; this.figures = [0, 1].map(() => new Figure(game, scene, lift)); this.folk = new Map(); this.make = () => new Figure(game, scene, lift); }
  // A small speech bubble over whoever has something to ask.
  ask(dt, reduced) {
    const id = this.game.guest || this.game.folk?.party === 'on' ? null : asker(this.game.state) ?? teller(this.game.state) ?? arcTeller(this.game.state), due = !id && !this.game.guest && askNow(this.game.state)?.by, f = id ? this.folk.get(id) : due && this.shown.find((q) => q.patron === due), on = !!f?.v && f.who?.group.visible && f.v.talk <= 0;
    if (on && !this.bubble) {
      const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 96;
      q.fillStyle = '#fffaf0'; q.strokeStyle = 'rgba(70,52,34,.55)'; q.lineWidth = 4; q.beginPath(); q.roundRect(8, 10, 80, 56, 26); q.fill(); q.stroke(); q.beginPath(); q.moveTo(36, 63); q.lineTo(42, 86); q.lineTo(58, 63); q.fill(); q.stroke(); q.fillRect(37, 56, 20, 8);
      q.fillStyle = '#5b7a4a'; for (const x of [30, 48, 66]) { q.beginPath(); q.arc(x, 38, 6.5, 0, 7); q.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); this.bubble.renderOrder = 9; this.bubble.scale.setScalar(0.62); this.scene.add(this.bubble);
    }
    if (!this.bubble) return;
    this.bubble.visible = on; if (!on) return;
    this.clock = (this.clock ?? 0) + dt; const p = f.who.group.position; this.bubble.position.set(p.x, p.y + 2.05 + (reduced ? 0 : Math.sin(this.clock * 2) * 0.04), p.z);
  }
  // And a small note over whoever hums.
  note(dt, reduced) {
    const v = this.game.humming?.v, f = v && this.folk.get(v.patron), on = !!f && v.humming > 0 && !!f.who?.group.visible;
    if (on && !this.quaver) {
      const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64;
      q.fillStyle = '#fffaf0'; q.strokeStyle = 'rgba(70,52,34,.75)'; q.lineWidth = 9; q.lineCap = q.lineJoin = 'round';
      const draw = (how) => { q.beginPath(); q.ellipse(22, 48, 9, 7, -0.4, 0, 7); q[how](); q.beginPath(); q.moveTo(30, 46); q.lineTo(30, 14); q.quadraticCurveTo(34, 24, 46, 30); q.stroke(); };
      draw('stroke'); q.strokeStyle = '#fffaf0'; q.lineWidth = 5; draw('fill');
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      this.quaver = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); this.quaver.renderOrder = 9; this.scene.add(this.quaver);
    }
    if (!this.quaver) return;
    this.quaver.visible = on; if (!on) return;
    const k = (this.lilt = (this.lilt ?? 0) + dt) / 1.5 % 1, p = f.who.group.position;
    this.quaver.material.opacity = reduced ? 0.95 : Math.min(1, k * 5, (1 - k) * 3); this.quaver.scale.setScalar(0.5);
    this.quaver.position.set(p.x + (reduced ? 0.3 : 0.25 + Math.sin(k * 5) * 0.1), p.y + 1.75 + (reduced ? 0.1 : k * 0.6), p.z);
  }
  get shown() { return [...this.figures, ...this.folk.values()].filter((f) => f.v && f.who?.group.visible); }

  update(dt, reduced) {
    const people = (this.game.visitors?.people() ?? []).filter((v) => !v.resident && !v.across), [a, b] = this.figures;
    // Whoever is left alone keeps their own figure.
    if (people.length === 1 && b.patron === people[0].patron) people.unshift(null);
    a.update(people[0], dt, reduced); b.update(people[1], dt, reduced);
    // Those who live here each have a figure of their own.
    const list = [...(this.game.folk?.list ?? []), ...(this.game.across?.people() ?? [])]; for (const [id, f] of this.folk) if (!list.some((v) => v.patron === id)) f.update(null, dt, reduced);
    for (const v of list) { if (!this.folk.has(v.patron)) this.folk.set(v.patron, this.make()); this.folk.get(v.patron).update(v, dt, reduced); }
    this.ask(dt, reduced); this.note(dt, reduced);
  }
  // The visitor at a screen point, or null. `project` turns a world point into pixels.
  hit(x, y, project) {
    let best = null, near = Infinity;
    for (const { who, v } of this.shown) {
      const g = who.group.position, foot = project(g), head = project(new THREE.Vector3(g.x, g.y + 1.4, g.z));
      const h = Math.max(24, Math.abs(foot.y - head.y)), d = Math.abs(x - foot.x);
      if (d < Math.max(22, h * 0.45) && y > head.y - 14 && y < foot.y + 14 && d < near) { near = d; best = v; }
    }
    return best;
  }
}
