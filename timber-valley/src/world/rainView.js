// After the rain: puddles that dry slowly, and a rainbow over the wood when
// the sun comes out while the ground is still wet.
import * as THREE from 'three';
import { waterSky } from './terrainView.js';
import { mulberry32 } from '../core/rng.js';
import { TILE } from '../core/worldgen.js';

const LASTS = 75, IN = 6, OUT = 14;    // seconds
const BLUE = new THREE.Color('#5d93ad');
const BANDS = ['#e0776a', '#eaa766', '#efd980', '#9cc98a', '#84b4d6', '#a99ad0'];

// Six bands in one half ring, softer towards both edges.
function bow() {
  const n = 40, r0 = 7.4, w = 0.24, pos = [], col = [], c = new THREE.Color();
  BANDS.forEach((hex, b) => {
    c.set(hex); const a = b === 0 || b === BANDS.length - 1 ? 0.55 : 1, rin = r0 - (b + 1) * w, rout = r0 - b * w;
    for (let i = 0; i < n; i++) {
      const p = (k, r) => [Math.cos(k / n * Math.PI) * r, Math.sin(k / n * Math.PI) * r, 0];
      // The feet fade into the wood.
      const f = (k) => a * Math.min(1, Math.sin(k / n * Math.PI) * 1.8);
      for (const [k, r] of [[i, rin], [i, rout], [i + 1, rout], [i, rin], [i + 1, rout], [i + 1, rin]]) { pos.push(...p(k, r)); col.push(c.r, c.g, c.b, f(k)); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

// A puddle is never quite round.
function pool() {
  // Sky in the middle, wet dark earth round it.
  const n = 14, pos = [], col = [], at = (i, r) => { const a = i / n * Math.PI * 2, k = r * (1 + Math.sin(a * 2 + 0.6) * 0.16 + Math.sin(a * 3) * 0.1); return [Math.cos(a) * k, 0, -Math.sin(a) * k]; };
  const put = (p, c, o) => { pos.push(...p); col.push(...c, o); }, sky = [1, 1, 1], edge = [0.62, 0.72, 0.74], earth = [0.12, 0.13, 0.1];
  for (let i = 0; i < n; i++) {
    put([0, 0, 0], sky, 1); put(at(i, 0.42), edge, 1); put(at(i + 1, 0.42), edge, 1);
    for (const [k, r] of [[i, 0.42], [i, 0.62], [i + 1, 0.62], [i, 0.42], [i + 1, 0.62], [i + 1, 0.42]]) put(at(k, r), earth, r > 0.5 ? 0 : 0.6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); return g;
}

export class RainView {
  constructor(game, scene, heightAt) {
    this.game = game; this.left = 0; this.size = -1;
    this.bow = new THREE.Mesh(bow(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.bow.visible = false; this.bow.renderOrder = 3; scene.add(this.bow);
    this.places = this.lay(heightAt);
    this.pools = new THREE.InstancedMesh(pool(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), Math.max(1, this.places.length));
    this.pools.frustumCulled = false; this.pools.visible = false; this.pools.renderOrder = 1; scene.add(this.pools);
    this.off = game.on('weather', ({ type, was }) => { if (was === 'rain' && type !== 'rain') this.clearUp(); });
  }
  // The same hollows every time: level ground, away from the water.
  lay(heightAt) {
    const t = this.game.terrain, rnd = mulberry32(t.seed ^ 0x9a1d), out = [];
    for (let i = 0; i < 900 && out.length < 110; i++) {
      const x = 2 + rnd() * (t.W - 4), z = 2 + rnd() * (t.H - 4), kind = t.tiles[Math.floor(z) * t.W + Math.floor(x)];
      if (kind === TILE.WATER || kind === TILE.ROCK) continue;
      const y = heightAt(x, z), hs = [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].map(([a, b]) => heightAt(x + a, z + b));
      if (y < 0.05 || Math.max(...hs) - Math.min(...hs) > 0.05 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 2.5)) continue;
      out.push({ x, z, y: Math.max(y, ...hs) + 0.012, s: 0.55 + rnd() * 0.85, r: rnd() * 6 });
    }
    return out;
  }
  // Sun on wet ground, by day.
  clearUp() { const t = this.game.state.time.t; if (t > 0.24 && t < 0.72) this.left = LASTS; }

  update(dt, { target, azimuth, wet, night, heightAt }) {
    // Rainbow: always across from whoever is looking, standing on the ground.
    this.left = Math.max(0, this.left - dt);
    const k = this.left ? Math.min(1, (LASTS - this.left) / IN, this.left / OUT) * (1 - night) : 0;
    this.bow.visible = k > 0.01;
    if (this.bow.visible) {
      const x = target.x - Math.sin(azimuth) * 7, z = target.z - Math.cos(azimuth) * 7;
      this.bow.position.set(x, heightAt(x, z) - 0.6, z); this.bow.rotation.y = azimuth; this.bow.material.opacity = 0.42 * k;
    }
    this.pools.visible = wet > 0.12;
    if (!this.pools.visible) { this.size = -1; return; }
    this.pools.material.color.copy(waterSky.value).lerp(BLUE, 0.55); this.pools.material.opacity = Math.min(0.8, (wet - 0.1) * 1.4);
    // They fill and shrink; only then is anything sent.
    const size = Math.round(Math.min(1, 0.35 + wet * 0.65) * 40) / 40, s = this.game.state, laid = s.trees.length + s.buildings.length + s.modules.length, moved = this.laid !== laid; this.laid = laid;
    if (size === this.size && !moved) return;
    this.size = size;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let i = 0;
    for (const p of this.places) {
      if (this.game.isOccupied(Math.floor(p.x), Math.floor(p.z))) continue;
      m.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.r), new THREE.Vector3(p.s * size, 1, p.s * size * 0.8)); this.pools.setMatrixAt(i++, m);
    }
    this.pools.count = i; this.pools.instanceMatrix.needsUpdate = true;
  }
}
