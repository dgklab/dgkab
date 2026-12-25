// A building is put together before one’s eyes: from the ground up, one piece
// after the other, each let down into its place. The model is the finished one;
// only where its corners are is moved, and when it stands it gets its own
// geometry back.
import * as THREE from 'three';
import { FALL, lasts, order } from '../systems/raising.js';

export class Raising {
  constructor(group) {
    this.t = 0; this.meshes = []; this.later = []; const pieces = [];
    group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), v = new THREE.Vector3();
    group.traverse((o) => {
      if (o === group || !o.visible) return;
      const n = o.isMesh && !o.isInstancedMesh ? o.geometry.attributes.position?.count : 0, parts = o.geometry?.userData.parts;
      if (!n || !parts) { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { this.later.push(o); o.visible = false; } return; } // what moves on its own comes last
      const own = o.geometry, moving = own.clone(), m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), from = own.attributes.position; let i = 0; o.geometry = moving;
      const mesh = { o, own, moving, from, pieces: [] }; this.meshes.push(mesh);
      for (const count of parts) {
        const p = { i, count, low: Infinity, x: 0, z: 0, c: new THREE.Vector3() };
        for (let k = i; k < i + count; k++) { p.c.add(v.fromBufferAttribute(from, k)); v.applyMatrix4(m); p.low = Math.min(p.low, v.y); p.x += v.x / count; p.z += v.z / count; }
        p.c.divideScalar(count); i += count; mesh.pieces.push(p); pieces.push(p);
      }
    });
    this.lasts = lasts(pieces.length); const when = order(pieces); pieces.forEach((p, k) => { p.at = when[k] * (this.lasts - FALL); });
    this.pieces = pieces; this.move();
  }
  // How many came to rest since last time.
  step(dt) { const was = this.t; this.t += dt; this.move(); if (this.t >= this.lasts) this.done(); return this.pieces.filter((p) => p.at + FALL > was && p.at + FALL <= this.t).length; }
  get over() { return this.t >= this.lasts; }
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
