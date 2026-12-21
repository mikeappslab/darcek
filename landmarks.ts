import { blackout } from "./lighting.ts";
import * as T from "three";
import {
  boy,
  group,
  box,
  ball,
  peak,
  cyl,
  gift,
  red,
  white,
  gold,
  brown,
  dark,
  type Obj,
} from "./models.ts";
import { Track, Run } from "./rally.ts";
const { abs, PI, sin, cos, min, max } = Math;
export function deer(p: Obj) {
  const a = group(p);
  ball(a, 0xb35a32, 0, 1.08, 0, 0.49, 0.5, 0.89);
  ball(a, 0xc9793d, 0, 1.63, -0.72, 0.38, 0.72, 0.34).rotation.x = -0.44;
  ball(a, 0xc9793d, 0, 2.1, -0.95, 0.43, 0.42, 0.52);
  ball(a, 0xffd69a, 0, 1.98, -1.34, 0.32, 0.26, 0.26);
  ball(a, -red, 0, 2, -1.58, 0.14);
  cyl(a, red, 0, 1.68, -0.77, 0.41, 0.13);
  ball(a, gold, 0, 1.58, -1.17, 0.1);
  let legs: Obj[] = [];
  for (let i of [-1, 1]) {
    ball(a, dark, 0.24 * i, 2.2, -1.31, 0.064);
    ball(a, brown, 0.5 * i, 2.31, -0.9, 0.26, 0.11, 0.11).rotation.z = i * 0.48;
    cyl(a, brown, 0.28 * i, 2.61, -0.87, 0.058, 0.85).rotation.z = -i * 0.29;
    for (let j = 0; j < 2; j++)
      box(
        a,
        brown,
        (0.42 + j * 0.08) * i,
        2.58 + j * 0.24,
        -0.87,
        0.39,
        0.083,
        0.086,
      ).rotation.z = i * 0.52;
    for (let j of [-1, 1]) {
      let leg = group(a, i * 0.26, 0.91, j * 0.5);
      legs.push(leg);
      cyl(leg, 0xa35834, 0, -0.4, 0, 0.103, 0.84);
      cyl(leg, dark, 0, -0.84, 0, 0.13, 0.16);
    }
  }
  return { a, legs };
}
export function star(p: Obj, size = 1) {
  const a = group(p);
  a.scale.setScalar(size);
  for (let i = 0; i < 5; i++) {
    let g = group(a);
    g.rotation.z = i * PI * 0.4;
    peak(g, -gold, 0, 0.52, 0, 0.42, 1.33);
  }
  ball(a, -0xfff0a8, 0, 0, 0, 0.51);
  return a;
}
export function landmarks(track: Track, root: Obj, fixed: Obj) {
  const id = track.id,
    D = track.event;
  const create = (p: Obj, x: number, d = D) =>
    group(p, x, track.ground(x, d), -d);
  const active = create(root, 0);
  const anchors: [Obj, number][] = [[active, D]];
  let horn = false;
  const actions: ((t: number, r: Run) => void)[] = [];
  // A single fragment silhouette, with a small trail of guiding sparks.
  const fragment = track.prizes.find((p) => p.type === 6);
  const trail = group(active);
  for (let i = 0; i < 5; i++) ball(trail, -gold, 0, 0, 0, 0.098 - i * 0.01);
  actions.push((t, r) => {
    trail.visible = !!fragment && !fragment.taken && D - r.d > 6;
    trail.children.forEach((m, i) => {
      const f = (t * 0.46 + i * 0.2) % 1;
      m.position.set(0.35 * sin(8 * f), 2.6 + f * 1.9, 0.2 * cos(8 * f));
    });
  });
  const sign = create(
    fixed,
    track.side * (track.width(track.fork - 46) + 1),
    track.fork - 46,
  );
  box(sign, brown, 0, 1, 0, 0.18, 2, 0.19);
  box(sign, 0xb72836, 0, 1.97, 0, 2.3, 1.7, 0.2);
  peak(sign, -gold, 0, 1.99, 0.23, 0.55, 1.03);
  ball(sign, -gold, 0, 1.49, 0.18, 0.16);
  if (id === 0) {
    for (let side of [-1, 1])
      for (let k = 0; k < 8; k++) {
        const shop = create(fixed, side * 13, D - 85 + k * 12);
        track.hazards.push({
          x: side * 13,
          d: D - 85 + k * 12,
          r: 2.55,
          type: "house",
          swing: 0,
        });
        shop.rotation.y = -side * 1.31;
        box(shop, brown, 0, 0.76, 0, 6, 1.54, 2.65);
        for (let j = -3; j <= 3; j++)
          box(shop, j % 2 ? white : red, j, 3.8, 0, 1, 0.34, 4).rotation.x =
            0.18;
        for (let i of [-1, 1]) cyl(shop, plank, i * 2.7, 2.41, 0, 0.13, 2.7);
        for (let i = -1; i < 2; i++)
          gift(
            group(shop, i * 1.54, 1.55, 0),
            [red, 0x187748, 0x229fff][i + 1],
          );
      }
    const ride = group(active, -17, 0, 9);
    track.hazards.push({ x: -17, d: D - 9, r: 6, type: "house", swing: 0 });
    cyl(ride, red, 0, 0.52, 0, 6, 0.83);
    cyl(ride, gold, 0, 4, 0, 0.46, 7);
    peak(ride, red, 0, 8.35, 0, 7.3, 3.6);
    peak(ride, blackout.metal, 0, 10.3, 0, 0.65, 1.3);
    for (let i = 0; i < 8; i++) {
      const a = group(
        ride,
        4.7 * cos((i * PI) / 4),
        0,
        4.7 * sin((i * PI) / 4),
      );
      cyl(a, gold, 0, 3.9, 0, 0.095, 6);
      let toy = deer(a);
      toy.a.position.y = 1.57;
      toy.a.rotation.y = (-i * PI) / 4;
      ball(a, blackout.glass, 0, 6.42, 0, 0.35);
    }
  } else if (id === 1) {
    const hen = group(active);
    peak(hen, red, 0, 1.98, 0.37, 0.45, 0.69);
    ball(hen, white, 0, 2.38, 0.37, 0.14);
    cyl(hen, red, 0, 1, 0.29, 0.45, 0.16);
    ball(hen, white, 0, 0.6, 0, 0.53, 0.58, 0.59);
    ball(hen, white, 0, 1.23, 0.38, 0.39);
    ball(hen, red, 0, 1.64, 0.42, 0.21);
    peak(hen, gold, 0, 1.18, 0.88, 0.18, 0.4).rotation.x = PI / 2;
    for (let s of [-1, 1]) {
      ball(hen, dark, s * 0.17, 1.32, 0.68, 0.069);
      ball(hen, white, s * 0.45, 0.68, 0, 0.16, 0.28, 0.46);
    }
    actions.push((t, r) => {
      const range = abs(r.d - D);
      const flee = min(
        1,
        max(0, (22 + min(18, r.speed) + (horn ? 14 : 0) - range) / 12),
      );
      hen.position.x = sin(t * 1.6) * 4 * (1 - flee) + flee * max(11, r.x + 6);
      hen.position.y = abs(sin(t * 11)) * 0.47;
      hen.rotation.y = cos(t * 1.6) * 1.5;
    });
    for (let i = 0; i < 9; i++) {
      let a = create(fixed, 15, D - 74 + i * 10);
      cyl(a, 0xe29e3f, 0, 1, 0, 1.28, 3).rotation.z = 1.57;
      ball(a, white, 0, 2.18, 0, 1.55, 0.21, 0.77);
    }
  } else if (id === 2) {
    for (let i = 0; i < 14; i++) {
      let d = D + i * 8;
      pineCone(create(fixed, -12 - abs(i % 3) * 3, d));
      pineCone(create(fixed, 14, d));
    }
    const friend = deer(active);
    friend.a.position.x = -7;
    friend.a.rotation.y = PI * 0.77;
    actions.push((t, r) => {
      const watch = max(
        0,
        1 - abs(r.d - D) / (20 + min(16, r.speed) + (horn ? 24 : 0)),
      );
      friend.a.position.x = -6 - watch * max(6, 5 - r.x);
      friend.a.position.y = r.helped ? abs(sin(t * 5)) * 0.46 : 0;
      friend.a.rotation.z = r.helped ? 0 : 0.14;
    });
    for (let i = 0; i < 55; i++) {
      let d = D - 54 + i,
        x = -4 + 0.9 * sin(i * 0.27) + (i % 2 ? 0.24 : -0.24);
      ball(create(fixed, x, d), 0x6d8fa8, 0, 0.055, 0, 0.12, 0.034, 0.23);
    }
  } else if (id === 6) {
    const train = group(active);
    for (let i = 0; i < 6; i++) {
      let a = group(train, -i * 8, 0, 0);
      box(a, i % 2 ? 0x10856d : red, 0, 2, 0, 7.5, 3.44, 3);
      box(a, white, 0, 3.85, 0, 7.7, 0.35, 3.26);
      for (let j of [-2, 0, 2]) {
        box(a, blackout.glass, j, 2.52, 1.54, 1.51, 1.31, 0.12);
        cyl(a, dark, j, 0.67, 1.5, 0.75, 0.35).rotation.x = 1.57;
      }
    }
    cyl(train, dark, 2, 4.28, 0, 0.7, 1.64);
    ball(train, -gold, 3.82, 2, 0, 0.61);
    for (let i of [-1, 1]) {
      box(active, 0x52576e, 0, 0.106, i, 94, 0.12, 0.16);
      cyl(active, red, i * 7, 2.4, 6, 0.16, 4.8);
      ball(active, -red, i * 7, 4.71, 6, 0.58);
    }
    let lamps = [-1, 1].map((i) =>
      ball(active, -0xffde60, i * 7, 4.7, 6.35, 0.46),
    );
    actions.push((t, r) =>
      lamps.forEach(
        (lamp, i) => (lamp.visible = r.train && sin(t * 12 + i * PI) > 0),
      ),
    );
    let rail = box(active, red, 0, 1.32, 6, 14, 0.32, 0.31);
    actions.push((t, r) => {
      train.position.x = -32 + 16 * r.eventTime;
      train.visible = r.train;
      rail.visible = r.train;
    });
    for (let n = 0; n < 6; n++) {
      let a = create(root, 0, 350 + 90 * n);
      anchors.push([a, 350 + 90 * n]);
      box(a, dark, 0, 16, 0, 72, 0.084, 0.085);
      let cab = group(a);
      box(cab, red, 0, 12, 0, 4, 3.61, 3);
      box(cab, 0x58a9d8, 0, 12.41, 0, 4.2, 1.54, 3.1);
      cyl(cab, dark, 0, 15, 0, 0.09, 2.6);
      cab.position.x = sin(n) * 31;
    }
  } else if (id === 4) {
    const lightHouse = group(active, 24, 0, 0);
    for (let i = 0; i < 6; i++)
      cyl(lightHouse, i % 2 ? white : red, 0, i * 4, 0, 5 - i * 0.43, 4);
    cyl(lightHouse, blackout.glass, 0, 23, 0, 2.63, 3);
    peak(lightHouse, red, 0, 26, 0, 4, 5);
    for (let i = 0; i < 8; i++) {
      const island = create(fixed, 18 + (i % 3) * 7, D - 90 + i * 27);
      ball(island, 0x62a0ba, 0, 0.42, 0, 6, 1.78, 4);
      ball(island, white, 0, 1.07, 0, 5.86, 1.3, 4);
    }
    for (let i = 0; i < 6; i++) {
      const boat = create(fixed, -20 - (i % 2) * 4, D - 100 + i * 24);
      ball(boat, i % 2 ? red : 0x14648d, 0, 0, 0, 3.2, 1.85, 6.5);
      box(boat, white, 0, 2, 0, 3.8, 3, 5);
      box(boat, blackout.glass, 0, 2.4, 2.58, 2, 0.88, 0.16);
      cyl(boat, brown, 0, 4, 0, 0.11, 11);
    }
    for (let i = 0; i < 9; i++) {
      let crack = box(active, 0x0b5982, 0, 0.09, 0, 8, 0.066, 0.19);
      crack.rotation.y = (i * PI) / 9;
      actions.push(
        (_, r) => (crack.scale.x = min(14, max(0, (r.d - D + 58) * 0.28))),
      );
    }
  } else if (id === 10) {
    for (let j of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        let a = create(fixed, j * 21, D - 120 + i * 32);
        for (let k = -1; k <= 1; k++)
          track.hazards.push({
            x: j * 21,
            d: D - 120 + i * 32 + 9 * k,
            r: 6.48,
            type: "house",
            swing: 0,
          });
        box(a, 0xa44031, 0, 7, 0, 13, 16, 29);
        box(a, white, 0, 15.2, 0, 14, 0.65, 30);
        cyl(a, red, 0, 18, 0, 2, 19);
        for (let n = -4; n <= 4; n++)
          box(a, blackout.glass, -j * 6.53, 9, n * 3, 0.17, 4, 2);
      }
    }
    for (const j of [-1, 1]) {
      const dock = create(fixed, j * 10, D - 20);
      box(dock, dark, 0, 0.74, 0, 4, 1.55, 39);
      for (let i = -5; i <= 5; i++)
        cyl(dock, 0x5c7194, 0, 1.6, i * 3, 0.32, 4).rotation.z = PI / 2;
    }
    box(active, dark, 0, 7.1, 0, 35, 0.55, 4);
    for (let i = 0; i < 6; i++) {
      let a = group(active, 0, 7.46, 0);
      gift(a, i % 2 ? red : 0x19996f);
      a.scale.setScalar(2.6);
      a.position.x = i * 6 - 15;
    }
  } else if (id === 13) {
    for (let i = 0; i < 24; i++) {
      const d = D + 17 + i * 2;
      const slide = create(root, 0, d);
      anchors.push([slide, d]);
      const radius = 2.7 + 0.65 * sin(i * 8);
      const cloud = ball(slide, white, 0, 0, 0, radius);
      ball(slide, 0xd6eaff, 8, 2, 0, 3.8, 4, 4);
      actions.push((_, r) => {
        const lift = 32 * max(0, 1 - r.eventTime / 10);
        cloud.position.set(r.avalancheEdge + radius, radius * 0.32 + lift, 0);
        slide.children[1].position.set(
          r.avalancheEdge + radius + 4,
          2 + lift * 1.12,
          0,
        );
      });
      if (i % 3 === 0) {
        const beacon = create(fixed, -track.width(d), d);
        cyl(beacon, dark, 0, 1, 0, 0.1, 2);
        ball(beacon, -0x57fcd8, 0, 2, 0, 0.23);
      }
    }
    for (let i = 0; i < 5; i++) {
      let a = create(fixed, -24, D - 270 + 45 * i);
      peak(a, 0x6681a8, 0, 12, 0, 15, 62);
      peak(a, white, 0, 33, 0, 5.1, 21);
    }
  } else if (id === 15) {
    for (let i = 0; i < 18; i++) {
      let s = star(group(active, 12 * sin(i), 7 + cos(i) * 2, -i * 3), 0.65);
      actions.push((t) => (s.rotation.y = t + i));
    }
  }
  // All detail is anchored outside the approaches. No new colliders.
  const verge = track.width(D) + 5.6;
  if ([0, 6, 10, 15].includes(id)) {
    const helper = boy(active);
    helper.a.position.set(-verge, 0, 2);
    helper.a.rotation.y = 2.14;
    helper.cap.visible = id !== 6;
    helper.a.scale.setScalar(1.18);
    actions.push((t, r) => {
      const close = abs(r.d - D) < 35;
      helper.head.rotation.y = close ? 0.33 * sin(t * 2) : 0.04;
      helper.arms[0].rotation.x = close ? 2.54 + 0.35 * sin(t * 6) : 0.42;
      helper.express(t, Number(close));
    });
  }
  if (id === 1 || id === 6 || id === 13) {
    const cabin = create(fixed, -verge - 4, D - 61);
    box(cabin, id === 1 ? 0xab3336 : 0x9a5837, 0, 2.7, 0, 8, 5.4, 8);
    for (const dir of [-1, 1]) {
      box(cabin, brown, dir * 2.15, 6.18, 0, 5.24, 0.47, 9.3).rotation.z =
        -dir * 0.44;
      box(cabin, white, dir * 2.15, 6.51, 0, 5.25, 0.42, 9.3).rotation.z =
        -dir * 0.44;
      for (let j = 0; j < 4; j++)
        box(cabin, 0x493438, dir * (0.49 + j), 2.6, 4.03, 0.099, 5.1, 0.11);
      box(cabin, blackout.glass, 4.02, 3.45, dir * 2.48, 0.14, 1.64, 1.76);
      box(cabin, white, 4.1, 2.61, dir * 2.48, 0.37, 0.14, 1.89);
    }
    const doors = [-1, 1].map((s) => {
      const a = create(root, -verge - 4 + s, D - 56.84);
      anchors.push([a, D - 56.84]);
      box(a, 0x824531, 0, 0, 0, 2, 3.55, 0.14);
      box(a, white, 0, 0, 0.1, 0.16, 3.96, 0.14).rotation.z = s * 0.48;
      return a;
    });
    actions.push((_, r) =>
      doors.forEach((a, i) => {
        const x =
          -verge -
          4 +
          (i ? 1 : -1) * (1 + Math.max(0, 1 - abs(r.d - D + 57) / 31) * 1.6);
        const base = track.point(-verge - 4, D - 61);
        a.position.set(
          base.x + (x + verge + 4) * cos(base.a) - 4.16 * sin(base.a),
          track.ground(-verge - 4, D - 61) + 1.8,
          base.z + (x + verge + 4) * sin(base.a) + 4.16 * cos(base.a),
        );
        a.rotation.y = -base.a;
      }),
    );
  }
  if (id === 2 || id === 3 || id === 11 || id === 14) {
    for (let i = 0; i < 9; i++) {
      const ridge = create(
        fixed,
        (i % 2 ? -1 : 1) * (33 + (i % 4) * 5),
        D - 86 + 19 * i,
      );
      const height = 25 + 10 * cos(i * 4);
      peak(
        ridge,
        id === 11 ? 0x303a57 : 0x617da1,
        0,
        height * 0.31,
        0,
        14,
        height,
      );
      peak(ridge, white, 0, height * 0.69, 0, 4.2, height * 0.27);
    }
  }
  if (id === 4 || id === 12) {
    for (let i = 0; i < 35; i++) {
      const reeds = create(
        fixed,
        (i % 2 ? -1 : 1) * (verge + sin(i) * 2),
        D - 67 + 4 * i,
      );
      for (let j = -2; j <= 2; j++) {
        const stalk = group(reeds, j * 0.16, 0, cos(j));
        stalk.rotation.z = 0.24 * sin(i + j);
        cyl(stalk, 0xc79962, 0, 0.66, 0, 0.027, 1.31);
        cyl(stalk, 0x72442c, 0, 1.26, 0, 0.066, 0.38);
        ball(stalk, white, 0, 1.46, 0, 0.08);
      }
    }
  }
  if ([5, 7, 8, 10].includes(id)) {
    const machine = group(active, verge + 3, 0, -6);
    box(machine, 0x324255, 0, 1.26, 0, 3.9, 1.83, 6);
    box(machine, id === 10 ? red : gold, 0, 2.41, 0, 4.3, 0.8, 6.2);
    box(machine, dark, 0, 3.9, -1.35, 3.64, 2.2, 2.59);
    box(machine, white, 0, 5.15, -1.35, 3.9, 0.38, 2.92);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        cyl(
          machine,
          dark,
          side * 1.98,
          1.01,
          2.2 - k * 1.49,
          0.95,
          0.94,
        ).rotation.z = 1.57;
        cyl(
          machine,
          gold,
          side * 2.5,
          1.01,
          2.2 - k * 1.49,
          0.61,
          0.09,
        ).rotation.z = 1.57;
      }
      ball(machine, -0xffbb64, side * 1.45, 2.31, 3.18, 0.21);
    }
    const boom = group(machine, 0, 2.7, 1.41);
    box(boom, gold, 0, 2.42, 0, 0.98, 5.26, 0.69);
    box(boom, gold, 0, 4.72, 1.89, 0.71, 0.72, 4.55);
    box(boom, dark, 0, 4.12, 4, 2.53, 1.31, 1.41);
    actions.push((t) => (boom.rotation.x = 0.44 + 0.21 * sin(t * 1.82)));
  }
  if (id === 9) {
    for (const side of [-1, 1])
      for (let i = 0; i < 28; i++) {
        const fort = create(
          fixed,
          side * (verge + 0.35 * sin(i)),
          D - 79 + 2.9 * i,
        );
        for (let j = 0; j < 3 + (i % 2); j++)
          box(
            fort,
            j % 2 ? 0xa9d9f9 : 0xe9f9ff,
            0,
            0.62 + j * 1.14,
            0,
            2,
            1.11,
            2.84,
          );
        if (i % 6 === 0) {
          cyl(fort, 0x463a68, 0, 5.9, 0, 0.085, 4);
          box(fort, 0x6bb638, 0, 7.36, -0.84, 0.113, 1.12, 1.78);
        }
      }
    const rolling = group(active, verge, 0, 0);
    ball(rolling, white, 0, 0, 0, 1.42);
    ball(rolling, 0xb6d5f7, 0, 1.22, 0, 0.5);
    actions.push((t) => {
      rolling.position.set(verge - 2, 1.45, 10 * sin(t * 0.71));
      rolling.rotation.x = rolling.position.z / 1.42;
    });
  }
  // The landmark is visible from both approach lanes, before the split.
  if (id === 3) {
    const eagle = group(active);
    ball(eagle, brown, 0, 0, 0, 0.68, 0.75, 1.8);
    ball(eagle, white, 0, 0.28, 1.42, 0.64);
    peak(eagle, gold, 0, 0.22, 2.25, 0.25, 0.84).rotation.x = PI / 2;
    const wings = [-1, 1].map((j) =>
      box(eagle, brown, 2.44 * j, 0, 0, 4, 0.22, 1.45),
    );
    actions.push((t) => {
      eagle.position.set(13 * sin(t), 12 + sin(2 * t), -12);
      wings.forEach(
        (w, i) => (w.rotation.z = (i ? 1 : -1) * sin(4 * t) * 0.28),
      );
    });
  }
  if (id === 5 || id === 6 || id === 10) {
    for (let d = D - 45; d <= D + (id === 10 ? 35 : 20); d += 5) {
      const hall = create(fixed, 0, d);
      for (const j of [-1, 1])
        box(hall, id === 5 ? brown : 0x44597e, j * 8, 4, 0, 1, 8, 2);
      box(hall, id === 10 ? red : dark, 0, 8, 0, 17, 0.8, 5.5);
      box(hall, blackout.glass, 0, 7.45, 0, 4, 0.1, 0.4);
      if (id === 5)
        for (let k = 0; k < 4; k++)
          cyl(hall, brown, -10, 1 + k * 1.6, 0, 0.8, 6).rotation.x = PI / 2;
    }
  }
  if (id === 7) {
    const gantry = create(fixed, 0);
    for (const j of [-1, 1]) box(gantry, dark, 9 * j, 4, 0, 0.43, 8, 0.55);
    box(gantry, 0x126c58, 0, 7, 0, 18, 3, 0.6);
    for (let j of [-5, 0, 5])
      for (let k of [-1, 1])
        box(gantry, -white, j + k * 0.42, 7, 0.38, 0.32, 1.6, 0.1).rotation.z =
          k * 0.64;
    for (let i = 0; i < 16; i++) {
      const c = create(fixed, 7, D - 80 + 6 * i);
      peak(c, 0xff6821, 0, 0.84, 0, 0.55, 1.68);
      cyl(c, white, 0, 0.71, 0, 0.34, 0.21);
    }
  }
  if (id === 8) {
    const crane = create(fixed, 14);
    box(crane, gold, 0, 13, 0, 2, 26, 2);
    box(crane, 0xf5b324, -7, 26, 0, 32, 1.5, 2);
    box(crane, dark, -13, 20, 0, 0.16, 12, 0.16);
    const scoop = group(crane, -13, 14, 0);
    box(scoop, gold, 0, 0, 0, 4, 2.8, 3);
  }
  if (id === 9) {
    for (const j of [-1, 1]) {
      const giant = create(fixed, j * 13);
      giant.scale.setScalar(4);
      ball(giant, white, 0, 1, 0, 1);
      ball(giant, white, 0, 2.5, 0, 0.76);
      cyl(giant, dark, 0, 3.39, 0, 0.6, 0.7);
      peak(giant, 0xff7910, 0, 2.48, 1, 0.17, 1).rotation.x = PI / 2;
      for (const k of [-1, 1]) ball(giant, dark, k * 0.22, 2.72, 0.69, 0.1);
    }
  }
  if (id === 11 || id === 12) {
    for (let j of [-1, 1])
      for (let i = 0; i < 25; i++) {
        const blade = create(fixed, j * (12 + sin(i)), D - 55 + 4 * i);
        const h = 12 + 10 * sin(i * 0.42) ** 2;
        peak(blade, i % 2 ? 0x589cc6 : 0x96edff, 0, h / 2 - 2, 0, 4, h);
        peak(blade, white, 0, h * 0.88 - 2, 0, 1.3, h * 0.34);
      }
  }
  if (id === 12) {
    for (const d of [track.jump - 116, track.jump + 41]) {
      for (let k = 0; k < 12; k++) {
        const ice = create(fixed, -12 - Math.abs(k - 6) * 0.44, d + k * 1.3);
        const height = 18 + 3 * sin(k * 0.36);
        cyl(
          ice,
          k % 3 ? 0x55b2cd : 0xa3e4ed,
          0,
          height * 0.48,
          0,
          1.12,
          height,
        );
        ball(ice, white, 0, height, 0, 1.44, 0.75, 1.54);
        peak(
          ice,
          0xc0eaff,
          1.1,
          height * 0.77,
          0,
          0.62,
          height * 0.47,
        ).rotation.x = PI;
      }
    }
  }
  if (id === 14) {
    for (const j of [-1, 1]) {
      const bank = create(root, j * 8, track.jump - 11);
      anchors.push([bank, track.jump - 11]);
      const watch = deer(bank);
      watch.a.rotation.y = -j * 1.45;
      actions.push((t, r) => {
        const avoid = max(
          0,
          1 -
            abs(r.d - track.jump + 11) /
              (26 + min(20, r.speed) + (horn ? 18 : 0)),
        );
        watch.a.rotation.x = 0.15 * sin(t * 3);
        watch.a.position.x = j * avoid * max(5, j * r.x);
      });
    }
    for (let i = 0; i < 35; i++)
      star(create(fixed, 6 * sin(i * 0.4), D - 68 + 4 * i), 0.32).position.y =
        3 + sin(i);
  }
  if ([2, 8, 14].includes(id)) {
    const toy = create(fixed, track.side * 10, D - 38);
    box(toy, gold, 0, 1, 0, 1.6, 1.25, 3);
    box(toy, gold, 0, 2.18, 1, 1.6, 1.1, 1.35);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        cyl(toy, brown, x, 0.75, z, z > 0 ? 0.87 : 0.55, 0.5).rotation.z =
          PI / 2;
  }
  return (r: Run, t: number, sounding = false) => {
    horn = sounding;
    for (let [o, d] of anchors) o.visible = abs(r.d - d) < 185;
    for (let run of actions) run(t, r);
  };
}
const plank = 0x663333;

function pineCone(a: Obj) {
  cyl(a, brown, 0, 1, 0, 0.4, 2);
  peak(a, 0x175559, 0, 5, 0, 2.7, 9);
  peak(a, white, 0, 6.5, 0, 2.21, 7);
}
