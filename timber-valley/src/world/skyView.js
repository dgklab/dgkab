// The days unlike the others, as they are seen (data/skies.js): fog, wind,
// fluff, geese, falling stars, northern lights, deep snow, a very near moon.
// Nothing is drawn on any other day.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { skyNow } from '../systems/skies.js';

const rand = (a, b) => a + Math.random() * (b - a), V = (x, y, z) => new THREE.Vector3(x, y, z);
const FLOCK = 27, CROSS = 26, AURORA = [new THREE.Color('#5ff0a8'), new THREE.Color('#9a7bf0')];

function gooseGeometry() {
  const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, s * 0.62, 0.17, -0.1, 0, 0, -0.14], 3)); return g; };
  const body = new THREE.ConeGeometry(0.085, 0.75, 5).toNonIndexed(); body.rotateX(Math.PI / 2); for (const k of ['normal', 'uv']) body.deleteAttribute(k);
  const g = mergeGeometries([wing(1), wing(-1), body]); g.computeVertexNormals(); return g;
}
// Three curtains, one behind the other: x along, y up, a third number for which.
function curtains() {
  const pos = [], uv = [], n = 60; for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) { const q = (k, y) => { pos.push((k / n - 0.5) * 46, y, c); uv.push(k / n, y); }; q(i, 0); q(i + 1, 0); q(i + 1, 1); q(i, 0); q(i + 1, 1); q(i, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

export class SkyView {
  constructor(game, scene, particles, heightAt) { Object.assign(this, { game, scene, particles, heightAt, k: 0, id: null, clock: 0, due: 0, geese: null, aurora: null, streaks: [] }); }
  // Called before the light is set; `plain`: a picture of a usual day.
  now(plain) { const n = plain ? null : skyNow(this.game.state); this.id = n?.id ?? null; this.k = n?.k ?? 0; return this.k; }
  // What it does to the light. `w`: the world.
  light(w) {
    const { id, k } = this, f = w.scene.fog; if (!id) return;
    if (id === 'fog') { f.color.lerp(new THREE.Color('#dfe5e4'), k * 0.8); f.near += (42 - f.near) * k; f.far += (81 - f.far) * k; w.sun.intensity *= 1 - 0.55 * k; w.hemi.intensity *= 1 + 0.2 * k; w.night = Math.max(w.night, 0.45 * k); }
    if (id === 'snow') { f.color.lerp(new THREE.Color('#e6ecf2'), k * 0.7); f.near += (48 - f.near) * k; f.far += (98 - f.far) * k; w.sun.intensity *= 1 - 0.3 * k; w.night = Math.max(w.night, 0.3 * k); }
    if (id === 'fluff') { w.sun.color.lerp(new THREE.Color('#ffe2a4'), k * 0.5); w.sun.intensity *= 1 + 0.12 * k; }
    if (id === 'moon') { w.sun.color.lerp(new THREE.Color('#bcd4ff'), k); w.hemi.color.lerp(new THREE.Color('#9db8ea'), k * 0.7); w.sun.intensity += 1.7 * k; w.hemi.intensity *= 1 + 0.35 * k; }
    if (id === 'aurora') { const s = 0.5 + 0.5 * Math.sin(this.clock * 0.35); w.hemi.color.lerp(AURORA[0].clone().lerp(AURORA[1], s * 0.6), k * 0.8); w.hemi.intensity *= 1 + (0.05 + 0.25 * s) * k; w.sun.intensity *= 1 - 0.5 * k; }
  }
  update(dt, w, reduced) {
    this.clock += dt * (reduced ? 0.25 : 1); this.due -= dt;
    const { id, k, particles: P } = this, c = w.target, a = w.azimuth, up = V(-Math.sin(a), 0, -Math.cos(a)), side = V(Math.cos(a), 0, -Math.sin(a)), ground = this.heightAt(c.x, c.z);
    const near = (h, r = 13) => V(c.x + rand(-r, r), ground + h, c.z + rand(-r, r)), often = (n) => { const x = n * dt * k * (reduced ? 0.4 : 1); return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); };
    if (id === 'fog') for (let i = often(3); i > 0; i--) P.dust.spawn({ pos: near(rand(0.2, 1.1)), vel: V(rand(0.1, 0.3), 0, rand(-0.06, 0.06)), size: rand(0.9, 1.7), sy: 0.28, age: 0, life: rand(6, 9), fade: 3, color: '#eef2f1' });
    if (id === 'wind') for (let i = often(75); i > 0; i--) P.leaves.spawn({ pos: near(rand(2, 6), 13).add(V(-7, 0, 0)), vel: V(rand(4.5, 8), rand(0.6, 2.6), rand(-0.8, 1.6)), size: rand(0.17, 0.3), age: 0, life: rand(1.6, 3), fade: 0.6, color: (this.game.season.id === 'autumn' ? ['#f0a04a', '#e07a48', '#f2c95c'] : ['#f6ccd8', '#b9d47c', '#fff6ee'])[Math.floor(Math.random() * 3)], rx: rand(0, 6), ry: rand(0, 6), rz: 0, spin: V(rand(-9, 9), 0, rand(-9, 9)), flutter: rand(1, 4) });
    if (id === 'fluff') for (let i = often(42); i > 0; i--) P.snow.spawn({ pos: near(rand(1.5, 6)), vel: V(rand(0.25, 0.7), rand(-0.22, 0.08), rand(-0.1, 0.25)), size: rand(1.7, 3), age: 0, life: rand(6, 10), fade: 1.5, wander: rand(0, 9), ground: -1 });
    if (id === 'snow') P.snowAround(c, often(150));
    if (id === 'moon' && often(3)) P.mote(near(rand(0.3, 2.2), 10), '#dfeaff', 0.02);
    this.flock(id === 'geese' && k > 0, c, dt, reduced);
    this.curtain(id === 'aurora' ? k : 0, c, up, a, ground);
    this.stars(id === 'stars' ? k : 0, c, up, side, ground, dt, reduced, w);
  }
  flock(on, c, dt, reduced) {
    if (!on) { if (this.geese) this.geese.visible = false; return; }
    if (!this.geese) {
      const m = new THREE.MeshStandardMaterial({ color: '#7d7566', roughness: 0.95, side: THREE.DoubleSide, flatShading: true });
      this.geese = new THREE.InstancedMesh(gooseGeometry(), m, FLOCK * 2); this.geese.castShadow = true; this.geese.frustumCulled = false; this.scene.add(this.geese);
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), dir = V(0.92, 0, 0.39), across = V(-0.39, 0, 0.92); let n = 0;
    for (let f = 0; f < 2; f++) {
      const u = (this.clock / CROSS + f * 0.56) % 1, turn = Math.floor(this.clock / CROSS + f * 0.56), off = Math.sin(turn * 12.9 + f * 3) * 6, mid = V(c.x, 0, c.z).addScaledVector(dir, (u - 0.5) * 62).addScaledVector(across, off);
      for (let i = 0; i < FLOCK; i++) {
        const rank = Math.ceil(i / 2), s = i % 2 ? 1 : -1, sway = Math.sin(this.clock * 0.9 + i * 1.3) * 0.12, flap = Math.sin(this.clock * (reduced ? 6 : 8) + i * 0.7);
        const p = mid.clone().addScaledVector(dir, -rank * 0.78 + sway).addScaledVector(across, s * rank * 0.62 + sway); p.y = 6.2 + Math.sin(i * 2.1 + this.clock * 0.6) * 0.18;
        this.geese.setMatrixAt(n++, M.compose(p, q.setFromEuler(e.set(0, Math.atan2(dir.x, dir.z), 0)), V(1, 0.3 + flap * 1.9, 1)));
      }
    }
    this.geese.visible = true; this.geese.instanceMatrix.needsUpdate = true;
  }
  curtain(k, c, up, a, ground) {
    if (k <= 0) { if (this.aurora) this.aurora.visible = false; return; }
    if (!this.aurora) {
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, a: { value: AURORA[0] }, b: { value: AURORA[1] } },
        vertexShader: 'uniform float t; varying vec2 u; varying float c; void main(){ u=uv; c=position.z; float x=position.x; float w=sin(x*.22+t*.21+c*2.1)*1.7+sin(x*.57-t*.33+c)*.6; vec3 p=vec3(x, position.y*(5.2+sin(x*.4+t*.4+c)*1.1)+w*.35, -c*3.4+w); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
        fragmentShader: 'uniform float t,k; uniform vec3 a,b; varying vec2 u; varying float c; void main(){ float ray=.62+.38*sin(u.x*95.+sin(u.x*21.+t*.5)*3.+t*.6+c*4.); float body=.55+.45*sin(u.x*9.+t*.27+c*2.3); float h=smoothstep(0.,.1,u.y)*pow(1.-u.y,1.5); float e=smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x); gl_FragColor=vec4(mix(a,b,smoothstep(.15,.9,u.y)), h*ray*body*e*k*.8); }' });
      this.aurora = new THREE.Mesh(curtains(), mat); this.aurora.frustumCulled = false; this.aurora.renderOrder = 6; this.scene.add(this.aurora);
    }
    const m = this.aurora, d = c.clone().addScaledVector(up, 3.2); m.visible = true; m.position.set(d.x, ground + 5.2, d.z); m.rotation.y = a; m.material.uniforms.t.value = this.clock; m.material.uniforms.k.value = k;
  }
  // Each falls across the picture, always the same way, and is gone.
  stars(k, c, up, side, ground, dt, reduced, w) {
    if (k > 0 && this.due <= 0 && !reduced) { this.due = rand(0.5, 2.6); this.fall(c.clone().addScaledVector(side, rand(-3, 11)).addScaledVector(up, rand(-3, 9)).setY(ground + 8), w.azimuth); }
    if (k > 0 && reduced && this.due <= 0) { this.due = 2; this.particles.sparkle(c.clone().addScaledVector(side, rand(-7, 7)).addScaledVector(up, rand(-6, 8)).setY(ground + 5), '#fff3c4', 5); }
    this.streaks = this.streaks.filter((s) => {
      s.age += dt; const u = s.age / 0.85; if (u >= 1) { s.mesh.visible = false; (this.spare ??= []).push(s.mesh); return false; }
      s.mesh.position.copy(s.from).addScaledVector(s.way, u * 9); s.mesh.scale.set(1, Math.sin(Math.min(1, u * 1.3) * Math.PI * 0.75) * 1.3 + 0.05, 1); s.mesh.material.opacity = Math.sin(u * Math.PI) * 0.95;
      if (Math.random() < dt * 40) this.particles.mote(s.mesh.position.clone(), '#fff3c4', 0.03); return true;
    });
  }
  fall(from, az) {
    let mesh = this.spare?.pop();
    if (!mesh) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.075, 0, 0, 0.075, 0, 0, 0, 3.2, 0, -0.075, 0, 0, 0, -0.16, 0, 0.075, 0, 0], 3)); mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff6d2', transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); mesh.frustumCulled = false; mesh.renderOrder = 7; this.scene.add(mesh); }
    // In the plane of the picture: down and to the left.
    const right = V(Math.cos(az), 0, -Math.sin(az)), way = V(0, -0.62, 0).addScaledVector(right, -0.78).normalize();
    mesh.visible = true; mesh.quaternion.setFromUnitVectors(V(0, 1, 0), way.clone().negate()); mesh.position.copy(from); this.streaks.push({ mesh, from, way, age: 0 });
  }
}
