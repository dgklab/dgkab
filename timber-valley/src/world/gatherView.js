// Draws whoever has come to the brook (systems/gathers.js). Each is made the
// first time it comes, and only moved after that.
import * as THREE from 'three';
import { mat } from './materials.js';
import { mergeRigid } from './merge.js';
import { deerModel, foxModel, otterModel, dragonflyModel } from './wildlife.js';
import { Fleet, hasBrook } from '../systems/brook.js';
import { meet } from '../systems/gathers.js';

const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
function put(parent, geo, color, x, y, z, s, r) { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); if (s) m.scale.set(...s); if (r) m.rotation.set(...r); m.castShadow = true; parent.add(m); return m; }
function frogModel() {
  const g = new THREE.Group(), green = '#6f9e3f', pale = '#d7dca0';
  put(g, ball(0.085), green, 0, 0.07, -0.01, [1, 0.8, 1.2], [-0.35, 0, 0]); put(g, ball(0.07), pale, 0, 0.055, 0.035, [0.95, 0.75, 0.9]);
  for (const s of [-1, 1]) { put(g, ball(0.03), green, s * 0.045, 0.145, 0.05); put(g, ball(0.017, 0), '#2a2620', s * 0.055, 0.15, 0.07); put(g, ball(0.05), '#5d8a35', s * 0.08, 0.04, -0.05, [0.6, 0.65, 1.3]); put(g, new THREE.BoxGeometry(0.03, 0.07, 0.03), green, s * 0.055, 0.03, 0.08); put(g, new THREE.BoxGeometry(0.05, 0.012, 0.07), '#5d8a35', s * 0.06, 0.006, 0.105); }
  return g;
}
function duckModel(small = false) {
  const g = new THREE.Group(), c = small ? { body: '#e8c95a', wing: '#b99a3c', head: '#ecd36c', beak: '#d98f3a' } : { body: '#8f6f4d', wing: '#6f5439', head: '#7c5e40', beak: '#d9923a' };
  put(g, ball(0.13), c.body, 0, 0.06, 0, [0.85, 0.7, 1.35]); for (const s of [-1, 1]) put(g, ball(0.08), c.wing, s * 0.085, 0.09, -0.03, [0.35, 0.65, 1.35]);
  put(g, new THREE.ConeGeometry(0.05, 0.12, 5), c.wing, 0, 0.1, -0.18, null, [-1.15, 0, 0]); put(g, new THREE.CylinderGeometry(0.035, 0.05, 0.1, 6), c.head, 0, 0.14, 0.12, null, [0.25, 0, 0]);
  put(g, ball(0.06), c.head, 0, 0.22, 0.14, [0.9, 0.95, 1.05]); put(g, new THREE.BoxGeometry(0.045, 0.016, 0.075), c.beak, 0, 0.207, 0.215); for (const s of [-1, 1]) put(g, ball(0.01, 0), '#1d1a17', s * 0.046, 0.235, 0.17);
  if (small) g.scale.setScalar(0.5); return g;
}
function ducksModel() { const g = new THREE.Group(); g.userData.row = [duckModel(), duckModel(true), duckModel(true), duckModel(true), duckModel(true)]; g.add(...g.userData.row); return g; }
function wagtailModel() {
  const g = new THREE.Group(), body = new THREE.Group(), tail = new THREE.Group(); g.add(body); body.add(tail); body.position.y = 0.1; tail.position.set(0, 0.02, -0.07);
  put(body, ball(0.07), '#7d8a94', 0, 0.02, 0, [0.85, 0.85, 1.25]); put(body, ball(0.058), '#e9d24c', 0, 0, 0.025, [0.85, 0.85, 1.1]); put(body, ball(0.046), '#6f7c86', 0, 0.085, 0.075);
  put(body, new THREE.ConeGeometry(0.01, 0.05, 4), '#2c2824', 0, 0.08, 0.14, null, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { put(body, ball(0.05), '#4c555c', s * 0.05, 0.03, -0.02, [0.3, 0.6, 1.4]); put(body, ball(0.007, 0), '#15130f', s * 0.034, 0.095, 0.105); put(g, new THREE.CylinderGeometry(0.005, 0.005, 0.09, 3), '#8d6a4f', s * 0.022, 0.045, 0.01); }
  put(tail, new THREE.BoxGeometry(0.028, 0.01, 0.18), '#343a40', 0, 0, -0.09); g.userData.tail = tail; return g;
}
const MODEL = { frog: [frogModel, 1.5], ducks: [ducksModel, 1.25], wagtail: [wagtailModel, 1.5], damselfly: [() => dragonflyModel(), 2.6], deer: [() => deerModel('#a5754c'), 1], otter: [otterModel, 1.35], fox: [foxModel, 1.15] };

export class GatherView {
  constructor(game, scene, particles, heightAt) {
    Object.assign(this, { game, scene, particles, heightAt, made: {}, here: new Map(), clock: 0 });
    game.on('chime', () => { const f = this.here.get('frog'); if (f && !(f.away > 0)) f.croak ??= game.beat * 1.5; });
  }
  build(id) { if (this.made[id]) return this.made[id]; const [make, size] = MODEL[id], g = make(); mergeRigid(g, g.userData.wings ?? []); if (!['deer', 'fox', 'otter'].includes(id)) g.traverse((o) => { o.castShadow = false; }); g.scale.multiplyScalar(size); g.visible = false; g.name = `by the brook: ${id}`; this.scene.add(g); return (this.made[id] = g); }
  mid(i) { const W = this.game.terrain.W; return [i % W + 0.5, Math.floor(i / W) + 0.5]; }
  // Dry ground beside a tile of water.
  bank(i, k = 0) {
    const [x, z] = this.mid(i), all = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [x + a, z + b]).filter(([a, b]) => this.game.walkable(Math.floor(a), Math.floor(b)) && !hasBrook(this.game, Math.floor(a), Math.floor(b)));
    return all.length ? all[k % all.length] : null;
  }
  // Along the water: u is tiles from the first in the path.
  along(path, u, round) {
    const n = path.length, at = Math.floor(u), get = (k) => (round ? path[((k % n) + n) % n] : path[k]) ?? null;
    return Fleet.placeOf(this.game, { at: get(at), from: get(at - 1), to: get(at + 1), k: u - at, state: 'sail', t: 0 });
  }
  wet(x, z) { return Math.max(this.heightAt(x, z) + 0.05, -0.06); }

  update(dt, player, reduced) {
    this.clock += dt; const t = this.clock, now = new Set();
    for (const v of this.game.gathered ?? []) {
      now.add(v.id); const m = this.build(v.id); let o = this.here.get(v.id);
      if (!o || o.at !== v.at) { o = { at: v.at, u: 0, t: Math.random() * 5, near: 99, ry: null }; this.here.set(v.id, o); }
      const was = m.position.clone(); o.t += dt; m.visible = true; this[v.id](m, o, v, dt, t, reduced, player);
      o.near = Math.hypot(m.position.x - player.x, m.position.z - player.z); if (m.visible && o.near < 4.5) meet(this.game, v.id);
      if (was.y > 90) m.updateMatrixWorld();
    }
    for (const id of [...this.here.keys()]) if (!now.has(id)) { this.made[id].visible = false; this.here.delete(id); }
  }
  stand(m, i, k, face = true) { const p = this.bank(i, k) ?? this.mid(i), [x, z] = this.mid(i); m.position.set(p[0] + (x - p[0]) * 0.28, 0, p[1] + (z - p[1]) * 0.28); m.position.y = this.heightAt(m.position.x, m.position.z); if (face) m.rotation.y = Math.atan2(x - p[0], z - p[1]); }

  frog(m, o, v, dt, t, reduced) {
    this.stand(m, v.at, 0); m.rotation.y += 0.7;
    if (o.away > 0) { o.away -= dt; m.visible = false; return; }
    if (o.near < 1.3 && o.t > 2) { o.away = 9; o.t = 0; o.near = 99; m.visible = false; this.game.emit('splash', { size: 0.5 }); this.particles.sparkle(new THREE.Vector3(...this.mid(v.at).flatMap((q, k) => (k ? [this.heightAt(...this.mid(v.at)) + 0.2, q] : [q]))), '#cfeef0', 8); return; }
    if (o.croak !== undefined && (o.croak -= dt) <= 0) { o.croak = undefined; o.puff = 0.5; if (o.near < 14) this.game.emit('croak', { vol: 1 - o.near / 16 }); }
    if (o.croak === undefined && o.t > 17) { o.t = 3; o.croak = 0.01; }
    o.puff = Math.max(0, (o.puff ?? 0) - dt); const k = 1.5 * (1 + (reduced ? 0 : Math.sin(o.puff * 25) * o.puff * 0.35)); m.scale.set(k, 1.5 + Math.sin(t * 2.2) * 0.02, k);
  }
  ducks(m, o, v, dt, t, reduced) {
    o.u = (o.u + dt * 0.85) % v.path.length; m.position.set(0, 0, 0); m.scale.setScalar(1); let first = null;
    m.userData.row.forEach((d, k) => {
      const lag = k ? 0.42 + k * 0.4 + (k === 4 ? 0.25 + Math.sin(t * 0.7) * 0.2 : 0) : 0, p = this.along(v.path, (o.u - lag + v.path.length * 4) % v.path.length, true), y = this.wet(p.x, p.z);
      d.position.set(p.x, y + (reduced ? 0 : Math.sin(t * 3 + k * 1.7) * 0.012) - (k ? 0.01 : 0), p.z); d.rotation.set(0, Math.atan2(p.dx, p.dz), reduced ? 0 : Math.sin(t * 5 + k) * (k ? 0.12 : 0.04)); d.scale.setScalar(k ? 0.62 : 1.2); if (!k) first = p;
    });
    const near = Math.hypot(first.x - this.game.state.player.x, first.z - this.game.state.player.z); if (near < 4.5) meet(this.game, 'ducks');
    if (o.t > 11) { o.t = Math.random() * 4; if (near < 10) this.game.emit('quack', { vol: 1 - near / 12, small: Math.random() < 0.5 }); }
  }
  wagtail(m, o, v, dt, t, reduced) {
    if (o.k === undefined || (o.t > 6 && o.hop === undefined) || (o.near < 1.2 && o.hop === undefined)) { o.k = (o.k ?? 0) + 1; o.from = o.to ? [...o.to] : null; this.stand(m, v.at, o.k); o.to = [m.position.x, m.position.y, m.position.z]; o.hop = o.from ? 0 : 1; o.t = Math.random() * 3; }
    if (o.hop !== undefined && o.from) { o.hop = Math.min(1, o.hop + dt * 2.2); const [a, b] = [o.from, o.to]; m.position.set(a[0] + (b[0] - a[0]) * o.hop, a[1] + (b[1] - a[1]) * o.hop + Math.sin(o.hop * Math.PI) * 0.45, a[2] + (b[2] - a[2]) * o.hop); if (o.hop >= 1) o.hop = undefined; } else { o.hop = undefined; m.position.set(...o.to); }
    const beat = this.game.beat * 2, k = (t % beat) / beat; m.userData.tail.rotation.x = reduced ? 0.1 : 0.1 + Math.max(0, Math.sin(k * Math.PI * 4)) * (k < 0.5 ? 0.5 : 0); // on the beat
  }
  damselfly(m, o, v, dt, t, reduced) {
    const [x, z] = this.mid(v.at), sit = o.t % 14 > 8, u = o.t * 0.8, a = sit ? 0.32 : Math.sin(u) * 1.1 + 0.3, b = sit ? 0.3 : Math.cos(u * 1.3) * 0.8, y = this.heightAt(x, z) + (sit ? 0.42 : 0.55 + Math.sin(u * 2.1) * 0.12), q = Math.min(1, dt * 2.5);
    if (m.position.lengthSq() < 1 || Math.abs(m.position.x - x) > 6) m.position.set(x + a, y, z + b); m.position.x += (x + a - m.position.x) * q; m.position.z += (z + b - m.position.z) * q; m.position.y += (y - m.position.y) * q;
    if (!sit) m.rotation.y = Math.atan2(Math.cos(u) * 1.1, -Math.sin(u * 1.3)); const f = reduced ? 0.2 : sit ? 0.9 + Math.sin(t * 1.5) * 0.2 : Math.sin(t * 40) * 0.8; m.userData.wings[0].rotation.y = f; m.userData.wings[1].rotation.y = -f;
  }
  // Drinks, and looks up when you come: but it does not go.
  drink(m, o, v, dt, low) { this.stand(m, v.at, 1); const up = o.near < 4.2 || o.t % 11 > 8, n = m.userData.neck; if (n) n.rotation.x += ((up ? 0.05 : low) - n.rotation.x) * Math.min(1, dt * 3); }
  deer(m, o, v, dt) { this.drink(m, o, v, dt, 1.5); }
  fox(m, o, v, dt, t, reduced) { this.stand(m, v.at, 0); const n = m.userData.neck; if (n) { n.rotation.z = reduced ? 0.35 : 0.35 * Math.sign(Math.sin(t * 0.35)) * Math.min(1, Math.abs(Math.sin(t * 0.35)) * 6); n.rotation.x = 0.5; } }
  // Down on its stomach, and all the way up again on foot.
  otter(m, o, v, dt, t, reduced) {
    const top = v.path.length - 1.01, down = !o.up; if (down) { o.v = Math.min(3.4, (o.v ?? 0.4) + dt * 2.4); o.u += o.v * dt; } else o.u -= dt * 0.75;
    if (o.u >= top) { o.u = top; if (!o.up) { o.up = true; if (o.near < 14) this.game.emit('splash', { size: 0.8 }); } } if (o.u <= 0) { o.u = 0; o.v = 0; if ((o.wait = (o.wait ?? 2) - dt) <= 0) { o.up = false; o.wait = 2.5 + Math.random() * 2; } else o.up = true; }
    const p = this.along(v.path, Math.max(0, o.u), false), len = Math.hypot(p.dx, p.dz) || 1, side = down ? 0 : 0.5, x = p.x - p.dz / len * side, z = p.z + p.dx / len * side, y = down ? this.wet(x, z) - 0.03 : Math.max(this.heightAt(x, z), -0.08);
    const ahead = 0.3, h = this.heightAt(x + p.dx / len * ahead, z + p.dz / len * ahead) - this.heightAt(x - p.dx / len * ahead, z - p.dz / len * ahead); m.position.set(x, y, z); m.rotation.order = 'YXZ';
    m.rotation.y = Math.atan2(p.dx, p.dz) + (down ? 0 : Math.PI); m.rotation.x = Math.max(-0.75, Math.min(0.75, Math.atan2(-h, ahead * 2))) * (down ? 1 : -1); (m.userData.legs ?? []).forEach((l, k) => { l.rotation.x = down ? 1.3 : reduced || o.u <= 0 ? 0 : Math.sin(t * 9 + (k % 3 ? Math.PI : 0)) * 0.6; });
  }
}
