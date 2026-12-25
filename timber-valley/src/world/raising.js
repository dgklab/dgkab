// A building is put together before one’s eyes: from the ground up, one piece
// after the other, each let down into its place. The model is the finished one;
// only where its corners are is moved, and when it stands it gets its own
// geometry back. Given what stood there before (`was`), only what is new moves.
import * as THREE from 'three';
import { FALL, adds, lasts, order } from '../systems/raising.js';

// Every piece of a model, as the group sees it: how many corners, its middle, and how low it reaches.
function* piecesOf(group) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  const meshes = []; group.traverse((o) => { if (o !== group && o.isMesh && !o.isInstancedMesh && o.visible && o.geometry.userData.parts) meshes.push(o); });
  for (const o of meshes) {
    const from = o.geometry.attributes.position; m.multiplyMatrices(inv, o.matrixWorld); let i = 0;
    for (const count of o.geometry.userData.parts) {
      const p = { o, i, count, low: Infinity, x: 0, y: 0, z: 0, c: new THREE.Vector3() };
      for (let k = i; k < i + count; k++) { p.c.add(v.fromBufferAttribute(from, k)); v.applyMatrix4(m); p.low = Math.min(p.low, v.y); p.x += v.x / count; p.y += v.y / count; p.z += v.z / count; }
      p.c.divideScalar(count); i += count; yield p;
    }
  }
}
const sign = (p) => `${p.count}|${Math.round(p.x * 100)}|${Math.round(p.y * 100)}|${Math.round(p.z * 100)}|${Math.round(p.low * 100)}`;
export const standing = (group) => new Set([...piecesOf(group)].map(sign));

export class Raising {
  constructor(group, { was = null, quick = false } = {}) {
    this.t = 0; this.later = []; const own = new Map(), old = [], all = [...piecesOf(group)], pieces = all.filter((p) => { if (!was?.has(sign(p))) return true; old.push(p); return false; });
    if (!was) group.traverse((o) => { if (o === group || !o.visible || (o.isMesh && !o.isInstancedMesh && o.geometry.userData.parts)) return; if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { this.later.push(o); o.visible = false; } }); // what moves on its own comes last
    for (const p of pieces) { // a mesh where nothing is new is left alone
      let m = own.get(p.o); if (!m) { m = { o: p.o, own: p.o.geometry, moving: p.o.geometry.clone(), from: p.o.geometry.attributes.position, pieces: [] }; m.o.geometry = m.moving; own.set(p.o, m); }
      m.pieces.push(p);
    }
    this.meshes = [...own.values()]; this.old = old.length; this.pieces = pieces;
    this.lasts = !pieces.length ? 0 : quick ? adds(pieces.length) : lasts(pieces.length); const when = order(pieces); pieces.forEach((p, k) => { p.at = when[k] * (this.lasts - FALL); });
    this.move();
  }
  // How many came to rest since last time.
  step(dt) { const was = this.t; this.t += dt; this.move(); if (this.t >= this.lasts) this.done(); return this.pieces.filter((p) => p.at + FALL > was && p.at + FALL <= this.t).length; }
  get over() { return this.t >= this.lasts; }
  get k() { return this.lasts ? Math.min(1, this.t / this.lasts) : 1; }
  move() {
    for (const m of this.meshes) {
      const to = m.moving.attributes.position; let moved = false;
      for (const p of m.pieces) {
        const k = Math.max(0, Math.min(1, (this.t - p.at) / FALL)); if (p.k === k) continue; p.k = k; moved = true;
        const size = k === 0 ? 0 : 0.55 + 0.45 * Math.min(1, k * 2.2), up = (1 - k) * (1 - k) * 1.1;
        for (let i = p.i; i < p.i + p.count; i++) to.setXYZ(i, p.c.x + (m.from.getX(i) - p.c.x) * size, p.c.y + (m.from.getY(i) - p.c.y) * size + up, p.c.z + (m.from.getZ(i) - p.c.z) * size);
      }
      if (moved) to.needsUpdate = true;
    }
  }
  done() { for (const m of this.meshes) if (m.o.geometry === m.moving) { m.o.geometry = m.own; m.moving.dispose(); } for (const o of this.later) o.visible = true; this.t = Math.max(this.t, this.lasts); }
}
