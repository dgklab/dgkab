// The line, the float, the rings on the water and whatever is on the hook.
import * as THREE from 'three';
import { mat } from './materials.js';

const N = 10, LEVEL = -0.07;

export function fishModel({ colors: [back, belly], flat, glow, slim = 1, bars, spots }) {
  const g = new THREE.Group(), b = mat(back, glow ? { emissive: back, emissiveIntensity: 0.35 } : {}), w = mat(belly), n = 1 / slim;
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = new THREE.Mesh(geo, m); q.position.set(x * n, y, z * n); q.scale.set(sx * n, sy, sz * n); q.castShadow = true; g.add(q); return q; };
  const wide = flat ? 0.16 : 0.24, deep = flat ? 0.75 : 0.36;
  // Nose at the origin, tail along -y: it hangs from the line.
  add(new THREE.IcosahedronGeometry(0.5, 1), b, 0, -0.45, 0, wide, 0.9, deep);
  add(new THREE.IcosahedronGeometry(0.5, 1), w, 0, -0.43, 0.035, flat ? 0.14 : 0.21, 0.8, flat ? 0.66 : 0.33);
  const tail = add(new THREE.ConeGeometry(0.17, 0.26, 3), b, 0, -0.98, 0, 0.25, 1, 1); tail.rotation.y = Math.PI / 6;
  add(new THREE.ConeGeometry(0.1, 0.22, 3), b, 0, slim > 1.3 && slim < 2 ? -0.74 : -0.42, -0.19, 0.2, 1, 0.8).rotation.x = -0.7;
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.025, 5, 4), mat('#1f1c1a'), s * 0.075, -0.16, 0.03, slim, 1, slim);
  const at = (y) => Math.sqrt(Math.max(0, 1 - ((y + 0.45) / 0.45) ** 2)) * 0.5; // how thick it is there
  if (bars) for (const y of [-0.27, -0.4, -0.53, -0.66]) add(new THREE.CylinderGeometry(at(y), at(y), 0.045, 9, 1, true), mat(bars), 0, y, -0.012, wide * 1.01, 1, deep * 0.98);
  if (spots) for (const s of [-1, 1]) for (const [y, z] of [[-0.27, -0.03], [-0.36, -0.085], [-0.42, 0], [-0.5, -0.075], [-0.57, 0.01], [-0.66, -0.045], [-0.74, 0]]) add(new THREE.IcosahedronGeometry(0.02, 0), mat(spots), s * wide * Math.sqrt(Math.max(0, at(y) ** 2 - (z / deep) ** 2)) * 0.97, y, z, slim * 0.6, 1, slim);
  return g;
}
function bottleModel() {
  const g = new THREE.Group(), glass = mat('#7fb09a'), paper = mat('#f3e8cb'), cork = mat('#a9713f');
  const add = (geo, m, y) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.castShadow = true; g.add(q); };
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), cork, -0.02); add(new THREE.CylinderGeometry(0.028, 0.03, 0.08, 7), glass, -0.08); add(new THREE.CylinderGeometry(0.03, 0.065, 0.05, 8), glass, -0.14); add(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 8), glass, -0.2); add(new THREE.CylinderGeometry(0.067, 0.067, 0.07, 8), paper, -0.265); add(new THREE.CylinderGeometry(0.065, 0.06, 0.05, 8), glass, -0.325);
  return g;
}

export class FishingView {
  constructor(scene) {
    this.scene = scene; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)), new THREE.LineBasicMaterial({ color: '#f4f1e6', transparent: true, opacity: 0.75 }));
    this.line.frustumCulled = false;
    this.float = new THREE.Group();
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat('#d8452f')), low = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#fbf7ee')), pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 4), mat('#fbf7ee')); pin.position.y = 0.08;
    this.float.add(top, low, pin);
    this.rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.t = 9; this.group.add(r); return r; });
    this.group.add(this.line, this.float);
    this.tip = new THREE.Vector3(); this.end = new THREE.Vector3(); this.k = 0; this.dip = 0; this.clock = 0;
  }
  ring(x, z, size = 1) { const r = this.rings.reduce((a, b) => (a.t > b.t ? a : b)); r.t = 0; r.size = size; r.position.set(x, LEVEL + 0.03, z); }
  hold(c) {
    if (this.held === c) return;
    this.held = c;
    if (this.thing) { this.thing.removeFromParent(); this.thing.traverse((o) => o.geometry?.dispose()); this.thing = null; }
    if (!c) return;
    this.thing = c.letter ? bottleModel() : fishModel(c.fish);
    if (c.fish) this.thing.scale.setScalar(Math.min(0.8, 0.24 + c.cm * 0.0075));
    this.group.add(this.thing);
  }
  nibble() { this.dip = 0.5; if (this.f) this.ring(this.f.float[0], this.f.float[1], 0.35); }
  // `f`: the Fishing going on, or null. `tool`: the rod in the hand.
  update(dt, f, tool, reduced) {
    this.f = f; this.group.visible = !!f;
    if (!f) { this.hold(null); this.k = 0; return; }
    this.clock += dt; this.dip = Math.max(0, this.dip - dt * 1.6);
    tool.updateWorldMatrix(true, false);
    this.tip.set(0, 0, 0.98).applyMatrix4(tool.matrixWorld);
    const [fx, fz] = f.float, out = f.phase === 'wait' || f.phase === 'bite';
    this.hold(f.phase === 'show' ? f.catch : null);
    if (f.phase === 'cast') {
      const k = 1 - Math.max(0, f.t); // 0..1: the float sails out in a low arc
      this.end.set(fx, LEVEL, fz).lerp(this.tip, 1 - k); this.end.y += Math.sin(k * Math.PI) * 0.5 - (1 - k) * 0.35;
    } else if (out) {
      const bob = reduced ? 0 : Math.sin(this.clock * 2.1) * 0.012, under = f.phase === 'bite' ? 0.1 + (reduced ? 0 : Math.sin(this.clock * 17) * 0.03) : this.dip * 0.07;
      this.end.set(fx, LEVEL + 0.02 + bob - under, fz);
      if (f.phase === 'bite') { this.wake = (this.wake ?? 0) - dt; if (this.wake <= 0) { this.wake = 0.7; this.ring(fx, fz, 0.8); } }
    } else {
      // Up it comes, and hangs from the tip of the rod.
      const goal = this.tip.clone(); goal.y -= 0.3; if (!reduced) goal.x += Math.sin(this.clock * 2.6) * 0.05;
      this.end.lerp(goal, reduced ? 1 : Math.min(1, dt * 5));
    }
    this.float.visible = f.phase !== 'show'; this.float.position.copy(this.end); this.float.rotation.set(0, 0, reduced ? 0 : Math.sin(this.clock * 1.3) * 0.12);
    if (this.thing) { this.thing.position.copy(this.end); this.thing.rotation.set(0, reduced ? 0.6 : 0.6 + Math.sin(this.clock * 1.7) * 0.7, reduced ? 0 : Math.sin(this.clock * 9) * 0.1 * Math.max(0, (f.t - 2.5) / 2)); }
    const a = this.line.geometry.attributes.position, sag = f.phase === 'wait' ? 0.28 : 0.04;
    for (let i = 0; i < N; i++) { const k = i / (N - 1); a.setXYZ(i, this.tip.x + (this.end.x - this.tip.x) * k, Math.max(LEVEL + 0.01 - (k > 0.98 ? 1 : 0), this.tip.y + (this.end.y - this.tip.y) * k - Math.sin(k * Math.PI) * sag), this.tip.z + (this.end.z - this.tip.z) * k); }
    a.needsUpdate = true;
    for (const r of this.rings) { r.t += dt; const k = r.t / 1.6; r.material.opacity = k < 1 ? 0.5 * (1 - k) : 0; r.scale.setScalar(0.06 + Math.min(1, k) * 0.7 * (r.size ?? 1)); }
  }
}
