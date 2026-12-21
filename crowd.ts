import * as T from "three";

// Animate individual rigs off-scene. Submit their visible parts in shared
// geometry/material batches, including the hats and scarves after impact.
type Piece = T.Mesh<
  T.BufferGeometry,
  T.MeshBasicMaterial | T.MeshStandardMaterial
>;
type Batch = {
  source: Piece;
  capacity: number;
  mesh: T.InstancedMesh;
};
const sphere = new T.SphereGeometry(1, 10, 7);
const bead = new T.SphereGeometry(1, 6, 4);
const cube = new T.BoxGeometry();
const tube = new T.CylinderGeometry(1, 1, 1, 8);
function simple(m: Piece) {
  const g = m.geometry;
  if (g.type === "SphereGeometry") return bead;
  if (g.type === "CylinderGeometry") return tube;
  if (g.type === "RoundedBoxGeometry" || g instanceof T.BoxGeometry)
    return cube;
  if (g.attributes.position.count > 500) return sphere;
  return g;
}
export function crowd(root: T.Object3D) {
  const batches = new Map<string, Batch>();
  const materials = new Map<string, T.Material>();
  function register(rig: T.Object3D) {
    const pieces: { part: Piece; batch: Batch }[] = [];
    rig.traverse((object) => {
      if (!(object instanceof T.Mesh)) return;
      const part = object as Piece;
      const key = part.geometry.uuid + part.material.userData.family;
      let batch = batches.get(key);
      if (!batch) {
        batch = { source: part, capacity: 0, mesh: null! };
        batches.set(key, batch);
      }
      batch.capacity++;
      pieces.push({ part, batch });
    });
    return () => {
      rig.updateWorldMatrix(true, true);
      for (const { part, batch } of pieces) {
        if (!part.scale.x) continue;
        const m = batch.mesh;
        m.setMatrixAt(m.count, part.matrixWorld);
        m.setColorAt(m.count++, part.material.color);
      }
    };
  }
  function build() {
    for (const batch of batches.values()) {
      const { geometry, material } = batch.source;
      const family = material.userData.family;
      let shared = materials.get(family);
      if (!shared) {
        const clone = material.clone();
        clone.color.setScalar(1);
        materials.set(family, (shared = clone));
      }
      const m = (batch.mesh = new T.InstancedMesh(
        geometry,
        shared,
        batch.capacity,
      ));
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.setColorAt(0, material.color);
      m.instanceColor!.setUsage(T.DynamicDrawUsage);
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = family === "snow";
      m.receiveShadow = true;
      root.add(m);
    }
  }
  function begin(density: number) {
    for (const { mesh, source } of batches.values()) {
      mesh.count = 0;
      mesh.geometry = density < 0.75 ? simple(source) : source.geometry;
    }
  }
  function flush() {
    for (const { mesh: m } of batches.values()) {
      m.visible = !!m.count;
      if (!m.visible) continue;
      for (const attr of [m.instanceMatrix, m.instanceColor!]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, attr.itemSize * m.count);
        attr.needsUpdate = true;
      }
    }
  }
  return {
    register,
    build,
    begin,
    flush,
    dispose() {
      for (const mat of materials.values()) mat.dispose();
    },
  };
}
