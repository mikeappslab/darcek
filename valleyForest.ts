import * as T from "three";
import { pine, forestFir } from "./world";
import { midBranches, branches } from "./environment";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Point } from "./trails";

// Bake the story pine's coloured layers once per variant. Reuse the same
// position, rotation and trunk collision at all three distances.
function tree(style: number, lod: number) {
  const root = new T.Group();
  root.position.x = Math.asin(style / 4 - 1) / 1.14;
  if (lod === 2) forestFir(root, 1);
  else pine(root, 1);
  root.position.x = 0;
  root.scale.setScalar(1);
  root.updateMatrixWorld();
  const parts: T.BufferGeometry[] = [];
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const source =
      lod === 1 && branches.includes(o.geometry) ? midBranches : o.geometry;
    const g = source.index ? source.toNonIndexed() : source.clone();
    g.deleteAttribute("uv");
    g.applyMatrix4(o.matrixWorld);
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) o.material.color.toArray(c, i);
    g.setAttribute("color", new T.BufferAttribute(c, 3));
    parts.push(g);
  });
  const geometry = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return geometry;
}
export type Fir = Point & { y: number; size: number };
export function valleyForest(scene: T.Scene, trees: Fir[]) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
  });
  const groups = [0, 1, 2].map((level) =>
    Array.from({ length: [9, 3, 1][level] }, (_, i) => {
      const m = new T.InstancedMesh(
        tree(i * [1, 4, 1][level], level),
        material,
        trees.length,
      );
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.castShadow = level === 0;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(m);
      return m;
    }),
  );
  const dummy = new T.Object3D();
  let X = Infinity,
    Z = Infinity,
    last = -1;
  return (p: Point, rank: number) => {
    if (last === rank && Math.abs(p.x - X) < 5 && Math.abs(p.z - Z) < 5) return;
    X = p.x;
    Z = p.z;
    last = rank;
    for (const list of groups) for (const m of list) m.count = 0;
    const near = (38 + rank * 8) ** 2,
      mid = (78 + rank * 13) ** 2,
      far = (193 + rank * 27) ** 2;
    for (let i = 0; i < trees.length; i++) {
      const { x, y, z, size } = trees[i],
        d = (x - X) ** 2 + (z - Z) ** 2;
      if (d > far) continue;
      const list = groups[d < near ? 0 : d < mid ? 1 : 2],
        m = list[i % list.length];
      dummy.position.set(x, y - 0.13, z);
      dummy.scale.set(size, size * (1 + 0.19 * Math.sin(i * 12.7)), size);
      dummy.rotation.y = i * 2.39;
      dummy.updateMatrix();
      m.setMatrixAt(m.count++, dummy.matrix);
    }
    for (const list of groups)
      for (const m of list) {
        m.visible = m.count > 0;
        if (m.visible) {
          m.instanceMatrix.clearUpdateRanges();
          m.instanceMatrix.addUpdateRange(0, m.count * 16);
          m.instanceMatrix.needsUpdate = true;
        }
      }
  };
}
