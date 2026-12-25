// Keeps tree meshes in sync with the simulation and plays the felling
// choreography: shake, notch, creak, fall, thud, logs bouncing home.
import * as THREE from 'three';
import { SPECIES_BY_ID, STAGE_ANCIENT } from '../data/species.js';
import { treeGeometry, gloryGeometry, withShade, shadePlainly, stumpGeometry, logGeometry, pieceGeometry, trunkRadius, isConifer } from './treeModels.js';
import { inOrder } from '../systems/materials.js';
import { treeMaterial, staticMaterial, treeMaterialInstanced, staticMaterialInstanced, mat } from './materials.js';

const STAGE_SCALE = [1, 1, 0.62, 1, 1.75];
const GOLD = { leaf: '#e8a91c', alt: '#ffd75e' }; // the ancient ones, and those that grew golden, all year round
const LIT = new THREE.Color(1.75, 1.9, 1.95), PLAIN = new THREE.Color(1, 1, 1);

export class ForestView {
  constructor(game, scene, particles, heightAt, sight) {
    this.sight = sight;
    this.game = game; this.scene = scene; this.particles = particles; this.heightAt = heightAt;
    this.root = new THREE.Group(); this.root.name = 'forest';
    scene.add(this.root);
    this.meshes = new Map();   // tree id -> mesh
    this.falling = [];         // active fall animations
    this.logs = [];            // flying logs
    this.shakes = new Map();
    this.notch = null;
    this.batches = new Map();  // geometry uuid -> { geo, set of proxies, InstancedMesh }
    this.dirty = true;
    for (const t of game.state.trees) this.add(t);

    game.on('treeAdded', ({ tree }) => this.add(tree, true));
    game.on('treeRemoved', ({ tree }) => this.remove(tree));
    game.on('grown', ({ tree }) => this.refresh(tree, true));
    game.on('golden', ({ tree }) => this.refresh(tree)); // it wears its gold from the first moment
    game.on('glory', ({ before, tree }) => { for (const t of [before, tree]) if (t && !t.stump) this.refresh(t); });
    this.ties = { kept: this.tieMesh('#d9583b', 0.9), mark: this.tieMesh('#f4e6c0', 0.62), wait: this.tieMesh('#e9b430', 0.62) }; this.lit = new Set(); this.signs = this.signMesh(); this.tied = true;
    for (const k of ['ribbon', 'treeRemoved', 'grown', 'felled']) game.on(k, () => { this.tied = true; });
    game.on('strike', (e) => this.onStrike(e));
    game.on('felled', (e) => this.onFelled(e));
    game.on('thinned', ({ tree, by }) => (by && tree.stage >= 3 ? this.onFelled({ tree, yields: {}, by }) : this.remove(tree)));
  }

  // Standing trees and stumps are drawn as instanced batches, one per model
  // (species x variant x stage), so ~500 trees cost a few dozen draw calls.
  // Each tree keeps a lightweight proxy Object3D holding its transform; any
  // animation just edits the proxy and marks the batches dirty.
  add(tree, pop = false) {
    const proxy = new THREE.Object3D();
    proxy.userData.tree = tree;
    this.place(proxy, tree);
    this.meshes.set(tree.id, proxy);
    this.assign(proxy, tree);
    if (pop) { proxy.userData.pop = 0; proxy.scale.multiplyScalar(0.01); }
    return proxy;
  }
  // It comes out of the hands, not before them.
  fromHand(tree) { const proxy = this.meshes.get(tree.id); if (proxy?.userData.pop !== undefined) proxy.userData.pop = -1.2; }
  assign(proxy, tree) {
    const geo = this.geometryFor(tree);
    const key = geo.uuid;
    if (proxy.userData.batch === key) return;
    if (proxy.userData.batch) this.batches.get(proxy.userData.batch).set.delete(proxy);
    let b = this.batches.get(key);
    if (!b) {
      b = { geo, stump: !!tree.stump, set: new Set(), mesh: null, cap: 0 };
      this.batches.set(key, b);
    }
    b.set.add(proxy);
    proxy.userData.batch = key;
    this.dirty = true;
  }
  unassign(proxy) {
    const b = this.batches.get(proxy.userData.batch);
    if (b) b.set.delete(proxy);
    proxy.userData.batch = null;
    this.dirty = true;
  }
  // A real mesh copy of a tree, for animations that leave the batch (falling, sinking).
  detach(proxy, tree) {
    const m = new THREE.Mesh(this.geometryFor(tree), tree.stump ? staticMaterial : treeMaterial);
    m.castShadow = !tree.stump; m.receiveShadow = true;
    m.position.copy(proxy.position); m.quaternion.copy(proxy.quaternion); m.scale.copy(proxy.scale);
    this.root.add(m);
    this.unassign(proxy);
    return m;
  }
  syncBatches() {
    if (!this.dirty && this.saw === this.sight.version) return;
    this.dirty = false; this.saw = this.sight.version;
    for (const b of this.batches.values()) {
      const n = b.set.size;
      if (n > b.cap) {
        if (b.mesh) { b.mesh.removeFromParent(); b.mesh.dispose(); }
        b.cap = Math.max(16, Math.ceil(n * 1.5));
        b.mesh = new THREE.InstancedMesh(b.geo, b.stump ? staticMaterialInstanced : treeMaterialInstanced, b.cap);
        b.mesh.castShadow = !b.stump; b.mesh.receiveShadow = true;
        if (!b.stump) shadePlainly(b.mesh);
        b.mesh.userData.instTrees = []; b.mesh.frustumCulled = false; // only trees in the picture are sent
        this.root.add(b.mesh);
      }
      if (!b.mesh) continue;
      const list = b.mesh.userData.instTrees; list.length = 0;
      let i = 0;
      for (const p of b.set) {
        const { x, y, z } = p.position, k = p.scale.y;
        if (!this.sight.sees(x, y, z, 4.5 * k, 1.6 * k, !b.stump)) continue;
        p.updateMatrix();
        if (this.lit.size || b.mesh.instanceColor) b.mesh.setColorAt(i, this.lit.has(p.userData.tree) ? LIT : PLAIN);
        b.mesh.setMatrixAt(i++, p.matrix);
        list.push(p.userData.tree);
      }
      b.mesh.count = i;
      b.mesh.visible = i > 0;
      b.mesh.instanceMatrix.needsUpdate = true; if (b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate = true;
      b.mesh.boundingSphere = null; // recomputed lazily for culling and picking
    }
  }
  geometryFor(tree) {
    if (tree.stump) return stumpGeometry(tree.sp);
    const y = this.game.glory, geo = y && y.tree === tree && tree.stage >= 3 ? gloryGeometry(tree.sp, tree.variant, tree.stage, y.def.look) : tree.stage === STAGE_ANCIENT || (tree.golden && tree.stage >= 3) ? gloryGeometry(tree.sp, tree.variant, tree.stage, GOLD) : treeGeometry(tree.sp, tree.variant, tree.stage);
    return withShade(geo, tree.sp, tree.variant, tree.stage);
  }
  targetScale(tree) { return tree.stump ? (tree.stage === STAGE_ANCIENT ? 1.7 : 1) * tree.scale : STAGE_SCALE[tree.stage] * (tree.stage >= 2 ? tree.scale : tree.stage ? 1 : 1.55); } // a sprout is drawn larger than it is: one has to find what one planted
  place(obj, tree) {
    obj.position.set(tree.x + 0.5, this.heightAt(tree.x + 0.5, tree.z + 0.5) - 0.04, tree.z + 0.5);
    obj.rotation.set(0, tree.rot, 0);
    obj.scale.setScalar(this.targetScale(tree));
  }
  refresh(tree, grow = false) {
    const proxy = this.meshes.get(tree.id);
    if (!proxy) return;
    this.assign(proxy, tree);
    const target = this.targetScale(tree);
    if (grow) { proxy.userData.pop = 0; proxy.scale.setScalar(target * 0.7); } else proxy.scale.setScalar(target);
    this.dirty = true;
  }
  remove(tree) {
    const proxy = this.meshes.get(tree.id);
    if (!proxy) return;
    this.meshes.delete(tree.id);
    // Rotted stumps sink gently instead of vanishing.
    const mesh = this.detach(proxy, tree);
    this.falling.push({ mesh, sinkOnly: true, t: 0 });
  }

  // The trees that give what one asked for: lighter than the rest, and with a
  // small sign over each, seen through the woods in front (main.js: showGiving).
  signMesh() {
    // White above and blue below: seen against leaves, snow and gold alike.
    const geo = new THREE.OctahedronGeometry(0.27), at = geo.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < at.count; i += 3) { c.set(at.getY(i) + at.getY(i + 1) + at.getY(i + 2) > 0 ? '#ffffff' : '#2b6cb0'); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthTest: false, fog: false }), 16);
    m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 5; m.userData.noPick = true; this.scene.add(m); return m;
  }
  light(trees) { if (trees.length === this.lit.size && trees.every((t) => this.lit.has(t))) return; this.lit = new Set(trees); this.dirty = true; }
  updateSigns(dt, reduced) {
    const m = this.signs; m.visible = this.lit.size > 0; if (!m.visible) { m.count = 0; return; }
    this.signT = (this.signT || 0) + (reduced ? 0 : dt); let i = 0; const o = (this.signO ??= new THREE.Object3D());
    for (const t of this.lit) { const p = this.meshes.get(t.id); if (!p || t.stump || i >= 16) continue; const top = treeGeometry(t.sp, t.variant, t.stage).boundingBox.max.y * p.scale.y; o.position.set(p.position.x, p.position.y + top + 0.45 + Math.sin(this.signT * 2.2 + t.id) * 0.1, p.position.z); o.rotation.y = this.signT * 0.9; o.scale.set(1, 1.5, 1); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); }
    m.count = i; m.instanceMatrix.needsUpdate = true;
  }

  // --- Chopping feedback
  // A ribbon round the trees that stay, a chalk ring on those to fell.
  tieMesh(color, y) {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.13, 9, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.12 }), 96);
    m.count = 0; m.visible = false; m.frustumCulled = false; m.userData.y = y; m.userData.noPick = true; this.scene.add(m); return m;
  }
  syncTies() {
    if (!this.tied) return; this.tied = false; const at = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [k, m] of Object.entries(this.ties)) {
      const list = this.game.state.trees.filter((t) => t[k] && !t.stump).slice(0, 96); m.count = list.length; m.visible = list.length > 0;
      list.forEach((t, i) => { const s = this.targetScale(t), r = trunkRadius(t.sp) * s * 1.12 + 0.012, y = this.heightAt(t.x + 0.5, t.z + 0.5) + m.userData.y * s; m.setMatrixAt(i, at.compose(new THREE.Vector3(t.x + 0.5, y, t.z + 0.5), q, new THREE.Vector3(r, 1, r))); });
      m.instanceMatrix.needsUpdate = true;
    }
  }

  // “This kind”: a few of them stir and light up, one after another, as if a
  // wind had asked for them. No words. Each has a coat of light for a moment.
  stir(trees) { this.quietDown(); this.stirring = trees.map((tree, i) => ({ tree, t: -0.25 - i * 0.2, n: 0 })); }
  quietDown() { for (const q of this.stirring ?? []) this.uncoat(q); this.stirring = []; }
  uncoat(q) { if (!q.coat) return; q.coat.removeFromParent(); q.coat.material.dispose(); q.coat = null; }
  updateStir(dt, reduced) {
    if (!this.stirring?.length) return;
    const LASTS = 2.6;
    this.stirring = this.stirring.filter((q) => {
      const from = this.meshes.get(q.tree.id); q.t += dt;
      if (!from || q.tree.stump || q.t > LASTS) { this.uncoat(q); return false; }
      if (q.t < 0) return true;
      if (!q.coat) {
        q.coat = new THREE.Mesh(treeGeometry(q.tree.sp, q.tree.variant, q.tree.stage), new THREE.MeshBasicMaterial({ color: '#ffd978', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, fog: false }));
        q.coat.renderOrder = 3; this.root.add(q.coat);
        if (!this.shakes.has(q.tree.id)) this.shakes.set(q.tree.id, { t: 0, amp: 0.04, soft: true, dir: new THREE.Vector3(0.8, 0, 0.6) });
      }
      q.coat.position.copy(from.position); q.coat.quaternion.copy(from.quaternion); q.coat.scale.copy(from.scale).multiplyScalar(1.035);
      const x = q.t / LASTS; q.coat.material.opacity = 0.55 * (x < 0.25 ? x * 4 : ((1 - x) / 0.75) ** 1.5); // up quickly, and slowly out
      while (!reduced && q.n < 8 && q.n < q.t * 7) { q.n++; const a = Math.random() * 6.3, d = Math.random() * 0.8, k = from.scale.y; this.particles.glint(from.position.clone().add(new THREE.Vector3(Math.cos(a) * d * k, (1.6 + Math.random() * 1.7) * k, Math.sin(a) * d * k)), true); }
      return true;
    });
  }

  onStrike({ tree, clean, progress }) {
    const mesh = this.meshes.get(tree.id);
    if (!mesh) return;
    const sp = SPECIES_BY_ID[tree.sp];
    const p = this.game.state.player;
    const dir = new THREE.Vector3(p.x - (tree.x + 0.5), 0, p.z - (tree.z + 0.5)).normalize();
    const r = trunkRadius(tree.sp) * mesh.scale.x;
    const at = mesh.position.clone().add(new THREE.Vector3(dir.x * r, 0.32, dir.z * r));
    this.particles.chipsBurst(at, sp.wood, clean ? 8 : 4, dir, clean ? 0.9 : 0.75);
    if (clean) this.particles.chipsBurst(at, sp.bark, 3, dir, 0.7);
    this.shakes.set(tree.id, { t: 0, amp: clean ? 0.026 : 0.016, dir });
    // A few leaves shiver loose from the crown.
    if (!isConifer(sp)) for (let i = 0; i < (clean ? 3 : 1); i++) this.particles.fallingLeaf(mesh.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 2.2 * mesh.scale.y, (Math.random() - 0.5) * 1.2)), sp.leaf);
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

  onFelled({ tree, yields, plain = true, by = null }) {
    const proxy = this.meshes.get(tree.id);
    if (!proxy) return;
    if (this.notch && !by) { this.notch.removeFromParent(); this.notch = null; }
    const p = by ?? this.game.state.player;
    const away = new THREE.Vector3(tree.x + 0.5 - p.x, 0, tree.z + 0.5 - p.z).normalize();
    if (!isFinite(away.x)) away.set(1, 0, 0);
    // Detach the standing mesh for the fall animation and put a stump in its place.
    this.meshes.delete(tree.id);
    const standing = { ...tree, stump: false };
    const mesh = this.detach(proxy, standing);
    const stump = this.add(tree);
    stump.scale.setScalar(this.targetScale(tree));
    const axis = new THREE.Vector3(away.z, 0, -away.x);
    this.falling.push({ mesh, axis, t: 0, tree, away, yields, plain, landed: false, q0: mesh.quaternion.clone() });
    this.game.emit('fx', { type: 'creak', tree });
  }

  update(dt, playerPos, reduced) {
    // Growth pop
    for (const mesh of this.meshes.values()) {
      if (mesh.userData.pop === undefined) continue;
      mesh.userData.pop += dt * 2.2;
      const t = Math.max(0, Math.min(1, mesh.userData.pop));
      const target = this.targetScale(mesh.userData.tree);
      const k = reduced ? 1 : 1 + Math.sin(t * Math.PI) * 0.12;
      mesh.scale.setScalar(target * Math.max(0.01, t) * k);
      if (t >= 1) { delete mesh.userData.pop; mesh.scale.setScalar(target); }
      this.dirty = true;
    }
    this.updateStir(dt, reduced); this.updateSigns(dt, reduced);
    // Shake on strike
    for (const [id, s] of this.shakes) {
      const mesh = this.meshes.get(id);
      s.t += dt;
      if (!mesh || s.t > (s.soft ? 1.8 : 0.7)) { if (mesh) { mesh.rotation.x = 0; mesh.rotation.z = 0; this.dirty = true; } this.shakes.delete(id); continue; }
      const k = s.soft ? (reduced ? 0 : Math.sin(s.t * 6.5) * s.amp * (1 - s.t / 1.8)) : Math.sin(s.t * 18) * s.amp * (1 - s.t / 0.7) ** 2 * (reduced ? 0.3 : 1);
      mesh.rotation.x = -s.dir.z * k; mesh.rotation.z = s.dir.x * k;
      this.dirty = true;
    }
    // Falling trees
    this.falling = this.falling.filter((f) => {
      f.t += dt;
      if (f.sinkOnly) {
        f.mesh.position.y -= dt * 0.3; f.mesh.scale.multiplyScalar(1 - dt * 0.8);
        if (f.t > 1.2) { f.mesh.removeFromParent(); return false; }
        return true;
      }
      const T = 2.4, LEAN = 0.7; // it makes up its mind, and then takes its time
      if (f.t < T) {
        const x = Math.max(0, f.t - LEAN) / (T - LEAN), lean = Math.min(1, f.t / LEAN), sway = reduced ? 0 : Math.sin(f.t * 9) * 0.006 * (1 - lean);
        const ang = 0.05 * lean * lean + sway + (Math.PI / 2 - 0.13) * x * x * x;
        // The crown lets go of a few leaves on the way.
        if (!reduced && x > 0.1 && x < 0.9 && (f.shed = (f.shed ?? 0) + dt) > 0.16) { f.shed = 0; const fsp = SPECIES_BY_ID[f.tree.sp], hh = 2.1 * f.mesh.scale.y; if (!isConifer(fsp)) this.particles.fallingLeaf(f.mesh.position.clone().add(new THREE.Vector3(f.away.x * Math.sin(ang) * hh, Math.cos(ang) * hh, f.away.z * Math.sin(ang) * hh)), fsp.leaf); }
        f.mesh.quaternion.copy(f.q0).premultiply(new THREE.Quaternion().setFromAxisAngle(f.axis, ang));
      } else if (!f.landed) {
        f.landed = true;
        const sp = SPECIES_BY_ID[f.tree.sp];
        const h = f.mesh.scale.y;
        const crown = f.mesh.position.clone().addScaledVector(f.away, 2.2 * h); crown.y += 0.4;
        this.particles.leafBurst(crown, sp.leaf, isConifer(sp) ? 7 : 14, 0.7 * h);
        this.particles.dustPuff(f.mesh.position.clone().addScaledVector(f.away, 1.4 * h), '#cfc2a6', 8, 0.24);
        this.game.emit('fx', { type: 'thud', tree: f.tree });
        // What it gave lies along the trunk, and hops home: one kind at a time
        // if there is something to learn from it, all together if not.
        const gap = f.plain ? 0.1 : 0.48; let when = 0.7, along = 0;
        for (const [id, count] of inOrder(f.yields)) {
          const n = id.endsWith('_log') ? Math.min(4, count) : 1;
          for (let i = 0; i < n; i++) {
            const m = new THREE.Mesh(pieceGeometry(id, f.tree.sp), staticMaterial);
            m.castShadow = true;
            const pos = f.mesh.position.clone().addScaledVector(f.away, (0.5 + along++ * 0.42) * h);
            pos.y = this.heightAt(pos.x, pos.z) + 0.15;
            m.position.copy(pos);
            m.rotation.y = Math.atan2(f.away.x, f.away.z) + Math.PI / 2;
            this.scene.add(m);
            this.logs.push({ mesh: m, id, last: i === n - 1, tree: f.tree, t: -when - i * 0.1, from: pos.clone(), vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 2.2, (Math.random() - 0.5) * 1.5) });
            if (id.endsWith('_figured')) this.particles.sparkle(pos.clone().setY(pos.y + 0.4), '#ffe9a8', 12);
          }
          when += gap + (n - 1) * 0.1;
        }
        f.settle = 0;
      } else {
        f.settle += dt;
        if (f.settle < 0.4 && !reduced) {
          const b = Math.sin(f.settle / 0.4 * Math.PI) * 0.03;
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
        if (l.vel.lengthSq() > 0.05) l.mesh.rotation.x += dt * 4; // until it lies still
        l.start = l.mesh.position.clone();
        return true;
      }
      const t = Math.min(1, l.t / 0.45);
      const target = new THREE.Vector3(playerPos.x, playerPos.y + 0.5, playerPos.z);
      l.mesh.position.lerpVectors(l.start, target, t * t);
      l.mesh.position.y += Math.sin(t * Math.PI) * 0.9;
      l.mesh.scale.setScalar(1 - t * 0.7);
      if (t >= 1) { l.mesh.removeFromParent(); this.game.emit('fx', { type: 'pickup', id: l.last ? l.id : null, tree: l.tree }); return false; }
      return true;
    });
    this.syncBatches(); this.syncTies();
  }

  // Pickable objects: the instanced batches (picking maps instanceId back to a tree).
  meshList() { this.syncBatches(); return [...this.batches.values()].filter((b) => b.mesh && b.mesh.count).map((b) => b.mesh); }
  proxies() { return [...this.meshes.values()]; }
}
