import { assets } from "./assets.ts";
import { library } from "./materials.ts";
import { axle } from "./content.ts";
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
  let a = new T.Mesh(g, library.solid(c));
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
  return a;
}
export function gift(a: Obj, c = red) {
  box(a, c, 0, 0.5, 0, 1, 1, 1);
  box(a, gold, 0, 0.5, 0, 0.16, 1.02, 1.02);
  box(a, gold, 0, 0.5, 0, 1.02, 1.02, 0.16);
  for (let i of [-1, 1])
    ball(a, gold, i * 0.15, 1.1, 0, 0.2, 0.1, 0.1).rotation.z = i * 0.45;
}
function hat(p: Obj, color = red) {
  peak(p, color, 0, 0.22, 0, 0.44, 0.55);
  cyl(p, white, 0, 0, 0, 0.435, 0.115);
  ball(p, white, 0, 0.48, 0, 0.11);
}
export function boy(p: Obj) {
  let a = group(p),
    head = group(a, 0, 1.52, 0),
    skin = 0xffba88,
    hair = 0xd77428,
    blue = 0x235098;
  const face = assets.clone("jurko");
  if (face) head.add(face);
  else {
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
  }
  const mouth = box(head, 0x923829, 0, -0.17, -0.364, 0.16, 0.026, 0.015);
  let cap = group(head, 0, 0.4, 0);
  const bonnet = assets.clone("bonnet");
  if (bonnet) cap.add(bonnet);
  else hat(cap);
  const pom = ball(cap, white, bonnet ? 0.49 : 0, 0.44, 0, 0.123);
  cap.rotation.z = 0.14;
  box(a, red, 0, 0.87, 0, 0.59, 0.63, 0.39, round);
  for (let j = -2; j <= 2; j++)
    box(a, 0x75192b, 0, 0.91 + j * 0.105, 0, 0.594, 0.04, 0.392);
  box(a, blue, 0, 0.69, 0, 0.62, 0.32, 0.412, round);
  let eyes: Obj[] = [];
  let legs: Obj[] = [],
    arms: Obj[] = [];
  for (let i of [-1, 1]) {
    box(
      head,
      hair,
      i * 0.16,
      0.109,
      -0.368,
      0.116,
      0.027,
      0.038,
      round,
    ).rotation.z = i * 0.13;
    if (!face) ball(head, skin, i * 0.399, 0, 0, 0.08, 0.105, 0.06);
    eyes.push(ball(head, dark, i * 0.16, 0.01, -0.36, 0.048, 0.067, 0.028));
    eyes.push(ball(head, -white, i * 0.15, 0.038, -0.385, 0.014));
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
  function express(time: number, excited = 0, blink = false) {
    const closed = blink || time % 3.7 > 3.56;
    eyes.forEach(
      (e, i) =>
        (e.scale.y = closed
          ? 0.006
          : (i % 2 ? 0.014 : 0.067) * (1 + excited * 0.33)),
    );
    mouth.scale.y = 0.027 + 0.058 * excited;
    mouth.scale.x = 0.16 - 0.044 * excited;
    pom.position.y = 0.43 + 0.045 * Math.sin(time * 5);
  }
  return { a, cap, arms, legs, head, eyes, express };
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
  const exhaust = group(a, 0.87, 2.04, -0.11);
  cyl(exhaust, dark, 0, 0.33, 0, 0.065, 1.28);
  cyl(exhaust, 0x47586d, 0, 0.24, 0, 0.085, 0.64);
  for (const height of [-0.04, 0.51, 0.94])
    cyl(exhaust, 0xb7bdca, 0, height, 0, 0.093, 0.032);
  cyl(exhaust, dark, 0, 0.995, 0, 0.091, 0.08);
  const column = cyl(a, dark, 0, 1.67, 0.11, 0.08, 0.72);
  const steering = group(a, 0, 2, 0.11);
  steering.rotation.x = 0.5;
  box(
    steering,
    dark,
    0,
    0,
    0,
    1,
    1,
    1,
    new T.TorusGeometry(0.298, 0.039, 8, 32),
  ).rotation.x = 1.57;
  cyl(steering, gold, 0, 0.05, 0, 0.084, 0.08);
  box(steering, 0xbcc4cd, 0, 0.042, 0, 0.57, 0.04, 0.05);

  for (let i of [-1, 1]) {
    ball(a, dark, i * 0.77, 1.57, -1.92, 0.25);
    ball(lights, -0xfff6b6, i * 0.77, 1.57, -2.01, 0.22);

    for (let j of [-1, 1]) {
      let r = j > 0 ? axle.rear : axle.front,
        q = group(a, i * axle.halfWidth, r, j * axle.halfLength);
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
  }
  box(cage, dark, 0, 3.8, 1.34, 1.5, 0.15, 0.15);
  box(canopy, 0x70b529, 0, 3.76, 0.79, 2, 0.17, 2.23);
  const braking = group(a);
  for (let i of [-1, 1]) {
    cyl(a, dark, 0, 0.94, i * 1.18, 0.164, 2.52).rotation.z = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    box(a, 0x47586d, side * 0.44, 0.79, 1.91, 0.121, 0.156, 0.79).rotation.x =
      0.31;
    cyl(a, 0xcccccc, side * 0.44, 0.73, 2.27, 0.084, 0.19).rotation.z = 1.57;
    box(a, dark, side * 0.7, 0.9, 1.85, 0.129, 0.45, 0.12).rotation.z =
      -side * 0.42;
    for (let j = 0; j < 3; j++)
      box(
        a,
        0xd78f52,
        side * 0.34,
        1.53 + j * 0.17,
        1.274,
        0.027,
        0.093,
        0.027,
      );
    box(a, 0xf5c78b, side * 0.42, 1.09, 1.855, 0.035, 0.16, 0.036);
  }
  const hitch = group(a);
  box(hitch, 0x47586d, 0, 0.69, 2.27, 1, 0.14, 0.16);
  cyl(hitch, 0xcccccc, 0, 0.76, 2.31, 0.1, 0.23);
  const plate = label(a, "JURKO", 1.14, 1.83, 1.14);
  let jets = group(a),
    flames = group(jets);
  for (let i of [-1, 1]) {
    cyl(jets, dark, i * 0.73, 1.6, 1.67, 0.22, 1).rotation.x = Math.PI / 2;
    cyl(jets, 0xe45335, i * 0.73, 1.6, 2.1, 0.26, 0.27).rotation.x = 1.57;
    const nozzle = group(flames, i * 0.73, 1.6, 2.22);
    peak(nozzle, -0xff7810, 0, 0, 1.13, 0.25, 2.27).rotation.x = 1.57;
    peak(nozzle, -0xfff39d, 0, 0, 0.76, 0.22, 1.55).rotation.x = 1.57;
  }
  const variants = Array.from({ length: 6 }, () => group(a));
  const plough = group(a),
    heavy = group(plough),
    vee = group(plough),
    compact = group(plough),
    boxBlade = group(plough),
    bladePanels: T.Mesh[] = [],
    bumper = group(a),
    roof = group(a),
    pivot = group(a);
  pivot.add(hitch);
  for (const [part, span, colour] of [
    [compact, 1.45, 0x1895ba],
    [boxBlade, 2.65, 0xffb615],
  ] as const) {
    const panel = box(part, colour, 0, 0.76, -3.15, span * 2, 1.34, 0.21);
    panel.rotation.x = -0.13;
    bladePanels.push(panel);
    box(part, dark, 0, 0.14, -3.27, span * 2, 0.18, 0.29);
    box(part, 0xdbe8ff, 0, 1.41, -3.23, span * 2, 0.08, 0.19);
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        box(
          part,
          dark,
          sign * (span - 0.25 - j * 0.32),
          0.84,
          -3.29,
          0.15,
          0.74,
          0.075,
        ).rotation.set(-0.13, 0, sign * 0.36);
      if (part === boxBlade) {
        box(part, colour, sign * (span - 0.08), 0.75, -3.5, 0.16, 1.42, 0.91);
        cyl(part, -gold, sign * (span - 0.08), 1.58, -3.21, 0.05, 1.44);
      }
    }
  }
  const dual: Obj[] = [];
  const shaft = group(a, 0, 0.74, 0);
  cyl(shaft, 0x8291a3, 0, 0, 0, 0.2, 2.2).rotation.x = Math.PI / 2;
  for (let i of [-1, 1]) {
    box(shaft, gold, i * 0.17, 0, 0.35, 0.15, 0.13, 0.57);
    // Vintage exposed cylinders, a step and the flywheel.
    for (let n = 0; n < 4; n++)
      cyl(variants[0], 0x725542, i * 0.79, 1.34, -1.7 + n * 0.34, 0.13, 0.55);
    cyl(variants[0], 0xc5803d, i * 0.86, 1.27, -0.48, 0.26, 0.12).rotation.z =
      1.57;
    box(variants[1], 0xffcd38, i * 0.783, 1.74, -1.06, 0.04, 0.12, 1.88);
    box(variants[1], dark, i * 1.04, 0.89, 0.16, 0.71, 0.12, 0.43);
    box(variants[3], -0xb699ff, 0.42 * i, 2, -1.05, 0.14, 0.035, 1.83);
    box(variants[3], dark, 0.8 * i, 2.38, 1.86, 0.11, 0.86, 0.14);
    for (let k of [4, 5]) {
      const cab = variants[k],
        paint = k === 4 ? 0x136cc0 : 0xdfa220;
      for (let z of [-0.22, 1.56])
        box(cab, dark, i * 0.91, 2.82, z, 0.1, 2.1, 0.12);
      const glass = box(
        cab,
        0x70cef2,
        i * 0.904,
        2.89,
        0.68,
        0.045,
        1.69,
        1.74,
      );
      glass.material = new T.MeshStandardMaterial({
        color: 0x9addff,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
      });
      box(cab, paint, 0, 3.94, 0.69, 2.35, 0.18, 2.27);

      cyl(cab, -0xff8a15, 0.78 * i, 4.14, 0.86, 0.15, 0.26);
    }
    box(roof, dark, i * 0.72, 4.23, 1, 0.1, 0.79, 0.13);
    for (let j = 0; j < 3; j++)
      ball(roof, -0xa5eeff, i * (0.2 + 0.33 * j), 4.56, 1, 0.17);
    box(bumper, 0xb5c4d2, 0, 0.65 + i * 0.23, -2.36, 3.4, 0.28, 0.36);
    box(plough, dark, i * 0.58, 0.56, -2.52, 0.18, 0.17, 1.5);
    const blade = group(vee, i * 0.89, 0, -3);
    blade.rotation.y = -i * 0.24;
    const panel = box(blade, 0xe46c20, 0, 0.76, 0, 1.84, 1.34, 0.2);
    panel.rotation.x = -0.14;
    bladePanels.push(panel);
    box(blade, dark, 0, 0.14, -0.12, 1.86, 0.19, 0.29);
    for (let j = -1; j < 2; j++)
      box(blade, -gold, j * 0.53, 0.86, -0.13, 0.17, 0.81, 0.065).rotation.z =
        -0.42;
    bladePanels.push(
      box(heavy, 0xc93228, i * 2, 0.91, -2.67, 0.67, 1.65, 0.27),
    );
    cyl(heavy, -gold, i * 2.2, 1.49, -2.61, 0.062, 2.57);
    const twin = group(wheels[i === -1 ? 1 : 3], i * 0.69, 0, 0);
    dual.push(twin);
    cyl(twin, 0x18202d, 0, 0, 0, 0.96, 0.59).rotation.z = 1.57;
    cyl(twin, 0xb7bdca, i * 0.32, 0, 0, 0.52, 0.12).rotation.z = 1.57;
    for (let j = 0; j < 14; j++) {
      const lug = group(twin);
      lug.rotation.x = (j * Math.PI * 2) / 14;
      box(lug, 0x273141, 0, 0.96, 0, 0.64, 0.12, 0.2);
    }
  }
  box(variants[3], 0x6a2dc1, 0, 2.84, 1.92, 2.63, 0.13, 0.52);
  const weight = box(variants[5], 0xd79822, 0, 1.08, 1.97, 1.54, 0.64, 0.41);
  // Rear axle and fenders pivot as one on the articulated tractor.
  for (const index of [1, 3]) {
    pivot.add(wheels[index]);
  }
  const back = group(pivot);
  for (const m of [...body.children]) if (m.position.z > 0.5) back.add(m);
  return {
    back,
    plate,
    weight,
    exhaust,
    variants,
    dual,
    steering,
    column,
    pivot,
    shaft,
    roof,
    plough,
    heavy,
    vee,
    compact,
    boxBlade,
    bladePanels,
    bumper,
    flames,
    a,
    wheels,
    hubs,
    tracks,
    body,
    lights,
    garland,
    braking,
    chains,
    cage,
    canopy,
    lamps,
    jets,
  };
}
export function snowman(p: Obj, kind = "friend", color = red) {
  const a = group(p),
    zombie = kind !== "friend",
    scarf = zombie ? (kind === "giant" ? 0x783cba : 0x058c86) : color;
  ball(a, white, 0, 0.8, 0, 1);
  ball(a, zombie ? 0xd4f6ff : white, 0, 1.99, 0, 0.68);
  const crystal = assets.clone("snowball");
  crystal?.traverse((m) => {
    if (m instanceof T.Mesh)
      for (const o of a.children as T.Mesh[]) o.geometry = m.geometry;
  });
  for (let n = 0; n < 3; n++)
    box(
      a,
      n % 2 ? gold : white,
      0.47 + 0.04 * n,
      1.15 - 0.124 * n,
      0.8,
      0.216,
      0.047,
      0.044,
    ).rotation.z = 0.28;
  if (kind === "giant")
    for (const side of [-1, 1])
      box(a, dark, side * 0.52, 0.14, 0.53, 0.74, 0.43, 1.13, round);
  cyl(a, scarf, 0, 1.52, 0, 0.75, 0.22);
  box(a, scarf, 0.47, 1.22, 0.72, 0.22, 0.66, 0.14, round).rotation.z = 0.28;
  for (let i = 0; i < 3; i++)
    ball(a, dark, 0, 0.55 + i * 0.31, 0.995 - i * 0.029, 0.09);
  for (const i of [-1, 1]) {
    let eye = group(a, i * 0.247, 2.14, 0.63);
    eye.name = "eye";
    ball(
      eye,
      dark,
      0,
      0,
      0,
      zombie ? 0.198 : 0.087,
      zombie ? 0.21 : 0.097,
      0.1,
    );
    if (zombie) {
      ball(
        eye,
        -0x96ff55,
        0,
        0,
        0.07,
        0.143,
        kind === "sleepy" ? 0.077 : 0.142,
        0.07,
      );
      ball(eye, dark, 0.029 * i, 0, 0.14, 0.038, 0.06, 0.02);
      box(eye, 0x20324b, 0, 0.205, 0.01, 0.38, 0.075, 0.1, round).rotation.z =
        i * 0.34;
    }
    const arm = group(a, i * 0.77, 1.19, 0.12);
    arm.name = "mitten";
    cyl(arm, brown, 0, 0.33, 0, 0.063, 0.87);
    ball(arm, scarf, 0, 0.84, 0, 0.167, 0.214, 0.17);
    ball(arm, scarf, i * 0.14, 0.79, 0, 0.095);
    arm.rotation.z = -i * (zombie ? 0.62 : 0.9);
    arm.rotation.x = zombie ? 1.14 : 0.14;
  }
  for (let i = -2; i <= 2; i++)
    ball(a, dark, i * 0.115, 1.745 + i * i * 0.022, 0.608, 0.046);
  peak(a, 0xff8221, 0, 1.97, 1.03, 0.123, zombie ? 1.06 : 0.78).rotation.x =
    1.57;
  const cap = group(a, 0, 2.55, 0);
  cap.name = "hat";
  if (zombie) {
    if (kind === "sleepy") cap.scale.setScalar(1.23);
    ball(cap, white, 0, 0.69, 0, 0.53, 0.096, 0.52);
    cap.rotation.z = kind === "naughty" ? 0.41 : -0.23;
    cyl(cap, 0x302652, 0, 0.07, 0, 0.75, 0.12);
    cyl(cap, 0x413269, 0, 0.39, 0, 0.51, 0.62);
    cyl(cap, -0x92fa51, 0, 0.22, 0, 0.526, 0.104);
    box(cap, gold, 0, 0.22, 0.52, 0.21, 0.19, 0.07);
  } else hat(cap, color);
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

export type CharacterRig = ReturnType<typeof boy>;
