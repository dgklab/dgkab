// Draws the season's plants (one instanced mesh, so one draw call) and a few
// drifting motes round the tree in its glory.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { tag, LEAF, treeMaterialInstanced } from './materials.js';

const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
const ring = (n, r, f) => Array.from({ length: n }, (_, i) => f(Math.cos(i * 2.4) * r * Math.sqrt((i + 0.5) / n), Math.sin(i * 2.4) * r * Math.sqrt((i + 0.5) / n), i)).flat();
const GEO = {
  spring: () => ring(9, 0.36, (x, z, i) => {
    const h = 0.17 + (i % 3) * 0.035, petals = new THREE.ConeGeometry(0.075, 0.04, 6); petals.rotateX(Math.PI);
    return [tag(at(new THREE.CylinderGeometry(0.009, 0.009, h, 3), x, h / 2, z), '#6f8f4a'), tag(at(petals, x, h, z), '#fbf7f2'), tag(at(new THREE.IcosahedronGeometry(0.022, 0), x, h + 0.02, z), '#f0c94a'), tag(at(new THREE.ConeGeometry(0.08, 0.05, 5), x * 1.1, 0.05, z * 1.1), '#5f8a48')];
  }),
  summer: () => ring(6, 0.3, (x, z, i) => [tag(at(new THREE.IcosahedronGeometry(0.13 + (i % 2) * 0.03, 0), x, 0.12, z), i % 2 ? '#5c8a4a' : '#6e9a52', LEAF.WOOD),
    ...[0, 1, 2, 3].map((k) => tag(at(new THREE.IcosahedronGeometry(0.034, 0), x + Math.cos(k * 1.7 + i) * 0.13, 0.17 + (k % 2) * 0.05, z + Math.sin(k * 1.7 + i) * 0.13), k % 2 ? '#3d5a9e' : '#5674b8'))]),
  autumn: () => ring(8, 0.34, (x, z, i) => {
    const h = 0.1 + (i % 3) * 0.035, cap = new THREE.ConeGeometry(0.085, 0.09, 7); cap.rotateX(Math.PI); cap.rotateZ((i % 3 - 1) * 0.2);
    return [tag(at(new THREE.CylinderGeometry(0.035, 0.022, h, 5), x, h / 2, z), '#e8b24a'), tag(at(cap, x, h + 0.03, z), i % 2 ? '#f2a71e' : '#ffbf3a')];
  }),
  winter: () => ring(7, 0.24, (x, z, i) => { const h = 0.34 + (i % 3) * 0.1, c = new THREE.ConeGeometry(0.07, h, 5); c.rotateZ(-x * 1.1); c.rotateX(z * 1.1);
    return [tag(at(c, x, h / 2, z), i % 2 ? '#3f6b57' : '#4d7a62', LEAF.WOOD), ...[0, 1].map((k) => tag(at(new THREE.IcosahedronGeometry(0.03, 0), x + (k - 0.5) * 0.1, h * 0.45 + k * 0.08, z + 0.05), '#5a6fa8'))]; }),
};

export class SeasonalView {
  constructor(game, scene, particles, heightAt) {
    Object.assign(this, { game, scene, particles, heightAt, mesh: null, season: null, timer: 0 });
    const show = () => this.show(game.openPatches ?? []);
    game.on('forage', show);
    show();
  }
  show(open) {
    const g = this.game, season = g.season.id;
    if (this.season !== season) {
      if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.dispose(); }
      this.season = season;
      this.mesh = new THREE.InstancedMesh(mergeGeometries(GEO[season]()), treeMaterialInstanced, 24);
      this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
      this.scene.add(this.mesh);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3();
    open.forEach((p, i) => this.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(p.x + 0.5, this.heightAt(p.x + 0.5, p.z + 0.5) - 0.01, p.z + 0.5), q.setFromAxisAngle(up, p.id * 2.1), s.setScalar(1.15 + (p.n - 2) * 0.2))));
    this.mesh.count = open.length; this.mesh.visible = open.length > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt, player, reduced) {
    const tree = this.game.glory?.tree;
    if (!tree || reduced || Math.hypot(player.x - tree.x, player.z - tree.z) > 14) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.5;
    const a = Math.random() * 6.28, r = 0.3 + Math.random() * 0.9;
    this.particles.sparkle(new THREE.Vector3(tree.x + 0.5 + Math.cos(a) * r, this.heightAt(tree.x + 0.5, tree.z + 0.5) + 1 + Math.random() * 1.6, tree.z + 0.5 + Math.sin(a) * r), this.game.glory.def.look.alt, 1);
  }
}
