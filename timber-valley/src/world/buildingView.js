// Buildings, landmarks, construction ghosts and the "raise" animation.
import * as THREE from 'three';
import { Raising, standing } from './raising.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { matOf } from '../systems/paint.js';
import { bestStock } from '../systems/quality.js';
import { mat, sharedGlowMaterials } from './materials.js';
import { BUILDING_BY_ID, footprint } from '../data/buildings.js';
import { buildModel, masterworkDisplay, TOWER_LEG } from './buildingModels.js';
import { isBedOfEarth, stageOf } from '../systems/garden.js';
import { Yard } from './yard.js';
import { ITEMS } from '../data/items.js';

const MASTERWORKS = ITEMS.filter((it) => it.tags.includes('masterwork'));
import { tilesOf } from '../systems/construction.js';

const KIND_OF_POI = { elder_oak: 'elderOak', old_cabin: 'ruinCabin', workshop_ruin: 'ruinWorkshop', waterfall: 'waterfall', lookout: 'lookout', mist_pool: 'pool', alpine_landing: 'landing', mountain_hut: 'refuge', old_mill: 'ruinMill', glacier: 'glacier', high_cairn: 'highCairn', meadow_landing: 'landing', weaver_hut: 'weaverHut', grandmother_willow: 'grandmotherWillow', heron_hide: 'heronHide', ring_stones: 'ringStones' };

const FAINT = new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.34 });
// The same through whatever stands in front of it, fainter still.
const BEHIND = new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.18, depthWrite: false, depthFunc: THREE.GreaterDepth });
const FENCES = new Set(['fence', 'wattle']), SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class BuildingView {
  constructor(game, scene, particles, heightAt, decor) {
    this.game = game; this.scene = scene; this.particles = particles; this.heightAt = heightAt; this.decor = decor;
    this.root = new THREE.Group(); scene.add(this.root);
    this.yard = new Yard(this.root);
    this.items = new Map(); // building id -> { group, kit, building }
    this.pois = [];
    this.lights = [];
    for (const b of game.state.buildings) this.add(b, false);
    for (const [id, p] of Object.entries(game.terrain.pois)) this.addPoi(id, p);
    const again = (b) => { this.remove(b, true); this.add(b, false); };
    game.on('built', ({ building }) => { this.add(building, true); this.fencesBy(building).forEach(again); });
    game.on('demolished', ({ building }) => { this.remove(building); this.fencesBy(building).forEach(again); });
    game.on('lifted', ({ building }) => { this.remove(building, true); this.beside = this.fencesBy(building); });
    game.on('moved', ({ building }) => { this.add(building, false); for (const b of new Set([...(this.beside ?? []), ...this.fencesBy(building)])) again(b); });
    game.on('rebuilt', ({ building }) => { again(building); this.fencesBy(building).forEach(again); });
    // Masterworks you own are set out in every Moon Pavilion.
    game.on('item', ({ id }) => { if (MASTERWORKS.some((m) => m.id === id)) this.refreshDisplays(); });
    game.on('inventory', () => this.refreshDisplays());
    this.ghost = null;
  }

  baseY(def, x, z, rot) {
    const tiles = tilesOf(def, x, z, rot);
    if (def.place === 'bridge' || def.place === 'dock') {
      const land = tiles.map(([tx, tz]) => this.heightAt(tx + 0.5, tz + 0.5)).filter((h) => h > -0.1);
      return Math.max(0.15, ...land) + (def.place === 'dock' ? 0.05 : 0);
    }
    let hmax = -Infinity, hsum = 0, n = 0;
    for (const [tx, tz] of tiles) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { const h = this.heightAt(tx + dx, tz + dz); hmax = Math.max(hmax, h); hsum += h; n++; }
    return Math.max(hsum / n + 0.04, hmax - 0.12);
  }

  // Fences reach for one another. A fence goes the way it was turned, and meets
  // those beside it that lie or end in its line; corners and slopes follow.
  fencesBy(b) { return FENCES.has(b.type) ? SIDES.map(([dx, dz]) => this.game.buildingAt(b.x + dx, b.z + dz)).filter((o) => o && FENCES.has(o.type) && this.items.has(o.id)) : []; }
  armsOf(b) {
    const along = b.rot % 2, def = BUILDING_BY_ID[b.type], y = this.baseY(def, b.x, b.z, b.rot), out = [];
    for (const [dx, dz] of SIDES) {
      const o = this.game.buildingAt(b.x + dx, b.z + dz), axis = dz ? 1 : 0;
      if (o && FENCES.has(o.type) && (axis === along || axis === o.rot % 2)) out.push([dx, dz, (this.baseY(def, o.x, o.z, o.rot) - y) / 2]);
    }
    // At the end of a line, or all alone, it still fills its own square.
    const mine = out.filter(([, dz]) => (dz ? 1 : 0) === along);
    if (!out.length) out.push(...(along ? [[0, -1, 0, true], [0, 1, 0, true]] : [[-1, 0, 0, true], [1, 0, 0, true]]));
    else if (out.length === 1 && mine.length) out.push([-mine[0][0], -mine[0][1], 0, true]);
    // As seen by a model that has been turned.
    const a = -b.rot * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    return out.map(([x, z, up, end]) => [c * x - s * z, s * x + c * z, up, end]);
  }

  placeGroup(group, def, x, z, rot) {
    const [w, d] = footprint(def, rot);
    group.position.set(x + w / 2, this.baseY(def, x, z, rot), z + d / 2);
    group.rotation.y = -rot * Math.PI / 2;
  }

  // On sloping ground a house would stand on air along its lower side: stone
  // goes down to meet the earth, or longer legs where it stands on legs.
  foot(group, def, b) {
    if (def.place && def.place !== 'land' && def.place !== 'waterside') return;
    if (def.size[0] * def.size[1] < 4 || def.id === 'stilt_house') return;
    let low = Infinity;
    for (const [tx, tz] of tilesOf(def, b.x, b.z, b.rot)) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) low = Math.min(low, this.heightAt(tx + dx, tz + dz));
    const drop = group.position.y - low;
    if (drop < 0.08) return;
    const box = new THREE.Box3(), v = new THREE.Vector3();
    group.children[0].traverse((o) => { const p = o.isMesh && o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.13 && p.getY(i) > -0.02) box.expandByPoint(v.fromBufferAttribute(p, i).setY(0)); });
    if (box.isEmpty()) return;
    const w = box.max.x - box.min.x, d = box.max.z - box.min.z, h = drop + 0.1, cx = (box.max.x + box.min.x) / 2, cz = (box.max.z + box.min.z) / 2;
    const add = (sx, sz, x, z, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), mat(color)); m.position.set(x, 0.01 - h / 2, z); m.castShadow = m.receiveShadow = true; group.add(m); };
    if (def.id === 'watchtower') for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) add(0.14, 0.14, x, z, TOWER_LEG());
    else if (def.id === 'pavilion') { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, h, 6), mat('#7e7b71')); m.position.y = 0.01 - h / 2; m.castShadow = m.receiveShadow = true; group.add(m); }
    else {
      // Laid in courses, each a little wider than the one above, down the bank.
      const rows = Math.max(1, Math.round(h / 0.26)), rh = h / rows, light = [], dark = [];
      for (let i = 0; i < rows; i++) {
        const out = Math.min(0.2, i * 0.035) - 0.06, g = new THREE.BoxGeometry(w + out, rh, d + out);
        g.translate(cx, 0.01 - rh * (i + 0.5), cz); (i % 2 ? dark : light).push(g);
      }
      for (const [list, color] of [[light, '#8d8a80'], [dark, '#827f75']]) {
        if (!list.length) continue;
        const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mat(color));
        m.castShadow = m.receiveShadow = true; group.add(m);
      }
    }
  }

  add(b, animate) {
    const def = BUILDING_BY_ID[b.type];
    const kit = buildModel(b.type, matOf(b), b.paint ? 0 : b.grade || 0, isBedOfEarth(b) ? { crop: b.crop ?? null, stage: stageOf(b) } : FENCES.has(b.type) ? { arms: this.armsOf(b) } : b.up ? { up: b.up } : {});
    const group = new THREE.Group();
    group.add(kit.group);
    this.placeGroup(group, def, b.x, b.z, b.rot);
    group.userData.building = b;
    this.root.add(group);
    const item = { group, kit, building: b, def, raise: animate ? 0 : 1 };
    if (def.light) {
      // Lights are served from a small fixed pool (see World) to keep mobile
      // shaders stable; here we only record where the light comes from.
      const at = new THREE.Vector3(...(kit.lightAt || [0, def.light.height, 0]));
      group.updateMatrixWorld(true);
      item.light = { pos: at.applyMatrix4(group.matrixWorld), color: new THREE.Color(def.light.color), distance: def.light.windows ? 5.5 : 4.5, intensity: 0 };
    }
    this.items.set(b.id, item);
    if (!animate) this.yard.touch(b);
    if (b.type === 'pavilion') this.refreshDisplay(item);
    for (const [tx, tz] of tilesOf(def, b.x, b.z, b.rot)) this.decor?.hideTile(tx, tz);
    this.foot(group, def, b);
    if (animate) {
      item.raising = new Raising(kit.group);
      this.particles.dustPuff(group.position.clone(), '#d8cdb8', 18, 0.35);
    }
  }

  displayKey() { return MASTERWORKS.filter((m) => (this.game.state.inventory[m.id] || 0) > 0).map((m) => m.id).join(','); }
  refreshDisplay(item) {
    const key = this.displayKey();
    if (item.displayKey === key) return;
    item.display?.group.removeFromParent();
    item.displayKey = key;
    const owned = MASTERWORKS.filter((m) => key.split(',').includes(m.id));
    item.display = owned.length ? masterworkDisplay(owned) : null;
    if (item.display) item.kit.group.add(item.display.group);
  }
  refreshDisplays() { for (const it of this.items.values()) if (it.building.type === 'pavilion') this.refreshDisplay(it); }

  // All that is being put together stands, now.
  settle() { for (const p of this.pois) { p.raising?.done(); p.raising = null; } for (const it of this.items.values()) if (it.raising) { it.raising.step(99); it.raising = null; it.raise = 1; this.yard.touch(it.building); } }
  remove(b, silent = false) {
    const it = this.items.get(b.id);
    if (!it) return;
    it.raising?.done(); this.items.delete(b.id); this.yard.touch(b);
    it.group.removeFromParent(); it.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    for (const [tx, tz] of tilesOf(it.def, b.x, b.z, b.rot)) this.decor?.showTile(tx, tz);
    if (!silent) this.particles.dustPuff(it.group.position.clone(), '#d8cdb8', 14, 0.3);
  }

  addPoi(id, p) {
    const m = id === 'old_cabin' && this.game.state.mend, mend = m && Object.fromEntries(['roof', 'lamp', 'door', 'hearth'].map((k) => [k, m[k]?.w])); if (mend) mend.notch = m.notch?.length ?? 0;
    const kit = buildModel(KIND_OF_POI[id], undefined, 0, { mend, horse: id === 'workshop_ruin' && !this.game.state.horse, drop: this.heightAt(p.x + 0.5, p.z + 0.5) - 0.02 + 0.06 });
    const group = new THREE.Group(); group.add(kit.group);
    group.position.set(p.x + 0.5, this.heightAt(p.x + 0.5, p.z + 0.5) - 0.02, p.z + 0.5);
    group.userData.poi = id;
    this.root.add(group);
    // What shines from it when it is dark, onto the grass.
    const lights = (kit.lamps ?? []).map(([x, y, z]) => ({ pos: new THREE.Vector3(x, y, z).add(group.position), color: new THREE.Color('#ffae5c'), distance: 5, intensity: 0 }));
    this.pois.push({ id, group, kit, lights });
  }

  // Ember’s cabin with one more thing mended: the new look rises out of the old.
  remake(id, plain = false) {
    const i = this.pois.findIndex((p) => p.id === id), p = this.game.terrain.pois[id]; if (i < 0) return;
    const [was] = this.pois.splice(i, 1); was.raising?.done(); const stood = standing(was.kit.group); was.group.removeFromParent(); was.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    this.addPoi(id, p); if (plain) return; const now = this.pois.at(-1); now.raising = new Raising(now.kit.group, { was: stood }); now.fresh = 7;
    for (const [dx, dz] of [[-0.7, 0.8], [0.7, 0.8], [0, 1.2]]) this.particles.dustPuff(now.group.position.clone().add(new THREE.Vector3(dx, 0.2, dz)), '#d8cdb8', 8, 0.3);
  }

  // --- Ghost preview for placement
  // A building taken up is out of sight until it is set down again.
  lift(b, up) { const it = this.items.get(b.id); if (it) it.group.visible = !up; }
  // A trail of light on the ground from the ghost to each of `others`.
  trail(from, others) {
    if (!this.dots) {
      this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }), 40);
      this.dots.frustumCulled = false; this.dots.renderOrder = 4; this.scene.add(this.dots);
    }
    const mid = (b) => { const [w, d] = footprint(BUILDING_BY_ID[b.type], b.rot || 0); return [b.x + w / 2, b.z + d / 2]; }, m = new THREE.Matrix4();
    let n = 0;
    for (const o of others) {
      const [ax, az] = mid(from), [bx, bz] = mid(o), k = Math.max(3, Math.round(Math.hypot(bx - ax, bz - az) / 0.3));
      for (let i = 0; i <= k && n < 40; i++) { const x = ax + (bx - ax) * i / k, z = az + (bz - az) * i / k; m.setPosition(x, this.heightAt(x, z) + 0.12, z); this.dots.setMatrixAt(n++, m); }
    }
    this.dots.count = n; this.dots.visible = n > 0; this.dots.instanceMatrix.needsUpdate = true;
  }
  // Small lights on every tile that is close enough to one it would do well by.
  reach(tiles) {
    if (!this.reachDots) {
      if (!tiles.length) return;
      this.reachDots = new THREE.InstancedMesh(new THREE.RingGeometry(0.13, 0.22, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), 120);
      this.reachDots.frustumCulled = false; this.reachDots.renderOrder = 3; this.scene.add(this.reachDots);
    }
    const m = new THREE.Matrix4(); let n = 0;
    for (const [x, z] of tiles) if (n < 120) { m.setPosition(x + 0.5, this.heightAt(x + 0.5, z + 0.5) + 0.1, z + 0.5); this.reachDots.setMatrixAt(n++, m); }
    this.reachDots.count = n; this.reachDots.visible = n > 0; this.reachDots.instanceMatrix.needsUpdate = true;
  }
  showGhost(type, mat, x, z, rot, ok, near = [], good = []) {
    this.trail({ type, x, z, rot }, near); this.reach(good);
    const grade = mat ? bestStock(this.game.state, mat) : 0;
    const key = `${type}|${mat}|${rot}|${grade}`;
    if (!this.ghost || this.ghost.key !== key) {
      this.hideGhost();
      const kit = buildModel(type, mat, grade);
      const group = new THREE.Group(); group.add(kit.group);
      group.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.72; o.castShadow = false; o.material.depthWrite = true;
          o.userData.baseColor = o.material.color.clone();
        }
      });
      // Footprint marker
      const def = BUILDING_BY_ID[type];
      const [w, d] = footprint(def, 0);
      const marker = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, d - 0.06), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }));
      marker.rotation.x = -Math.PI / 2; marker.position.y = 0.04; marker.renderOrder = 3;
      group.add(marker);
      this.ghost = { key, group, marker };
      this.scene.add(group);
    }
    const def = BUILDING_BY_ID[type];
    this.placeGroup(this.ghost.group, def, x, z, rot);
    this.ghost.ok = ok;
    this.ghost.marker.material.color.set(ok ? '#bfe8a8' : '#f0a08a');
    this.ghost.group.traverse((o) => { if (o.isMesh && o.userData.baseColor) o.material.color.copy(o.userData.baseColor).lerp(new THREE.Color(ok ? '#ffffff' : '#ff8a70'), ok ? 0 : 0.45); });
  }
  // Where something could stand one day: the same model as one pale shape.
  showOutline(o) {
    const key = o ? `${o.type}|${o.x}|${o.z}|${o.rot}` : null; if ((this.faint?.key ?? null) === key) return;
    if (this.faint) { this.faint.mesh.removeFromParent(); this.faint.mesh.geometry.dispose(); this.faint = null; } if (!o) return;
    const group = buildModel(o.type, o.mat, 0).group, parts = []; group.updateMatrixWorld(true);
    group.traverse((m) => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.applyMatrix4(m.matrixWorld); parts.push(g); });
    const mesh = new THREE.Mesh(mergeGeometries(parts), FAINT); for (const g of parts) g.dispose(); mesh.renderOrder = 2; const behind = new THREE.Mesh(mesh.geometry, BEHIND); behind.renderOrder = 1; mesh.add(behind);
    this.placeGroup(mesh, BUILDING_BY_ID[o.type], o.x, o.z, o.rot); this.scene.add(mesh); this.faint = { key, mesh };
  }
  hideGhost() {
    if (this.dots) this.dots.visible = false;
    if (this.reachDots) this.reachDots.visible = false;
    if (!this.ghost) return;
    this.ghost.group.removeFromParent();
    this.ghost.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); // the ghost has its own of both
    this.ghost = null;
  }

  update(dt, time, night, glow, reduced, activeStations) {
    this.yard.update(this.items.values());
    for (const g of sharedGlowMaterials()) g.emissiveIntensity = 0.25 + night * 1.25; // free-build windows; brighter, and the amber turns to chalk
    for (const it of this.items.values()) {
      if (it.raise < 1) {
        const r = it.raising, landed = r.step(reduced ? 9 : dt); it.raise = Math.min(1, r.t / r.lasts);
        if (!reduced && landed) this.onLand?.(it, landed);
        if (r.over) { it.raise = 1; it.raising = null; this.yard.touch(it.building); this.onRaised?.(it); }
      }
      const active = activeStations.has(it.def.station) || activeStations.has(it.def.id) || this.game.state.across?.pot?.b === it.building.id;
      for (const f of it.kit.anim) f(time, active);
      if (it.light) {
        const flick = it.kit.fire ? 0.85 + Math.sin(time * 13) * 0.1 + Math.sin(time * 5.3) * 0.08 : 1;
        it.light.intensity = (it.def.light.intensity * night * flick * (it.kit.fire ? 1 : 0.8) + (it.kit.fire ? 1.2 * flick : 0)) * Math.min(1, it.raise * 1.5);
      }
      if (it.display) for (const g of it.display.glows) g.emissiveIntensity = 0.4 + night * 2;
      for (const g of it.kit.glows) g.emissiveIntensity = (it.kit.fire ? 1.0 : 0.25 + night * 1.25) * (it.kit.fire ? 0.9 + Math.sin(time * 11) * 0.15 : 1);
      // Exquisite timber catches the light now and then.
      if (it.kit.lustre && !reduced && Math.random() < dt * 0.5) { const p = it.group.position; this.particles.mote(new THREE.Vector3(p.x + (Math.random() - 0.5) * 1.6, p.y + 0.3 + Math.random() * 1.4, p.z + (Math.random() - 0.5) * 1.6)); }
      if (it.kit.fire && Math.random() < dt * 6) this.particles.ember(it.group.position.clone().add(new THREE.Vector3(0, it.def.id === 'torch' ? 1.2 : 0.45, 0)));
      if (it.kit.smoking && Math.random() < dt * (reduced ? 0.4 : 0.9)) this.particles.smoke(new THREE.Vector3(...it.kit.smoking).add(it.group.position));
      // By night from every chimney; by day where somebody lives.
      const fresh = this.hearth === it.building.type; // the first fire in a new house (App.showEnd)
      if (it.kit.chimney && Math.random() < dt * (fresh ? (reduced ? 1.5 : 4) : night > 0.2 ? 1.2 : it.def.id === 'cabin' || it.def.id.startsWith('home_') ? 0.7 : 0)) {
        const c = it.kit.chimney;
        const v = new THREE.Vector3(...c).applyAxisAngle(new THREE.Vector3(0, 1, 0), it.group.rotation.y).add(it.group.position);
        this.particles[fresh ? 'column' : 'smoke'](v);
      }
      if (active && it.building.type === 'campfire' && Math.random() < dt * (reduced ? 0.5 : 1.6)) this.particles.smoke(it.group.position.clone().add(new THREE.Vector3(0, 0.8, 0)));
      if (active && it.def.station === 'sawmill' && Math.random() < dt * 8) this.particles.chipsBurst(it.group.position.clone().add(new THREE.Vector3(0, 0.7, 0)), '#e8d2a0', 1, null, 0.5);
    }
    for (const p of this.pois) {
      if (p.raising) { const r = p.raising, n = r.step(reduced ? 9 : dt); if (n && !reduced) this.onLand?.({ raise: r.k, group: p.group }, n); if (r.over) { p.raising = null; if (!reduced) this.onRaised?.({ poi: p.id }); } }
      if (p.kit.chimney) { p.fresh = Math.max(0, (p.fresh ?? 0) - dt); if (Math.random() < dt * (p.fresh ? 3 : glow > 0.2 ? 1.2 : 0.7)) this.particles[p.fresh ? 'column' : 'smoke'](p.group.position.clone().add(new THREE.Vector3(...p.kit.chimney))); }
      for (const f of p.kit.anim) f(time, false);
      for (const l of p.lights) l.intensity = 5 * glow * (reduced ? 1 : 1 + Math.sin(time * 7 + l.pos.x) * 0.05); for (const f of p.kit.night ?? []) f.visible = glow > 0.12;
      for (const g of p.kit.glows) g.emissiveIntensity = 0.4 + glow * 2.5;
      for (const f of p.kit.night ?? []) f.material.emissiveIntensity = 1; // a flame is orange, not white
      if (p.kit.mist && Math.random() < dt * 1.4) this.particles.mist(p.group.position.clone().add(new THREE.Vector3(...p.kit.mist)));
    }
  }

  lightSources() { const out = []; for (const it of this.items.values()) if (it.light) out.push(it.light); for (const p of this.pois) out.push(...p.lights); return out; }

  pickables() { return [...[...this.items.values()].map((i) => i.group), ...this.pois.map((p) => p.group)]; }
}
