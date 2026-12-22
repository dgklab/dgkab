// Draws what stands around the homes of those who moved in, and the paths that
// wear into the grass where people walk. Everything by one home is one mesh,
// its lights another; boats rock on their own.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { buildModel } from './buildingModels.js';
import { glowMatShared } from './materials.js';
import { vertexColorMaterial } from './merge.js';
import { WORN_FULL, WORN_SEEN } from '../systems/trodden.js';
import { SITE_R } from '../data/restoration.js';

const angleOf = (t) => (t.x * 73 + t.z * 31) % 8 * Math.PI / 4;

export class FolkView {
  constructor(game, scene, particles, heightAt, decor, terrainMesh) {
    this.game = game; this.particles = particles; this.heightAt = heightAt; this.decor = decor;
    this.root = new THREE.Group(); scene.add(this.root);
    this.meshes = []; this.boats = []; this.smoke = []; this.lights = []; this.hidden = new Set(); this.known = null;
    this.colors = terrainMesh.geometry.attributes.color; this.base = new Map(); this.at = null; this.pos = terrainMesh.geometry.attributes.position;
    this.dirt = new THREE.Color('#c3a470'); this.worn = new Map(); this.timer = 0;
    game.on('touches', ({ touches }) => this.build(touches));
    if (game.folk) this.build(game.folk.touches);
    this.wear(true);
  }

  build(touches) {
    const was = this.known; this.known = new Set(touches.map((t) => `${t.id}:${t.key}:${t.opts?.form ?? ''}:${t.x},${t.z}`));
    const now = [...this.known].sort().join('|'); if (now === this.shape) return; this.shape = now;
    for (const m of [...this.meshes, ...this.boats.map((b) => b.group)]) { m.removeFromParent(); m.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    this.meshes = []; this.boats = []; this.smoke = []; this.lights = [];
    const groups = new Map(), tiles = new Set();
    for (const t of touches) {
      const kit = buildModel(t.model, 'pine', 0, t.opts ?? {}), g = new THREE.Group(), fresh = was && !was.has(`${t.id}:${t.key}:${t.opts?.form ?? ''}:${t.x},${t.z}`);
      g.add(kit.group);
      const x = t.x + 0.5, z = t.z + 0.5, water = t.kind === 'water', y = water ? -0.05 : this.heightAt(x, z) - 0.01;
      g.position.set(x, y, z); g.rotation.y = angleOf(t);
      // Glowing parts share the light of every other window in the valley.
      g.traverse((o) => { if (o.isMesh && kit.glows.includes(o.material)) o.material = glowMatShared(`#${o.material.emissive.getHexString()}`); });
      if (water) { this.root.add(g); this.boats.push({ group: g, y, k: t.x * 1.7 + t.z }); g.traverse((o) => { o.castShadow = false; }); } else {
        g.updateMatrixWorld(true);
        g.traverse((o) => {
          if (!o.isMesh) return;
          const geo = o.geometry.applyMatrix4(o.matrixWorld), id = `${t.id}|${o.material.uuid}|${o.castShadow}|${Object.keys(geo.attributes).sort()}`;
          if (!groups.has(id)) groups.set(id, { material: o.material, cast: o.castShadow, geos: [] });
          groups.get(id).geos.push(geo);
        });
        tiles.add(t.z * this.game.terrain.W + t.x);
      }
      if (t.model === 't_kiln') this.smoke.push(new THREE.Vector3(x, y + 0.75, z));
      if (t.model === 't_lamp') this.lights.push({ pos: new THREE.Vector3(x, y + 0.85, z), color: new THREE.Color('#ffb766'), distance: 4.5, intensity: 0, max: 5 });
      if (fresh) { this.particles.dustPuff(new THREE.Vector3(x, y, z), '#d8cdb8', 10, 0.3); this.particles.sparkle(new THREE.Vector3(x, y + 0.6, z), '#ffe9a8', 10); }
    }
    for (const { material, cast, geos } of groups.values()) {
      const m = new THREE.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos, false), material);
      if (geos.length > 1) for (const q of geos) q.dispose();
      m.castShadow = cast; m.receiveShadow = true; this.root.add(m); this.meshes.push(m);
    }
    const W = this.game.terrain.W;
    for (const i of this.hidden) if (!tiles.has(i) && !this.lying?.has(i) && !this.game.index.buildings.has(i) && !this.game.modules.tiles.has(i)) this.decor.showTile(i % W, Math.floor(i / W));
    for (const i of tiles) this.decor.hideTile(i % W, Math.floor(i / W));
    this.hidden = tiles;
  }

  // Paths. The ground's own colours are changed at the corner of a tile.
  wear(first = false) {
    const s = this.game.state, W1 = this.game.terrain.W + 1;
    if (!this.at) {
      this.at = new Map();
      for (let i = 0; i < this.pos.count; i++) { const k = Math.round(this.pos.getZ(i)) * W1 + Math.round(this.pos.getX(i)); if (!this.at.has(k)) this.at.set(k, []); this.at.get(k).push(i); }
    }
    let moved = false; const c = new THREE.Color();
    for (const [key, n] of Object.entries(s.worn ?? {})) {
      const k = +key, goal = Math.max(0, Math.min(1, (n - WORN_SEEN) / (WORN_FULL - WORN_SEEN))) * 0.88, have = this.worn.get(k) ?? 0;
      if (Math.abs(goal - have) < 0.03 && !(goal === 0 && have > 0)) continue;
      const x = k % W1, z = Math.floor(k / W1);
      if (s.sites?.some((q) => !q.done && Math.hypot(q.x + 0.5 - x, q.z + 0.5 - z) < SITE_R + 1.7)) continue; // that ground has colours of its own
      for (const i of this.at.get(k) ?? []) {
        if (!this.base.has(i)) this.base.set(i, [this.colors.getX(i), this.colors.getY(i), this.colors.getZ(i)]);
        c.setRGB(...this.base.get(i)).lerp(this.dirt, goal); this.colors.setXYZ(i, c.r, c.g, c.b);
      }
      this.worn.set(k, goal); moved = true;
    }
    if (!moved) return;
    this.colors.needsUpdate = true;
    // The grass lies down where the path has come through.
    const W = W1 - 1, lie = new Set(), full = (x, z) => (this.worn.get(z * W1 + x) ?? 0) > 0.45;
    for (const [k, v] of this.worn) if (v > 0.45) { const x = k % W1, z = Math.floor(k / W1); for (const [tx, tz] of [[x, z], [x - 1, z], [x, z - 1], [x - 1, z - 1]]) if (tx >= 0 && tz >= 0 && [[0, 0], [1, 0], [0, 1], [1, 1]].filter(([a, b]) => full(tx + a, tz + b)).length >= 2) lie.add(tz * W + tx); }
    const g = this.game;
    for (const i of this.lying ?? []) if (!lie.has(i) && !this.hidden.has(i) && !g.index.buildings.has(i) && !g.modules.tiles.has(i)) this.decor.showTile(i % W, Math.floor(i / W));
    for (const i of lie) this.decor.hideTile(i % W, Math.floor(i / W));
    this.lying = lie;
  }

  update(dt, clock, night, reduced) {
    if ((this.timer += dt) > 2) { this.timer = 0; this.wear(); }
    for (const b of this.boats) { b.group.position.y = b.y + (reduced ? 0 : Math.sin(clock * 1.1 + b.k) * 0.02); b.group.rotation.z = reduced ? 0 : Math.sin(clock * 0.8 + b.k) * 0.035; }
    for (const p of this.smoke) if (Math.random() < dt * (reduced ? 0.4 : 1.1)) this.particles.smoke(p.clone());
    for (const l of this.lights) l.intensity = l.max * night * 0.8;
  }
}
