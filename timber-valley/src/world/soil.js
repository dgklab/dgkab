// Turned soil where something was just planted. It settles, and after a while
// the grass has it again. All of it is one draw call, and none when there is none.
import * as THREE from 'three';
import { mat } from './materials.js';

const MOST = 16, STAYS = 90, SINKS = 12; // seconds
export class Soil {
  constructor(scene, heightAt) {
    this.heightAt = heightAt; this.list = []; this.at = new THREE.Object3D();
    const geo = new THREE.IcosahedronGeometry(0.27, 1); geo.scale(1, 0.2, 1);
    this.mesh = new THREE.InstancedMesh(geo, mat('#8d6844'), MOST); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.visible = false; this.mesh.name = 'soil';
    scene.add(this.mesh);
  }
  turn(x, z) { this.list = this.list.filter((q) => q.x !== x || q.z !== z); this.list.push({ x, z, t: 0, ry: (x * 7 + z * 13) % 6 }); if (this.list.length > MOST) this.list.shift(); }
  update(dt) {
    if (!this.list.length) { this.mesh.visible = false; return; }
    this.list = this.list.filter((q) => (q.t += dt) < STAYS); const o = this.at;
    this.list.forEach((q, i) => { const k = Math.min(1, q.t * 3) * Math.min(1, (STAYS - q.t) / SINKS); o.position.set(q.x + 0.5, this.heightAt(q.x + 0.5, q.z + 0.5) - 0.05 * (1 - k), q.z + 0.5); o.rotation.y = q.ry; o.scale.set(0.6 + 0.4 * k, Math.max(0.01, k), 0.6 + 0.4 * k); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); });
    this.mesh.count = this.list.length; this.mesh.visible = this.list.length > 0; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
