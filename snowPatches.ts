import * as T from "three";

type Ground = T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>;
const block = 8,
  metres = 12,
  subdivisions = 6,
  segments = block * subdivisions;
const original = new T.PlaneGeometry(96, 96, 64, 64).index!.array;

// Replace a small set of coarse ground squares around the driver. Interpolate
// the original triangles (including colour and road coordinates) exactly so
// the join matches even on steep slopes. Relief fades before the outer seam.
function refine(tile: Ground, mesh: Ground, start: number) {
  const base = tile.geometry,
    fine = mesh.geometry;
  for (const name of ["position", "normal", "station", "color", "snowCover"]) {
    const src = base.getAttribute(name);
    let dst = fine.getAttribute(name);
    if (!dst) {
      dst = new T.BufferAttribute(
        new Float32Array((segments + 1) ** 2 * src.itemSize),
        src.itemSize,
      );
      fine.setAttribute(name, dst);
    }
    let at = 0;
    for (let j = 0; j <= segments; j++)
      for (let i = 0; i <= segments; i++) {
        const x = Math.min(block - 1, Math.floor(i / subdivisions)),
          z = Math.min(block - 1, Math.floor(j / subdivisions));
        const u = i / subdivisions - x,
          v = j / subdivisions - z;
        const a = (start + z * 65 + x) * src.itemSize;
        const diagonal = u + v > 1;
        const stride = src.itemSize;
        for (let k = a; k < a + stride; k++) {
          dst.array[at++] =
            src.array[k + (diagonal ? 66 * stride : 0)] * Math.abs(1 - u - v) +
            src.array[k + stride] * (diagonal ? 1 - v : u) +
            src.array[k + 65 * stride] * (diagonal ? 1 - u : v);
        }
      }
    dst.needsUpdate = true;
  }
  fine.computeBoundingSphere();
}

export function snowPatches(tiles: Map<number, Ground>) {
  const active = new Map<
    number,
    { mesh: Ground; tile: Ground; index: number }
  >();
  const pool: Ground[] = [];
  let lastX = Infinity,
    lastZ = Infinity;
  function switchBlock(tile: Ground, start: number, hide: boolean) {
    const indices = tile.geometry.index!;
    for (let i = 0; i < block; i++) {
      const at = start + i * 64 * 6;
      if (hide) indices.array.fill(0, at, at + block * 6);
      else indices.array.set(original.subarray(at, at + block * 6), at);
    }
    indices.needsUpdate = true;
  }
  return (x: number, z: number) => {
    const X = Math.round(x / metres),
      Z = Math.round(z / metres);
    if (lastX === X && lastZ === Z) return;
    lastX = X;
    lastZ = Z;
    for (const [key, p] of active) {
      const i = Math.floor(key / 128),
        j = key - i * 128 - 64;
      if (i >= X - 2 && i < X + 2 && j >= Z - 2 && j < Z + 2) continue;
      switchBlock(p.tile, p.index, false);
      p.mesh.removeFromParent();
      pool.push(p.mesh);
      active.delete(key);
    }
    for (let i = X - 2; i < X + 2; i++)
      for (let j = Z - 2; j < Z + 2; j++) {
        const key = i * 128 + j + 64;
        if (active.has(key)) continue;
        const tx = Math.floor((i + 4) / 8),
          tz = Math.floor((j + 4) / 8);
        const tile = tiles.get(tx * 100 + tz);
        if (!tile) continue;
        const u = (i + 4 - 8 * tx) * block,
          v = (j + 4 - 8 * tz) * block;
        const index = (v * 64 + u) * 6;
        const mesh =
          pool.pop() ??
          new T.Mesh(
            new T.PlaneGeometry(metres, metres, segments, segments),
            tile.material,
          );
        mesh.material = tile.material;
        mesh.receiveShadow = true;
        refine(tile, mesh, v * 65 + u);
        switchBlock(tile, index, true);
        tile.add(mesh);
        active.set(key, { mesh, tile, index });
      }
  };
}
