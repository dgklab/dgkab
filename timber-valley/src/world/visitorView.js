// Draws the visitors who are here (systems/visitors.js): one as a rule, two on
// a sociable evening. A figure is kept and dressed as whoever comes next, so
// each visitor costs two draw calls.
import * as THREE from 'three';
import { Character } from './character.js';
import { lookOfPerson } from '../data/hedvig.js';
import { PACE } from '../systems/visitors.js';

class Figure {
  constructor(game, scene, lift) { this.game = game; this.scene = scene; this.lift = lift; this.who = null; this.patron = null; }

  update(v, dt, reduced) {
    this.v = v && !(v.later > 0) ? v : null;
    if (!this.v) { if (this.who) this.who.group.visible = false; this.patron = null; return; }
    if (!this.who) { this.who = new Character(v.look ?? lookOfPerson(v.patron), true); this.scene.add(this.who.group); }
    const c = this.who;
    if (this.patron !== v.patron) { this.patron = v.patron; c.setLook(v.look ?? lookOfPerson(v.patron)); c.heading = v.heading; c.swing = -1; this.state = null; }
    if (this.state !== v.state) { this.state = v.state; if (v.state === 'pin') c.startSwing(2.4, 'pin'); }
    c.group.visible = v.fade > 0.01;
    c.group.scale.setScalar(1.3 * (reduced ? 1 : 0.6 + 0.4 * v.fade));
    c.group.position.set(v.x, this.game.heightAt(v.x, v.z) + this.lift(v.x, v.z), v.z);
    c.moving = v.moving; c.pace = PACE / 2.4; c.targetHeading = v.heading;
    c.wave = v.wave; c.setRest(v.state !== 'sit' ? null : v.seat ? 'bench' : 'fire');
    if (v.seat && v.state === 'sit') c.group.position.set(v.seat.x, v.seat.y, v.seat.z);
    if (v.resident) { c.work = v.state === 'work' && !v.moving ? v.work : null; c.setCarry(v.carry); }
    c.update(dt, reduced);
  }
}

export class VisitorView {
  constructor(game, scene, lift) { this.game = game; this.figures = [0, 1].map(() => new Figure(game, scene, lift)); this.folk = new Map(); this.make = () => new Figure(game, scene, lift); }
  get shown() { return [...this.figures, ...this.folk.values()].filter((f) => f.v && f.who?.group.visible); }

  update(dt, reduced) {
    const people = (this.game.visitors?.people() ?? []).filter((v) => !v.resident), [a, b] = this.figures;
    // Whoever is left alone keeps their own figure.
    if (people.length === 1 && b.patron === people[0].patron) people.unshift(null);
    a.update(people[0], dt, reduced); b.update(people[1], dt, reduced);
    // Those who live here each have a figure of their own.
    for (const v of this.game.folk?.list ?? []) { if (!this.folk.has(v.patron)) this.folk.set(v.patron, this.make()); this.folk.get(v.patron).update(v, dt, reduced); }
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
