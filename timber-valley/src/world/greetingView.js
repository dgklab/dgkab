// The painted stones guests have left (systems/greetings.js): one instanced
// mesh, so one draw call however many there are.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { tag, treeMaterialInstanced } from './materials.js';
import { stonesHere, MAX_STONES } from '../systems/greetings.js';

function stone() {
  const body = new THREE.IcosahedronGeometry(0.24, 1); body.scale(1.15, 0.62, 0.95);
  const parts = [tag(body.translate(0, 0.12, 0), '#d9d2c4')];
  // A flower, painted on top.
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6); parts.push(tag(p.translate(Math.cos(a) * 0.075, 0.26, Math.sin(a) * 0.07), '#c8574a')); }
  parts.push(tag(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 6).translate(0, 0.265, 0), '#f0c94a'));
  return mergeGeometries(parts);
}

export class GreetingView {
  constructor(game, scene, heightAt) {
    Object.assign(this, { game, scene, heightAt, mesh: null });
    game.on('greetings', () => this.show()); this.show();
  }
  show() {
    const list = stonesHere(this.game.state);
    if (!this.mesh) {
      if (!list.length) return;
      this.mesh = new THREE.InstancedMesh(stone(), treeMaterialInstanced, MAX_STONES);
      this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.scene.add(this.mesh);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    list.forEach((c, i) => this.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(c.x + 0.5, this.heightAt(c.x + 0.5, c.z + 0.5) - 0.02, c.z + 0.5), q.setFromAxisAngle(up, c.x * 1.7 + c.z), one)));
    this.mesh.count = list.length; this.mesh.visible = list.length > 0; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
