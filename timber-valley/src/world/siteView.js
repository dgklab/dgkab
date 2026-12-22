// How worn places look: bare, brownish ground with a few charred stumps, that
// greens over as it heals, and a scatter of flowers once it has. The terrain's
// own vertex colours are changed, so snow, rain and light work as elsewhere.
// Costs two draw calls for all sites together.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { mulberry32 } from '../core/rng.js';
import { SITE_R } from '../data/restoration.js';
import { tag, LEAF, staticMaterialInstanced, treeMaterialInstanced } from './materials.js';

const WORN = new THREE.Color('#8f7d5f'), ASH = new THREE.Color('#6a6152');
const EDGE = 1.6;

function snag() {
  const a = new THREE.CylinderGeometry(0.07, 0.13, 0.42, 6); a.translate(0, 0.2, 0);
  const b = new THREE.ConeGeometry(0.05, 0.22, 4); b.rotateZ(0.35); b.translate(-0.04, 0.48, 0);
  const c = new THREE.CylinderGeometry(0.05, 0.07, 0.7, 5); c.rotateZ(Math.PI / 2 - 0.08); c.rotateY(0.7); c.translate(0.42, 0.06, 0.14);
  return mergeGeometries([tag(a, '#4b433b'), tag(b, '#3c352f'), tag(c, '#5a5046')]);
}
function bloom() {
  const parts = [];
  for (const [x, z, h, c] of [[0, 0, 0.24, '#f3e6b0'], [0.1, 0.05, 0.18, '#e9a7b8'], [-0.07, 0.09, 0.2, '#ffffff']]) {
    const st = new THREE.CylinderGeometry(0.01, 0.01, h, 3); st.translate(x, h / 2, z);
    const hd = new THREE.IcosahedronGeometry(0.048, 0); hd.translate(x, h + 0.02, z);
    parts.push(tag(st, '#5f7d3e', LEAF.DECIDUOUS, '#8a7a3a'), tag(hd, c, LEAF.DECIDUOUS, '#a8743c'));
  }
  return mergeGeometries(parts);
}

export class SiteView {
  constructor(game, scene, terrainMesh, decor, heightAt) {
    this.game = game; this.decor = decor; this.colors = terrainMesh.geometry.attributes.color;
    const pos = terrainMesh.geometry.attributes.position, rnd = mulberry32(game.state.seed ^ 0x517e);
    this.sites = (game.state.sites ?? []).map((c) => {
      const verts = [];
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x - c.x - 0.5, z - c.z - 0.5);
        if (d > SITE_R + EDGE) continue;
        const k = Math.min(1, (SITE_R + EDGE - d) / EDGE), ash = rnd(), at = Math.sin(x * 0.9 + c.x) * Math.sin(z * 0.8 + c.z * 1.7) + 0.35 * Math.sin((x + z) * 1.3);
        verts.push({ i, k: k * (0.88 + rnd() * 0.12), ash: Math.max(0, Math.min(1, 0.3 + at * 0.55 + ash * 0.08)), r: this.colors.getX(i), g: this.colors.getY(i), b: this.colors.getZ(i) });
      }
      const spots = Array.from({ length: 34 }, () => { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * SITE_R; return [c.x + 0.5 + Math.cos(a) * r, c.z + 0.5 + Math.sin(a) * r, rnd()]; });
      const tiles = [];
      for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (Math.hypot(dx, dz) <= SITE_R + 0.5) tiles.push([c.x + dx, c.z + dz, rnd()]);
      return { c, verts, spots, tiles, shown: -1, bloom: c.done ? 1 : 0 };
    });
    const n = Math.max(1, this.sites.length);
    this.snags = new THREE.InstancedMesh(snag(), staticMaterialInstanced, n * 4);
    this.blooms = new THREE.InstancedMesh(bloom(), treeMaterialInstanced, n * 30);
    this.snags.castShadow = true;
    for (const m of [this.snags, this.blooms]) { m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
    this.heightAt = heightAt; this.dirty = true;
    for (const e of ['built', 'demolished', 'moduleAdded', 'moduleRemoved', 'planted']) game.on(e, () => { this.stale = true; });
  }

  // Eases towards how healed each site is.
  update(dt) {
    let moved = this.dirty || this.stale;
    for (const s of this.sites) {
      const goal = s.c.heal;
      if (s.shown < 0) s.shown = goal;
      if (s.shown !== goal) { const d = goal - s.shown; s.shown = Math.abs(d) < 0.004 ? goal : s.shown + d * Math.min(1, dt * 0.9); s.paint = true; moved = true; }
      if (s.c.done && s.bloom < 1) { s.bloom = Math.min(1, s.bloom + dt * 0.4); moved = true; }
      if (s.paint || this.dirty) { s.paint = false; this.paint(s); }
    }
    if (moved) this.place();
    this.dirty = this.stale = false;
  }
  paint(s) {
    const worn = 1 - s.shown, c = new THREE.Color(), soil = new THREE.Color();
    for (const v of s.verts) {
      // Ash lies in broad drifts.
      const k = v.k * worn * 0.95;
      c.setRGB(v.r, v.g, v.b).lerp(soil.copy(WORN).lerp(ASH, v.ash), k);
      this.colors.setXYZ(v.i, c.r, c.g, c.b);
    }
    this.colors.needsUpdate = true;
    // Grass and flowers come back tile by tile.
    for (const t of s.tiles) {
      const want = s.shown >= t[2] * 0.95 + 0.04 || s.shown >= 1;
      if (want === t[3]) continue;
      t[3] = want;
      const g = this.game, i = t[1] * g.terrain.W + t[0];
      if (!want) this.decor.hideTile(t[0], t[1]);
      else if (!g.index.buildings.has(i) && !g.modules.tiles.has(i)) this.decor.showTile(t[0], t[1]);
    }
  }
  place() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const put = (mesh, i, [x, z, r], size, sunk = 0) => { p.set(x, this.heightAt(x, z) - 0.02 - sunk, z); q.setFromAxisAngle(up, r * 6.28); sc.setScalar(size * (0.8 + r * 0.5)); mesh.setMatrixAt(i, m.compose(p, q, sc)); };
    // Nothing stands inside a house: a stump needs room for the log beside it too.
    const g = this.game, W = g.terrain.W, taken = (x, z) => { const i = Math.floor(z) * W + Math.floor(x); return g.index.buildings.has(i) || g.modules.tiles.has(i) || g.index.trees.has(i); };
    const log = ([x, z, r]) => { const a = r * 6.28 - 0.35; return [x + Math.cos(a) * 0.75, z - Math.sin(a) * 0.75]; };
    this.sites.forEach((s, n) => {
      for (let i = 0; i < 4; i++) put(this.snags, n * 4 + i, s.spots[i], taken(s.spots[i][0], s.spots[i][1]) || taken(...log(s.spots[i])) || s.shown >= 0.87 ? 0 : 1, s.shown * 0.95); // they sink into the moss
      for (let i = 0; i < 30; i++) put(this.blooms, n * 30 + i, s.spots[4 + i], taken(s.spots[4 + i][0], s.spots[4 + i][1]) ? 0 : s.bloom);
    });
    this.snags.instanceMatrix.needsUpdate = this.blooms.instanceMatrix.needsUpdate = true;
    this.snags.visible = this.sites.some((s) => s.shown < 0.87);
    this.blooms.visible = this.sites.some((s) => s.bloom > 0);
  }
}
