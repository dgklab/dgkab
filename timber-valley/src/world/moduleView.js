// Draws free-build pieces. All pieces are merged into a handful of meshes (one
// per material), rebuilt when a piece is added or removed, so a whole house
// costs a few draw calls. Picking maps a hit back to the nearest piece.
import * as THREE from 'three';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { moduleTransform, roofShape, DIRS, LEVEL_H } from '../systems/modules.js';
import { framePieces, piecesLeft } from '../systems/outline.js';
import { matOf } from '../systems/paint.js';
import { buildModel, ROOF_RISE } from './buildingModels.js';
import { Raising, standing } from './raising.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';

const finder = (list) => { const tiles = new Map(list.filter((m) => m.m === 'm_roof').map((m) => [`${m.x},${m.z},${m.lv}`, m])); return (x, z, lv) => tiles.get(`${x},${z},${lv}`); };

function pieceGroup(m, at) {
  const kit = buildModel(m.m, matOf(m), 0, m.m === 'm_roof' ? roofShape(m, at) : { upper: m.lv > 0, on: m.on });
  const t = moduleTransform(m);
  kit.group.position.set(t.x, t.y, t.z);
  kit.group.rotation.y = t.ry;
  return kit.group;
}

// One mesh per material for a list of pieces; `all` are those standing together.
function mergePieces(list, all = list) {
  const at = finder(all), groups = new Map(), meshes = [];
  for (const m of list) {
    const g = pieceGroup(m, at);
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.isMesh) return;
      const parts = !o.geometry.index && o.geometry.userData.parts, geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); geo.userData = { parts: parts || [geo.attributes.position.count] };
      const key = `${o.material.uuid}|${o.castShadow}|${Object.keys(geo.attributes).sort().join()}`;
      if (!groups.has(key)) groups.set(key, { material: o.material, cast: o.castShadow, geos: [] });
      groups.get(key).geos.push(geo);
    });
  }
  for (const { material, cast, geos } of groups.values()) {
    const parts = geos.flatMap((g) => g.userData.parts), merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    for (const g of geos) if (g !== merged) g.dispose();
    if (!merged) continue;
    if (merged !== geos[0]) merged.userData.parts = parts; // for world/raising.js
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = cast; mesh.receiveShadow = true;
    mesh.userData.modules = true;
    meshes.push(mesh);
  }
  return meshes;
}

export class ModuleView {
  constructor(game, scene, particles, decor) {
    this.game = game; this.scene = scene; this.particles = particles; this.decor = decor;
    this.root = new THREE.Group(); this.root.name = 'modules';
    scene.add(this.root);
    this.meshes = [];
    this.ghost = null;
    this.hiddenIds = new Set(); // cut away to show the forester inside
    this.rebuild(); this.showFrame();
    game.on('frame', () => this.showFrame());
    for (const e of ['moduleAdded', 'moduleRemoved']) game.on(e, () => { if (game.state.frame) this.showFrame(); });
    game.on('moduleAdded', ({ module }) => { this.rebuild(true); this.puff(module); });
    game.on('houseBuilt', ({ modules }) => { this.rebuild(true, false); for (const m of modules) if (m.lv === 0) this.puff(m); });
    game.on('moduleTurned', () => this.rebuild());
    game.on('moduleRemoved', ({ module }) => { this.rebuild(); this.puff(module); });
  }

  roofAt(m) { return roofShape(m, (x, z, lv) => this.game.modules.tile(x, z, lv)); }

  puff(m) {
    const t = moduleTransform(m);
    this.particles.dustPuff(new THREE.Vector3(t.x, t.y + 0.2, t.z), '#d8cdb8', 8, 0.2);
  }

  // `add`: something new has come, and is put in its place before one’s eyes; what stood there stays put.
  rebuild(add = false, quick = true) {
    this.raising?.done(); this.raising = null; const was = add ? standing(this.root) : null;
    // Grass and flowers don't poke up through ground-floor decks.
    const floors = new Set(this.game.state.modules.filter((m) => m.m === 'm_floor' && m.lv === 0).map((m) => `${m.x},${m.z}`));
    for (const k of this.hidden || []) if (!floors.has(k)) { const [x, z] = k.split(',').map(Number); this.decor?.showTile(x, z); }
    for (const k of floors) if (!this.hidden?.has(k)) { const [x, z] = k.split(',').map(Number); this.decor?.hideTile(x, z); }
    this.hidden = floors;
    for (const mesh of this.meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.meshes = mergePieces(this.game.state.modules.filter((m) => !this.hiddenIds.has(m.id)), this.game.state.modules);
    for (const mesh of this.meshes) this.root.add(mesh);
    if (add) { this.raising = new Raising(this.root, { was, quick }); if (this.raising.over) this.raising = null; }
    // The same lamp keeps the same light, so nothing blinks when you build.
    const lit = this.lampById ?? new Map(); this.lampById = new Map();
    this.lamps = this.game.state.modules.filter((m) => ['f_lamp', 'f_stove'].includes(m.m) && !this.hiddenIds.has(m.id)).map((m) => { const t = moduleTransform(m); const l = lit.get(m.id) ?? this.lampOf(m, t); this.lampById.set(m.id, l); return l; });
  }

  lampOf(m, t) {
    if (m.m !== 'f_stove') return { pos: new THREE.Vector3(t.x, t.y + 1.15, t.z), color: new THREE.Color('#ffb766'), distance: 4.5, intensity: 0 };
    const [dx, dz] = DIRS[(m.dir ?? 0) ^ 2]; // the way it faces
    return { pos: new THREE.Vector3(t.x + dx * 0.35, t.y + 0.6, t.z + dz * 0.35), color: new THREE.Color('#ff9a4a'), distance: 4, intensity: 0, fire: true };
  }
  // Smoke above the roof over each stove, day and night.
  update(dt, reduced) {
    if (this.raising) { const r = this.raising, n = r.step(reduced ? 9 : dt); if (n && !reduced) this.onLand?.(r.k, n); if (r.over) { this.raising = null; this.onRaised?.(); } }
    this.clock = (this.clock ?? 0) + dt;
    if (Math.random() > dt * (reduced ? 0.4 : 1.1)) return;
    const stoves = this.game.state.modules.filter((m) => m.m === 'f_stove'), m = stoves[Math.floor(Math.random() * stoves.length)];
    if (!m) return;
    let top = m.lv; while (this.game.modules.tile(m.x, m.z, top + 1)) top++;
    const t = moduleTransform(m), over = this.game.modules.tile(m.x, m.z, top), roof = over?.m === 'm_roof' ? 0.75 + ROOF_RISE * this.roofAt(over).up : 0;
    if (roof && this.hiddenIds.size) return; // looking in under the roof
    this.particles.smoke(new THREE.Vector3(t.x, m.y + top * LEVEL_H + (roof || 1.3), t.z));
  }

  // The light of lamps and stoves, for the few real lights of the world.
  lightSources(night) {
    const t = this.clock ?? 0, flick = 0.9 + Math.sin(t * 12) * 0.06 + Math.sin(t * 5.3) * 0.06;
    for (const l of this.lamps) l.intensity = l.fire ? (0.8 + 5 * night) * flick : 5 * night;
    return this.lamps;
  }

  // Nearest piece to a ray hit on the merged meshes.
  pieceNear(point) {
    let best = null, bd = 0.9;
    // Well inside a tile and above its floor, it can only be the furniture.
    const ix = this.game.modules, x = Math.floor(point.x), z = Math.floor(point.z), fx = point.x - x, fz = point.z - z;
    if (Math.min(fx, 1 - fx, fz, 1 - fz) > 0.08) for (let lv = 0; lv < 5; lv++) {
      const f = ix.furniture(x, z, lv), up = f && point.y - moduleTransform(f).y - 0.1;
      if (f && !this.hiddenIds.has(f.id) && up > 0.005 && up < 1.1) return f;
    }
    for (const m of this.game.state.modules) {
      if (this.hiddenIds.has(m.id)) continue;
      const t = moduleTransform(m);
      const def = BUILDING_BY_ID[m.m];
      const cy = t.y + (def.role === 'floor' ? 0.05 : def.role === 'furniture' ? 0.35 : def.role === 'roof' ? 0.35 + ROOF_RISE * this.roofAt(m).up : LEVEL_H * 0.45);
      const d = Math.hypot(point.x - t.x, (point.y - cy) * 0.8, point.z - t.z);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  pickables() { return [...this.meshes, ...(this.frame?.children ?? [])]; }

  // The house that is marked out: what is still to come, faint as chalk.
  showFrame() {
    if (this.frame) { this.frame.removeFromParent(); for (const m of this.frame.children) { m.geometry.dispose(); m.material.dispose(); } this.frame = null; }
    const left = piecesLeft(this.game);
    if (!left.length) return;
    this.frame = new THREE.Group();
    for (const mesh of mergePieces(left, framePieces(this.game))) {
      mesh.userData = { frame: true }; mesh.castShadow = false;
      mesh.material = mesh.material.clone(); Object.assign(mesh.material, { transparent: true, opacity: 0.32 });
      mesh.material.color.lerp(new THREE.Color('#ffffff'), 0.4);
      this.frame.add(mesh);
    }
    this.scene.add(this.frame);
  }

  // Cutaway: hide the pieces of one house above the forester's storey, so
  // they can be seen inside. Rebuilds only when the hidden set changes.
  setCut(ids) {
    const key = [...ids].sort((a, b) => a - b).join(',');
    if (key === this.cutKey) return;
    this.cutKey = key;
    this.hiddenIds = ids;
    this.rebuild();
  }

  // --- Placement ghost
  showGhost(piece, ok) {
    const roof = piece.m === 'm_roof' ? roofShape(piece, (x, z, lv) => this.game.modules.tile(x, z, lv)) : null;
    const key = `${piece.m}|${piece.mat}|${roof ? Object.values(roof) : piece.lv > 0}`;
    if (!this.ghost || this.ghost.key !== key) {
      this.hideGhost();
      const kit = buildModel(piece.m, piece.mat, 0, roof ?? { upper: piece.lv > 0 });
      const group = new THREE.Group(); group.add(kit.group);
      this.addGhost(key, group);
    }
    const t = moduleTransform(piece);
    const g = this.ghost.group;
    g.position.set(t.x, t.y + 0.02, t.z); g.rotation.y = t.ry;
    this.tintGhost(ok);
  }
  // A whole house: `plan` counts from its own corner, which stands at x, y, z.
  showHouse(key, plan, x, y, z, ok) {
    if (this.ghost?.key !== key) {
      this.hideGhost();
      const group = new THREE.Group();
      for (const mesh of mergePieces(plan.pieces.map((m) => ({ ...m, y: 0 })))) group.add(mesh);
      this.addGhost(key, group, true);
    }
    this.ghost.group.position.set(x, y + 0.02, z);
    this.tintGhost(ok);
  }
  addGhost(key, group, own = false) {
    group.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.7; o.castShadow = false;
      o.userData.baseColor = o.material.color.clone();
    });
    this.scene.add(group);
    this.ghost = { key, group, own };
  }
  tintGhost(ok) {
    this.ghost.group.traverse((o) => { if (o.isMesh && o.userData.baseColor) o.material.color.copy(o.userData.baseColor).lerp(new THREE.Color(ok ? '#ffffff' : '#ff8a70'), ok ? 0 : 0.5); });
  }
  hideGhost() {
    if (!this.ghost) return;
    this.ghost.group.removeFromParent();
    this.ghost.group.traverse((o) => { if (!o.isMesh) return; o.material.dispose(); if (this.ghost.own) o.geometry.dispose(); });
    this.ghost = null;
  }
}
