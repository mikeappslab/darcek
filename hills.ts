import * as T from "three";
import type { Track } from "./rally.ts";

// A single winter landscape beneath both roads. Unlike a wider road strip,
// this grid cannot fold over itself on the inside of a hairpin.
export function hills(main: Track, root: T.Group) {
  const step = 10,
    padding = 310;
  const samples = [];
  for (const lane of [main, main.shortcut!]) {
    const end = lane.fast ? lane.merge : lane.length + 50;
    for (let d = lane.fast ? lane.fork : -40; d <= end; d += 6) {
      const { x, z } = lane.point(0, d);
      samples.push({ x, z, y: lane.elevationAt(d) });
    }
  }
  const xs = samples.map((p) => p.x),
    zs = samples.map((p) => p.z);
  const x0 = Math.min(...xs) - padding,
    z0 = Math.min(...zs) - padding;
  const nx = Math.ceil((Math.max(...xs) + padding - x0) / step) + 1;
  const nz = Math.ceil((Math.max(...zs) + padding - z0) / step) + 1;
  const height = new Float32Array(nx * nz);
  const distance = new Float32Array(nx * nz);
  const smooth = T.MathUtils.smoothstep;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * step,
        z = z0 + j * step,
        k = j * nx + i;
      let closest = Infinity,
        ceiling = Infinity,
        sum = 0,
        weights = 0;
      for (const p of samples) {
        const r2 = (p.x - x) ** 2 + (p.z - z) ** 2;
        closest = Math.min(closest, r2);
        if (r2 > 320 * 320) continue;
        // Blend elevations across nearby bends. A lower road always wins
        // near the wheel paths, even directly beneath a high switchback.
        const weight = 1 / (1900 + r2) ** 2;
        sum += p.y * weight;
        weights += weight;
        if (r2 < 110 * 110)
          ceiling = Math.min(
            ceiling,
            p.y - 17 + Math.max(0, Math.sqrt(r2) - 22) * 1.24,
          );
      }
      const r = (distance[k] = Math.sqrt(closest));
      const folds =
        Math.sin(x * 0.051 + z * 0.023) * Math.cos(z * 0.045) +
        0.38 * Math.sin(z * 0.088 - x * 0.072);
      const ridge = 48 + 24 * folds + 15 * Math.cos(x * 0.027 - z * 0.035);
      const floor = (weights ? sum / weights : 0) - 21 + folds * 3;
      height[k] = Math.min(ceiling, floor + smooth(r, 41, 134) * ridge);
    }

  // Group ground and distant spruce silhouettes by tile so the road's
  // fog culling also drops the far side of the map.
  const tile = 18;
  const color = new T.Color();
  for (let j0 = 0; j0 < nz - 1; j0 += tile)
    for (let i0 = 0; i0 < nx - 1; i0 += tile) {
      const vertices: number[] = [],
        colors: number[] = [];
      const vertex = (k: number) =>
        vertices.push(
          x0 + (k % nx) * step,
          height[k],
          z0 + Math.floor(k / nx) * step,
        );
      function face(a: number, b: number, c: number) {
        vertex(a);
        vertex(b);
        vertex(c);
        const rise =
          Math.max(height[a], height[b], height[c]) -
          Math.min(height[a], height[b], height[c]);
        color.setHex(rise > 11 ? 0x637b99 : rise > 7 ? 0xa7bed5 : 0xe4f2ff);
        for (let n = 0; n < 3; n++) colors.push(color.r, color.g, color.b);
      }
      for (let j = j0; j < Math.min(nz - 1, j0 + tile); j++)
        for (let i = i0; i < Math.min(nx - 1, i0 + tile); i++) {
          const k = j * nx + i;
          if (distance[k] > 300) continue;
          face(k, k + nx, k + 1);
          face(k + 1, k + nx, k + nx + 1);
          const x = x0 + i * step,
            z = z0 + j * step;
          if (
            distance[k] < 40 ||
            distance[k] > 120 ||
            Math.sin(x * 0.08 + z * 0.12) + Math.cos(z * 0.14) < 0.22
          )
            continue;
          const h = 5 + 3 * Math.sin(k * 79.9);
          for (let layer = 0; layer < 2; layer++) {
            const radius = h * (layer ? 0.24 : 0.35),
              base = height[k] + (layer ? 0.24 * h : -1);
            color.setHex(layer ? 0xe1f2ff : 0x235960);
            for (let l = 0; l < 5; l++) {
              const a = l * Math.PI * 0.4;
              for (const angle of [a + 0.4 * Math.PI, a])
                vertices.push(
                  x + radius * Math.cos(angle),
                  base,
                  z + radius * Math.sin(angle),
                );
              vertices.push(x, height[k] + h * (layer ? 1 : 0.87), z);
              for (let n = 0; n < 3; n++)
                colors.push(color.r, color.g, color.b);
            }
          }
        }
      if (!vertices.length) continue;
      const geometry = new T.BufferGeometry();
      geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(vertices, 3),
      );
      geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      const mesh = new T.Mesh(
        geometry,
        new T.MeshLambertMaterial({ vertexColors: true }),
      );
      mesh.userData.unique = true;
      mesh.userData.hills = true;
      root.add(mesh);
    }
  // Match the exact diagonal used above when grounding the hamlet.
  return (x: number, z: number) => {
    const u = (x - x0) / step,
      v = (z - z0) / step;
    const k = Math.floor(v) * nx + Math.floor(u),
      a = u % 1,
      b = v % 1;
    return a + b <= 1
      ? height[k] * (1 - a - b) + height[k + 1] * a + height[k + nx] * b
      : height[k + nx + 1] * (a + b - 1) +
          height[k + 1] * (1 - b) +
          height[k + nx] * (1 - a);
  };
}
