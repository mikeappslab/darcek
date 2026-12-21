import * as T from "three";
import {
  group,
  box,
  ball,
  cyl,
  peak,
  white,
  dark,
  gold,
  red,
  brown,
  gift,
} from "./models";
import { batch } from "./world";

export function garage(scene: T.Scene) {
  const room = group(scene),
    parts = new T.Group();
  const steel = 0x465573,
    timber = 0x9d5435,
    cherry = 0xb92836;
  box(parts, 0x697486, 0, -0.5, 0, 30, 0.42, 30);
  for (let i = -6; i <= 6; i++) {
    box(parts, steel, i * 2, -0.28, 0, 0.026, 0.014, 25);
    box(parts, steel, 0, -0.28, i * 2, 25, 0.014, 0.026);
  }
  for (const side of [-1, 1]) {
    const wall = group(parts);
    if (side === 1) wall.rotation.y = Math.PI / 2;
    for (let i = 0; i < 18; i++)
      box(
        wall,
        i % 2 ? 0x824531 : 0x904933,
        0,
        0.23 + i * 0.49,
        7.8,
        25,
        0.47,
        0.23,
      );
    for (let i = -2; i <= 2; i++) {
      const x = i * 4;
      box(wall, 0x492c2a, x, 4, 7.43, 0.34, 9, 0.52);
      box(wall, timber, x + 0.69, 5.55, 7.39, 0.19, 2.1, 0.27).rotation.z =
        -0.76;
      const wx = x + 2;
      if (i % 2 === 0) {
        box(wall, dark, wx, 3.8, 7.5, 3.34, 3.53, 0.32);
        box(wall, -0x80beeb, wx, 3.8, 7.3, 3.05, 3.2, 0.14);
        for (let j = 0; j < 4; j++) {
          peak(
            wall,
            0x226578,
            wx - 1.09 + j * 0.72,
            2.95,
            7.13,
            0.53,
            1.56 + (j % 2),
          );
          peak(
            wall,
            white,
            wx - 1.09 + j * 0.72,
            3.19,
            7.13,
            0.41,
            1.22 + (j % 2),
          );
        }
        box(wall, white, wx, 2.27, 7.05, 3.18, 0.32, 0.5);
        box(wall, 0x462c29, wx, 3.8, 6.99, 0.12, 3.28, 0.12);
        box(wall, 0x462c29, wx, 3.8, 6.99, 3.2, 0.13, 0.12);
      } else {
        box(wall, 0x21384a, wx, 3.3, 7.42, 3.4, 2.7, 0.25);
        for (let j = 0; j < 8; j++) {
          const tx = wx - 1.39 + j * 0.39;
          cyl(
            wall,
            j % 3 === 0 ? red : 0xbed0d1,
            tx,
            3.13 + (j % 3) * 0.19,
            7.15,
            0.059,
            0.89,
          );
          cyl(
            wall,
            0xb4cbd7,
            tx,
            3.62 + (j % 3) * 0.19,
            7.15,
            0.135,
            0.08,
          ).rotation.x = 1.57;
        }
        box(wall, cherry, wx, 0.6, 6.84, 3.4, 1.8, 1.36);
        box(wall, 0xd18c52, wx, 1.58, 6.81, 3.55, 0.18, 1.55);
        for (let j = 0; j < 4; j++) {
          box(wall, 0x7d1b32, wx, 0.1 + j * 0.39, 6.14, 3.23, 0.056, 0.08);
          box(wall, 0xc3cfdf, wx, 0.27 + j * 0.39, 6.09, 0.93, 0.06, 0.11);
        }
      }
    }
    box(wall, brown, 0, 6.3, 7.09, 22, 0.42, 0.5);
    for (let i = -25; i < 26; i++) {
      const x = i * 0.4,
        y = 5.64 + 0.35 * Math.cos(x * 1.57);
      ball(wall, 0x13604b, x, y, 6.82, 0.32, 0.21, 0.21);
      ball(
        wall,
        [-0xffca4e, -0xff4633, -0x5dffc6][(i + 27) % 3],
        x,
        y - 0.18,
        6.6,
        0.093,
      );
    }
    for (let i of [-4, 0, 4]) {
      cyl(wall, dark, i, 7, 5.61, 0.037, 3.5);
      peak(wall, 0x19566a, i, 5.22, 5.61, 0.66, 0.63);
      cyl(wall, -0xffe2a5, i, 4.93, 5.61, 0.58, 0.09);
    }
    for (let i = 0; i < 3; i++) {
      cyl(wall, dark, 1.7, i * 0.49, 5.95, 0.81, 0.46);
      cyl(wall, steel, 1.7, i * 0.49 + 0.24, 5.95, 0.49, 0.04);
    }
    const presents = group(wall, 4.8, 0.14, 5.6);
    gift(presents, red);
  }
  cyl(parts, dark, 0, -0.18, 0, 4.31, 0.23);
  cyl(parts, 0xf6af30, 0, -0.086, 0, 4.28, 0.067);
  cyl(parts, 0x435670, 0, -0.045, 0, 4.19, 0.08);
  for (let i = 0; i < 48; i++) {
    const a = group(parts);
    a.rotation.y = (i * Math.PI) / 24;
    box(a, i % 2 ? gold : dark, 0, 0, 3.96, 0.38, 0.024, 0.26).rotation.y =
      0.36;
  }
  const fir = group(parts, 5.3, 0, 3.93);
  for (let i = 0; i < 4; i++) {
    peak(fir, 0x0c6250, 0, 1.17 + i * 0.69, 0, 1.28 - i * 0.21, 2.05);
    for (let j = 0; j < 10; j++)
      ball(
        fir,
        j % 2 ? -gold : -red,
        Math.cos(j * 2.4) * (1.12 - i * 0.2),
        0.48 + i * 0.69 + 0.13 * Math.cos(j),
        Math.sin(j * 2.4) * (1.12 - i * 0.2),
        0.082,
      );
  }
  for (let j = 0; j < 3; j++)
    box(fir, -gold, 0, 4.18, 0, 0.105, 0.76, 0.1).rotation.z =
      (j * Math.PI) / 3;
  for (let i = 0; i < 5; i++)
    cyl(parts, i % 2 ? steel : dark, -2, 1.25 + i * 0.12, 5.9, 0.68, 0.095);
  cyl(parts, dark, -2, 0.54, 5.9, 0.65, 1.34);
  cyl(parts, dark, -2, 4.58, 5.9, 0.14, 5.7);
  for (let j = 0; j < 5; j++)
    box(parts, -0xff8536, -2, 0.36 + j * 0.14, 5.251, 0.65, 0.065, 0.09);
  for (const side of [-1, 1]) {
    box(parts, steel, side * 2.8, -0.25, -2.14, 0.86, 0.46, 0.88);
    cyl(parts, 0xcccccc, side * 2.8, -0.11, -2.14, 0.18, 0.19);
  }
  const flakes = Array.from({ length: 56 }, (_, i) =>
    ball(room, -white, -3.38 + ((i * 29) % 53) * 0.053, 3, 7.01, 0.028),
  );
  function animate(t: number) {
    flakes.forEach(
      (f, i) => (f.position.y = 5.28 - ((i * 0.31 + t * 0.59) % 2.88)),
    );
  }
  const workshop = group(room);
  batch(parts, workshop);
  function extend(long: boolean) {
    workshop.scale.set(long ? 1.48 : 1, 1, long ? 1.48 : 1);
    for (const f of flakes) f.position.z = long ? 10.37 : 7.01;
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({
      color: 0x0b1626,
      transparent: true,
      opacity: 0.65,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.009;
  shadow.scale.set(1.95, 2.58, 1);
  room.add(shadow);
  const light = new T.PointLight(0xffaf69, 60, 16);
  light.position.set(1, 4.8, 4);
  room.add(light);
  room.visible = false;
  return { room, shadow, animate, extend };
}
