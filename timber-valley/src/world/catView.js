// Draws the cat (systems/cat.js): three figures of the same animal, walking,
// sitting and curled up, of which one is seen at a time.
import * as THREE from 'three';
import { mat } from './materials.js';
import { mergeRigid } from './merge.js';
import { COATS } from '../data/cat.js';

const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
function put(parent, geo, color, x, y, z, s) { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); if (s) m.scale.set(...s); m.castShadow = false; parent.add(m); return m; }

function headOf(c) {
  const g = new THREE.Group(), mask = c.marks === 'mask';
  put(g, ball(0.075), c.fur, 0, 0.02, 0.02, [1.05, 0.92, 0.95]);
  put(g, ball(0.036), mask ? c.dark : c.pale, 0, 0, 0.078, [1.15, 0.8, 0.8]);
  put(g, ball(0.01, 0), '#d98c86', 0, 0.014, 0.108);
  for (const s of [-1, 1]) {
    const ear = put(g, new THREE.ConeGeometry(0.03, 0.065, 4), mask || (c.marks === 'patches' && s > 0) ? c.dark : c.fur, s * 0.045, 0.098, 0.01); ear.rotation.set(-0.1, Math.PI / 4, -s * 0.2);
    put(g, ball(0.013, 0), '#e2c15a', s * 0.032, 0.035, 0.083, [1, 1.1, 0.5]); put(g, ball(0.007, 0), '#1d1a1a', s * 0.032, 0.035, 0.089, [0.7, 1.5, 0.6]);
  }
  if (c.marks === 'stripes') for (const x of [-0.022, 0, 0.022]) put(g, new THREE.BoxGeometry(0.008, 0.012, 0.05), c.dark, x, 0.088, 0.03);
  if (c.marks === 'patches') put(g, ball(0.045), c.pale, -0.035, 0.05, 0, [1, 0.9, 1]);
  return g;
}
const tailOf = (c, bits) => { const g = new THREE.Group(); bits.forEach(([x, y, z, r], i) => put(g, ball(r, 0), i === bits.length - 1 && c.marks !== 'socks' ? c.dark : c.fur, x, y, z, [1, 1.25, 1])); return g; };
function markBody(g, c, y, z0, z1, r) {
  if (c.marks === 'stripes') for (let i = 0; i < 4; i++) put(g, new THREE.BoxGeometry(r * 1.55, 0.016, 0.022), c.dark, 0, y + r * 0.86, z0 + (z1 - z0) * i / 3);
  if (c.marks === 'patches') { put(g, ball(r * 0.8), c.dark, r * 0.35, y + r * 0.3, z0 + 0.03); put(g, ball(r * 0.75), c.pale, -r * 0.35, y + r * 0.35, z1 - 0.04); }
}

function walking(c) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  put(body, ball(0.088), c.fur, 0, 0.2, 0, [0.92, 0.95, 1.9]);
  put(body, ball(0.055), c.pale, 0, 0.185, 0.13, [0.9, 1, 0.8]);
  markBody(body, c, 0.2, -0.1, 0.08, 0.08);
  // Diagonal pairs swing together.
  const legs = [[[-0.045, 0.1], [0.045, -0.12]], [[0.045, 0.1], [-0.045, -0.12]]].map((pair) => pair.map(([x, z]) => {
    const hip = new THREE.Group(); hip.position.set(x, 0.17, z); g.add(hip);
    put(hip, new THREE.BoxGeometry(0.036, 0.15, 0.04), c.fur, 0, -0.075, 0); put(hip, new THREE.BoxGeometry(0.04, 0.032, 0.052), c.marks === 'mask' ? c.dark : c.pale, 0, -0.154, 0.006);
    return hip;
  }));
  const neck = headOf(c); neck.position.set(0, 0.275, 0.18); g.add(neck);
  const tail = tailOf(c, [[0, 0, 0, 0.026], [0, 0.05, -0.02, 0.025], [0, 0.1, -0.025, 0.024], [0, 0.15, -0.015, 0.023], [0, 0.195, 0.005, 0.021]]); tail.position.set(0, 0.23, -0.17); g.add(tail);
  return { g, neck, tail, legs, body };
}
export function sitting(c) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  put(body, ball(0.105), c.fur, 0, 0.095, -0.05, [1, 0.92, 1.05]);
  put(body, ball(0.08), c.fur, 0, 0.19, 0.01, [0.92, 1.35, 0.9]);
  put(body, ball(0.055), c.pale, 0, 0.19, 0.045, [0.85, 1.35, 0.7]);
  for (const s of [-1, 1]) { put(body, new THREE.BoxGeometry(0.034, 0.17, 0.036), c.fur, s * 0.032, 0.1, 0.07); put(body, new THREE.BoxGeometry(0.04, 0.03, 0.055), c.marks === 'mask' ? c.dark : c.pale, s * 0.034, 0.016, 0.08); }
  markBody(body, c, 0.13, -0.12, -0.04, 0.085);
  const neck = headOf(c); neck.position.set(0, 0.315, 0.035); g.add(neck);
  const tail = tailOf(c, [[0.03, 0.025, -0.15, 0.026], [0.085, 0.022, -0.125, 0.025], [0.12, 0.02, -0.07, 0.024], [0.13, 0.02, -0.01, 0.023], [0.115, 0.02, 0.045, 0.021]]); g.add(tail);
  return { g, neck, tail, body };
}
function curled(c) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  put(body, ball(0.15), c.fur, 0, 0.065, 0, [1.05, 0.55, 0.95]);
  markBody(body, c, 0.068, -0.07, 0.03, 0.09);
  const head = headOf(c); head.position.set(0.075, 0.065, 0.095); head.rotation.set(0.25, 0.9, 0.35); head.scale.setScalar(0.95); body.add(head);
  const t = tailOf(c, [[-0.1, 0.03, 0.09, 0.03], [-0.06, 0.028, 0.135, 0.029], [0, 0.026, 0.158, 0.027], [0.06, 0.026, 0.16, 0.025], [0.11, 0.026, 0.14, 0.022]]); body.add(t);
  return { g, body };
}

export class CatView {
  constructor(game, scene, heightAt, lift, particles) { Object.assign(this, { game, heightAt, lift, particles }); this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.phase = 0; this.angle = 0; this.y = 0; }
  dress(coat) {
    this.coat = coat; this.group.clear();
    const c = COATS.find((q) => q.id === coat);
    this.poses = { walk: walking(c), sit: sitting(c), curl: curled(c) };
    for (const p of Object.values(this.poses)) { mergeRigid(p.g); this.group.add(p.g); p.g.traverse((o) => { if (o.isMesh) o.castShadow = o.parent === p.body; o.receiveShadow = false; }); }
    this.group.scale.setScalar(1.45);
  }
  update(dt, time, reduced) {
    const cat = this.game.cat, s = this.game.state;
    this.group.visible = !!cat?.here && !!s.cat;
    if (!this.group.visible) { this.fresh = true; return; }
    if (this.coat !== s.cat.coat) this.dress(s.cat.coat);
    for (const [k, p] of Object.entries(this.poses)) p.g.visible = k === cat.pose;
    const y = this.heightAt(cat.x, cat.z) + this.lift(cat.x, cat.z) + cat.h;
    this.y = this.fresh ? y : this.y + (y - this.y) * Math.min(1, dt * 12);
    let turn = cat.heading - this.angle; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.angle = this.fresh ? cat.heading : this.angle + turn * Math.min(1, dt * 7); this.fresh = false;
    this.group.position.set(cat.x, this.y, cat.z); this.group.rotation.y = this.angle;
    const p = this.poses[cat.pose];
    if (cat.pose === 'walk') {
      this.phase += dt * cat.pace * 6.5;
      p.legs.forEach((pair, i) => pair.forEach((hip) => { hip.rotation.x = Math.sin(this.phase + i * Math.PI) * 0.55; }));
      p.tail.rotation.set(-0.15, 0, reduced ? 0 : Math.sin(time * 2.2) * 0.14);
      p.neck.rotation.y = 0;
    } else if (cat.pose === 'sit') {
      // Petted: eyes to the sky. Otherwise it looks about, now and then.
      p.neck.rotation.x += ((cat.pet > 0 ? -0.35 : 0) - p.neck.rotation.x) * Math.min(1, dt * 5);
      p.neck.rotation.y = reduced || cat.pet > 0 ? 0 : Math.sin(time * 0.45) ** 3 * 0.75;
      p.tail.rotation.y = reduced ? 0 : Math.max(0, Math.sin(time * 1.3)) * 0.12;
    } else p.body.scale.y = 1 + (reduced ? 0 : Math.sin(time * 1.9) * 0.035);
    if (cat.pet > 0 && !reduced && (this.mote = (this.mote ?? 0) - dt) < 0) { this.mote = 0.35; this.particles.mote(new THREE.Vector3(cat.x + (Math.random() - 0.5) * 0.5, this.y + 0.5 + Math.random() * 0.3, cat.z + (Math.random() - 0.5) * 0.5)); }
  }
  hit(x, y, project) {
    if (!this.group.visible) return false;
    const g = this.group.position, a = project(g), b = project(new THREE.Vector3(g.x, g.y + 0.5, g.z)), h = Math.max(18, Math.abs(a.y - b.y));
    return Math.abs(x - a.x) < Math.max(20, h * 0.7) && y > b.y - 10 && y < a.y + 12;
  }
}
