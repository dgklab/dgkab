// What an artisan makes (data/artisan.js), as small models: the shape of the
// form, the colour of the wood under its finish, and the touch one gave it.
import * as THREE from 'three';
import { SPECIES_BY_ID } from '../data/species.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';

export const PIECE = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.72 }), SHINY = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.25 });
const over = { bare: [null, 0], wax: ['#d99a4a', 0.16], smoked: ['#3b2a20', 0.56], varnish: ['#c7772c', 0.14], blue: ['#4f86a3', 0.62], pale: ['#eef0ea', 0.55] };
export function toneOf(p) { const c = new THREE.Color(SPECIES_BY_ID[p.wood].wood).offsetHSL(0, 0, -0.05), [to, k] = over[p.finish]; if (to) c.lerp(new THREE.Color(to), k); return c; }

export class Bits {
  constructor() { this.list = []; }
  add(geo, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))), n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(color);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); this.list.push(g);
  }
  box(w, h, d, c, x, y, z, r) { this.add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, r); }
  cyl(a, b, h, c, x, y, z, r = {}) { this.add(new THREE.CylinderGeometry(a, b, h, r.seg ?? 12), c, x, y + h / 2, z, r); }
  ball(r, c, x, y, z, s = {}) { this.add(new THREE.IcosahedronGeometry(r, 1), c, x, y, z, s); }
}
const FORM = {
  spoon(b, c, d) { b.ball(0.13, c, 0, 0.62, 0, { sz: 0.42, sy: 1.25 }); b.ball(0.095, d, 0, 0.63, 0.032, { sz: 0.35, sy: 1.25 }); b.cyl(0.026, 0.034, 0.46, c, 0, 0.03, 0); b.ball(0.04, c, 0, 0.04, 0); return [0.03, 0.2, 0]; },
  board(b, c, d) { b.box(0.52, 0.74, 0.06, c, 0, 0.02, 0, { rx: -0.16 }); b.box(0.13, 0.2, 0.06, c, 0, 0.72, -0.115, { rx: -0.16 }); for (const x of [-0.14, 0.02, 0.16]) b.box(0.012, 0.68, 0.064, d, x, 0.05, 0.002, { rx: -0.16 }); return [0, 0.1, 0.075]; },
  horse(b, c, d) { b.box(0.44, 0.2, 0.16, c, 0, 0.24, 0); b.box(0.14, 0.3, 0.13, c, 0.2, 0.36, 0, { rz: -0.4 }); b.box(0.22, 0.13, 0.12, c, 0.32, 0.6, 0, { rz: -0.25 }); for (const x of [-0.17, 0.17]) for (const z of [-0.05, 0.05]) b.box(0.07, 0.2, 0.05, c, x, 0.08, z); b.box(0.05, 0.22, 0.1, d, -0.24, 0.22, 0, { rz: 0.3 }); b.box(0.05, 0.24, 0.05, d, 0.14, 0.5, 0, { rz: -0.4 }); for (const x of [-0.17, 0.17]) for (const z of [-0.1, 0.1]) b.cyl(0.075, 0.075, 0.03, d, x, 0.06, z, { rx: Math.PI / 2 }); return [0, 0.35, 0.09]; },
  bowl(b, c, d) { b.cyl(0.36, 0.16, 0.24, c, 0, 0.04, 0, { seg: 18 }); b.cyl(0.32, 0.3, 0.02, d, 0, 0.268, 0, { seg: 18 }); b.cyl(0.13, 0.15, 0.05, c, 0, 0, 0); return [0, 0.2, 0.33]; },
  box(b, c, d) { b.box(0.56, 0.28, 0.38, c, 0, 0, 0); b.box(0.6, 0.08, 0.42, d, 0, 0.29, 0); b.box(0.52, 0.03, 0.34, c, 0, 0.37, 0); b.box(0.07, 0.08, 0.03, '#c9a13f', 0, 0.22, 0.2); return [0, 0.12, 0.2]; },
  stool(b, c, d) { b.cyl(0.28, 0.27, 0.07, c, 0, 0.46, 0, { seg: 16 }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.cyl(0.032, 0.04, 0.5, d, Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19, { rz: Math.cos(a) * 0.16, rx: -Math.sin(a) * 0.16 }); } return [0, 0.49, 0.28]; },
  lantern(b, c, d) { b.box(0.4, 0.05, 0.4, c, 0, 0, 0); b.box(0.4, 0.05, 0.4, c, 0, 0.52, 0); for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) b.box(0.045, 0.48, 0.045, d, x, 0.05, z); b.cyl(0.05, 0.05, 0.2, '#f5ecd2', 0, 0.05, 0); b.ball(0.05, '#ffc45a', 0, 0.31, 0, { sy: 1.6 }); b.cyl(0.04, 0.26, 0.14, c, 0, 0.57, 0, { seg: 4, ry: Math.PI / 4 }); b.box(0.16, 0.02, 0.03, d, 0, 0.8, 0); for (const x of [-0.07, 0.07]) b.box(0.02, 0.1, 0.03, d, x, 0.7, 0); return [0, 0.03, 0.2]; },
  chair(b, c, d) { b.box(0.42, 0.05, 0.4, c, 0, 0.4, 0); for (const x of [-0.18, 0.18]) { b.box(0.05, 0.4, 0.05, d, x, 0, 0.16); b.box(0.05, 0.9, 0.05, d, x, 0, -0.18); } for (const y of [0.58, 0.72, 0.84]) b.box(0.34, 0.07, 0.03, c, 0, y, -0.18); b.box(0.32, 0.03, 0.03, d, 0, 0.18, 0.16); return [0, 0.42, 0.2]; },
  bird(b, c, d) { b.cyl(0.18, 0.2, 0.06, d, 0, 0, 0); b.cyl(0.014, 0.014, 0.2, '#5d6266', 0, 0.06, 0); b.ball(0.18, c, 0, 0.42, 0, { sx: 1.35, sz: 0.85, rz: 0.35 }); b.ball(0.105, c, 0.2, 0.6, 0); b.cyl(0, 0.03, 0.1, d, 0.34, 0.545, 0, { rz: -1.5, seg: 6 }); b.box(0.3, 0.03, 0.12, d, -0.28, 0.3, 0, { rz: 0.5 }); for (const z of [-0.14, 0.14]) b.ball(0.12, d, -0.03, 0.44, z, { sx: 1.5, sz: 0.3, rz: 0.4 }); return [0, 0.03, 0.2]; },
  cradle(b, c, d) { b.box(0.66, 0.05, 0.36, c, 0, 0.14, 0); for (const z of [-0.19, 0.19]) b.box(0.68, 0.22, 0.035, c, 0, 0.16, z, { rx: z > 0 ? 0.18 : -0.18 }); b.box(0.035, 0.42, 0.42, d, -0.34, 0.14, 0); b.box(0.035, 0.26, 0.42, d, 0.34, 0.14, 0); for (const x of [-0.25, 0.25]) b.box(0.05, 0.06, 0.56, d, x, 0.04, 0); b.box(0.5, 0.06, 0.28, '#f4ecd8', 0.02, 0.2, 0); return [0, 0.26, 0.24]; },
  cabinet(b, c, d) { b.box(0.62, 0.8, 0.34, c, 0, 0.08, 0); b.box(0.7, 0.05, 0.4, d, 0, 0.88, 0); for (const x of [-0.155, 0.155]) { b.box(0.28, 0.66, 0.02, d, x, 0.15, 0.175); b.box(0.2, 0.56, 0.022, c, x, 0.2, 0.18); } for (const x of [-0.03, 0.03]) b.ball(0.02, '#c9a13f', x, 0.48, 0.2); for (const x of [-0.26, 0.26]) for (const z of [-0.12, 0.12]) b.box(0.05, 0.1, 0.05, d, x, 0, z); return [0, 0.9, 0.2]; },
};
export function pieceModel(p) {
  const b = new Bits(), c = toneOf(p), d = c.clone().offsetHSL(0, 0.02, -0.07), at = FORM[p.form](b, `#${c.getHexString()}`, `#${d.getHexString()}`);
  const [, y, z] = at, w = ['spoon', 'horse'].includes(p.form) ? 0.06 : 0.3;
  if (p.touch === 'bark') b.box(w, 0.035, 0.04, SPECIES_BY_ID[p.wood].bark, at[0], y, z);
  if (p.touch === 'carved') for (let i = 0; i < 6; i++) b.ball(0.022, `#${d.clone().offsetHSL(0, 0, -0.08).getHexString()}`, at[0] + (i / 5 - 0.5) * w, y + (i % 2) * 0.018, z);
  if (p.touch === 'burned') for (let i = 0; i < 3; i++) b.box(w, 0.012, 0.02, '#2e2018', at[0], y + i * 0.03, z);
  if (p.touch === 'inlay') { b.box(w, 0.022, 0.02, '#fbf3df', at[0], y, z); b.box(w, 0.008, 0.022, '#6b4a35', at[0], y + 0.026, z); }
  const g = mergeGeometries(b.list, false); g.computeVertexNormals(); const m = new THREE.Mesh(g, p.finish === 'varnish' ? SHINY : PIECE); m.castShadow = true; m.receiveShadow = true; return m;
}
