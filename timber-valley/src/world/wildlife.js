// Gentle wildlife. Animals never threaten; they drift away from the player
// and are logged in the journal when noticed.
import * as THREE from 'three';
import { mat } from './materials.js';
import { noticeMultiplier } from '../systems/perks.js';

function deerModel(color = '#9a6b45') {
  const g = new THREE.Group();
  const body = mat(color), dark = mat('#4a3528'), light = mat('#efe3cf');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.BoxGeometry(0.18, 0.2, 0.5), body, 0, 0.5, 0);
  const legs = [];
  for (const [x, z] of [[-0.06, 0.18], [0.06, 0.18], [-0.06, -0.18], [0.06, -0.18]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.42, z); g.add(hip);
    add(new THREE.BoxGeometry(0.04, 0.4, 0.04), body, 0, -0.2, 0, hip); add(new THREE.BoxGeometry(0.045, 0.04, 0.05), dark, 0, -0.4, 0, hip);
    legs.push(hip);
  }
  const neck = new THREE.Group(); neck.position.set(0, 0.58, 0.22); g.add(neck);
  add(new THREE.BoxGeometry(0.08, 0.25, 0.09), body, 0, 0.1, 0.02, neck);
  const head = add(new THREE.BoxGeometry(0.1, 0.1, 0.2), body, 0, 0.24, 0.07, neck);
  add(new THREE.BoxGeometry(0.04, 0.04, 0.03), dark, 0, 0.23, 0.18, neck);
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.03, 0.1, 4), body, s * 0.05, 0.32, 0.0, neck).rotation.z = s * -0.5;
  add(new THREE.BoxGeometry(0.06, 0.06, 0.03), light, 0, 0.55, -0.26);
  g.userData = { legs, neck, head };
  return g;
}

function foxModel() {
  const g = new THREE.Group();
  const orange = mat('#c8632e'), white = mat('#f0e6d6'), dark = mat('#2f2622');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.BoxGeometry(0.14, 0.13, 0.36), orange, 0, 0.24, 0);
  const legs = [];
  for (const [x, z] of [[-0.04, 0.12], [0.04, 0.12], [-0.04, -0.12], [0.04, -0.12]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.2, z); g.add(hip);
    add(new THREE.BoxGeometry(0.035, 0.2, 0.035), dark, 0, -0.1, 0, hip); legs.push(hip);
  }
  const neck = new THREE.Group(); neck.position.set(0, 0.3, 0.18); g.add(neck);
  add(new THREE.BoxGeometry(0.13, 0.11, 0.12), orange, 0, 0.02, 0.03, neck);
  add(new THREE.ConeGeometry(0.045, 0.12, 4), white, 0, 0.0, 0.14, neck).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.03, 0.08, 4), orange, s * 0.04, 0.1, 0.02, neck);
  const tail = add(new THREE.ConeGeometry(0.06, 0.32, 5), orange, 0, 0.24, -0.3);
  tail.rotation.x = -2.2;
  add(new THREE.ConeGeometry(0.03, 0.08, 5), white, 0, 0.18, -0.43).rotation.x = -2.2;
  g.userData = { legs, neck, tail };
  return g;
}

function birdModel(color = '#6b5a4a', breast = '#d8743a') {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh; };
  add(new THREE.SphereGeometry(0.05, 6, 4), mat(color), 0, 0, 0).scale.set(1, 0.9, 1.4);
  add(new THREE.SphereGeometry(0.035, 6, 4), mat(breast), 0, -0.01, 0.03);
  const wings = [-1, 1].map((s) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.07), mat(color, { side: 'double' })); w.position.set(s * 0.07, 0.01, 0); g.add(w); w.rotation.x = -Math.PI / 2; return w; });
  g.userData = { wings };
  return g;
}

function butterflyModel(color = '#f2dd5a') {
  const g = new THREE.Group();
  const wings = [-1, 1].map((s) => { const w = new THREE.Mesh(new THREE.CircleGeometry(0.05, 6), mat(color, { side: 'double' })); w.position.set(s * 0.04, 0, 0); w.rotation.x = -Math.PI / 2; g.add(w); return w; });
  g.userData = { wings };
  return g;
}

export class Wildlife {
  constructor(game, scene, heightAt, particles) {
    this.game = game; this.scene = scene; this.heightAt = heightAt; this.particles = particles;
    this.animals = [];
    const t = game.terrain;
    const spawnNear = (cx, cz, r) => {
      for (let i = 0; i < 60; i++) {
        const x = Math.floor(cx + (Math.random() - 0.5) * 2 * r), z = Math.floor(cz + (Math.random() - 0.5) * 2 * r);
        if (game.walkable(x, z) && game.regionAt(x, z) !== 2) return [x + 0.5, z + 0.5];
      }
      return [cx, cz];
    };
    const meadow = [26, 34];
    for (let i = 0; i < 2; i++) this.addWalker('deer', deerModel(i ? '#a5754c' : '#8f6340'), spawnNear(meadow[0], meadow[1], 7), 0.9);
    this.addWalker('deer', deerModel('#9a6b45'), spawnNear(48, 30, 6), 0.9);
    this.addWalker('fox', foxModel(), spawnNear(14, 26, 6), 1.5);
    for (let i = 0; i < 7; i++) this.addBird(i);
    for (let i = 0; i < 6; i++) this.addButterfly(spawnNear(meadow[0], meadow[1], 9), i % 3 === 0 ? '#f3f0ea' : '#f2dd5a');
    this.fireflyTimer = 0; this.moteTimer = 0;
    this.waterTiles = [];
    for (let z = 0; z < t.H; z++) for (let x = 0; x < t.W; x++) if (t.tiles[z * t.W + x] === 2) this.waterTiles.push([x + 0.5, z + 0.5]);
  }

  addWalker(kind, model, [x, z], speed) {
    model.position.set(x, this.heightAt(x, z), z);
    this.scene.add(model);
    this.animals.push({ kind, model, speed, target: null, idle: Math.random() * 4, phase: 0, flee: 0 });
  }
  addBird(i) {
    const m = birdModel(i % 3 ? '#6b5a4a' : '#4a4a52', i % 3 ? '#d8743a' : '#e7e0d0');
    this.scene.add(m);
    this.animals.push({ kind: 'bird', model: m, center: new THREE.Vector3(18 + Math.random() * 25, 0, 18 + Math.random() * 25), r: 3 + Math.random() * 5, a: Math.random() * 6, h: 4 + Math.random() * 2.5, speed: 0.35 + Math.random() * 0.25 });
  }
  addButterfly([x, z], color) {
    const m = butterflyModel(color);
    this.scene.add(m);
    this.animals.push({ kind: 'butterfly', model: m, base: new THREE.Vector3(x, 0, z), t: Math.random() * 100 });
  }

  update(dt, playerPos, daylight, night, season, reduced) {
    const near = noticeMultiplier(this.game.state); // Exploration 4
    const g = this.game;
    for (const a of this.animals) {
      const m = a.model;
      if (a.kind === 'bird') {
        a.a += dt * a.speed;
        const birdhouse = g.state.buildings.find((b) => b.type === 'birdhouse');
        if (birdhouse && !a.home && Math.random() < 0.3) a.home = true;
        const c = a.home && birdhouse ? new THREE.Vector3(birdhouse.x + 0.5, 0, birdhouse.z + 0.5) : a.center;
        const x = c.x + Math.cos(a.a) * a.r, z = c.z + Math.sin(a.a) * a.r;
        m.position.set(x, this.heightAt(x, z) + a.h + Math.sin(a.a * 3) * 0.3, z);
        m.rotation.y = -a.a;
        const flap = Math.sin(performance.now() / 60 + a.r * 10) * (reduced ? 0.3 : 0.9);
        m.userData.wings[0].rotation.y = flap; m.userData.wings[1].rotation.y = -flap;
        m.visible = night < 0.5; // birds roost at night
        if (m.visible && m.position.distanceTo(playerPos) < 9 * near) g.seeWildlife('robin');
        continue;
      }
      if (a.kind === 'butterfly') {
        a.t += dt;
        const vis = daylight > 0.3 && season !== 'winter';
        m.visible = vis;
        if (!vis) continue;
        const x = a.base.x + Math.sin(a.t * 0.5) * 1.5 + Math.sin(a.t * 1.7) * 0.4, z = a.base.z + Math.cos(a.t * 0.4) * 1.5;
        m.position.set(x, this.heightAt(x, z) + 0.6 + Math.sin(a.t * 3) * 0.2, z);
        m.rotation.y = a.t * 0.5;
        const f = Math.sin(a.t * 25) * 1.1;
        m.userData.wings[0].rotation.y = f; m.userData.wings[1].rotation.y = -f;
        if (m.position.distanceTo(playerPos) < 5 * near) g.seeWildlife('butterfly');
        continue;
      }
      // Walkers: deer & fox
      const activeFox = a.kind === 'fox' ? (night > 0.2 || daylight < 0.5) : true;
      m.visible = activeFox;
      if (!activeFox) continue;
      const pos = m.position;
      const dp = Math.hypot(pos.x - playerPos.x, pos.z - playerPos.z);
      if (dp < 7 * near) g.seeWildlife(a.kind);
      if (dp < 2.6 && a.flee <= 0) {
        // Drift away from the player, calmly.
        const ax = pos.x - playerPos.x, az = pos.z - playerPos.z, l = Math.hypot(ax, az) || 1;
        const tx = Math.floor(pos.x + ax / l * 4), tz = Math.floor(pos.z + az / l * 4);
        if (g.walkable(tx, tz)) { a.target = [tx + 0.5, tz + 0.5]; a.flee = 2; }
      }
      a.flee -= dt;
      if (!a.target) {
        a.idle -= dt;
        // Graze: head down
        m.userData.neck.rotation.x = THREE.MathUtils.lerp(m.userData.neck.rotation.x, 0.9, dt * 2);
        if (a.idle <= 0) {
          for (let i = 0; i < 12; i++) {
            const tx = Math.floor(pos.x + (Math.random() - 0.5) * 8), tz = Math.floor(pos.z + (Math.random() - 0.5) * 8);
            if (g.walkable(tx, tz) && g.regionAt(tx, tz) === g.regionAt(pos.x, pos.z)) { a.target = [tx + 0.5, tz + 0.5]; break; }
          }
          a.idle = 3 + Math.random() * 6;
        }
      } else {
        m.userData.neck.rotation.x = THREE.MathUtils.lerp(m.userData.neck.rotation.x, 0, dt * 4);
        const dx = a.target[0] - pos.x, dz = a.target[1] - pos.z, d = Math.hypot(dx, dz);
        const sp = a.speed * (a.flee > 0 ? 1.8 : 1);
        if (d < 0.1) a.target = null;
        else {
          const nx = pos.x + dx / d * sp * dt, nz = pos.z + dz / d * sp * dt;
          if (!g.walkable(Math.floor(nx), Math.floor(nz))) a.target = null;
          else { pos.x = nx; pos.z = nz; }
          const want = Math.atan2(dx, dz);
          let diff = want - m.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          m.rotation.y += diff * Math.min(1, dt * 6);
          a.phase += dt * sp * 9;
        }
      }
      pos.y = this.heightAt(pos.x, pos.z);
      const legs = m.userData.legs;
      const s = a.target ? Math.sin(a.phase) * 0.5 : 0;
      legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3) ? s : -s; });
      if (m.userData.tail) m.userData.tail.rotation.z = Math.sin(performance.now() / 300) * 0.2;
    }

    // Fireflies over the water on warm nights; dust motes in daylight.
    if (night > 0.4 && season !== 'winter') {
      this.fireflyTimer -= dt;
      if (this.fireflyTimer <= 0 && this.waterTiles.length) {
        this.fireflyTimer = 0.25;
        const near = this.waterTiles.filter(([x, z]) => Math.hypot(x - playerPos.x, z - playerPos.z) < 14);
        if (near.length) {
          const [x, z] = near[Math.floor(Math.random() * near.length)];
          this.particles.firefly(new THREE.Vector3(x, this.heightAt(x, z) + 0.5 + Math.random() * 0.6, z));
          if (Math.hypot(x - playerPos.x, z - playerPos.z) < 8 * near) g.seeWildlife('firefly');
        }
      }
    } else if (daylight > 0.5 && !reduced) {
      this.moteTimer -= dt;
      if (this.moteTimer <= 0) {
        this.moteTimer = 0.3;
        this.particles.mote(new THREE.Vector3(playerPos.x + (Math.random() - 0.5) * 10, playerPos.y + 0.5 + Math.random() * 1.5, playerPos.z + (Math.random() - 0.5) * 10));
      }
    }
  }
}
