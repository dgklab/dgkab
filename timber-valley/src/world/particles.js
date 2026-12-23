// Pooled particle systems: wood chips, leaves, dust, sparkles, embers, mist,
// rain, snow and fireflies. One InstancedMesh per look, CPU-simulated.
import * as THREE from 'three';

class Pool {
  constructor(scene, geo, material, max) {
    this.mesh = new THREE.InstancedMesh(geo, material, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    if (material.vertexColors === false && geo) this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    scene.add(this.mesh);
    this.max = max; this.items = [];
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.c = new THREE.Color();
  }
  spawn(o) { if (this.items.length >= this.max) this.items.shift(); this.items.push(o); return o; }
  update(dt, step) {
    const out = [];
    for (const it of this.items) { it.age += dt; if (it.age < it.life && step(it, dt) !== false) out.push(it); }
    this.items = out;
    this.items.forEach((it, i) => {
      const k = it.fade ? Math.min(1, (it.life - it.age) / it.fade) : 1;
      this.p.copy(it.pos); this.q.setFromEuler(this.e.set(it.rx || 0, it.ry || 0, it.rz || 0));
      const sz = it.size * k * (it.grow ? 1 + it.age * it.grow : 1);
      this.s.set(sz * (it.sx || 1), sz * (it.sy || 1), sz * (it.sz || 1));
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m);
      if (this.mesh.instanceColor) { this.c.set(it.color || '#ffffff'); this.mesh.setColorAt(i, this.c); }
    });
    this.mesh.count = this.items.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a);

export class Particles {
  constructor(scene) {
    this.chips = new Pool(scene, new THREE.BoxGeometry(1, 0.35, 0.6), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), 260);
    this.leaves = new Pool(scene, new THREE.PlaneGeometry(1, 0.6), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), 260);
    const soft = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.24, depthWrite: false });
    this.dust = new Pool(scene, new THREE.IcosahedronGeometry(1, 1), soft, 120);
    this.glow = new Pool(scene, new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }), 220);
    this.rain = new Pool(scene, new THREE.BoxGeometry(0.012, 0.35, 0.012), new THREE.MeshBasicMaterial({ color: '#cfe0ea', transparent: true, opacity: 0.45, depthWrite: false }), 700);
    this.snow = new Pool(scene, new THREE.IcosahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }), 600);
    this.wind = 1;
  }

  chipsBurst(at, color, n = 8, dir = null, strength = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const dx = dir ? dir.x + rand(-0.6, 0.6) : Math.cos(a), dz = dir ? dir.z + rand(-0.6, 0.6) : Math.sin(a);
      this.chips.spawn({ pos: at.clone().add(v(rand(-0.05, 0.05), rand(-0.05, 0.1), rand(-0.05, 0.05))), vel: v(dx * rand(0.8, 2.2) * strength, rand(1.5, 3.2) * strength, dz * rand(0.8, 2.2) * strength),
        size: rand(0.035, 0.07), age: 0, life: rand(1.2, 2.2), fade: 0.4, color, rx: rand(0, 6), ry: rand(0, 6), spin: v(rand(-12, 12), rand(-12, 12), rand(-12, 12)), ground: at.y - 0.6 });
    }
  }
  leafBurst(at, color, n = 14, spread = 1) {
    for (let i = 0; i < n; i++) {
      this.leaves.spawn({ pos: at.clone().add(v(rand(-spread, spread), rand(-0.3, 0.6), rand(-spread, spread))), vel: v(rand(-0.6, 0.6), rand(0.2, 1.4), rand(-0.6, 0.6)),
        size: rand(0.06, 0.11), age: 0, life: rand(2.5, 4.5), fade: 0.8, color, rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), spin: v(rand(-3, 3), rand(-3, 3), rand(-3, 3)), flutter: rand(1, 3), ground: at.y - 4 });
    }
  }
  fallingLeaf(at, color) {
    this.leaves.spawn({ pos: at.clone(), vel: v(rand(-0.2, 0.2), -0.3, rand(-0.2, 0.2)), size: rand(0.05, 0.09), age: 0, life: rand(4, 7), fade: 1, color, rx: rand(0, 6), ry: rand(0, 6), spin: v(rand(-2, 2), rand(-2, 2), rand(-2, 2)), flutter: rand(1, 3), ground: -10 });
  }
  dustPuff(at, color = '#d8cdb8', n = 10, size = 0.25) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      this.dust.spawn({ pos: at.clone().add(v(Math.cos(a) * 0.3, rand(0, 0.2), Math.sin(a) * 0.3)), vel: v(Math.cos(a) * rand(0.3, 1.2), rand(0.1, 0.6), Math.sin(a) * rand(0.3, 1.2)), size: rand(size * 0.6, size), grow: 1.2, age: 0, life: rand(0.8, 1.6), fade: 0.8, color, drag: 2.5 });
    }
  }
  sparkle(at, color = '#ffe9a8', n = 14) {
    for (let i = 0; i < n; i++) {
      this.glow.spawn({ pos: at.clone().add(v(rand(-0.3, 0.3), rand(0, 0.6), rand(-0.3, 0.3))), vel: v(rand(-0.6, 0.6), rand(0.6, 1.8), rand(-0.6, 0.6)), size: rand(0.025, 0.05), age: 0, life: rand(0.8, 1.6), fade: 0.6, color, drag: 1.5, ry: rand(0, 6) });
    }
  }
  // Light that rises above the trees, for something that wants to be found.
  glint(at, slow = false) { this.glow.spawn({ pos: at.clone().add(v(rand(-0.12, 0.12), 0, rand(-0.12, 0.12))), vel: v(rand(-0.04, 0.04), slow ? 0.5 : rand(1.1, 1.6), rand(-0.04, 0.04)), size: rand(0.05, 0.085), age: 0, life: slow ? 4 : rand(2.4, 3.6), fade: 1.6, color: '#fff0b0', ry: rand(0, 6) }); }
  ember(at) { this.glow.spawn({ pos: at.clone().add(v(rand(-0.08, 0.08), 0, rand(-0.08, 0.08))), vel: v(rand(-0.1, 0.1), rand(0.6, 1.1), rand(-0.1, 0.1)), size: rand(0.015, 0.03), age: 0, life: rand(0.8, 1.6), fade: 0.5, color: '#ffae4a', wobble: 1 }); }
  smoke(at) { this.dust.spawn({ pos: at.clone(), vel: v(rand(0.05, 0.2), rand(0.3, 0.5), rand(-0.05, 0.05)), size: rand(0.06, 0.1), grow: 0.55, age: 0, life: 3.5, fade: 2, color: '#d9d6d0' }); }
  // A signal more than a smoke: straight up, over the crowns, and slowly gone.
  column(at) { this.dust.spawn({ pos: at.clone(), vel: v(rand(0.02, 0.1), rand(0.75, 0.95), rand(-0.03, 0.03)), size: rand(0.2, 0.27), grow: 0.24, age: 0, life: 9, fade: 4, color: '#f4f1ea' }); }
  firefly(at) { this.glow.spawn({ pos: at.clone(), vel: v(0, 0, 0), size: 0.03, age: 0, life: rand(4, 8), fade: 1.5, color: '#e9ff9a', wander: rand(0, 100), base: at.clone() }); }
  mote(at, color = '#fff6d8', size = 0.018) { this.glow.spawn({ pos: at.clone(), vel: v(rand(-0.05, 0.05), rand(0.02, 0.08), rand(-0.05, 0.05)), size, age: 0, life: rand(4, 7), fade: 2, color, wander: rand(0, 100), base: at.clone(), loose: true }); }
  mist(at) { this.dust.spawn({ pos: at.clone(), vel: v(rand(0.05, 0.15), rand(0, 0.03), rand(-0.05, 0.05)), size: rand(0.14, 0.3), grow: 0.3, age: 0, life: rand(2.5, 4), fade: 2, color: '#eef3f0' }); }

  rainAround(center, n) {
    for (let i = 0; i < n; i++) this.rain.spawn({ pos: center.clone().add(v(rand(-16, 16), rand(6, 10), rand(-16, 16))), vel: v(-1.2, -14, -0.6), size: 1, age: 0, life: 1.2, ground: -1, rz: 0.08, rx: -0.04 });
  }
  snowAround(center, n) {
    for (let i = 0; i < n; i++) this.snow.spawn({ pos: center.clone().add(v(rand(-16, 16), rand(5, 9), rand(-16, 16))), vel: v(rand(-0.3, 0.1), rand(-0.9, -0.6), rand(-0.2, 0.2)), size: 1, age: 0, life: 12, fade: 1, wander: rand(0, 100), ground: -1 });
  }

  update(dt, groundAt) {
    const g = -9.5;
    this.chips.update(dt, (it) => {
      it.vel.y += g * dt; it.pos.addScaledVector(it.vel, dt);
      it.rx += it.spin.x * dt; it.ry += it.spin.y * dt;
      const gy = groundAt(it.pos.x, it.pos.z) + 0.02;
      if (it.pos.y < gy) { it.pos.y = gy; it.vel.multiplyScalar(0.3); it.vel.y = Math.abs(it.vel.y) * 0.3; it.spin.multiplyScalar(0.5); }
    });
    this.leaves.update(dt, (it) => {
      it.vel.y = Math.max(it.vel.y - 2.2 * dt, -0.45);
      it.pos.addScaledVector(it.vel, dt);
      it.pos.x += Math.sin(it.age * it.flutter * 2) * 0.01 + 0.12 * dt * this.wind;
      it.rx += it.spin.x * dt; it.rz += it.spin.z * dt;
      const gy = groundAt(it.pos.x, it.pos.z) + 0.02;
      if (it.pos.y < gy) { it.pos.y = gy; it.vel.set(0, 0, 0); it.spin.set(0, 0, 0); }
    });
    this.dust.update(dt, (it) => { it.pos.addScaledVector(it.vel, dt); if (it.drag) it.vel.multiplyScalar(Math.max(0, 1 - it.drag * dt)); });
    this.glow.update(dt, (it) => {
      if (it.wander !== undefined) {
        const t = it.age * 0.6 + it.wander;
        if (it.loose) it.pos.addScaledVector(it.vel, dt);
        else it.pos.set(it.base.x + Math.sin(t * 1.3) * 0.6, it.base.y + Math.sin(t * 2.1) * 0.25, it.base.z + Math.cos(t * 0.9) * 0.6);
        it.size = (it.loose ? 0.018 : 0.03) * (0.5 + 0.5 * Math.abs(Math.sin(t * 3)));
      } else {
        it.pos.addScaledVector(it.vel, dt);
        if (it.drag) it.vel.multiplyScalar(Math.max(0, 1 - it.drag * dt));
        if (it.wobble) it.pos.x += Math.sin(it.age * 8) * 0.004;
      }
    });
    this.rain.update(dt, (it) => { it.pos.addScaledVector(it.vel, dt); return it.pos.y > groundAt(it.pos.x, it.pos.z); });
    this.snow.update(dt, (it) => {
      it.pos.addScaledVector(it.vel, dt); it.pos.x += Math.sin(it.age + it.wander) * 0.005;
      const gy = groundAt(it.pos.x, it.pos.z);
      if (it.pos.y < gy) { it.pos.y = gy; it.vel.set(0, 0, 0); if (!it.landed) { it.landed = true; it.life = it.age + 1.5; it.fade = 1.5; } }
    });
  }
}
