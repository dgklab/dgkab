// What the brook turns (systems/turning.js), to look at and to hear.
import * as THREE from 'three';
import { cogGeometry, wheelGeometry, AXLE, COG_Y, WHEEL_Z, TEETH } from './turningModels.js';
import { look, inView } from './flameView.js';
import { vertexColorMaterial } from './merge.js';
import { turned, paceOf } from '../systems/turning.js';

const NEAR = 13, FAR = 17, MOST = 5, HEARD = 5.5;
const MOVES = {
  spin: (g, a, k, still) => { g.rotation.y = still ? Math.sin(a * 0.6) * 0.25 : a * 0.9; },
  rock: (g, a, k) => { g.rotation.x = Math.sin(a * 1.6) * 0.11 * k; },
  nod: (g, a, k) => { g.rotation.x = Math.max(0, Math.sin(a * 3.2)) * 0.14 * k; },
  waddle: (g, a, k) => { g.rotation.z = Math.sin(a * 3.2) * 0.13 * k; g.position.y = Math.abs(Math.sin(a * 3.2)) * 0.06 * k; },
  sail: (g, a, k) => { g.position.y = Math.sin(a * 1.6) * 0.1 * k; g.rotation.z = Math.sin(a * 1.6 + 1) * 0.09 * k; },
  shake: (g, a, k) => { g.rotation.z = Math.sin(a * 13) * 0.016 * k; g.position.y = Math.abs(Math.sin(a * 6.5)) * 0.025 * k; },
  puff: (g, a, k) => { const q = Math.sin(a * 1.6) * 0.07 * k; g.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5); },
};

export class TurningView {
  constructor(game, scene, buildings, particles, heightAt) { Object.assign(this, { game, scene, buildings, particles, heightAt, a: 0, clock: 0, step: 0, ear: 1, moving: new Set(), was: null, o: new THREE.Object3D() }); }
  mesh(name, geo) { if (this[name]) return this[name]; const m = new THREE.InstancedMesh(geo(), vertexColorMaterial, 400); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.name = 'turning'; this.scene.add(m); return this[name] = m; }
  // Their own meshes are for ghosts and pictures; here they are drawn together.
  hide(it) { it.kit.group.traverse((o) => { if (o.name === 'turns') o.visible = false; }); it.drawnTogether = true; }
  stop(it) { it.moving = false; this.moving.delete(it); const g = it.kit.group; g.rotation.set(0, 0, 0); g.position.set(0, 0, 0); g.scale.set(1, 1, 1); this.buildings.yard.touch(it.building); }

  update(dt, player, reduced, camera) {
    const g = this.game, m = g.machine; if (!m) return;
    const quiet = g.folk?.party === 'on'; if (!quiet) this.a += dt * (reduced ? 0.35 : 1);
    const lists = [['wheels', 'little_wheel', wheelGeometry], ['cogs', 'cog', cogGeometry]];
    look(camera);
    // Those that nothing turns are drawn as well.
    if (this.was !== m || this.count !== g.state.buildings.length) { this.was = m; this.count = g.state.buildings.length; this.all = Object.fromEntries(lists.map(([k, t]) => [k, g.state.buildings.filter((b) => b.type === t)])); }
    for (const [k, , geo] of lists) {
      if (!this.all[k].length) { if (this[k]) { this[k].visible = false; } continue; }
      const mesh = this.mesh(k, geo), o = this.o; let n = 0;
      for (const b of this.all[k]) {
        const it = this.buildings.items.get(b.id); if (!it || it.raise < 0.6 || !it.group.visible || n >= 400) continue; if (!it.drawnTogether) this.hide(it);
        if (!inView(it.group.position)) continue;
        const v = m.speed.get(b.id) ?? 0, p = it.group.position, r = this.a * v * 1.25;
        if (k === 'cogs') { o.position.set(p.x, p.y + COG_Y, p.z); o.rotation.set(0, r + ((b.x + b.z) % 2 ? Math.PI / TEETH : 0), 0); }
        else { const ry = it.group.rotation.y, z = WHEEL_Z - 0.14; o.position.set(p.x + Math.sin(ry) * z, p.y + AXLE, p.z + Math.cos(ry) * z); o.rotation.set(0, ry, r, 'YXZ'); if (v && !reduced && Math.random() < dt * 5 * Math.abs(v)) this.splash(p.x + Math.sin(ry) * 0.86, p.y + 0.1, p.z + Math.cos(ry) * 0.86); }
        o.updateMatrix(); mesh.setMatrixAt(n++, o.matrix);
      }
      mesh.count = n; mesh.visible = n > 0; mesh.castShadow = !quiet; mesh.instanceMatrix.needsUpdate = true;
    }
    // Near by, things move themselves; far off nobody would see it.
    const at = (t) => Math.hypot(t.b.x + 0.5 - player.x, t.b.z + 0.5 - player.z), want = new Set();
    if (!quiet) for (const t of [...m.things].sort((a, b) => at(a) - at(b))) { const it = this.buildings.items.get(t.b.id); if (want.size < MOST && it && it.raise >= 1 && it.group.visible && turned(t.b.type).move && at(t) < (it.moving ? FAR : NEAR)) { want.add(it); it.turnBy = t.speed; } }
    for (const it of [...this.moving]) if (!want.has(it)) this.stop(it);
    for (const it of want) {
      if (!it.moving) { it.moving = true; this.moving.add(it); this.buildings.yard.touch(it.building); }
      MOVES[turned(it.building.type).move](it.kit.group, this.a * it.turnBy, reduced ? 0.35 : 1, reduced);
    }
    if (!quiet) this.listen(dt, m, at);
  }
  splash(x, y, z) { this.particles.chipsBurst(new THREE.Vector3(x, y, z), '#d9f1f5', 1, null, 0.35); }
  // Everything is heard in its place in the round, in time with the tune. After
  // a while one no longer thinks about it, and it is turned down.
  listen(dt, m, at) {
    const near = m.things.filter((t) => at(t) < HEARD); this.ear = near.length ? Math.max(0.3, this.ear - dt / 40) : Math.min(1, this.ear + dt / 12); if (!near.length) return;
    const beat = this.game.beat || 0.47; if ((this.clock += dt) < beat) return; this.clock = Math.min(this.clock - beat, beat); this.step = (this.step + 1) % 16;
    const heard = new Map();
    for (const t of near) { const q = turned(t.b.type), slow = paceOf(t.speed) === 1; if (!q.tone || (slow && this.step % 2) || !q.beat.includes(slow ? this.step >> 1 : this.step % 8)) continue; const vol = (1 - at(t) / HEARD) * this.ear; if (vol > (heard.get(q.tone) ?? 0.03)) heard.set(q.tone, vol); }
    for (const [tone, vol] of [...heard].slice(0, 4)) this.game.emit('tick', { tone, vol });
  }
}
