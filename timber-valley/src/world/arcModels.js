// What the stories of the valley leave behind (data/arcs.js).
import * as THREE from 'three';
const DARK = '#5b4636', STONE = '#8d8a80', OAK = '#a97c50', BIRCH = '#e0c79a';
const ball = (k, r, c, x, y, z, o) => k.add(new THREE.IcosahedronGeometry(r, 1), k.plainMat(c), x, y, z, o);
function pie(k, x, y, z, c = '#c98d4b') { k.cyl(0.13, 0.1, 0.05, '#e9e2d2', x, y, z, { seg: 10 }); k.cyl(0.105, 0.12, 0.04, c, x, y + 0.045, z, { seg: 10 }); for (const a of [0, 1]) k.box(0.2, 0.012, 0.025, '#e2b06c', x, y + 0.088, z, { ry: a * Math.PI / 2 + 0.4 }); }
function owl(k, x, y, z, turn = 0, c = '#9a7350') {
  const g = Math.sin(turn), h = Math.cos(turn), at = (a, b) => [x + a * h + b * g, z - a * g + b * h];
  k.cyl(0.1, 0.13, 0.26, c, x, y, z, { seg: 8 }); ball(k, 0.13, c, x, y + 0.3, z, { sy: 0.9 });
  for (const s of [-1, 1]) { const [ex, ez] = at(s * 0.055, 0.1), [px, pz] = at(s * 0.055, 0.135), [tx, tz] = at(s * 0.08, 0); ball(k, 0.045, '#f0e3c0', ex, y + 0.32, ez); ball(k, 0.02, '#2f2a26', px, y + 0.32, pz); k.cone(0.035, 0.09, c, tx, y + 0.38, tz, { seg: 4 }); }
  const [bx, bz] = at(0, 0.14); k.cone(0.02, 0.05, '#d9a441', bx, y + 0.25, bz, { rx: Math.PI, seg: 4 }); const [vx, vz] = at(0, 0.075); ball(k, 0.085, '#cfae7e', vx, y + 0.13, vz, { sy: 1.2 });
}
export const ARC_MODELS = {
  // One dish on a stump, then two, then a shelf with a roof.
  t_pies(k, m, { n = 1 } = {}) {
    if (n < 3) { k.cyl(0.24, 0.28, 0.3, DARK, 0, 0, 0, { seg: 9 }); k.cyl(0.23, 0.23, 0.02, BIRCH, 0, 0.3, 0, { seg: 9 }); pie(k, 0, 0.32, 0); if (n > 1) k.box(0.16, 0.01, 0.12, '#f6efdd', 0.24, 0.02, 0.24, { ry: 0.5 }); return; }
    for (const s of [-1, 1]) k.cyl(0.035, 0.04, 1.15, OAK, s * 0.46, 0, 0); for (const y of [0.42, 0.78]) k.box(1, 0.035, 0.34, BIRCH, 0, y, 0);
    for (const s of [-1, 1]) k.box(1.14, 0.035, 0.3, '#b9583f', 0, 1.18, s * 0.12, { rx: s * 0.5 });
    pie(k, -0.26, 0.815, 0.02); pie(k, 0.2, 0.455, 0.03, '#a7485a'); for (const s of [0, 1]) { ball(k, 0.06, '#5f8fae', 0.16 + s * 0.13, 0.86, 0.04, { sy: 1.3 }); k.cyl(0.04, 0.045, 0.05, '#e4b84f', 0.16 + s * 0.13, 0.9, 0.04); }
    ball(k, 0.075, STONE, -0.22, 0.51, 0.05, { sx: 1.4 });
  },
  t_bell(k, m, { ship = false } = {}) {
    const y = 1.32; k.cyl(0.05, 0.065, 1.5, OAK, 0, 0, 0); k.box(0.52, 0.06, 0.06, OAK, 0.2, y + 0.06, 0); k.box(0.3, 0.04, 0.04, OAK, 0.12, y - 0.08, 0, { rz: 0.8 });
    const c = ship ? '#8fa08a' : '#d9a441'; k.cyl(0.06, 0.15, 0.2, c, 0.36, y - 0.22, 0, { seg: 10 }); k.cyl(0.165, 0.165, 0.03, c, 0.36, y - 0.24, 0, { seg: 10 }); ball(k, 0.03, DARK, 0.36, y - 0.26, 0); k.cyl(0.008, 0.008, 0.36, '#c9b183', 0.36, y - 0.62, 0);
    for (const [a, b] of [[0.1, 0.05], [-0.08, 0.06], [0, -0.1]]) k.rock(0.09, a, b, 0.04);
  },
  // As high as a boot: a chimney, a line of socks, and in the end a lamp.
  t_tinyhouse(k, m, { n = 1 } = {}) {
    k.cyl(0.3, 0.36, 0.08, '#6f8f4c', 0, 0, 0, { seg: 9 }); k.box(0.3, 0.24, 0.26, BIRCH, -0.04, 0.08, 0); for (const s of [-1, 1]) k.box(0.24, 0.03, 0.34, '#b9583f', -0.04 + s * 0.09, 0.36, 0, { rz: -s * 0.62 });
    k.box(0.07, 0.13, 0.02, '#5b7a4a', -0.09, 0.08, 0.135); k.cyl(0.025, 0.03, 0.16, STONE, 0.05, 0.36, -0.06); const lit = k.glow ? new THREE.BoxGeometry(0.06, 0.06, 0.02) : null; if (lit && n > 1) k.glow(lit, '#ffc26a', 0.04, 0.2, 0.135); else k.box(0.06, 0.06, 0.02, '#59636a', 0.04, 0.17, 0.135);
    k.cyl(0.01, 0.012, 0.26, DARK, 0.46, 0, 0.12); k.cyl(0.004, 0.004, 0.36, '#c9b183', 0.29, 0.05, 0.12, { rz: Math.PI / 2 }); for (let i = 0; i < 5; i++) k.box(0.026, 0.05, 0.012, ['#cf5f43', '#5f8fae', '#e4b84f', '#efe6d2', '#6f9a58'][i], 0.17 + i * 0.055, 0.17, 0.12);
    if (n > 2) { k.cyl(0.008, 0.01, 0.3, DARK, -0.26, 0.06, 0.16); k.glow(new THREE.IcosahedronGeometry(0.04, 1), '#ffb766', -0.26, 0.38, 0.16); }
  },
  // A board on a stump, and somewhere to sit and think.
  t_game(k, m, { n = 2, start = false } = {}) {
    k.cyl(0.26, 0.32, 0.42, DARK, 0, 0, 0, { seg: 9 }); k.box(0.52, 0.04, 0.52, OAK, 0, 0.42, 0); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) k.box(0.115, 0.008, 0.115, '#f0e3c0', -0.1725 + a * 0.115, 0.46, -0.1725 + b * 0.115);
    const men = start ? [[-0.17, -0.17, 0], [-0.06, -0.17, 1], [0.06, -0.17, 0], [0.17, -0.17, 0], [-0.17, 0.17, 0], [-0.06, 0.17, 0], [0.06, 0.17, 1], [0.17, 0.17, 0]] : [[-0.17, -0.06, 0], [0.06, -0.17, 1], [0.17, 0.06, 0], [-0.06, 0.06, 1], [-0.17, 0.17, 0]];
    for (const [x, z, tall] of men) { const c = z < 0 ? '#5b4636' : '#efe0bd'; k.cyl(0.02, 0.034, 0.07 + tall * 0.04, c, x, 0.468, z); ball(k, 0.026, tall ? '#cf5f43' : c, x, 0.55 + tall * 0.045, z); }
    for (const [x, z] of [[0, 0.62], [0, -0.62], [0.62, 0]].slice(0, n)) { k.cyl(0.17, 0.15, 0.04, BIRCH, x, 0.26, z, { seg: 9 }); for (let i = 0; i < 3; i++) k.cyl(0.02, 0.025, 0.27, OAK, x + Math.cos(i * 2.1) * 0.1, 0, z + Math.sin(i * 2.1) * 0.1); }
  },
  // Glasses on strings, from a branch across the trunk.
  t_chimes(k, m, { r = 0.15 } = {}) {
    const y = 1.5, z = r + 0.16; k.cyl(0.02, 0.026, 0.95, DARK, 0, y - 0.475, z, { rz: Math.PI / 2 }); k.cyl(0.02, 0.024, 0.3, DARK, 0, y - 0.15, z - 0.13, { rx: Math.PI / 2 });
    for (let i = 0; i < 6; i++) { const x = -0.38 + i * 0.152, l = 0.16 + (i * 7 % 5) * 0.06, c = ['#9fd0c8', '#e8c37a', '#c7a6d8', '#a9cdea', '#e9a7a0', '#bfe0a0'][i]; k.cyl(0.005, 0.005, l, '#c9b183', x, y - l, z); k.cyl(0.05, 0.036, 0.11, c, x, y - l - 0.11, z, { seg: 8 }); }
  },
  // A tree that nobody has a name for: a trunk that makes a turn, blue leaves.
  t_oddtree(k) {
    k.cyl(0.07, 0.11, 0.55, '#8a6f86', 0, 0, 0, { seg: 7 }); k.cyl(0.055, 0.07, 0.5, '#8a6f86', 0.02, 0.5, 0.02, { rz: -0.55, rx: 0.25, seg: 7 }); k.cyl(0.04, 0.055, 0.45, '#8a6f86', 0.27, 0.9, 0.13, { rz: 0.35, seg: 7 });
    ball(k, 0.36, '#6fa3a8', 0.16, 1.55, 0.13, { sy: 0.8 }); ball(k, 0.25, '#7fb6b0', 0.45, 1.32, 0.2, { sy: 0.8 }); ball(k, 0.22, '#5f8f9c', -0.12, 1.36, 0.05, { sy: 0.8 }); ball(k, 0.18, '#8cc3b4', 0.22, 1.86, 0.1, { sy: 0.8 });
    for (const [x, y, z] of [[0.1, 1.42, 0.45], [0.5, 1.2, 0.42], [-0.12, 1.25, 0.25], [0.34, 1.7, 0.33]]) ball(k, 0.05, '#e8a35c', x, y, z);
    for (const [x, z] of [[0.3, -0.2], [-0.28, 0.16], [0.05, 0.34]]) k.rock(0.08, x, z, 0.03);
  },
  t_owls(k, m, { n = 1, near = false } = {}) {
    if (n === 1) { k.cyl(0.06, 0.08, 0.85, OAK, 0, 0, 0); k.cyl(0.13, 0.13, 0.03, BIRCH, 0, 0.85, 0, { seg: 9 }); owl(k, 0, 0.88, 0, 2.4); return; }
    for (const s of [-1, 1]) k.cyl(0.06, 0.08, 0.7, OAK, s * 0.36, 0, 0); k.box(1.1, 0.07, 0.17, OAK, 0, 0.7, 0);
    const d = near ? 0.15 : 0.32; owl(k, -d, 0.77, 0, near ? 0.25 : n === 2 ? 1.3 : 0); owl(k, d, 0.77, 0, near ? -0.25 : n === 2 ? -1.3 : 0.2, '#b58a5e'); if (n > 2) owl(k, 0, 0.77, 0.01, 0.1, '#7f6a5c');
  },
};
