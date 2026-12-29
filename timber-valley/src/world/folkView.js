// Draws what stands around the homes of those who moved in, and the paths that
// wear into the grass where people walk. Everything by one home is one mesh,
// its lights another; boats rock on their own.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { buildModel } from './buildingModels.js';
import { glowMatShared } from './materials.js';
import { vertexColorMaterial } from './merge.js';
import { trunkRadius } from './treeModels.js';
import { looks } from '../systems/moments.js';
import { WORN_FULL, WORN_SEEN } from '../systems/trodden.js';
import { yardGround } from '../systems/yards.js';
import { TILE } from '../core/worldgen.js';
import { SITE_R } from '../data/restoration.js';

const SMOKES = { t_pot: 0.8, t_camp: 1.1, t_kiln: 0.75, t_oven: 1.0, t_sauna: 1.5, t_smokehouse: 1.6, t_shorefire: 0.5, t_bonfire: 0.6 };
const GLOWS = { t_pot: [0.4, 6], y_light: [0.9, 6], y_lamp: [0.5, 4], t_camp: [0.45, 7], t_supper: [0.7, 10], t_lantern: [1.2, 5], t_float: [0.3, 3], t_shorefire: [0.4, 7], t_bonfire: [0.5, 9], t_sauna: [0.6, 3], t_boatroof: [0.9, 4], t_oven: [0.5, 3], t_tinydoor: [0.4, 2] };
const FRONT = new Set(['t_seat', 't_sign', 't_ember', 't_wave', 't_bear', 't_bearhive', 't_scarecrow', 't_gallery', 't_potatoes', 't_face', 't_mask', 't_ribbon', 't_oven', 't_warmseat', 't_sauna', 't_smokehouse', 't_hollow', 't_mast', 't_storypost', 't_birdbox', 't_pies', 't_bell', 't_tinyhouse', 't_chimes', 't_oddtree', 't_owls', 't_tobben', 't_isa', 't_raskin', 't_halvard', 't_solve', 't_bunting', 't_lost', 't_tin', 't_nest', 't_napping', 't_snowhare', 't_hat', 't_pumpkin', 't_snowperson', 't_swing', 't_washing', 't_kitestuck', 't_kite', 't_initial', 't_tinydoor', 't_parcel', 't_picnic', 't_swap', 't_carved', 't_hives', 't_skeps', 't_jars', 't_stack']);
const angleOf = (t) => (t.x * 73 + t.z * 31) % 8 * Math.PI / 4;

export class FolkView {
  constructor(game, scene, particles, heightAt, decor, terrainMesh) {
    this.game = game; this.particles = particles; this.heightAt = heightAt; this.decor = decor;
    this.root = new THREE.Group(); scene.add(this.root);
    this.meshes = []; this.boats = []; this.smoke = []; this.lights = []; this.large = new Map(); this.up = 0; this.hidden = new Set(); this.known = null;
    this.colors = terrainMesh.geometry.attributes.color; this.base = new Map(); this.at = null; this.pos = terrainMesh.geometry.attributes.position;
    this.dirt = new THREE.Color('#c3a470'); this.saw = new THREE.Color('#d6b67e'); this.dust = new Map(); this.worn = new Map(); this.timer = 0;
    game.on('touches', ({ touches }) => this.build(touches));
    if (game.folk) this.build(game.folk.touches);
    this.wear(true);
  }

  build(touches) {
    const was = this.known, sign = (t) => `${t.id}:${t.key}:${JSON.stringify(t.opts ?? 0)}:${t.x},${t.z}`; this.known = new Set(touches.map(sign));
    const night = looks(this.game.state).nightSmoke;
    const now = [...this.known].sort().join('|'); if (now === this.shape) return; this.shape = now;
    for (const m of [...this.meshes, ...this.boats.map((b) => b.group), ...[...this.large.values()].map((b) => b.group)]) { m.removeFromParent(); m.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    this.meshes = []; this.boats = []; this.smoke = []; this.lights = []; this.large = new Map();
    const groups = new Map(), tiles = new Set();
    for (const t of touches) {
      const tree = t.kind === 'tree' && this.game.index.trees.get(t.z * this.game.terrain.W + t.x), kit = buildModel(t.model, 'pine', 0, tree ? { ...t.opts, r: trunkRadius(tree.sp) * 1.1 } : t.opts ?? {}), g = new THREE.Group(), fresh = was && !was.has(sign(t));
      g.add(kit.group);
      const x = t.old ? t.mid[0] : t.x + 0.5, z = t.old ? t.mid[1] : t.z + 0.5, water = t.kind === 'water', y = water ? -0.05 : this.heightAt(x, z) - 0.01;
      g.position.set(x, y, z); g.rotation.y = this.facing(t);
      // Glowing parts share the light of every other window in the valley.
      g.traverse((o) => { if (o.isMesh && kit.glows.includes(o.material)) o.material = glowMatShared(`#${o.material.emissive.getHexString()}`); });
      // Spoons and petals throw no shadow that anybody would miss.
      if (t.use) g.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < 0.28) o.castShadow = false; } });
      if (t.work) { this.root.add(g); this.large.set(t.work, { group: g, y, t, sails: this.sails(g, t) }); if (!water) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) tiles.add((t.z + dz) * this.game.terrain.W + t.x + dx); if (t.work === 'lighthouse' && t.opts.n >= 5) this.lights.push({ pos: new THREE.Vector3(x, y + 3.2, z), color: new THREE.Color('#ffe08a'), distance: 11, intensity: 0, max: 16 }); if (t.work === 'treehouse' && t.opts.n >= 3) this.lights.push({ pos: new THREE.Vector3(x + 0.5, y + 1.9, z + 0.6), color: new THREE.Color('#ffb766'), distance: 5, intensity: 0, max: 5 }); }
      else if (water) { this.root.add(g); this.boats.push({ group: g, y, k: t.x * 1.7 + t.z, t, way: t.model === 't_ferry' ? this.crossing(t) : null }); g.traverse((o) => { o.castShadow = false; }); } else {
        g.updateMatrixWorld(true);
        g.traverse((o) => {
          if (!o.isMesh) return;
          const geo = o.geometry.applyMatrix4(o.matrixWorld), id = `${t.id}|${o.material.uuid}|${o.castShadow}|${Object.keys(geo.attributes).sort()}`;
          if (!groups.has(id)) groups.set(id, { material: o.material, cast: o.castShadow, geos: [] });
          groups.get(id).geos.push(geo);
        });
        if (!tree) tiles.add(t.z * this.game.terrain.W + t.x);
        if (t.old) for (let dz = -2; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (t.wide > 1) tiles.add((t.z + dz) * this.game.terrain.W + t.x + dx);
        if (t.old === 'fire' && t.opts.on) { const p = new THREE.Vector3(x, y + 0.7, z); this.lights.push({ pos: p, color: new THREE.Color('#ffa65a'), distance: 5 + t.opts.on * 1.3, intensity: 0, max: 8 + t.opts.on * 4 }); this.smoke.push(Object.assign(p.clone().setY(y + 1 + t.opts.on * 0.15), { tall: t.opts.on > 1 })); }
        if (t.use) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) tiles.add((t.z + dz) * this.game.terrain.W + t.x + dx);
      }
      if (SMOKES[t.model]) this.smoke.push(Object.assign(new THREE.Vector3(x, y + SMOKES[t.model], z), { night: t.model === 't_kiln' && night, tall: t.model === 't_camp' }));
      if (GLOWS[t.model] && !(t.supper && !t.opts.on)) this.lights.push({ pos: new THREE.Vector3(x, y + GLOWS[t.model][0], z), color: new THREE.Color('#ffb766'), distance: 4.5, intensity: 0, max: GLOWS[t.model][1] });
      if (t.opts?.on && (t.model === 't_pumpkin' || t.model === 't_icelight')) this.lights.push({ pos: new THREE.Vector3(x, y + 0.4, z), color: new THREE.Color('#ffb766'), distance: 4, intensity: 0, max: 4 });
      if (t.model === 't_pair' && t.opts.as === 'light') this.lights.push({ pos: new THREE.Vector3(x, y + 0.26 + t.opts.parts.length * 0.4, z), color: new THREE.Color('#ffb766'), distance: 5.5, intensity: 0, max: 5 });
      if (t.model === 't_lamp') this.lights.push({ pos: new THREE.Vector3(x, y + 0.85, z), color: new THREE.Color('#ffb766'), distance: 4.5, intensity: 0, max: 5 });
      if (fresh && !t.today && !t.keep) { this.particles.dustPuff(new THREE.Vector3(x, y, z), '#d8cdb8', 10, 0.3); this.particles.sparkle(new THREE.Vector3(x, y + 0.6, z), '#ffe9a8', 10); }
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

  sails(g, t) {
    if (t.work !== 'mill' || t.opts.n < 5) return null;
    const m = buildModel('t_sails', 'pine', 0, {}).group; m.position.set(0, 2.5, 0.68); g.add(m); return m;
  }
  // The ferry goes over and back: the longest straight way through its place.
  crossing(t) {
    const g = this.game, free = (x, z) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (g.tileAt(x + a, z + b) !== TILE.WATER || g.buildingAt(x + a, z + b)) return false; return !g.folk.touches.some((q) => q !== t && q.kind === 'water' && Math.hypot(q.x - x, q.z - z) < (q.big ? 4 : 2.4)); };
    let best = null;
    for (const [dx, dz] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let a = 0, b = 0; while (a > -7 && free(t.x + dx * (a - 1), t.z + dz * (a - 1))) a--; while (b < 7 && free(t.x + dx * (b + 1), t.z + dz * (b + 1))) b++; const d = Math.hypot(dx, dz) * (b - a); if (d > (best?.d ?? 1.5)) best = { d, dx, dz, a, b }; }
    return best;
  }
  // Where something is right now; a ferry is seldom where it was.
  placeOf(t) { const b = this.boats.find((q) => q.t.key === t.key); return b?.way ? b.group.position : t.old ? { x: t.mid[0], y: this.heightAt(...t.mid), z: t.mid[1] } : { x: t.x + 0.5, y: this.heightAt(t.x + 0.5, t.z + 0.5), z: t.z + 0.5 }; }
  // Seats by the water look out over it; what has a front turns it to you.
  facing(t) {
    if (t.old) return 0;
    if (t.yard) return t.model === 'y_fence' ? Math.atan2(t.x + 0.5 - t.mid[0], t.z + 0.5 - t.mid[1]) : t.kind === 'flat' ? angleOf(t) : Math.PI / 4 + ((t.x * 7 + t.z * 5) % 5 - 2) * 0.12;
    if (t.supper) return Math.PI / 4;
    if (t.model === 't_step' || t.across) return t.opts.a;
    if (t.door || t.stage || t.trace || t.turned) return Math.PI / 4; // they look at whoever looks at them
    if (t.work === 'ship') return Math.PI / 4 + (t.kind === 'water' ? 0.75 : 1.0);
    if (t.work) return Math.PI / 4 - 0.2;
    if (t.model === 't_initial') return Math.PI / 4; // it is to be read
    if (t.where === 'shore' && ['t_seat', 't_sauna', 't_boatroof'].includes(t.model)) {
      let x = 0, z = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (this.game.tileAt(t.x + a, t.z + b) === TILE.WATER) { const d = Math.hypot(a, b) || 1; x += a / d / d; z += b / d / d; }
      if (x || z) return Math.atan2(x, z);
    }
    if (t.kind === 'water' || t.kind === 'flat' || !FRONT.has(t.model)) return angleOf(t);
    return Math.PI / 4 + ((t.x * 7 + t.z * 5) % 5 - 2) * 0.22;
  }

  // What stands (or floats) where somebody tapped. Tall things are tapped a
  // little above the ground they stand on, which lies behind them.
  touchAt(x, z) {
    let best = null, near = 0.85;
    for (const t of this.game.folk?.touches ?? []) { if ((t.kind === 'flat' && !t.today && !t.old) || (t.kind === 'tree' && !this.game.folk.fresh(t))) continue; const q = this.placeOf(t); if (t.old && Math.abs(x - q.x) <= t.size[0] / 2 && Math.abs(z - q.z) <= t.size[1] / 2) return t; const d = Math.hypot(q.x - x, q.z - z) - (t.big ? 1.5 : t.old ? (t.wide - 1) * 0.45 : t.use ? 0.35 : 0); if (d < near) { near = d; best = t; } }
    return best;
  }

  // What still stands of the old yard, and the box it fills (a ray through it
  // hits what one sees, not the ground behind it).
  standing() {
    return (this.game.folk?.touches ?? []).filter((t) => t.old && t.old !== 'fire' && t.opts.n < 2).map((t) => { const [w, d] = t.size, [x, z] = t.mid, y = this.heightAt(x, z); return { t, box: new THREE.Box3(new THREE.Vector3(x - w / 2 - 0.15, y - 0.1, z - d / 2 - 0.15), new THREE.Vector3(x + w / 2 + 0.15, y + (w > 1 ? 1.45 : 1.05), z + d / 2 + 0.15)) }; });
  }
  // How far along the ray the nearest of them is: { touch, far } or null.
  oldOnRay(ray) {
    const p = new THREE.Vector3(); let best = null;
    for (const { t, box } of this.standing()) if (ray.intersectBox(box, p)) { const far = p.distanceTo(ray.origin); if (!best || far < best.far) best = { touch: t, far }; }
    return best;
  }
  // A finger is wide: at least 48 px across, and 8 px outside what is drawn.
  oldNear(x, y, project) {
    let best = null, near = Infinity;
    for (const { t, box } of this.standing()) {
      const at = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => project(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)));
      const span = (k) => { const lo = Math.min(...at.map((p) => p[k])), hi = Math.max(...at.map((p) => p[k])); return [(lo + hi) / 2, Math.max(24, (hi - lo) / 2 + 8)]; };
      const [cx, rx] = span('x'), [cy, ry] = span('y'), d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1.05 && d < near) { near = d; best = t; }
    }
    return best;
  }

  // Paths. The ground's own colours are changed at the corner of a tile.
  wear(first = false) {
    const s = this.game.state, W1 = this.game.terrain.W + 1;
    if (!this.at) {
      this.at = new Map();
      for (let i = 0; i < this.pos.count; i++) { const k = Math.round(this.pos.getZ(i)) * W1 + Math.round(this.pos.getX(i)); if (!this.at.has(k)) this.at.set(k, []); this.at.get(k).push(i); }
    }
    let moved = false; const c = new THREE.Color(), yard = yardGround(this.game);
    for (const k of new Set([...Object.keys(s.worn ?? {}).map(Number), ...yard.keys(), ...this.worn.keys()])) {
      const have = this.worn.get(k) ?? 0, path = Math.max(0, Math.min(1, ((s.worn?.[k] ?? 0) - WORN_SEEN) / (WORN_FULL - WORN_SEEN))) * 0.88, [trod, kind] = yard.get(k) ?? [0];
      // A yard comes little by little, a path as it is walked.
      const to = Math.max(path, trod), goal = first || path >= trod ? to : have + Math.max(-0.12, Math.min(0.12, to - have));
      if (trod > path) this.dust.set(k, kind); else if (path > 0) this.dust.delete(k);
      if (Math.abs(goal - have) < 0.03 && !(goal === 0 && have > 0)) continue;
      const x = k % W1, z = Math.floor(k / W1);
      if (s.sites?.some((q) => !q.done && Math.hypot(q.x + 0.5 - x, q.z + 0.5 - z) < SITE_R + 1.7)) continue; // that ground has colours of its own
      for (const i of this.at.get(k) ?? []) {
        if (!this.base.has(i)) this.base.set(i, [this.colors.getX(i), this.colors.getY(i), this.colors.getZ(i)]);
        c.setRGB(...this.base.get(i)).lerp(this.dust.get(k) === 'timber' ? this.saw : this.dirt, goal); this.colors.setXYZ(i, c.r, c.g, c.b);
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
    if ((this.timer += dt) > 2) { this.timer = 0; this.wear(); this.star = this.game.folk?.touches.find((t) => t.model === 't_star' && this.game.folk.fresh(t)) ?? null; }
    if (this.star && (this.gleam = (this.gleam ?? 0) + dt) > (reduced ? 1 : 0.28)) { this.gleam = 0; const p = this.placeOf(this.star); this.particles.glint(new THREE.Vector3(p.x, p.y + 0.3, p.z), reduced); if (!this.game.folk.fresh(this.star)) this.star = null; }
    for (const b of this.boats) { b.group.position.y = b.y + (reduced ? 0 : Math.sin(clock * 1.1 + b.k) * 0.02); b.group.rotation.z = reduced ? 0 : Math.sin(clock * 0.8 + b.k) * 0.035; }
    for (const b of this.boats) if (b.way) {
      // A while at each side, and slowly in between. It turns round like a boat: in no hurry.
      const w = b.way, T = 14 + w.d * 3.2, p = ((clock + b.k * 7) % (T * 2)) / T, back = p > 1, k = Math.min(1, Math.max(0, ((p % 1) * T - 6) / (T - 9))), e = k * k * (3 - 2 * k), at = w.a + (w.b - w.a) * (back ? 1 - e : e);
      b.group.position.x = b.t.x + 0.5 + w.dx * at; b.group.position.z = b.t.z + 0.5 + w.dz * at; const goal = Math.atan2(w.dx, w.dz) + (back ? Math.PI : 0), d = Math.atan2(Math.sin(goal - b.group.rotation.y), Math.cos(goal - b.group.rotation.y)); b.group.rotation.y += d * Math.min(1, dt * 0.6);
    }
    for (const [id, b] of this.large) {
      if (b.sails) b.sails.rotation.z -= reduced ? 0 : dt * (0.55 + Math.sin(clock * 0.13) * 0.3);
      if (b.t.kind === 'water') { b.group.position.y = b.y + (reduced ? 0 : Math.sin(clock * 0.9) * 0.035); b.group.rotation.z = reduced ? 0 : Math.sin(clock * 0.7) * 0.03; }
      if (id === 'balloon' && b.t.opts.n >= 5) { this.up += ((this.aloft === 'balloon' ? 5.5 : 0) - this.up) * Math.min(1, dt * 0.7); b.group.position.y = b.y + this.up + (reduced ? 0 : Math.sin(clock * 0.6) * 0.05 * (1 + this.up)); b.group.rotation.z = reduced ? 0 : Math.sin(clock * 0.45) * 0.02; }
    }
    for (const p of this.smoke) if ((!p.night || night > 0.5) && Math.random() < dt * (reduced ? 0.4 : 1.1) * (p.tall ? 3 : 1)) this.particles[p.tall ? 'column' : 'smoke'](p.clone());
    for (const l of this.lights) l.intensity = l.max * night * 0.8;
  }
}
