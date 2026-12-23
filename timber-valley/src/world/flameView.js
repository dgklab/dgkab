// Every flame in the valley, drawn as one mesh for each kind. The flames keep
// their own meshes for the way they flicker (buildingModels.js); those are only
// read here, and not drawn.
import * as THREE from 'three';
import { glowMat } from './materials.js';

// Whether something of about a tile's size at (x, y, z) is in the picture.
const view = new THREE.Frustum(), all = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.6);
export const look = (camera) => view.setFromProjectionMatrix(all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
export const inView = (p) => { ball.center.copy(p); return view.intersectsSphere(ball); };

const MOST = 200;
export class FlameView {
  constructor(scene, buildings) { Object.assign(this, { scene, buildings, kinds: new Map() }); }
  kind(mesh) {
    const id = mesh.userData.flame; if (this.kinds.has(id)) return this.kinds.get(id);
    const from = mesh.material, m = new THREE.InstancedMesh(mesh.geometry.clone(), glowMat(`#${from.emissive.getHexString()}`), MOST);
    Object.assign(m.material, { transparent: from.transparent, opacity: from.opacity, depthWrite: from.depthWrite });
    m.frustumCulled = false; m.name = 'flames'; this.scene.add(m); this.kinds.set(id, m); return m;
  }
  update(camera) {
    look(camera);
    for (const m of this.kinds.values()) m.count = 0;
    for (const it of this.buildings.items.values()) {
      if (!it.kit.fire) continue;
      it.flames ??= it.kit.flames(); const seen = it.group.visible && it.raise > 0 && inView(it.group.position);
      for (const f of it.flames) {
        const m = this.kind(f); if (m.count >= MOST) { f.visible = true; continue; }
        f.visible = false; if (!seen) continue;
        f.updateWorldMatrix(true, false); m.setMatrixAt(m.count++, f.matrixWorld); m.material.emissiveIntensity = f.material.emissiveIntensity;
      }
    }
    for (const m of this.kinds.values()) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
}
