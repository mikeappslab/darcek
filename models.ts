import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export type Obj = T.Object3D;
export const red = 0xe42534,
  gold = 0xffc526,
  white = 0xfaffff,
  dark = 0x17223a,
  brown = 0x804031;
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 10, 7),
  tube = new T.CylinderGeometry(1, 1, 1, 16),
  cone = new T.ConeGeometry(1, 1, 9),
  round = new RoundedBoxGeometry(1, 1, 1, 2, 0.15);
const mats = new Map<number, T.Material>();
export function group(p: Obj, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  p.add(a);
  a.position.set(x, y, z);
  return a;
}
export function box(
  p: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  g: T.BufferGeometry = cube,
) {
  if (!mats.has(c))
    mats.set(
      c,
      c < 0
        ? new T.MeshBasicMaterial({ color: -c })
        : new T.MeshStandardMaterial({ color: c, flatShading: true }),
    );
  let a = new T.Mesh(g, mats.get(c));
  a.position.set(x, y, z);
  a.scale.set(w, h, d);
  p.add(a);
  return a;
}
export const ball = (
  p: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) => box(p, c, x, y, z, w, h, d, sphere);
export const cyl = (
  p: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
) => box(p, c, x, y, z, r, h, r, tube);
export const peak = (
  p: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
) => box(p, c, x, y, z, r, h, r, cone);
export function label(p: Obj, s: string, y: number, z: number, w: number) {
  let canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  let ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffcd49";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#2c1622";
  ctx.textAlign = "center";
  ctx.font = "bold 110px sans-serif";
  ctx.fillText(s, 256, 105, 490);
  let map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  let a = new T.Mesh(
    new T.PlaneGeometry(w, w / 4),
    new T.MeshBasicMaterial({ map }),
  );
  a.position.set(0, y, z);
  p.add(a);
}
export function gift(a: Obj, c = red) {
  box(a, c, 0, 0.5, 0, 1, 1, 1);
  box(a, gold, 0, 0.5, 0, 0.16, 1.02, 1.02);
  box(a, gold, 0, 0.5, 0, 1.02, 1.02, 0.16);
  for (let i of [-1, 1])
    ball(a, gold, i * 0.15, 1.1, 0, 0.2, 0.1, 0.1).rotation.z = i * 0.45;
}
function hat(p: Obj) {
  peak(p, red, 0, 0.22, 0, 0.44, 0.55);
  cyl(p, white, 0, 0, 0, 0.435, 0.115);
  ball(p, white, 0, 0.48, 0, 0.11);
}
export function boy(p: Obj) {
  let a = group(p),
    head = group(a, 0, 1.52, 0),
    skin = 0xffba88,
    hair = 0xd77428,
    blue = 0x235098;
  ball(head, skin, 0, 0, 0, 0.415, 0.44, 0.39);
  ball(head, hair, 0, 0.15, 0.07, 0.45, 0.36, 0.41);
  for (let j = 0; j < 5; j++)
    ball(
      head,
      hair,
      (j - 2) * 0.142,
      0.29 - 0.04 * j,
      -0.29,
      0.125,
      0.18,
      0.1,
    ).rotation.z = -0.65;
  ball(head, skin, 0, -0.045, -0.389, 0.058);
  box(head, 0x923829, 0, -0.17, -0.364, 0.16, 0.026, 0.015);
  let cap = group(head, 0, 0.4, 0);
  hat(cap);
  cap.rotation.z = 0.14;
  box(a, red, 0, 0.87, 0, 0.59, 0.63, 0.39, round);
  for (let j = -2; j <= 2; j++)
    box(a, 0x75192b, 0, 0.91 + j * 0.105, 0, 0.594, 0.04, 0.392);
  box(a, blue, 0, 0.69, 0, 0.62, 0.32, 0.412, round);
  let legs: Obj[] = [],
    arms: Obj[] = [];
  for (let i of [-1, 1]) {
    ball(head, skin, i * 0.399, 0, 0, 0.08, 0.105, 0.06);
    ball(head, dark, i * 0.16, 0.01, -0.36, 0.048, 0.067, 0.028);
    ball(head, -white, i * 0.15, 0.038, -0.385, 0.014);
    for (let j = 0; j < 3; j++)
      ball(
        head,
        0xb46036,
        i * (0.19 + j * 0.03),
        -0.075 - (j % 2) * 0.035,
        -0.338 + j * 0.016,
        0.012,
      );
    box(a, blue, i * 0.19, 0.98, 0, 0.09, 0.43, 0.42);
    ball(a, gold, i * 0.19, 0.845, -0.217, 0.036);
    let arm = group(a, i * 0.375, 1.065, 0);
    arms.push(arm);
    cyl(arm, red, 0, -0.21, 0, 0.115, 0.45);
    for (let k = 1; k <= 3; k++)
      cyl(arm, 0x721832, 0, -k * 0.11, 0, 0.117, 0.037);
    ball(arm, brown, 0, -0.48, 0, 0.132);
    let leg = group(a, i * 0.161, 0.59, 0);
    legs.push(leg);
    cyl(leg, blue, 0, -0.22, 0, 0.141, 0.46);
    box(leg, brown, 0, -0.47, -0.045, 0.287, 0.23, 0.39, round);
  }
  return { a, cap, arms, legs, head };
}
export const paints = [red, 0x5fa925, 0xff8421, 0x8531df, 0x0083ec, 0xff408a];
export function tractor(p: Obj) {
  let a = group(p),
    wheels: Obj[] = [],
    hubs: T.Mesh[] = [],
    tracks = group(a),
    body = group(a),
    lights = group(a),
    garland = group(a),
    chains = group(a),
    cage = group(a),
    canopy = group(a),
    lamps = group(a);
  box(a, dark, 0, 0.86, 0, 1.4, 0.51, 3.48);
  box(body, red, 0, 1.42, -0.97, 1.54, 1.14, 2.1, round);
  box(body, red, 0, 1.05, 1, 1.86, 0.52, 1.35, round);
  box(a, dark, 0, 1.37, -2.025, 1.09, 0.91, 0.06);
  for (let j = -4; j <= 4; j++)
    box(a, 0xc0c9d2, j * 0.111, 1.37, -2.075, 0.046, 0.84, 0.05);
  box(a, dark, 0, 0.78, -2.15, 1.93, 0.26, 0.26);
  box(a, brown, 0, 1.41, 0.84, 0.88, 0.18, 0.79, round);
  box(a, brown, 0, 1.72, 1.17, 0.82, 0.69, 0.19, round);
  cyl(a, dark, 0.58, 2.22, -0.66, 0.102, 1.65);
  cyl(a, dark, 0.58, 3.03, -0.66, 0.14, 0.12);
  cyl(a, dark, 0, 1.67, 0.11, 0.08, 0.72);
  cyl(a, dark, 0, 2, 0.11, 0.325, 0.075).rotation.x = 0.5;

  for (let i of [-1, 1]) {
    box(body, red, i * 1.14, 2, 1, 0.85, 0.14, 1.84, round);
    ball(a, dark, i * 0.77, 1.57, -1.92, 0.25);
    ball(lights, -0xfff6b6, i * 0.77, 1.57, -2.01, 0.22);
    box(tracks, dark, i * 1.16, 0.83, 0, 0.83, 1.62, 4.2, round);
    for (let j of [-1, 1]) {
      let r = j > 0 ? 0.94 : 0.663,
        q = group(a, i * 1.14, r, j * 1.175);
      wheels.push(q);
      let chain = group(chains, q.position.x, q.position.y, q.position.z);
      for (let k = 0; k < 8; k++) {
        let angle = (k * Math.PI) / 4;
        box(
          chain,
          0xc0cef1,
          0,
          (r + 0.059) * Math.sin(angle),
          (r + 0.059) * Math.cos(angle),
          0.765,
          0.062,
          0.047,
        ).rotation.x = -angle;
        box(
          chain,
          0xb6c4df,
          i * 0.369,
          r * 0.8 * Math.sin(angle),
          r * 0.8 * Math.cos(angle),
          0.06,
          0.062,
          r * 0.42,
        ).rotation.x = -angle;
      }
      cyl(q, 0x151b26, 0, 0, 0, r, 0.68).rotation.z = Math.PI / 2;
      let hub = cyl(q, red, i * 0.36, 0, 0, r * 0.62, 0.116);
      hubs.push(hub);
      hub.rotation.z = Math.PI / 2;
      cyl(q, 0xcccccc, i * 0.43, 0, 0, r * 0.24, 0.13).rotation.z = Math.PI / 2;
      for (let k = 0; k < 16; k++) {
        let t = (k * Math.PI) / 8;
        box(
          q,
          0x273141,
          0,
          r * Math.sin(t),
          r * Math.cos(t),
          0.724,
          0.16,
          0.098,
        ).rotation.x = -t;
      }
    }
  }
  for (let i = 0; i < 11; i++)
    ball(
      garland,
      -[red, gold, 0x29ffce][i % 3],
      (i - 5) * 0.15,
      1.95 - 0.17 * Math.sin(i * 0.314),
      -2.06,
      0.062,
    );
  for (let i of [-1, 1]) {
    cyl(cage, dark, i * 0.68, 2.52, 1.34, 0.075, 2.55);
    box(canopy, 0x337829, i * 0.72, 2.44, 1.46, 0.12, 2.6, 0.12);
    box(lamps, dark, i * 0.97, 2.25, 1.14, 0.42, 0.4, 0.39);
    ball(lamps, -0xfffbc8, i * 0.97, 2.25, 0.95, 0.19);
    for (let j = 0; j < 4; j++)
      box(tracks, 0x536377, i * 1.52, 0.83, j * 1.05 - 1.6, 0.054, 1.5, 0.19);
    ball(a, -red, i * 1.09, 1.96, 1.94, 0.18, 0.1, 0.068);
  }
  box(cage, dark, 0, 3.8, 1.34, 1.5, 0.15, 0.15);
  box(canopy, 0x70b529, 0, 3.76, 0.79, 2, 0.17, 2.23);
  label(a, "JURKO", 1.14, 1.83, 1.14);
  let jets = group(a);
  for (let i of [-1, 1]) {
    cyl(jets, dark, i * 0.73, 1.6, 1.67, 0.22, 1).rotation.x = Math.PI / 2;
    ball(jets, -gold, i * 0.73, 1.6, 2.35, 0.2, 0.2, 0.54);
  }
  return {
    a,
    wheels,
    hubs,
    tracks,
    body,
    lights,
    garland,
    chains,
    cage,
    canopy,
    lamps,
    jets,
  };
}
export function snowman(p: Obj) {
  let a = group(p);
  ball(a, white, 0, 0.8, 0, 1);
  ball(a, white, 0, 1.99, 0, 0.68);
  cyl(a, red, 0, 1.52, 0, 0.75, 0.22);
  for (let i of [-1, 1]) ball(a, dark, i * 0.22, 2.13, 0.63, 0.085);
  peak(a, 0xff7221, 0, 1.97, 0.94, 0.122, 0.78).rotation.x = 1.57;
  hat(group(a, 0, 2.6, 0));
  return a;
}
export function sled(p: Obj) {
  let a = group(p);
  box(a, red, 0, 0.77, 0, 2, 0.75, 3, round);
  box(a, red, 0, 1.46, 1.3, 2, 1.4, 0.41, round);
  for (let i of [-1, 1]) {
    box(a, gold, i * 0.82, 0.18, 0, 0.18, 0.29, 4);
    gift(group(a, i * 0.48, 1.15, 0.62), i > 0 ? 0x008854 : 0x225acd);
  }
  ball(a, red, 0, 1.41, -0.73, 0.72);
  ball(a, 0xffbc92, 0, 2.21, -0.73, 0.51);
  ball(a, white, 0, 1.97, -1, 0.47);
  hat(group(a, 0, 2.65, -0.73));
  for (let i of [-1, 1]) ball(a, dark, i * 0.18, 2.35, -1.18, 0.06);
  return a;
}
