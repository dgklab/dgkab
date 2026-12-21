// Keeps tree meshes in sync with the simulation and plays the felling
// choreography: shake, notch, creak, fall, thud, logs bouncing home.
import * as THREE from 'three';
import { SPECIES_BY_ID, STAGE_ANCIENT } from '../data/species.js';
import { treeGeometry, stumpGeometry, logGeometry, trunkRadius } from './treeModels.js';
import { treeMaterial, staticMaterial, mat } from './materials.js';

const STAGE_SCALE = [1, 1, 0.62, 1, 1.75];

export class ForestView {
  constructor(game, scene, particles, heightAt) {
    this.game = game; this.scene = scene; this.particles = particles; this.heightAt = heightAt;
    this.root = new THREE.Group(); this.root.name = 'forest';
    scene.add(this.root);
    this.meshes = new Map();   // tree id -> mesh
    this.falling = [];         // active fall animations
    this.logs = [];            // flying logs
    this.shakes = new Map();
    this.notch = null;
    for (const t of game.state.trees) this.add(t);

    game.on('treeAdded', ({ tree }) => this.add(tree, true));
    game.on('treeRemoved', ({ tree }) => this.remove(tree));
    game.on('grown', ({ tree }) => this.refresh(tree, true));
    game.on('strike', (e) => this.onStrike(e));
    game.on('felled', (e) => this.onFelled(e));
  }

  add(tree, pop = false) {
    const mesh = new THREE.Mesh(this.geometryFor(tree), tree.stump ? staticMaterial : treeMaterial);
    mesh.castShadow = !tree.stump; mesh.receiveShadow = true;
    mesh.userData.tree = tree;
    this.place(mesh, tree);
    this.root.add(mesh);
    this.meshes.set(tree.id, mesh);
    if (pop) { mesh.userData.pop = 0; mesh.scale.multiplyScalar(0.01); }
    return mesh;
  }
  geometryFor(tree) { return tree.stump ? stumpGeometry(tree.sp) : treeGeometry(tree.sp, tree.variant, tree.stage); }
  targetScale(tree) { return tree.stump ? (tree.stage === STAGE_ANCIENT ? 1.7 : 1) * tree.scale : STAGE_SCALE[tree.stage] * (tree.stage >= 2 ? tree.scale : 1); }
  place(mesh, tree) {
    mesh.position.set(tree.x + 0.5, this.heightAt(tree.x + 0.5, tree.z + 0.5) - 0.04, tree.z + 0.5);
    mesh.rotation.set(0, tree.rot, 0);
    mesh.scale.setScalar(this.targetScale(tree));
  }
  refresh(tree, grow = false) {
    const mesh = this.meshes.get(tree.id);
    if (!mesh) return;
    mesh.geometry = this.geometryFor(tree);
    mesh.material = tree.stump ? staticMaterial : treeMaterial;
    mesh.castShadow = !tree.stump;
    const target = this.targetScale(tree);
    if (grow) { mesh.userData.pop = 0; mesh.scale.setScalar(target * 0.7); } else mesh.scale.setScalar(target);
  }
  remove(tree) {
    const mesh = this.meshes.get(tree.id);
    if (!mesh) return;
    this.meshes.delete(tree.id);
    // Rotted stumps sink gently instead of vanishing.
    mesh.userData.sink = 0;
    this.falling.push({ mesh, sinkOnly: true, t: 0 });
  }

  // --- Chopping feedback
  onStrike({ tree, clean, progress }) {
    const mesh = this.meshes.get(tree.id);
    if (!mesh) return;
    const sp = SPECIES_BY_ID[tree.sp];
    const p = this.game.state.player;
    const dir = new THREE.Vector3(p.x - (tree.x + 0.5), 0, p.z - (tree.z + 0.5)).normalize();
    const r = trunkRadius(tree.sp) * mesh.scale.x;
    const at = mesh.position.clone().add(new THREE.Vector3(dir.x * r, 0.32, dir.z * r));
    this.particles.chipsBurst(at, sp.wood, clean ? 14 : 7, dir, clean ? 1.2 : 1);
    if (clean) this.particles.chipsBurst(at, sp.bark, 5, dir, 0.9);
    this.shakes.set(tree.id, { t: 0, amp: clean ? 0.07 : 0.04, dir });
    // A few leaves shiver loose from the crown.
    if (sp.shape !== 'pine' && sp.shape !== 'cedar') for (let i = 0; i < (clean ? 3 : 1); i++) this.particles.fallingLeaf(mesh.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 2.2 * mesh.scale.y, (Math.random() - 0.5) * 1.2)), sp.leaf);
    // Visible notch that deepens with every strike.
    if (!this.notch || this.notch.userData.treeId !== tree.id) {
      if (this.notch) this.notch.removeFromParent();
      this.notch = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(sp.wood));
      this.notch.userData.treeId = tree.id;
      this.scene.add(this.notch);
    }
    const depth = r * (0.3 + progress * 1.1);
    this.notch.scale.set(r * 1.6, 0.12, depth);
    this.notch.position.copy(mesh.position).add(new THREE.Vector3(dir.x * (r - depth / 2 + 0.01), 0.32, dir.z * (r - depth / 2 + 0.01)));
    this.notch.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
  }

  onFelled({ tree, yields }) {
    const mesh = this.meshes.get(tree.id);
    if (!mesh) return;
    if (this.notch) { this.notch.removeFromParent(); this.notch = null; }
    const p = this.game.state.player;
    const away = new THREE.Vector3(tree.x + 0.5 - p.x, 0, tree.z + 0.5 - p.z).normalize();
    if (!isFinite(away.x)) away.set(1, 0, 0);
    // Detach the standing mesh for the fall animation and put a stump in its place.
    this.meshes.delete(tree.id);
    const stump = this.add(tree);
    stump.scale.setScalar(this.targetScale(tree));
    const axis = new THREE.Vector3(away.z, 0, -away.x);
    this.falling.push({ mesh, axis, t: 0, tree, away, yields, landed: false, q0: mesh.quaternion.clone() });
    this.game.emit('fx', { type: 'creak', tree });
  }

  update(dt, playerPos, reduced) {
    // Growth pop
    for (const mesh of this.meshes.values()) {
      if (mesh.userData.pop === undefined) continue;
      mesh.userData.pop += dt * 2.2;
      const t = Math.min(1, mesh.userData.pop);
      const target = this.targetScale(mesh.userData.tree);
      const k = reduced ? 1 : 1 + Math.sin(t * Math.PI) * 0.12;
      mesh.scale.setScalar(target * Math.max(0.01, t) * k);
      if (t >= 1) { delete mesh.userData.pop; mesh.scale.setScalar(target); }
    }
    // Shake on strike
    for (const [id, s] of this.shakes) {
      const mesh = this.meshes.get(id);
      s.t += dt;
      if (!mesh || s.t > 0.45) { if (mesh) { mesh.rotation.x = 0; mesh.rotation.z = 0; } this.shakes.delete(id); continue; }
      const k = Math.sin(s.t * 40) * s.amp * (1 - s.t / 0.45) * (reduced ? 0.3 : 1);
      mesh.rotation.x = -s.dir.z * k; mesh.rotation.z = s.dir.x * k;
    }
    // Falling trees
    this.falling = this.falling.filter((f) => {
      f.t += dt;
      if (f.sinkOnly) {
        f.mesh.position.y -= dt * 0.3; f.mesh.scale.multiplyScalar(1 - dt * 0.8);
        if (f.t > 1.2) { f.mesh.removeFromParent(); return false; }
        return true;
      }
      const T = 1.5;
      if (f.t < T) {
        const x = f.t / T;
        const ang = (Math.PI / 2 - 0.08) * x * x * x * (reduced ? 1 : 1);
        f.mesh.quaternion.copy(f.q0).premultiply(new THREE.Quaternion().setFromAxisAngle(f.axis, ang));
      } else if (!f.landed) {
        f.landed = true;
        const sp = SPECIES_BY_ID[f.tree.sp];
        const h = f.mesh.scale.y;
        const crown = f.mesh.position.clone().addScaledVector(f.away, 2.2 * h); crown.y += 0.4;
        this.particles.leafBurst(crown, sp.leaf, sp.shape === 'pine' || sp.shape === 'cedar' ? 10 : 22, 0.9 * h);
        this.particles.dustPuff(f.mesh.position.clone().addScaledVector(f.away, 1.4 * h), '#cfc2a6', 14, 0.3);
        this.game.emit('fx', { type: 'thud', tree: f.tree });
        // Spawn logs along the trunk which then hop home to the player.
        const n = Math.min(5, Object.entries(f.yields).filter(([k]) => k.endsWith('_log')).reduce((a, [, v]) => a + v, 0));
        for (let i = 0; i < n; i++) {
          const m = new THREE.Mesh(logGeometry(f.tree.sp), staticMaterial);
          m.castShadow = true;
          const pos = f.mesh.position.clone().addScaledVector(f.away, (0.5 + i * 0.55) * h);
          pos.y = this.heightAt(pos.x, pos.z) + 0.15;
          m.position.copy(pos);
          m.rotation.y = Math.atan2(f.away.x, f.away.z) + Math.PI / 2;
          this.scene.add(m);
          this.logs.push({ mesh: m, t: -0.6 - i * 0.12, from: pos.clone(), vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 2.5, (Math.random() - 0.5) * 1.5) });
        }
        f.settle = 0;
      } else {
        f.settle += dt;
        if (f.settle < 0.25 && !reduced) {
          const b = Math.sin(f.settle / 0.25 * Math.PI) * 0.06;
          f.mesh.quaternion.copy(f.q0).premultiply(new THREE.Quaternion().setFromAxisAngle(f.axis, Math.PI / 2 - 0.08 - b));
        }
        if (f.settle > 0.6) { f.mesh.position.y -= dt * 0.6; f.mesh.scale.multiplyScalar(1 - dt * 1.4); }
        if (f.settle > 1.4) { f.mesh.removeFromParent(); return false; }
      }
      return true;
    });
    // Logs: bounce, then arc to the player.
    this.logs = this.logs.filter((l) => {
      l.t += dt;
      if (l.t < 0) {
        l.vel.y -= 9 * dt; l.mesh.position.addScaledVector(l.vel, dt);
        const gy = this.heightAt(l.mesh.position.x, l.mesh.position.z) + 0.12;
        if (l.mesh.position.y < gy) { l.mesh.position.y = gy; l.vel.multiplyScalar(0.4); l.vel.y = Math.abs(l.vel.y) * 0.5; }
        l.mesh.rotation.x += dt * 4;
        l.start = l.mesh.position.clone();
        return true;
      }
      const t = Math.min(1, l.t / 0.45);
      const target = new THREE.Vector3(playerPos.x, playerPos.y + 0.5, playerPos.z);
      l.mesh.position.lerpVectors(l.start, target, t * t);
      l.mesh.position.y += Math.sin(t * Math.PI) * 0.9;
      l.mesh.scale.setScalar(1 - t * 0.7);
      if (t >= 1) { l.mesh.removeFromParent(); this.game.emit('fx', { type: 'pickup' }); return false; }
      return true;
    });
  }

  meshList() { return [...this.meshes.values()]; }
}
