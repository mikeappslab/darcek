import * as T from "three";
import {
  box,
  ball,
  cyl,
  peak,
  group,
  gift,
  snowman,
  sled,
  red,
  white,
  gold,
  brown,
  dark,
  type Obj,
} from "./models";
import { Track, obstacleX } from "./rally";
const { sin, cos, abs, min, max, PI } = Math;
const lamps = [-0xff3d50, -0xffe273, -0x4effc0, -0x8deaff];
const plank = 0x875041;
function pine(a: Obj, s: number, lit = false) {
  a.scale.setScalar(s);
  cyl(a, plank, 0, 1.1, 0, 0.32, 2.2);
  for (let i = 0; i < 4; i++) {
    let radius = 2.24 - 0.38 * i,
      y = 2.5 + 1.25 * i;
    peak(a, i % 2 ? 0x075258 : 0x0d6558, 0, y, 0, radius, 3.55);
    peak(a, white, 0, y + 0.34, 0, radius * 0.92, 3.26);
    if (lit)
      for (let k = 0; k < 11; k++) {
        let t = k * 0.572;
        ball(
          a,
          lamps[(k + i) % 4],
          sin(t) * radius * 0.97,
          y - 1.42 + 0.18 * sin(3 * t),
          cos(t) * radius * 0.97,
          0.117,
        );
      }
  }
  if (lit) {
    for (let i = 0; i < 3; i++)
      box(a, -gold, 0, 8.15, 0, 0.22, 1.16, 0.22).rotation.z = (i * PI) / 3;
  }
}
function house(a: Obj, color: number, big = false) {
  let h = big ? 6 : 3.85;
  box(a, color, 0, h / 2, 0, 8, h, 7);
  box(a, brown, 0, 0.36, 0, 8.26, 0.72, 7.22);
  box(a, plank, 2.55, h + 1.55, -1.7, 0.91, 3.4, 0.95);
  box(a, white, 2.55, h + 3.3, -1.7, 1.11, 0.34, 1.12);
  for (let side of [-1, 1]) {
    box(a, brown, side * 3.94, h / 2, 0, 0.25, h, 7.15);
    box(a, plank, side * 2.18, h + 1.03, 0, 5.49, 0.42, 8.7).rotation.z =
      -side * 0.53;
    box(a, white, side * 2.18, h + 1.39, 0, 5.62, 0.49, 8.88).rotation.z =
      -side * 0.53;
    for (let j = 0; j < (big ? 2 : 1); j++) {
      let y = 2.12 + 2.55 * j;
      for (let k = 0; k < 2; k++) {
        let w = group(a, k ? side * 4.04 : side * 2.42, y, k ? 1 : 3.54);
        w.rotation.y = k ? (side * PI) / 2 : 0;
        box(w, plank, 0, 0, 0, 1.86, 1.96, 0.21);
        box(w, -0xffbd55, 0, 0, 0.12, 1.55, 1.53, 0.1);
        box(w, brown, 0, 0, 0.19, 0.09, 1.6, 0.1);
        box(w, brown, 0, 0, 0.19, 1.6, 0.09, 0.1);
        box(w, white, 0, -0.96, 0.15, 2, 0.19, 0.46);
      }
    }
  }
  for (let i = -9; i <= 9; i++) {
    let x = i * 0.51;
    ball(a, lamps[(i + 9) % 4], x, h + 2.12 - abs(x) * 0.586, 4.39, 0.133);
  }
  for (let i = 0; i < 10; i++)
    box(a, color, 0, h + 0.12 + i * 0.225, 0, 8 - i * 0.81, 0.254, 7);
  box(a, brown, 0, 1.37, 3.59, 1.8, 2.74, 0.22);
  ball(a, gold, 0.57, 1.27, 3.78, 0.108);
  for (let i = 0; i < 12; i++)
    ball(
      a,
      i % 3 === 0 ? red : 0x14764e,
      0.43 * sin(i * 0.524),
      2 + 0.43 * cos(i * 0.524),
      3.77,
      0.16,
    );
}
function gate(a: Obj, w: number, end: boolean) {
  for (let side of [-1, 1]) {
    cyl(a, red, side * w, 3, 0, 0.21, 6);
    for (let i = 0; i < 6; i++)
      cyl(a, white, side * w, i + 0.26, 0, 0.226, 0.44);
    ball(a, -gold, side * w, 6.37, 0, 0.4);
  }
  box(a, end ? dark : 0xc41c37, 0, 5.65, 0, 2 * w, 1.4, 0.34);
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 3; j++)
      if ((i + j) % 2 === 0)
        box(
          a,
          white,
          ((i - 15.5) * w) / 16,
          5.18 + 0.47 * j,
          0.19,
          w / 16,
          0.47,
          0.1,
        );
  for (let i = -14; i <= 14; i++)
    ball(a, lamps[(i + 14) % 4], (w * i) / 14, 4.77, 0, 0.113);
}
const bulb = new T.IcosahedronGeometry(1, 0),
  boulder = new T.IcosahedronGeometry(1, 1);
const solidMaterial = new T.MeshLambertMaterial(),
  emissiveMaterial = new T.MeshBasicMaterial();
function batch(root: Obj, scene: Obj) {
  root.updateMatrixWorld(true);
  const sets = new Map<string, T.Mesh[]>();
  root.traverse((m) => {
    if (m instanceof T.Mesh) {
      if (m.geometry.type === "SphereGeometry")
        m.geometry = m.scale.x < 0.36 ? bulb : boulder;
      let key =
        m.geometry.uuid +
        m.material.type +
        Math.floor(m.matrixWorld.elements[14] / 85);
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key)!.push(m);
    }
  });
  for (let ms of sets.values()) {
    let a = new T.InstancedMesh(
      ms[0].geometry,
      ms[0].material instanceof T.MeshBasicMaterial
        ? emissiveMaterial
        : solidMaterial,
      ms.length,
    );
    ms.forEach((m, i) => {
      a.setMatrixAt(i, m.matrixWorld);
      a.setColorAt(i, (m.material as T.MeshBasicMaterial).color);
    });
    a.castShadow = !(a.material instanceof T.MeshBasicMaterial);
    a.receiveShadow = true;
    scene.add(a);
  }
  root.clear();
}
const colors = [
  0x495367, 0xb0cbe1, 0x948774, 0x65c9f4, 0x855739, 0xe5f2ff, 0xa16942,
];
function terrain(track: Track, root: Obj) {
  const vertices: number[] = [],
    rgb: number[] = [],
    faces: number[] = [];
  const color = new T.Color();
  const strips = [
    -65, -34, -19, -10, -4, -1, 0, 0.026, 0.13, 0.19, 0.24, 0.31, 0.494, 0.506,
    0.69, 0.76, 0.81, 0.87, 0.974, 1, 2, 5, 11, 20, 35, 66,
  ];
  function line(d: number) {
    let center = track.center(d),
      w = track.width(d),
      road = track.road(d);
    let deck = track.deck(d),
      edge = deck ? track.limit(d) : w;
    return strips.map((t) => {
      let x =
        center + (t < 0 ? t - edge : t > 1 ? t - 1 + edge : (t * 2 - 1) * edge);
      let outside = t < 0 || t > 1;
      let y = outside ? track.ground(x, d) : track.height(d);
      if (track.id === 4 && outside && !deck) {
        x =
          center +
          Math.sign(x - center) *
            (15 + Math.min(3, Math.max(0, abs(x - center) - edge - 1)) * 0.13);
      }
      if (deck && outside) y -= 11;
      if (!deck && outside && track.id !== 4)
        y +=
          max(0, abs(x - center) - 20) *
          (0.36 + 0.24 * cos(d * 0.078 + x * 0.093));
      return { x, y, c: outside ? (track.id === 4 ? 3 : 5) : road };
    });
  }
  let last = line(-38);
  for (let d = -37; d <= track.length + 48; d++) {
    let row = line(d);
    for (let i = 0; i < row.length - 1; i++) {
      let exterior = i < 6 || i >= 19;
      if (exterior && track.deck(d)) continue;
      const n = vertices.length / 3,
        mat = row[exterior && i < 6 ? i : i + 1].c;
      let brightness =
        1 + 0.026 * sin(d * 187.63 + i * 38) + 0.015 * cos(d * 0.88 + i);
      if ([8, 10, 14, 16].includes(i)) brightness *= 0.85;
      color.setHex(colors[mat]).multiplyScalar(brightness);
      if ((i === 6 || i === 18) && !exterior)
        color.setHex(mat === 3 ? 0xc2ffff : mat === 6 ? 0xffbe41 : 0xf4faff);
      if (i === 12 && mat === 0 && d % 9 < 4) color.setHex(0xf1d088);
      for (let j = 0; j < 4; j++) {
        let p = (j < 2 ? last : row)[i + (j % 2)];
        vertices.push(p.x, p.y, -d + (j < 2 ? 1 : 0));
        rgb.push(color.r, color.g, color.b);
      }
      faces.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
    last = row;
  }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  let a = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.8,
      side: T.DoubleSide,
    }),
  );
  a.receiveShadow = true;
  a.userData.unique = true;
  root.add(a);
}
export function landscape(track: Track) {
  let root = new T.Group(),
    fixed = new T.Group(),
    id = track.id,
    seed = 931 + id,
    sky = track.spec.sky;
  let rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let village = id === 0 || id === 5,
    night = sky >= 2;
  const place = (d: number, offset: number, y = 0) =>
    group(
      fixed,
      track.center(d) + offset,
      track.ground(track.center(d) + offset, d) + y,
      -d,
    );
  const solid = (a: Obj, r: number, type: "house" | "pine") =>
    track.hazards.push({
      x: a.position.x,
      d: -a.position.z,
      r,
      type,
      swing: 0,
    });
  terrain(track, root);
  // Buildings, guide poles and tree lines are all positioned in the same coordinates as the driving surface.
  for (let d = -20; d < track.length + 32; d += 4) {
    let w = track.width(d),
      bridge = track.deck(d);
    for (let side of [-1, 1]) {
      if (bridge) {
        let x = track.limit(d);
        let a = place(d, side * x);
        a.position.y = track.height(d);
        box(a, brown, 0, -6, 0, 0.6, 12, 0.62);
        if (abs(d - track.bridge) > 9 || id < 3) {
          box(a, red, 0, 1, 0, 0.26, 2, 0.25);
          ball(a, -gold, 0, 2, 0, 0.21);
        }
        continue;
      }
      if (d % 12 === 0) {
        let a = place(d, side * (w + 0.55));
        cyl(a, red, 0, 0.76, 0, 0.105, 1.65);
        cyl(a, -white, 0, 1.22, 0, 0.115, 0.5);
        if (night || d % 36 === 0) ball(a, -gold, 0, 1.68, 0, 0.16);
      }
      let town = village || d < 55 || d > track.length - 50;
      if (town && d % 20 === 0) {
        let a = place(d, side * (w + 9 + rand() * 3), -0.61);
        a.rotation.y = -side * 1.17 - Math.atan(track.slope(d)) * 0.54;
        house(
          a,
          [0xbb3430, 0x168481, 0xd19351, 0x8f4839, 0x4666ac][
            Math.floor(rand() * 5)
          ],
          rand() < 0.46,
        );
        solid(a, 4.55, "house");
      } else if (town ? d % 20 === 8 : d % 8 === 0 && id !== 4) {
        let a = place(d, side * (w + 3.3 + rand() * 4), -0.22);
        pine(
          a,
          town ? 0.75 + rand() * 0.5 : 0.74 + rand() * 0.78,
          town || rand() < 0.083,
        );
        solid(a, 0.83, "pine");
      }
      if (id !== 4 || town) {
        let off = w + 1.65 + rand() * 2.9;
        ball(
          fixed,
          0xe9f8ff,
          track.center(d) + side * off,
          track.height(d) - 0.13,
          -d,
          1.9 + rand(),
          0.73 + rand() * 0.64,
          2.36,
        );
        if (d % 8 === 0 && rand() < 0.6) {
          let bush = place(d, side * (w + 1.8), -0.2);
          for (let j = 0; j < 4; j++) {
            let x = rand() * 1.85 - 0.92;
            ball(bush, 0x166c60, x, 0.45, 0, 0.53, 0.63, 0.51);
            ball(bush, white, x, 0.82, 0, 0.5, 0.34, 0.48);
          }
        }
      }
      if (d % 8 === 0) {
        let a = place(d, side * (w + 12 + rand() * 24));
        if (id === 4) a.position.x += side * 11;
        a.position.y += max(0, abs(a.position.x - track.center(d)) - 20) * 0.25;
        pine(a, 1 + rand() * 2.1);
      }
      if (d % 32 === 0) {
        let x = track.center(d) + side * (65 + rand() * 60),
          h = 28 + rand() * 83;
        peak(fixed, 0x667faa, x, track.height(d) + h * 0.18, -d, 48, h);
        peak(fixed, 0xe6f4ff, x, track.height(d) + h * 0.54, -d, 14, h * 0.287);
      }
      if (town && d % 24 === 0) {
        let a = place(d, side * (w + 1.5));
        cyl(a, dark, 0, 2.14, 0, 0.14, 4.42);
        box(a, -0xffdf96, 0, 4.53, 0, 0.66, 1, 0.66);
        peak(a, dark, 0, 5.22, 0, 0.68, 0.65);
      }
      if (d % 48 === 0 && town) {
        let a = place(d, side * (w + 3));
        snowman(a);
      }
    }
    if (
      !bridge &&
      d % 40 === 0 &&
      (village || d < 44 || d > track.length - 46)
    ) {
      for (let i = -14; i <= 14; i++) {
        let x = (i * (w + 2)) / 14;
        ball(
          fixed,
          lamps[(i + 14) % 4],
          track.center(d) + x,
          track.height(d) + 6.2 + x * x * 0.015,
          -d,
          0.153,
        );
      }
      for (let i = -14; i < 14; i++) {
        let x = ((i + 0.5) * (w + 2)) / 14;
        box(
          fixed,
          dark,
          track.center(d) + x,
          track.height(d) + 6.2 + x * x * 0.015,
          -d,
          (w + 2) / 13,
          0.046,
          0.046,
        ).rotation.z = 0.03 * x;
      }
      for (let j of [-1, 1])
        cyl(
          fixed,
          brown,
          track.center(d) + j * (w + 2),
          track.height(d) + 4.05,
          -d,
          0.114,
          8.1,
        );
    }
  }
  for (let d = 40; d < track.length; d += 16) {
    let bend = track.slope(d + 12) - track.slope(d - 9);
    if (abs(bend) < 0.41 || track.deck(d)) continue;
    let sign = Math.sign(bend),
      a = place(d, -sign * (track.width(d) + 1.4));
    a.rotation.y = -Math.atan(track.slope(d));
    box(a, brown, 0, 0.99, 0, 0.23, 2, 0.18);
    box(a, -gold, 0, 2.11, 0, 2.21, 1.74, 0.16);
    for (let j of [-1, 1])
      box(a, dark, 0, 2.11 + j * 0.32, 0.12, 1.07, 0.3, 0.1).rotation.z =
        -sign * j * 0.72;
  }
  gate(place(11, 0), track.width(11), false);
  gate(place(track.length, 0), track.width(track.length), true);
  box(
    fixed,
    0x185483,
    track.center(track.bridge),
    track.height(track.bridge) - 9,
    -track.bridge,
    290,
    0.5,
    59,
  );
  if (id === 4) {
    for (let d = -18; d < track.length + 26; d += 2) {
      if (track.deck(d)) continue;
      box(fixed, 0x126997, 0, track.height(d) - 0.91, -d, 340, 0.16, 2.1);
      for (let side of [-1, 1]) {
        let x = track.center(d) + side * 14.75;
        box(
          fixed,
          0xeaffff,
          x,
          track.height(d) + 0.06,
          -d,
          0.32,
          0.13,
          2.5,
        ).rotation.y = -Math.atan(track.slope(d));
        if (d % 6 === 0)
          box(
            fixed,
            0x2488bb,
            x - side * 0.95,
            track.height(d) + 0.05,
            -d,
            0.13,
            0.09,
            2.65,
          ).rotation.y = side * 0.71;
      }
    }
  }
  const mills: Obj[] = [];
  if (id <= 1)
    for (let d of id === 0 ? [track.length - 37] : [126, 473, 728]) {
      let base = place(d, track.width(d) + 14);
      cyl(base, 0xf5c38b, 0, 6, 0, 3.8, 12);
      peak(base, red, 0, 14, 0, 5.1, 5.54);
      peak(base, white, 0, 15, 0, 4.5, 4.93);
      box(base, brown, 0, 2.06, 3.72, 2.5, 4.12, 0.33);
      for (let side of [-1, 1])
        box(base, -0xffc15a, side * 1.72, 5.6, 3.46, 1.3, 1.73, 0.19);
      let blades = group(root, base.position.x, base.position.y + 10, -d + 4.4);
      mills.push(blades);
      for (let j = 0; j < 4; j++) {
        let arm = group(blades);
        arm.rotation.z = j * PI * 0.5;
        box(arm, brown, 0, 4, 0, 0.38, 8, 0.35);
        box(arm, 0xffe6bc, 0.92, 5, 0, 1.62, 5.85, 0.16);
        box(arm, red, 0.92, 7.3, 0, 1.62, 0.53, 0.23);
      }
      ball(blades, red, 0, 0, 0.26, 0.88);
      track.hazards.push({
        x: base.position.x,
        d,
        r: 3.85,
        type: "house",
        swing: 0,
      });
    }
  for (let d = track.bridge - 23; d <= track.bridge + 23; d++) {
    let a = place(d, 0, -0.27);
    box(a, plank, 0, 0, 0, track.limit(d) * 2, 0.41, 1.06);
  }
  const rolling: { a: Obj; i: number }[] = [];
  track.hazards.forEach((o, i) => {
    if (o.type === "pine" || o.type === "house") return;
    let a = group(o.swing ? root : fixed, o.x, track.height(o.d), -o.d);
    if (o.swing) {
      ball(a, white, 0, 0, 0, 1.54);
      ball(a, 0xbad7ed, 0.4, 0.7, -1, 0.52);
      rolling.push({ a, i });
    } else if (o.type === "log") {
      cyl(a, brown, 0, 0.71, 0, 0.78, 5.24).rotation.z = PI / 2;
      for (let j of [-1, 1])
        cyl(a, 0xd99c61, j * 2.64, 0.71, 0, 0.61, 0.09).rotation.z = PI / 2;
      box(a, white, 0, 1.45, 0, 4.66, 0.25, 0.83);
    } else {
      ball(
        a,
        o.type === "bank" ? white : 0x564f65,
        0,
        0.54,
        0,
        1.75,
        1.53,
        1.66,
      );
      ball(a, white, 0, 1.68, 0, 1.33, 0.59, 1.24);
    }
  });
  for (let i = 0; i < 12; i++)
    peak(
      fixed,
      0xa1b6d2,
      track.center(track.length) + (i - 6) * 28,
      4,
      -track.length - 88,
      57,
      120 + rand() * 75,
    );
  batch(fixed, root);
  const chunks = root.children.filter((o) => o instanceof T.InstancedMesh);
  for (let o of chunks) o.computeBoundingSphere();
  const pickups = track.prizes.map((p) => {
    let a = group(root, p.x, track.height(p.d) + 1, -p.d);
    if (p.type === 1) {
      gift(a);
      a.scale.setScalar(1.48);
    } else if (p.type === 0) {
      cyl(a, -0xffb016, 0, 0, 0, 0.73, 0.24).rotation.x = PI / 2;
      cyl(a, -0xffeb73, 0, 0, 0, 0.56, 0.27).rotation.x = PI / 2;
      box(a, -0xf8a00c, 0, 0, 0, 0.16, 0.68, 0.34);
    } else {
      for (let i = 0; i < 5; i++) {
        let g = group(a);
        g.rotation.z = i * PI * 0.4;
        peak(g, -gold, 0, 0.52, 0, 0.42, 1.33);
      }
    }
    return a;
  });
  let santa = sled(root);
  santa.visible = id === 7;
  santa.scale.setScalar(1.45);
  const origin = track.center(track.length);
  return {
    root,
    santa,
    update(d: number, t: number, finish: number) {
      for (let o of chunks) {
        let b = o.boundingSphere!,
          delta = -b.center.z - d;
        o.visible = delta < b.radius + 173 && delta > -b.radius - 69;
      }
      mills.forEach((a) => (a.rotation.z = t * 0.65));
      rolling.forEach(({ a, i }) => {
        let o = track.hazards[i];
        a.position.x = obstacleX(o, t);
        a.position.y = track.height(o.d) + 1.48;
        a.rotation.z = -a.position.x * 0.66;
      });
      pickups.forEach((a, i) => {
        let p = track.prizes[i];
        a.visible = !p.taken && abs(d - p.d) < 138;
        if (a.visible) {
          a.position.y =
            track.height(p.d) +
            (p.type === 1 ? 0.36 : 1.26) +
            sin(t * 3 + i) * 0.16;
          a.rotation.y = t * 1.9 + i;
        }
      });
      santa.position.set(
        origin + 3 - finish * 2.5,
        track.height(track.length) + finish * finish * 1.7,
        -track.length - 9 - finish * 4,
      );
      santa.rotation.y = finish ? 0.47 : 2.67;
      santa.rotation.x = finish * 0.14;
    },
    dispose() {
      root.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh && o.userData.unique) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      root.removeFromParent();
    },
  };
}
