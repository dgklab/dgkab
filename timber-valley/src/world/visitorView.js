// Draws the visitor who is here, if any (systems/visitors.js). One figure is
// kept and dressed as whoever comes next, so a visit costs two draw calls.
import * as THREE from 'three';
import { Character } from './character.js';
import { PEOPLE } from '../data/people.js';
import { PACE } from '../systems/visitors.js';

export class VisitorView {
  constructor(game, scene, lift) {
    this.game = game; this.scene = scene; this.lift = lift;
    this.who = null; this.patron = null;
  }
  get shown() { return this.game.visitors?.now && this.who?.group.visible ? this.who : null; }

  update(dt, reduced) {
    const v = this.game.visitors?.now;
    if (!v) { if (this.who) this.who.group.visible = false; this.patron = null; return; }
    if (!this.who) { this.who = new Character(v.look ?? PEOPLE[v.patron].look, true); this.scene.add(this.who.group); }
    const c = this.who;
    if (this.patron !== v.patron) { this.patron = v.patron; c.setLook(v.look ?? PEOPLE[v.patron].look); c.heading = v.heading; c.swing = -1; this.state = null; }
    if (this.state !== v.state) { this.state = v.state; if (v.state === 'pin') c.startSwing(2.4, 'pin'); }
    c.group.visible = v.fade > 0.01;
    c.group.scale.setScalar(1.3 * (reduced ? 1 : 0.6 + 0.4 * v.fade));
    c.group.position.set(v.x, this.game.heightAt(v.x, v.z) + this.lift(v.x, v.z), v.z);
    c.moving = v.moving; c.pace = PACE / 2.4; c.targetHeading = v.heading;
    c.wave = v.wave; c.setRest(v.state !== 'sit' ? null : v.seat ? 'bench' : 'fire');
    if (v.seat && v.state === 'sit') c.group.position.set(v.seat.x, v.seat.y, v.seat.z);
    c.update(dt, reduced);
  }
  // Is a screen point on the visitor? `project` turns a world point into pixels.
  hit(x, y, project) {
    const c = this.shown;
    if (!c) return false;
    const g = c.group.position, foot = project(g), head = project(new THREE.Vector3(g.x, g.y + 1.4, g.z));
    const h = Math.max(24, Math.abs(foot.y - head.y));
    return Math.abs(x - foot.x) < Math.max(22, h * 0.45) && y > head.y - 14 && y < foot.y + 14;
  }
}
