// Draw-call reduction for small articulated models (animals, the forester).
// Within each joint (a group that moves as one), plain-coloured meshes are
// merged into a single vertex-coloured mesh. Moving parts are left alone:
// they are groups (legs, neck, arms) or meshes listed in `keep` (wings, tail).
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { patchMaterial } from './materials.js';

export const vertexColorMaterial = patchMaterial(
  new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0 }),
  { sway: false, autumn: false });

function baked(mesh) {
  const g = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone());
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  mesh.updateMatrix();
  g.applyMatrix4(mesh.matrix);
  const c = mesh.material.color, n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// A lump lying on the ground, without the sides nobody can see. For shapes
// round their own middle; call it before moving them.
export function onGround(g) {
  g.computeBoundingBox(); const p = g.attributes.position, low = g.boundingBox.min.y * 1.2, keep = [];
  for (let i = 0; i < p.count; i += 3) if (p.getY(i) + p.getY(i + 1) + p.getY(i + 2) > low) keep.push(i, i + 1, i + 2);
  for (const [name, a] of Object.entries(g.attributes)) {
    const n = a.itemSize, out = new Float32Array(keep.length * n);
    keep.forEach((j, q) => { for (let c = 0; c < n; c++) out[q * n + c] = a.array[j * n + c]; });
    g.setAttribute(name, new THREE.BufferAttribute(out, n));
  }
  return g;
}

export function mergeRigid(root, keep = []) {
  const keepSet = new Set(keep);
  const nodes = [];
  root.traverse((o) => { if (!o.isMesh) nodes.push(o); });
  let saved = 0;
  for (const node of nodes) {
    const parts = node.children.filter((c) => c.isMesh && !keepSet.has(c) && !c.children.length && c.material?.userData?.plain);
    if (parts.length < 2) continue;
    const merged = mergeGeometries(parts.map(baked), false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, vertexColorMaterial);
    m.castShadow = parts.some((p) => p.castShadow); m.receiveShadow = true;
    for (const p of parts) node.remove(p);
    node.add(m);
    saved += parts.length - 1;
  }
  return saved;
}
