import * as T from "three";
import type { Track } from "./rally.ts";
import { snowDepth } from "./roadSurface.ts";

// Share the two prototypes between levels. Vertex colour fades from warm
// grass at the roots to a thin layer of rime on each bowed tip.
function tuft() {
  const pos: number[] = [],
    rgb: number[] = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      c = Math.cos(a),
      s = Math.sin(a),
      h = 0.32 + 0.23 * Math.cos(i * 13.4) ** 2;
    for (const [f, w] of [
      [0, -1],
      [0, 1],
      [0.73, -0.6],
      [0.73, -0.6],
      [0, 1],
      [0.73, 0.6],
      [0.73, -0.6],
      [0.73, 0.6],
      [1, 0],
    ]) {
      const r = 0.07 + 0.02 * (i % 4) + f * f * 0.2;
      pos.push(
        c * r + s * w * 0.026 + 0.08 * f * f,
        h * f,
        s * r - c * w * 0.026,
      );
      rgb.push(
        ...(f === 0
          ? [0.16, 0.093, 0.041]
          : f === 1
            ? [0.92, 0.98, 1]
            : [0.63, 0.43, 0.21]),
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  return g;
}
const blades = tuft(),
  stone = new T.IcosahedronGeometry(1, 0);
const fibre = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
const rock = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.93 });
export function verges(root: T.Group) {
  const grass = new T.InstancedMesh(blades, fibre, 320),
    pebbles = new T.InstancedMesh(stone, rock, 1024);
  const o = new T.Object3D(),
    tint = new T.Color();
  for (const mesh of [grass, pebbles]) {
    mesh.count = 0;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
  }
  let previous: Track | undefined,
    block = NaN,
    lastDensity = 0;
  return function update(track: Track, d: number, density: number) {
    const at = Math.floor(d / 10) * 10;
    if (track === previous && block === at && density === lastDensity) return;
    previous = track;
    block = at;
    lastDensity = density;
    grass.count = pebbles.count = 0;
    let seed = 1;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    function put(
      mesh: T.InstancedMesh,
      x: number,
      s: number,
      dy: number,
      w: number,
      h: number,
      l: number,
      colour: number,
    ) {
      const p = track.point(x, s);
      o.position.set(p.x, track.ground(x, s) + dy, p.z);
      o.rotation.y = -p.a + rand() * 1.7;
      o.scale.set(w, h, l);
      o.updateMatrix();
      mesh.setMatrixAt(mesh.count, o.matrix);
      mesh.setColorAt(mesh.count++, tint.setHex(colour));
    }
    // Each patch has a stable seed even when the window moves backwards.
    for (let i = at - 22; i < at + 80; i++) {
      seed = Math.imul(i + track.id * 1471, 0x9e3779b1);
      const s = i + rand();
      if (
        s < (track.fast ? track.fork : 0) ||
        s > (track.fast ? track.merge : track.length) ||
        track.deck(s) ||
        track.inJunction(s, 14) ||
        track.gap(s) ||
        track.ramps.some(
          (r) => Math.abs(s - r.at) * track.metric(r.at) < r.run + r.gap + 9,
        )
      )
        continue;
      const width = track.width(s);
      if (track.road(s) === 2 && snowDepth(track, 0, s) < 0.1) {
        for (let n = 0; n < 4 * density; n++) {
          const size = 0.034 + rand() * 0.077;
          put(
            pebbles,
            (rand() * 2 - 1) * width,
            s,
            0.002,
            size,
            size * 0.53,
            size * 1.35,
            rand() < 0.52 ? 0x655847 : 0xb4a490,
          );
        }
      }
      for (const side of [-1, 1]) {
        if (side === 1 && track.cliff(s)) continue;
        seed = Math.imul(
          2 * i + side + track.id * 1471 + (side === 1 ? 101 : 0),
          0x6a09e667,
        );
        // Exposed stone, powder drifts and low juniper in irregular groups
        // beyond the plough line. Skip the narrower shortcut embankments.
        if (
          !track.fast &&
          !track.mappedDrive &&
          track.id !== 4 &&
          Math.abs(track.bend(s)) < 0.022 &&
          Math.abs(track.grade(s)) < 0.32 &&
          Math.sin(s * 0.11 + side * track.id) +
            Math.cos(s * 0.043 + side * 2) >
            0.53 &&
          i % 3 === 0 &&
          rand() < 0.48 + 0.5 * density
        ) {
          const offset = width + 3.1 + rand() * 2.9;
          const bush = rand() < 0.46;
          const count = 2 + Math.floor(density * 2);
          for (let j = 0; j < count; j++) {
            const pos = side * (offset + rand() * 1.5);
            const d0 = s + rand() * 2.8;
            const size = (j === 0 ? 0.97 : 0.47) * (0.6 + rand() * 0.77);
            const h = size * (bush ? 0.96 : 0.61);
            put(
              pebbles,
              pos,
              d0,
              -0.08,
              size,
              h,
              size * 1.23,
              bush ? 0x215752 : 0x576880,
            );
            put(
              pebbles,
              pos,
              d0,
              h * 0.57 - 0.08,
              size * 0.93,
              h * 0.57,
              size * 1.1,
              0xe0f0ff,
            );
          }
        }
        if (rand() > density * 0.71) continue;
        const x = side * (width + 0.59 + rand() * 1.68),
          k = 0.51 + rand() * 0.78;
        if (rand() < 0.63) {
          put(
            grass,
            x,
            s,
            0.012,
            k,
            k * (track.id === 4 ? 1.62 : 1),
            k,
            0xffffff,
          );
        } else {
          const size = k * 0.35;
          put(pebbles, x, s, 0.012, size, size * 0.85, size * 1.34, 0x626678);
          put(
            pebbles,
            x,
            s,
            size * 0.6,
            size * 0.94,
            size * 0.39,
            size * 1.06,
            0xe2efff,
          );
        }
      }
    }
    for (const mesh of [grass, pebbles])
      if (mesh.count) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
  };
}
