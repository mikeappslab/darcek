import * as T from "three";
import {
  ball,
  box,
  cyl,
  peak,
  group,
  gift,
  brown,
  gold,
  white,
  red,
  dark,
} from "./models";
import { star } from "./landmarks";
import { surface, height, dist, lake, roads, stops } from "./trails";
import { grove } from "./environment";
import { pine } from "./world";

const { sin, cos, PI, abs } = Math;
const crag = new T.IcosahedronGeometry(1, 0);
const bulbs = [-0xff4953, -0xffd953, -0x57f9bd, -0x65bfff];
type Block = (x: number, z: number, r: number) => void;

// Split the garden at the door so each cottage keeps a path into the street.
export function garden(a: T.Group, block: Block) {
  const point = new T.Vector3();
  a.updateMatrixWorld();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (1.53 + i * 1.04);
      point.set(x, 0, 6.2).applyMatrix4(a.matrixWorld);
      const d = surface(point.x, point.z).distance;
      if (d < 7.6) continue;
      const y = height(point.x, point.z) - a.position.y;
      box(a, 0x844832, x, y + 0.55, 6.2, 0.19, 1.42, 0.19);
      box(a, white, x, y + 1.29, 6.2, 0.27, 0.12, 0.27);
      if (i > 0)
        for (const h of [0.48, 0.93])
          box(a, 0xaa6242, x - s * 0.52, y + h, 6.2, 1.06, 0.15, 0.13);
      if (i === 0) ball(a, -gold, x, y + 1.43, 6.2, 0.13);
      block(point.x, point.z, 0.17);
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (2.15 + j * 0.64);
      ball(a, 0x125447, x, 0.46, 4.4, 0.62, 0.56, 0.52);
      ball(a, white, x, 0.77, 4.4, 0.56, 0.36, 0.53);
      ball(a, red, x, 0.62, 4.92, 0.1);
    }
  }
}
export function details(
  root: T.Group,
  block: Block,
  blocked: (x: number, z: number, r: number) => boolean,
) {
  const place = (x: number, z: number) => group(root, x, height(x, z), z);
  function lamp(x: number, z: number) {
    if (blocked(x, z, 0.44)) return;
    const a = place(x, z);
    cyl(a, dark, 0, 2.1, 0, 0.105, 4.4);
    cyl(a, 0x315066, 0, 0.41, 0, 0.23, 0.96);
    for (const h of [1, 3.8, 4.06, 5.02])
      cyl(a, h === 3.8 ? gold : dark, 0, h, 0, h < 4 ? 0.19 : 0.45, 0.13);
    box(a, -0xffdf8f, 0, 4.56, 0, 0.54, 0.91, 0.54);
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        box(a, dark, 0.285 * s, 4.58, 0.285 * k, 0.064, 0.94, 0.064);
    peak(a, 0x164049, 0, 5.28, 0, 0.64, 0.59);
    peak(a, white, 0, 5.41, 0, 0.57, 0.53);
    for (let i = 0; i < 12; i++)
      ball(
        a,
        i % 3 ? 0x036047 : red,
        0.3 * cos(i * 1.5),
        2 + 0.13 * i,
        0.3 * sin(i * 1.5),
        0.17,
      );
    block(x, z, 0.18);
  }
  // Garlands across the main street and the market.
  for (const z of [320, 288]) {
    for (const side of [-1, 1]) {
      const x = side * 7.7;
      const a = place(x, z);
      cyl(a, 0x26415d, 0, 3.35, 0, 0.16, 7.15);
      for (let i = 0; i < 8; i++)
        cyl(a, i % 2 ? white : red, 0, 1.25 + i * 0.42, 0, 0.177, 0.42);
      ball(a, -gold, 0, 7.16, 0, 0.32);
      block(x, z, 0.21);
    }
    const wire = place(0, z);
    for (let i = -16; i <= 16; i++) {
      const x = i * 0.48,
        h = 5.96 + 0.96 * (i / 16) ** 2;
      box(wire, 0x134933, x, h, 0, 0.53, 0.105, 0.1).rotation.z = i * 0.015;
      ball(wire, bulbs[(i + 16) % 4], x, h - 0.17, 0, 0.105);
    }
    star(group(wire, 0, 5.47, 0), 0.63);
  }
  for (const s of [-1, 1]) for (const z of [303, 334]) lamp(s * 7.5, z);
  for (const id of [1, 2, 5, 6, 8]) {
    const p = stops[id];
    for (let j = 0; j < 12; j++) {
      const x = p.x + 11 * sin((j * PI) / 6),
        z = p.z + 11 * cos((j * PI) / 6);
      if (surface(x, z).distance > 8.3) lamp(x, z);
    }
  }
  // Produce stalls, with gifts waiting at the pickup.
  for (const side of [-1, 1]) {
    const x = side * 13,
      z = 263;
    if (surface(x, z).distance < 8 || blocked(x, z, 2)) continue;
    const a = place(x, z);
    a.rotation.y = (-side * PI) / 2;
    for (const s of [-1, 1]) cyl(a, brown, s * 2.35, 1.65, 0, 0.13, 3.4);
    box(a, 0x9a5034, 0, 0.6, 0, 4.88, 1.25, 1.8);
    box(a, brown, 0, 1.25, 0, 5, 0.2, 2);
    for (let i = -5; i <= 5; i++) {
      box(a, i % 2 ? red : white, i * 0.47, 3.45, 0, 0.48, 0.19, 3).rotation.x =
        0.17;
      box(a, i % 2 ? red : white, i * 0.47, 3, 1.46, 0.48, 0.47, 0.12);
    }
    for (let i = -2; i <= 2; i++) {
      const g = group(a, i * 0.91, 1.35, 0);
      g.scale.setScalar(0.78);
      gift(g, [0x008487, red, gold][(i + 2) % 3]);
    }
    block(x, z, 2.6);
  }
  // Snow-capped rocks and reeds around the irregular banks of the lake.
  function rock(x: number, z: number, r: number, h: number) {
    if (
      surface(x, z).distance < r + 7 ||
      blocked(x, z, r) ||
      stops.some((p) => dist(p, { x, z }) < r + 12)
    )
      return;
    const a = place(x, z);
    a.rotation.y = sin(x + z) * 3;
    const lean = sin(z) * 0.18;
    box(a, 0x62768b, 0, h * 0.15, 0, r, h, r * 0.87, crag).rotation.z = lean;
    box(
      a,
      white,
      0,
      h * 0.76,
      0,
      r * 0.91,
      h * 0.55,
      r * 0.82,
      crag,
    ).rotation.z = lean;
    block(x, z, r * 0.8);
  }
  for (let i = 0; i < 130; i++) {
    const u = i * 2.4,
      r = 114 + sin(i * 88) * 4,
      x = lake.x + r * sin(u),
      z = lake.z + r * cos(u);
    if (surface(x, z).distance < 9) continue;
    if (i % 3 === 0) rock(x, z, 1.6 + sin(i), 1.27);
    else
      for (let j = -3; j <= 3; j++)
        box(
          place(x + j * 0.16, z + sin(j) * 0.34),
          0xb48c54,
          0,
          0.46,
          0,
          0.05,
          0.97 + 0.37 * cos(i + j),
          0.06,
        ).rotation.z = j * 0.092;
  }
  // A lamp-lit fishing pier, clear of the route across the ice.
  for (let i = 0; i < 18; i++) {
    const z = 186 - i;
    box(place(-282, z), brown, 0, 0.35, 0, 3.4, 0.34, 0.96);
    if (i % 4 === 0)
      for (const s of [-1, 1]) {
        const x = -282 + s * 1.57;
        cyl(place(x, z), brown, 0, 0.6, 0, 0.18, 1.8);
        cyl(place(x, z), white, 0, 1.55, 0, 0.22, 0.15);
        block(x, z, 0.2);
      }
  }
  lamp(-282, 169);
  for (let i = 0; i < 7; i++) {
    const x = -278 + 6 * i,
      z = 190 + sin(i) * 3;
    if (surface(x, z).distance > 8 && !blocked(x, z, 2)) {
      pine(place(x, z), 1.08 + i * 0.08);
      block(x, z, 0.5);
    }
  }
  // Beacon and a small cluster of firs mark the island in the mist.
  for (const [x, z] of [
    [-268, 64],
    [-270, 68],
    [-265, 60],
    [-254, 80],
  ]) {
    if (surface(x, z).distance < 6 || blocked(x, z, 2)) continue;
    pine(place(x, z), 1.04 + sin(z) * 0.24);
    block(x, z, 0.48);
  }
  lamp(-270, 75);
  // Split-rail pasture at the farm and an open viewing terrace on the pass.
  for (const [X, Z] of [
    [-311, 291],
    [-118, -378],
    [277, 220],
  ]) {
    for (let i = 0; i < 16; i++) {
      const x = X + i * 1.6,
        z = Z + Math.sin(i * 0.27) * 2;
      if (surface(x, z).distance < 9 || blocked(x, z, 0.68)) continue;
      const a = place(x, z);
      box(a, brown, 0, 0.62, 0, 0.21, 1.44, 0.21);
      box(a, white, 0, 1.36, 0, 0.28, 0.13, 0.28);
      for (const h of [0.46, 1]) box(a, 0x985e3a, 0, h, 0, 1.7, 0.15, 0.13);
      block(x, z, 0.27);
    }
  }
  for (const s of [-1, 1]) {
    const x = -106 + s * 4,
      z = -385;
    if (surface(x, z).distance < 8 || blocked(x, z, 2)) continue;
    const b = place(x, z);
    for (const k of [-1, 1]) box(b, brown, k, 0.38, 0, 0.17, 0.76, 0.8);
    box(b, 0xb96c39, 0, 0.78, 0, 2.9, 0.18, 0.91);
    box(b, white, 0, 0.9, 0, 2.9, 0.1, 0.88);
    box(b, brown, 0, 1.33, 0.42, 2.9, 0.55, 0.13);
    block(x, z, 1.35);
  }
  // Keep the pass legible above the tree line.
  for (let i = 0; i < 650; i++) {
    const x = 435 * sin(i * 35.11),
      z = -214 - 226 * abs(cos(i * 1.794));
    rock(x, z, 2 + 3.2 * abs(sin(i)), 2 + 6 * abs(cos(i * 0.97)));
  }
  for (const edge of roads)
    if (!edge.secret)
      edge.points.forEach((p, i) => {
        if (!i || i % 2) return;
        const q = edge.points[i - 1],
          len = dist(p, q);
        const s = i % 4 ? -1 : 1,
          dx = ((q.z - p.z) * s) / len,
          dz = ((p.x - q.x) * s) / len;
        const x = p.x + dx * 9.5,
          z = p.z + dz * 9.5;
        if (
          surface(x, z).distance < 8 ||
          blocked(x, z, 1.5) ||
          stops.some((a) => dist(a, { x, z }) < 19)
        )
          return;
        if (p.z < -220) {
          for (let j = -1; j < 2; j++)
            rock(x + dx * 4 + j * 2, z + dz * 4 + j, 1.95, 1.7 + cos(i + j));
        } else if (i % 8 === 0) grove(place(x, z), i / 2 + 1);
        else
          for (let j = -2; j <= 2; j++) {
            const a = place(x + j * 0.54, z + sin(j + i));
            ball(a, 0x487172, 0, 0.22, 0, 0.6, 0.36, 0.61);
            ball(a, white, 0, 0.45, 0, 0.56, 0.23, 0.58);
          }
      });
}
