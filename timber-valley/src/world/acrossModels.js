// Tobben's camp on the far bank (systems/across.js). Plain colours, few parts.
import * as THREE from 'three';
const STONE = '#8d8a80', DARK = '#5b4636', TURF = '#5f6b45', COAL = '#35322f', WOOD = '#c79f66', BARK = '#7c5238', CLOTH = '#d8c39a', RED = '#c8452f';
export const CAMP_MODELS = {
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
  t_post(k) { k.box(0.11, 1.15, 0.11, WOOD, 0, 0, 0); k.box(0.16, 0.05, 0.16, DARK, 0, 1.13, 0); k.box(0.34, 0.2, 0.025, RED, 0.2, 0.86, 0, { rz: -0.12 }); k.box(0.12, 0.12, 0.12, RED, 0, 0.9, 0); for (const [x, z] of [[-0.14, 0.05], [0.12, 0.12], [0.02, -0.15]]) k.rock(0.08, x, -0.02, z, STONE); },
  t_oldcamp(k) { for (let i = 0; i < 11; i++) if (i !== 4) k.rock(0.1, Math.cos(i * 0.571) * 0.62, -0.03, Math.sin(i * 0.571) * 0.62, STONE); k.add(new THREE.CylinderGeometry(0.5, 0.54, 0.02, 10), k.plainMat('#4d463d'), 0, 0.012, 0); for (let i = 0; i < 5; i++) k.box(0.02, 0.18, 0.02, '#7f9a55', Math.cos(i * 2.2) * 0.3, 0, Math.sin(i * 2.2) * 0.3); },
};
