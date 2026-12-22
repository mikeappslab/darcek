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
      samples.push({
        x,
        z,
        y: lane.elevationAt(d),
        deep: lane.deck(d) || lane.cliff(d) || !!lane.gap(d),
      });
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
        weights = 0,
        nearestHeight = 0;
      for (const p of samples) {
        const r2 = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (r2 < closest) {
          closest = r2;
          nearestHeight = p.y;
        }
        if (r2 > 320 * 320) continue;
        // Blend elevations across nearby bends. A lower road always wins
        // near the wheel paths, even directly beneath a high switchback.
        const weight = (1 - r2 / (320 * 320)) ** 2 / (1900 + r2) ** 2;
        sum += p.y * weight;
        weights += weight;
        if (r2 < 110 * 110)
          ceiling = Math.min(
            ceiling,
            p.y - (p.deep ? 17 : 6.8) + Math.max(0, Math.sqrt(r2) - 12) * 0.62,
          );
      }
      const r = (distance[k] = Math.sqrt(closest));
      const folds =
        Math.sin(x * 0.051 + z * 0.023) * Math.cos(z * 0.045) +
        0.38 * Math.sin(z * 0.088 - x * 0.072);
      const ridge = 48 + 24 * folds + 15 * Math.cos(x * 0.027 - z * 0.035);
      const floor = (weights ? sum / weights : nearestHeight) - 6 + folds * 2.6;
      height[k] = Math.min(
        ceiling,
        floor + smooth(r, 12, 41) * 8 + smooth(r, 41, 134) * ridge,
      );
    }

  // Sample the same diagonal used to draw each cell.
  function ground(x: number, z: number) {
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
  }
  // Group ground and distant spruce silhouettes by tile so the road's
  // fog culling also drops the far side of the map.
  const tile = 18;
  const color = new T.Color();
  for (let j0 = 0; j0 < nz - 1; j0 += tile)
    for (let i0 = 0; i0 < nx - 1; i0 += tile) {
      const vertices: number[] = [],
        colors: number[] = [];
      // Sample across tile boundaries so the two sides of a ridge get
      // identical normals and snow colour even in separate draw calls.
      const normals: number[] = [];
      const normal = new T.Vector3();
      function vertex(k: number) {
        const col = k % nx;
        vertices.push(
          x0 + col * step,
          height[k],
          z0 + Math.floor(k / nx) * step,
        );
        const dx = height[col ? k - 1 : k] - height[col < nx - 1 ? k + 1 : k];
        const dz = height[k - nx] ?? height[k];
        normal
          .set(dx, 2 * step, dz - (height[k + nx] ?? height[k]))
          .normalize();
        normals.push(normal.x, normal.y, normal.z);
        const exposed = 1 - smooth(normal.y, 0.59, 0.91);
        colors.push(
          0.75 - 0.62 * exposed,
          0.88 - 0.66 * exposed,
          0.98 - 0.63 * exposed,
        );
      }
      function face(a: number, b: number, c: number) {
        vertex(a);
        vertex(b);
        vertex(c);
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
          // Break up the square planting grid with small families of firs.
          // Keep trunks buried on slopes and leave sheer faces exposed.
          if (
            Math.abs(height[k] - height[k + 1]) +
              Math.abs(height[k] - height[k + nx]) >
            12
          )
            continue;
          const count = Math.sin(k * 41.7) > 0.49 ? 2 : 1;
          for (let tree = 0; tree < count; tree++) {
            const phase = k * 79.9 + tree * 13.4;
            const tx = x + step * (0.27 + 0.45 * tree + 0.21 * Math.cos(phase));
            const tz = z + step * (0.5 + 0.43 * Math.sin(phase * 1.7));
            const y = ground(tx, tz);
            const h = (6 + 2.7 * Math.sin(phase)) * (tree ? 0.68 : 1);
            for (let layer = 0; layer < 4; layer++) {
              const upper = layer >= 2,
                snow = layer % 2;
              const radius = h * (upper ? 0.203 : 0.304) * (snow ? 0.94 : 1);
              const base = y + h * ((upper ? 0.32 : -0.16) + snow * 0.1);
              const tip = y + h * ((upper ? 0.94 : 0.67) + snow * 0.06);
              color.setHex(snow ? 0xd4e8f7 : upper ? 0x20605a : 0x153f51);
              for (let l = 0; l < 5; l++) {
                const a = l * Math.PI * 0.4 + phase;
                for (const angle of [a + 0.4 * Math.PI, a])
                  vertices.push(
                    tx + radius * Math.cos(angle),
                    base,
                    tz + radius * Math.sin(angle),
                  );
                vertices.push(tx, tip, tz);
                normal
                  .set(
                    Math.cos(a + Math.PI / 5),
                    radius / (tip - base),
                    Math.sin(a + Math.PI / 5),
                  )
                  .normalize();
                for (let n = 0; n < 3; n++) {
                  normals.push(normal.x, normal.y, normal.z);
                  colors.push(color.r, color.g, color.b);
                }
              }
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
      geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      const mesh = new T.Mesh(
        geometry,
        new T.MeshLambertMaterial({ vertexColors: true }),
      );
      mesh.userData.unique = true;
      mesh.userData.hills = true;
      root.add(mesh);
    }
  return ground;
}
