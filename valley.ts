import { mountain } from "./alpine.ts";
import { buildings, junctions } from "./kykulaData.ts";
import {
  group,
  box,
  cyl,
  peak,
  ball,
  white,
  brown,
  type Obj,
} from "./models.ts";
import type { Track } from "./rally.ts";
const { abs, sign, PI, sin, cos } = Math;
const timber = 0x663831,
  stone = 0x777481,
  slate = 0x5b4550;
function cottage(
  parent: Obj,
  w: number,
  l: number,
  colour: number,
  school: boolean,
) {
  const h = school ? 7.2 : w < 5 ? 2.8 : 4.1;
  const rise = Math.min(3.9, w * 0.31),
    angle = Math.atan2(rise, w * 0.5);
  box(parent, colour, 0, h / 2, 0, w, h, l);
  box(parent, stone, 0, -0.55, 0, w + 0.18, 2, l + 0.18);
  for (const side of [-1, 1]) {
    for (const [dy, c] of [
      [0, slate],
      [0.24, white],
    ])
      box(
        parent,
        c,
        (side * w) / 4,
        h + rise * 0.5 + dy,
        0,
        Math.hypot(w / 2, rise) + 0.9,
        0.27,
        l + 1.25,
      ).rotation.z = -side * angle;
    for (let j = 0; j < 6; j++)
      box(
        parent,
        colour,
        0,
        h + (rise * (j + 0.5)) / 6,
        side * (l / 2 - 0.13),
        w * (1 - j / 6),
        rise / 6,
        0.25,
      );
    for (let sideWall = 0; sideWall < 2; sideWall++) {
      const face = group(
        parent,
        sideWall ? (side * w) / 2 : 0,
        0,
        sideWall ? 0 : (side * l) / 2,
      );
      face.rotation.y = sideWall ? (side * PI) / 2 : side === 1 ? 0 : PI;
      const width = sideWall ? l : w,
        n = Math.max(1, Math.floor(width / 3.2));
      for (let i = 0; i < n; i++)
        for (let floor = 0; floor < (school ? 2 : 1); floor++) {
          const x = ((i + 0.5) / n - 0.5) * width;
          const door = !sideWall && i === Math.floor(n / 2) && !floor;
          const y = door ? 1.32 : 2.08 + floor * 3;
          box(face, timber, x, y, 0.04, 1.53, door ? 2.65 : 1.75, 0.12);
          box(
            face,
            door ? 0xa16441 : 0x51637a,
            x,
            y,
            0.12,
            1.29,
            door ? 2.42 : 1.52,
            0.07,
          );
          box(face, white, x, door ? 2.78 : y - 0.85, 0.21, 1.7, 0.14, 0.4);
          if (!door) box(face, 0xf6e1bf, x, y, 0.18, 0.1, 1.55, 0.07);
        }
    }
  }
  box(parent, timber, w * 0.26, h + rise * 0.7, -l * 0.24, 0.88, 3.8, 0.92);
  box(
    parent,
    white,
    w * 0.26,
    h + rise * 0.7 + 1.9,
    -l * 0.24,
    1.09,
    0.24,
    1.14,
  );
  if (school) {
    const porch = group(parent, 0, 0, l / 2);
    box(porch, 0xc18a50, 0, 3.8, 1.2, 6, 0.45, 3);
    box(porch, white, 0, 4.1, 1.2, 6.3, 0.22, 3.2);
    for (const side of [-1, 1])
      box(porch, timber, side * 2.6, 1.9, 2.4, 0.4, 3.8, 0.4);
    for (let j = 0; j < 3; j++)
      box(porch, stone, 0, 0.12 * j, 3 - j * 0.36, 6, 0.25, 0.7);
  }
}
export function valley(t: Track, fixed: Obj, random: () => number) {
  const route = t.mappedDrive!;
  const place = (d: number, x: number, h = 0) =>
    group(fixed, x, t.ground(x, d) + h, -d);
  const lots: number[][] = [];
  const palette = [0xffe6bc, 0xdb9d7c, 0xecdbc9, 0xc9d2cd, 0xf5c883];
  for (const [s, r, w, l, angle] of buildings) {
    const d = route.station(s),
      school = s === 10714;
    const radius = Math.hypot(w, l) / 2,
      side = sign(r) || 1;
    const x = side * Math.max(abs(r), 7.3 + radius);
    if (
      abs(x) > 38 ||
      (!route.full &&
        lots.some(
          ([a, b, c]) => Math.hypot(a - d, b - x) < 0.86 * (c + radius),
        ))
    )
      continue;
    const p = t.point(x, d);
    let overlaps = false;
    for (
      let k = Math.max(0, Math.floor(d) - 55);
      k < Math.min(t.length, d + 55);
      k += 2
    ) {
      const f = t.frames[k],
        dx = f.x - p.x,
        dz = f.z - p.z,
        rot = angle - t.heading(d);
      if (
        Math.abs(dx * cos(rot) - dz * sin(rot)) < w / 2 + 5.6 &&
        Math.abs(dx * sin(rot) + dz * cos(rot)) < l / 2 + 5.6
      )
        overlaps = true;
    }
    if (overlaps && !school) continue;
    const a = place(d, x);
    // Foundations sit on the plot rather than following the outer embankment.
    a.position.y = t.height(d) + 0.3 + t.mappedDrive!.shoulder(d, x);
    a.rotation.y = angle;
    cottage(
      a,
      w,
      l,
      school ? 0xf8d499 : palette[Math.abs(s) % palette.length],
      school,
    );
    lots.push([d, x, radius]);
    if (school) {
      // A low boundary and paired masonry posts leave the school visible above it.
      for (const k of [-1, 1]) {
        const pier = place(d + 4 * k, 8);
        box(pier, stone, 0, 1.02, 0, 0.85, 2.1, 0.85);
        box(pier, white, 0, 2.14, 0, 1.08, 0.22, 1.08);
        const wing = place(d + 10 * k, 8);
        box(wing, stone, 0, 0.42, 0, 0.57, 0.84, 11.4);
        box(wing, white, 0, 0.91, 0, 0.7, 0.14, 11.4);
      }
    }
    if (s < 1600 || s > 10730) {
      const length = Math.min(11, Math.max(4, l));
      const fence = place(d, side * 6.7);
      for (let j = 0; j < 2; j++)
        box(fence, timber, 0, 0.45 + 0.54 * j, 0, 0.14, 0.16, length);
      for (let j = 0; j <= length; j += 1.35)
        box(
          fence,
          j === 0 ? stone : brown,
          0,
          0.61,
          j - length / 2,
          0.22,
          1.38,
          0.21,
        );
      fence.rotation.x = Math.atan(t.grade(d));
    }
  }
  for (const [s, angle] of junctions) {
    const d = route.station(s);
    const a = place(d, 0);
    a.position.y = t.height(d);
    // Clip the branch at the shoulder and carry the parent grade across it.
    const side = sign(sin(angle)),
      edge = t.width(d) + 0.18;
    a.rotation.x = Math.atan(t.grade(d));
    const arm = group(
      a,
      side * edge,
      t.ground(side * edge, d) - a.position.y,
      0,
    );
    arm.rotation.y = (-side * PI) / 2;
    box(arm, 0x8293a3, 0, 0.135, -5.5, 4.1, 0.29, 11);
    for (const k of [-1, 1])
      box(arm, white, k * 2.35, 0.27, -5.6, 0.59, 0.33, 11);
    const branch = group(arm, 0, 0, -10.9);
    branch.rotation.y = (side * PI) / 2 - angle;
    box(branch, 0x8293a3, 0, 0.13, -3.9, 4.1, 0.29, 9);
  }
  for (let d = -18; d < t.length + 35; d += 5) {
    const mask = t.woods[d] || 0;
    for (const side of [-1, 1]) {
      const near = mask & (side < 0 ? 1 : 2),
        far = mask & (side < 0 ? 4 : 8);
      if (d % 35 === 2) {
        const post = place(d, side * 5.65);
        box(post, white, 0, 0.57, 0, 0.14, 1.14, 0.18);
        box(post, 0x293449, 0, 0.88, 0, 0.16, 0.29, 0.2);
        box(post, -0xffb546, 0, 0.88, 0.11, 0.11, 0.1, 0.04);
      }
      for (let row = 0; row < 2; row++) {
        const dense = row ? far : near;
        if (!dense && random() > 0.066) continue;
        const x = side * (row ? 19 + random() * 11 : 9 + random() * 7);
        if (lots.some(([a, b, r]) => Math.hypot(a - d, b - x) < r + 2))
          continue;
        const tree = place(d, x, -0.32);
        const h = (dense ? 8 : 5) + random() * 6;
        cyl(tree, timber, 0, h * 0.22, 0, 0.27, h * 0.46);
        if (!dense) {
          for (const i of [-1, 1])
            cyl(tree, brown, i, h * 0.47, 0, 0.15, h * 0.45).rotation.z =
              -i * 0.53;
          ball(tree, white, 0, h * 0.69, 0, 2.3, 1.6, 2.1);
        } else
          for (let i = 0; i < 3; i++) {
            const y = h * (0.4 + i * 0.2),
              w = h * (0.26 - 0.034 * i);
            peak(tree, i ? 0x235350 : 0x163948, 0, y, 0, w, h * 0.48);
            peak(tree, white, 0, y + 0.61, 0, w * 0.9, h * 0.44);
          }
      }
    }
  }
  // Mapped Stará škola trailhead on the left of the final bend.
  const trailhead = place(t.length - 12, -12.1);
  trailhead.rotation.y = 0.35;
  box(trailhead, 0x8996a9, 0, -0.08, 0, 9, 0.29, 10);
  for (const x of [-2, 1.9]) {
    const board = group(trailhead, x, 0.04, -4);
    for (const k of [-1, 1])
      box(board, timber, k * 1.27, 1.48, 0, 0.19, 3.04, 0.2);
    box(board, brown, 0, 2, 0, 2.7, 1.8, 0.24);
    box(board, 0xf5edce, 0, 2, 0.14, 2.39, 1.48, 0.06);
    for (let i = 0; i < 5; i++) {
      box(
        board,
        i === 1 ? 0x447e76 : 0x9bba8c,
        0.25 * sin(i * 3 + x),
        1.6 + i * 0.21,
        0.19,
        1.55 + 0.38 * sin(i),
        0.18,
        0.03,
      );
    }
    for (const k of [-1, 1]) {
      box(board, timber, k * 0.79, 3.25, 0, 1.78, 0.23, 0.88).rotation.z =
        -k * 0.32;
      box(board, white, k * 0.79, 3.41, 0, 1.87, 0.14, 0.95).rotation.z =
        -k * 0.32;
    }
  }
  const pointer = place(t.length - 17, -7.3);
  cyl(pointer, 0xb7bdca, 0, 1.94, 0, 0.085, 3.88);
  for (const k of [-1, 1]) {
    box(pointer, 0xffdc5c, k * 0.44, 2.9 + k * 0.23, 0, 1.32, 0.33, 0.13);
    box(pointer, 0xbc3c30, k * 0.95, 2.9 + k * 0.23, 0.08, 0.19, 0.18, 0.04);
  }
  for (const [offset, x] of [
    [145, 8],
    [111, 7],
    [79, 7],
    [62, -7],
    [39, 7],
    [25, -9],
  ]) {
    const pole = place(t.length - offset, x);
    cyl(pole, stone, 0, 3.8, 0, 0.15, 7.7);
    box(pole, 0x414860, 0, 7.37, 0, 1.92, 0.1, 0.15);
    for (const k of [-1, 0, 1])
      cyl(pole, white, k * 0.78, 7.53, 0, 0.075, 0.22);
  }
  // The village edge, woodland entrance and upper clearing retain their
  // original stations on both versions.
  for (const s of [1540, 3220, 8880]) {
    const d = route.station(s);
    for (const side of [-1, 1]) {
      if (s === 1540) {
        const a = place(d, side * 7);
        cyl(a, stone, 0, 3, 0, 0.13, 6);
        box(a, timber, 0, 5.6, 0, 2, 0.19, 0.23);
      } else if (s === 3220) {
        for (let j = 0; j < 7; j++)
          ball(
            place(d + 3 * j, side * 8.6),
            white,
            0,
            0.36,
            0,
            1.43,
            0.88,
            2.45,
          );
      } else if (side === -1) {
        for (let j = 0; j < 9; j++) {
          const a = place(d + j * 4, side * 5.85);
          box(a, stone, 0, 0.58, 0, 0.18, 1.15, 0.22);
          box(a, 0xb7bdca, 0, 0.93, 0, 0.18, 0.28, 4.25).rotation.x = Math.atan(
            t.grade(d + j * 4),
          );
        }
      }
    }
  }
  // Snow-capped backdrop outside the playable corridor.
  for (let d = 0; d < t.length; d += 110)
    for (const side of [-1, 1]) {
      const x = side * 112;
      if (!t.sceneryFits(x, d, 56)) continue;
      const a = place(d, x);
      a.position.y = t.height(d) - 9;
      const h = 45 + random() * 61;
      mountain(a, 0, -h * 0.5, 0, 64, h, d * side);
    }
}
