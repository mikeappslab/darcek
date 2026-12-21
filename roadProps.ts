import * as T from "three";
import {
  group,
  ball,
  cyl,
  peak,
  box,
  gift,
  red,
  white,
  gold,
  brown,
  dark,
  type Obj,
} from "./models.ts";
import { star } from "./landmarks.ts";
import type { Obstacle } from "./rally.ts";
const { PI, sin, cos } = Math;
const rim = new T.TorusGeometry(1, 0.083, 7, 32),
  steel = 0xb7bdca;
const brass = new T.LatheGeometry(
  [
    [0.001, 0.74],
    [0.21, 0.69],
    [0.37, 0.54],
    [0.43, 0.22],
    [0.48, -0.16],
    [0.58, -0.38],
    [0.73, -0.52],
    [0.74, -0.61],
    [0.64, -0.63],
    [0.54, -0.48],
    [0.35, 0.17],
    [0, 0.49],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
);
function ring(a: Obj, c: number, x: number, y: number, z: number, r: number) {
  return box(a, c, x, y, z, r, r, r, rim);
}
export function collectible(a: Obj, type: number) {
  const trim = group(a);
  switch (type) {
    case 0: {
      cyl(a, 0xbf6012, 0, 0, 0, 0.745, 0.21).rotation.x = PI / 2;
      cyl(a, -0xffaa18, 0, 0, 0, 0.697, 0.23).rotation.x = PI / 2;
      ring(a, -0xffe98a, 0, 0, 0.124, 0.665);
      const stamp = star(trim, 0.41);
      stamp.position.z = 0.14;
      stamp.scale.z = 0.1;
      for (let j = 0; j < 12; j++)
        ball(
          trim,
          0xb46014,
          0.53 * sin((j * PI) / 6),
          0.53 * cos((j * PI) / 6),
          0.123,
          0.028,
        );
      break;
    }
    case 1:
      gift(a);
      a.scale.setScalar(1.48);
      box(a, 0xc41c41, 0, 0.89, 0, 1.08, 0.22, 1.08);
      for (const side of [-1, 1]) {
        box(a, -gold, 0, 0.89, 0.548 * side, 0.17, 0.23, 0.02);
        box(a, gold, side * 0.548, 0.89, 0, 0.02, 0.23, 0.17);
        const bow = ring(trim, -gold, side * 0.21, 1.15, 0, 0.185);
        bow.scale.y = 0.103;
        bow.rotation.z = side * 0.51;
      }
      ball(a, -0xffea95, 0, 1.14, 0, 0.129);
      break;
    case 2:
      star(a, 0.96);
      ball(trim, -white, -0.13, 0.14, 0.465, 0.105);
      for (let i = 0; i < 5; i++)
        ball(
          trim,
          0xd66a13,
          0.65 * sin(i * PI * 0.4),
          0.65 * cos(i * PI * 0.4),
          0.19,
          0.06,
        );
      break;
    case 3:
      box(a, 0xffbb27, 0, 0, 0, 1, 1, 1, brass);
      ring(a, -gold, 0, -0.55, 0, 0.72).rotation.x = PI / 2;
      ball(a, -gold, 0, -0.68, 0, 0.234);
      ring(trim, 0xffa725, 0, 0.82, 0, 0.18);
      for (const side of [-1, 1])
        ball(a, red, 0.22 * side, 0.65, 0.25, 0.25, 0.14, 0.13).rotation.z =
          side * 0.5;
      ball(trim, 0x138253, 0, 0.62, 0.34, 0.15);
      break;
    case 4:
      box(a, 0x077969, 0, 0, 0, 1.69, 1.36, 1.12);
      box(a, 0x12a590, 0, 0.48, 0, 1.77, 0.36, 1.19);
      box(a, dark, 0, 0.87, 0, 0.81, 0.14, 0.24);
      for (const side of [-1, 1]) {
        box(a, steel, side * 0.34, 0.74, 0, 0.13, 0.28, 0.2);
        box(trim, steel, side * 0.65, 0.31, 0.62, 0.19, 0.3, 0.08);
      }
      for (const k of [0, 1])
        box(a, -white, 0, -0.05, 0.613, 1, 0.32, 0.09).rotation.z =
          (k * PI) / 2;
      break;
    case 5:
      cyl(a, 0x128de2, 0, 0, 0, 0.5, 1.41);
      peak(a, red, 0, 1.04, 0, 0.52, 0.71);
      cyl(a, steel, 0, -0.73, 0, 0.45, 0.21);
      peak(a, -gold, 0, -1.09, 0, 0.32, 0.63).rotation.x = PI;
      ring(trim, white, 0, 0.26, 0.484, 0.208);
      ball(a, 0x182b59, 0, 0.26, 0.47, 0.193, 0.193, 0.08);
      for (const side of [-1, 1])
        box(a, red, side * 0.52, -0.53, 0, 0.25, 0.83, 0.3).rotation.z =
          side * 0.41;
      break;
    case 6:
      for (const k of [-1, 1])
        peak(
          a,
          k === 1 ? -0xffcd48 : 0xf19626,
          0,
          k * 0.59,
          0,
          0.82,
          1.22,
        ).rotation.x = k > 0 ? 0 : PI;
      ring(a, -white, 0, 0, 0, 0.83).rotation.x = PI / 2;
      ball(trim, -white, -0.23, 0.33, 0.48, 0.083, 0.22, 0.07);
  }
  return trim;
}
export function finishProp(a: Obj, o: Obstacle) {
  const details = group(a);
  if (o.type === "crate") {
    for (let i = -2; i <= 2; i++)
      box(
        details,
        i % 2 ? 0x9d5435 : 0x875041,
        i * 0.35,
        0.88,
        0.907,
        0.338,
        1.65,
        0.04,
      );
    for (const side of [-1, 1]) {
      box(a, 0xe2aa69, side * 0.82, 0.9, 0, 0.16, 1.8, 1.95);
      box(a, 0xe2aa69, 0, 0.91 + side * 0.79, 0.94, 1.74, 0.19, 0.13);
      for (const j of [-1, 1])
        ball(details, steel, 0.8 * side, 0.92 + 0.76 * j, 1.01, 0.058);
    }
    box(a, white, 0, 1.81, 0, 1.87, 0.085, 1.89);
  } else if (o.type === "hay") {
    for (let i = 0; i < 17; i++)
      cyl(
        details,
        i % 2 ? 0xf9cb68 : 0xc78731,
        0,
        1 + 0.96 * cos(i * 0.37),
        0.96 * sin(i * 0.37),
        0.055,
        2.38,
      ).rotation.z = PI / 2;
    for (const side of [-1, 1])
      for (const r of [0.35, 0.67, 0.91])
        ring(details, 0xffce68, 1.21 * side, 1, 0, r).rotation.y = PI / 2;
  } else if (o.type === "barrel") {
    for (const y of [0.08, 0.91, 1.75]) cyl(a, steel, 0, y, 0, 0.81, 0.084);
    cyl(details, dark, 0.31, 1.82, 0.15, 0.13, 0.067);
  } else if (o.type === "fence") {
    for (const side of [-1, 1])
      for (const h of [0.5, 1.4]) ball(details, steel, side, h, 0.263, 0.074);
    box(a, white, 0, 1.59, 0.16, 3.04, 0.098, 0.21);
  } else if (o.type === "log") {
    const bark = group(details, 0, o.swing ? 0 : 0.69, 0);
    if (o.swing) bark.rotation.y = PI / 2;
    for (const k of [-1, 1]) {
      const x = k * (o.swing ? 1.95 : 1.62);
      cyl(bark, 0xf5c580, x, 0, 0, 0.66, 0.05).rotation.z = PI / 2;
      for (const r of [0.23, 0.47])
        ring(bark, 0x995032, x + k * 0.03, 0, 0, r).rotation.y = PI / 2;
    }
    for (let i = 0; i < 9; i++)
      cyl(
        bark,
        0x5e3432,
        0,
        0.71 * cos(i * 0.7),
        0.71 * sin(i * 0.7),
        0.069,
        3.24,
      ).rotation.z = PI / 2;
  } else if (o.type === "wall") {
    for (let i = 0; i < 7; i++)
      ball(
        details,
        white,
        (i - 3) * 0.42,
        2.48,
        0.31,
        0.32,
        0.22 + 0.1 * sin(i),
        0.48,
      );
  } else if (o.type === "pudding") {
    for (const k of [-1, 1])
      ball(details, 0x198254, k * 0.38, 1.51, 0.27, 0.39, 0.11, 0.21);
  }
  if (!o.swing) a.rotation.order = "YXZ";
  return details;
}

// A small amount of reflected light keeps the silhouette readable just
// outside the lamp cones. Cache variants without brightening scenery.
const fill = new WeakMap<T.MeshStandardMaterial, T.MeshStandardMaterial>();
export function nightFill(root: Obj) {
  root.traverse((m) => {
    if (
      !(m instanceof T.Mesh) ||
      !(m.material instanceof T.MeshStandardMaterial)
    )
      return;
    const original = m.material;
    let lit = fill.get(original);
    if (!lit) {
      lit = original.clone();
      lit.emissive.copy(original.color);
      lit.emissiveIntensity = 0.24;
      fill.set(original, lit);
    }
    m.material = lit;
  });
}
