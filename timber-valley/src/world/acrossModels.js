// Tobben's camp on the far bank (systems/across.js). Plain colours, few parts.
import * as THREE from 'three';
const STONE = '#8d8a80', DARK = '#5b4636', TURF = '#5f6b45', COAL = '#35322f', WOOD = '#c79f66', BARK = '#7c5238', CLOTH = '#d8c39a', RED = '#c8452f';
const flame = (r, h) => { const g = new THREE.ConeGeometry(r, h, 6); g.translate(0, h / 2, 0); return g; };
export const CAMP_MODELS = {
  // The evening pot on its three legs, over whatever fire there is.
  t_pot(k, m, { dx = 0, dz = 0, soup = '#c98a3a', fire = false } = {}) {
    if (fire) { for (let i = 0; i < 7; i++) k.rock(0.08, dx + Math.cos(i * 0.9) * 0.24, -0.02, dz + Math.sin(i * 0.9) * 0.24, STONE); for (const r of [0.4, 2.2]) k.box(0.34, 0.05, 0.06, DARK, dx, 0.02, dz, { ry: r }); k.glow(flame(0.12, 0.3), '#ff8a2e', dx, 0.05, dz); }
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.cyl(0.018, 0.022, 1.12, BARK, dx + Math.cos(a) * 0.17, 0, dz + Math.sin(a) * 0.17, { rz: Math.cos(a) * 0.32, rx: -Math.sin(a) * 0.32, seg: 5 }); }
    k.cyl(0.006, 0.006, 0.34, COAL, dx, 0.68, dz, { seg: 4 });
    k.add(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), k.plainMat(COAL), dx, 0.6, dz); k.cyl(0.165, 0.165, 0.02, soup, dx, 0.625, dz, { seg: 10 }); k.cyl(0.012, 0.012, 0.3, WOOD, dx + 0.07, 0.62, dz, { rz: -0.35, seg: 5 });
  },
  // A turf-covered kiln, taller than the one in a garden, with wood stacked up beside it.
  t_camp(k) {
    k.add(new THREE.ConeGeometry(0.62, 0.95, 10), k.plainMat(TURF), 0, 0.46, 0); k.add(new THREE.CylinderGeometry(0.64, 0.68, 0.16, 10), k.plainMat('#6d5a42'), 0, 0.08, 0);
    for (let i = 0; i < 11; i++) k.rock(0.1, Math.cos(i * 0.571) * 0.68, -0.02, Math.sin(i * 0.571) * 0.68, STONE);
    k.cyl(0.11, 0.14, 0.16, COAL, 0, 0.86, 0, { seg: 8 }); k.box(0.26, 0.24, 0.12, STONE, 0, 0, 0.58); k.glow(new THREE.BoxGeometry(0.15, 0.13, 0.03), '#ff8a3a', 0, 0.1, 0.645);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) k.cyl(0.06, 0.06, 0.6, i % 2 ? '#d8d2c4' : BARK, -0.72 + i * 0.13 + r * 0.065, 0.06 + r * 0.11 - 0.3, -0.3, { rx: Math.PI / 2, seg: 6 });
    k.box(0.22, 0.3, 0.18, COAL, 0.62, 0, 0.36); k.box(0.16, 0.06, 0.12, CLOTH, 0.62, 0.3, 0.36);
    k.box(0.03, 0.85, 0.03, WOOD, 0.5, 0, -0.46, { rz: 0.2 }); k.box(0.17, 0.2, 0.03, '#6d757a', 0.41, 0.72, -0.46, { rz: 0.2 });
  },
  t_leanto(k) {
    for (const x of [-0.42, 0.42]) { k.box(0.07, 0.95, 0.07, DARK, x, 0, 0.34); k.box(0.07, 0.3, 0.07, DARK, x, 0, -0.42); }
    k.box(0.98, 0.07, 0.07, DARK, 0, 0.92, 0.34); for (let i = 0; i < 6; i++) k.box(0.165, 0.045, 1.08, i % 2 ? '#7f8c5c' : '#6f7d50', -0.42 + i * 0.168, 0.6, -0.05, { rx: -0.66 });
    k.box(0.7, 0.09, 0.42, CLOTH, 0, 0, -0.08); k.box(0.2, 0.1, 0.36, '#e9dfc8', -0.26, 0.08, -0.08); k.box(0.42, 0.03, 0.44, '#8a5a4a', 0.13, 0.09, -0.08);
    k.box(0.02, 0.16, 0.02, DARK, 0.36, 0.76, 0.4); k.glow(new THREE.BoxGeometry(0.09, 0.13, 0.09), '#ffc56a', 0.36, 0.68, 0.4);
  },
  // Ember's table, carried out into the grass, with a place for each. The
  // bowls and the lantern stand there while there is somebody to eat with.
  t_supper(k, m, { on = 0 } = {}) {
    for (const x of [-0.42, 0.42]) { k.cyl(0.13, 0.15, 0.36, BARK, x, 0, 0, { seg: 8 }); k.cyl(0.125, 0.125, 0.012, WOOD, x, 0.355, 0, { seg: 8 }); }
    for (let i = 0; i < 3; i++) k.box(1.36, 0.05, 0.2, ['#b58d59', '#a98050', '#bd9663'][i], 0, 0.365, -0.21 + i * 0.21);
    if (!on) { k.cyl(0.075, 0.05, 0.05, WOOD, 0.3, 0.415, 0.02, { seg: 9 }); return; }
    k.box(0.5, 0.008, 0.62, CLOTH, 0, 0.415, 0);
    for (const [x, z] of [[-0.45, 0.06], [0.45, 0.05], [0.05, 0.19]]) { k.cyl(0.095, 0.06, 0.06, WOOD, x, 0.418, z, { seg: 9 }); k.cyl(0.08, 0.08, 0.01, '#d8a860', x, 0.472, z, { seg: 9 }); }
    k.add(new THREE.SphereGeometry(0.13, 9, 6, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6), k.plainMat(COAL), -0.14, 0.55, -0.12); k.cyl(0.125, 0.125, 0.012, '#c98a3a', -0.14, 0.565, -0.12, { seg: 9 });
    k.box(0.15, 0.02, 0.15, DARK, 0.2, 0.418, -0.14); k.glow(new THREE.BoxGeometry(0.11, 0.16, 0.11), '#ffc56a', 0.2, 0.52, -0.14); k.box(0.15, 0.03, 0.15, DARK, 0.2, 0.6, -0.14);
  },
  t_post(k) { k.box(0.11, 1.15, 0.11, WOOD, 0, 0, 0); k.box(0.16, 0.05, 0.16, DARK, 0, 1.13, 0); k.box(0.34, 0.2, 0.025, RED, 0.2, 0.86, 0, { rz: -0.12 }); k.box(0.12, 0.12, 0.12, RED, 0, 0.9, 0); for (const [x, z] of [[-0.14, 0.05], [0.12, 0.12], [0.02, -0.15]]) k.rock(0.08, x, -0.02, z, STONE); },
  t_oldcamp(k) { for (let i = 0; i < 11; i++) if (i !== 4) k.rock(0.1, Math.cos(i * 0.571) * 0.62, -0.03, Math.sin(i * 0.571) * 0.62, STONE); k.add(new THREE.CylinderGeometry(0.5, 0.54, 0.02, 10), k.plainMat('#4d463d'), 0, 0.012, 0); for (let i = 0; i < 5; i++) k.box(0.02, 0.18, 0.02, '#7f9a55', Math.cos(i * 2.2) * 0.3, 0, Math.sin(i * 2.2) * 0.3); },
};
