import * as T from "three";
import {
  group,
  box,
  cyl,
  ball,
  gift,
  peak,
  label,
  gold,
  white,
  dark,
  red,
  type Obj,
} from "./models.ts";
import { batch } from "./world.ts";
import { paints, trailers, type Tow, type TowPose } from "./trailers.ts";
import type { Run } from "./rally.ts";
const { cos, sin, PI, min, max } = Math;
const iron = 0x465269,
  silver = 0xb6c8d6,
  wood = 0xb97943,
  pine = 0x127154,
  straw = 0xe6a944;
const smooth = (t: number) => {
  const a = min(1, max(0, t));
  return a * a * (3 - 2 * a);
};
function rod(
  p: Obj,
  color: number,
  x: number,
  y: number,
  z: number,
  r: number,
  len: number,
) {
  const a = cyl(p, color, x, y, z, r, len);
  a.rotation.z = PI / 2;
  return a;
}
function beam(
  a: T.Mesh,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
) {
  a.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  a.scale.y = Math.hypot(ax - bx, ay - by, az - bz);
  a.quaternion.setFromUnitVectors(
    up,
    delta.set(bx - ax, by - ay, bz - az).normalize(),
  );
}
const up = new T.Vector3(0, 1, 0),
  delta = new T.Vector3();
function wheel(p: Obj, side: number, rim: number) {
  const hub = group(p);
  const part = new T.Group();
  rod(part, 0x151b29, 0, 0, 0, 0.6, 0.39);
  rod(part, 0x242b3c, side * 0.17, 0, 0, 0.55, 0.105);
  rod(part, silver, side * 0.235, 0, 0, 0.365, 0.066);
  rod(
    part,
    [0x872d25, 0xfbc740, 0x293d53][rim],
    side * 0.259,
    0,
    0,
    0.304,
    0.06,
  );
  rod(part, iron, side * 0.29, 0, 0, 0.126, 0.095);
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 9;
    const tread = group(part);
    tread.rotation.x = a;
    for (const j of [-1, 1])
      box(tread, 0x212837, j * 0.105, 0.6, 0, 0.24, 0.084, 0.093).rotation.y =
        j * 0.39;
    if (i % 3 === 0)
      rod(part, silver, side * 0.3, 0.2 * cos(a), 0.2 * sin(a), 0.032, 0.046);
  }
  batch(part, hub);
  return hub;
}
function makeCargo(p: Obj, index: number, i: number) {
  const a = group(p),
    m = new T.Group();
  if (index === 0) {
    const h = group(m);
    gift(h, [0x167768, red, 0x4365c9][i]);
    h.scale.set(0.84, [1.15, 0.88, 1.28][i], 0.88);
    for (let j = 0; j < 5; j++)
      ball(m, -white, -0.24 + 0.12 * j, 0.34 + (j % 2) * 0.24, 0.449, 0.028);
  } else if (index === 1) {
    rod(m, straw, 0, 0.84, 0, 0.84, 1.96);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++)
        rod(
          m,
          j % 2 ? 0xe5ae42 : 0xf5c963,
          side * (0.98 + j * 0.004),
          0.84,
          0,
          0.8 - j * 0.146,
          0.02,
        );
      rod(m, 0x97633d, side * 0.56, 0.84, 0, 0.852, 0.045);
    }
  } else if (index === 2) {
    const r = i === 2 ? 0.475 : 0.5;
    cyl(m, 0x79432b, 0, r, 0, r, 4.1).rotation.x = PI / 2;
    for (let j = 0; j < 10; j++)
      box(
        m,
        j % 2 ? 0x573228 : 0xa76136,
        sin(j * 0.628) * r,
        r + cos(j * 0.628) * r,
        0,
        0.066,
        0.054,
        3.8,
      );
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++)
        cyl(
          m,
          j % 2 ? 0xe7b177 : 0xffce88,
          0,
          r,
          side * (2.05 + j * 0.006),
          r * 0.92 - j * 0.119,
          0.03,
        ).rotation.x = PI / 2;
  } else {
    box(m, 0x9b7856, 0, 0.33, 0, 2.2, 0.65, 3.28);
    for (let j = 0; j < 145; j++) {
      const z = sin(j * 3.79) * 1.4,
        x = cos(j * 7.82) * 0.89;
      const y =
        0.63 + 0.42 * cos(z * 0.91) * cos(x * 1.58) + 0.08 * sin(j * 0.64);
      ball(
        m,
        [0x967558, 0xb39067, 0x826850, 0xca9e66][j % 4],
        x,
        y,
        z,
        0.19,
        0.15,
        0.23,
      );
    }
  }
  batch(m, a);
  return a;
}
function elf(root: Obj) {
  const e = group(root);
  ball(e, pine, 0, 0.73, 0, 0.4, 0.52, 0.32);
  ball(e, 0xffc18f, 0, 1.34, 0, 0.42, 0.41, 0.38);
  for (const side of [-1, 1]) {
    ball(e, dark, side * 0.147, 1.39, 0.345, 0.038, 0.06, 0.035);
    ball(e, red, side * 0.385, 0.92, 0.35, 0.115);
    ball(e, dark, side * 0.17, 0.14, 0.065, 0.165, 0.135, 0.215);
  }
  ball(e, red, 0, 1.27, 0.39, 0.062);
  peak(e, pine, 0, 1.89, 0, 0.465, 0.81);
  cyl(e, white, 0, 1.58, 0, 0.45, 0.135);
  ball(e, red, 0, 2.29, 0, 0.115);
  return e;
}
// Each animated assembly is separate. Batch the fixed pieces in local space.
const gritShape = new T.DodecahedronGeometry(1),
  gritMaterial = new T.MeshStandardMaterial({ roughness: 1 }),
  grain = new T.Object3D();
export function wagon(parent: Obj, option: Tow) {
  const index = option.index,
    s = trailers[index],
    style = option.style,
    paint = paints[style.paint];
  const root = group(parent),
    chassis = new T.Group(),
    suspension = group(root),
    bed = group(suspension, 0, 0.69, s.length + s.deck / 2),
    body = new T.Group();
  const L = s.length,
    D = s.deck,
    tail = L + D / 2;
  const gate = group(bed),
    ram = cyl(suspension, silver, 0, 0, 0, 0.079, 1);
  ram.visible = index === 3;
  const wheels = [wheel(root, -1, style.rim), wheel(root, 1, style.rim)];
  const springs: T.Mesh[] = [];
  const axle = rod(root, iron, 0, -0.12, L, 0.103, 2.27);
  for (const j of [-1, 1]) {
    const bar = box(chassis, iron, 0, 0, 0, 0.145, 1, 0.145);
    beam(bar, j * 0.05, 0, 0, j * 0.84, 0.31, L - D / 2 + 0.24);
    box(chassis, iron, j * 0.79, 0.35, L, 0.21, 0.23, D + 0.22);
    const spring = cyl(root, 0xe39c30, j * 0.86, 0.12, L, 0.088, 0.54);
    springs.push(spring);
    box(chassis, dark, j * 1.11, 0.598, L, 0.5, 0.083, 1.46);
    box(chassis, paint, j * 1.11, 0.65, L, 0.52, 0.065, 1.43);
    for (const side of [-1, 1])
      box(
        chassis,
        paint,
        j * 1.11,
        0.48,
        L + side * 0.813,
        0.49,
        0.08,
        0.42,
      ).rotation.x = side * 1.04;
    box(chassis, dark, j * 0.95, 0.28, tail + 0.07, 0.47, 0.29, 0.145);
    box(chassis, -0xff4029, j * 0.91, 0.31, tail + 0.151, 0.27, 0.15, 0.044);
    box(chassis, -gold, j * 1.12, 0.31, tail + 0.151, 0.105, 0.15, 0.044);
    for (let k = 0; k < 6; k++) {
      const z = -0.21 - ((D - 0.42) * k) / 5;
      box(
        body,
        k % 2 ? silver : gold,
        j * 1.225,
        -0.021,
        z,
        0.038,
        0.092,
        0.29,
      );
    }
  }
  box(chassis, iron, 0, 0.33, tail, 2.46, 0.21, 0.17);
  box(chassis, silver, 0, 0.06, 0.38, 0.28, 0.21, 0.68);
  for (let j = 0; j < 6; j++)
    box(chassis, dark, 0, 0.09, 0.43 + 0.07 * j, 0.31, 0.16, 0.03);
  batch(chassis, root);
  const plate = label(
    suspension,
    "JURKO • 0" + (index + 1),
    0.29,
    tail + 0.132,
    1.04,
  );
  box(body, paint, 0, 0, -D / 2, 2.43, 0.2, D);
  for (let i = 0; i < 10; i++)
    box(
      body,
      i % 2 ? wood : 0xce9356,
      0,
      0.118,
      (-(i + 0.5) * D) / 10,
      2.26,
      0.058,
      D / 10 - 0.019,
    );
  for (const side of [-1, 1]) {
    if (index === 0 || index === 3) {
      const high = index === 0 ? 0.73 : 1.04;
      for (let k = 0; k < 3; k++)
        box(
          body,
          paint,
          side * 1.156,
          0.15 + (high * (k + 0.5)) / 3,
          -D / 2,
          0.12,
          high / 3 - 0.016,
          D,
        );
      for (let k = 0; k < 4; k++) {
        const z = -0.086 - ((D - 0.172) * k) / 3;
        box(
          body,
          index === 3 ? paint : gold,
          side * 1.223,
          0.14 + high / 2,
          z,
          0.074,
          high + 0.11,
          0.088,
        );
        ball(body, silver, side * 1.26, 0.23, z, 0.04);
      }
      box(body, silver, side * 1.16, 0.16 + high, -D / 2, 0.159, 0.059, D);
      if (side === -1)
        box(body, paint, 0, 0.15 + high / 2, -D + 0.047, 2.26, high, 0.1);
      else {
        box(gate, paint, 0, 0.13 + high / 2, 0, 2.31, high, 0.124);
        for (const j of [-1, 1]) {
          box(gate, gold, j * 0.98, 0.14 + high / 2, 0.078, 0.073, high, 0.075);
          rod(gate, silver, j * 0.76, 0.089, 0, 0.083, 0.32);
        }
      }
    } else {
      for (const z of [-D * 0.18, -D * 0.82]) {
        const h = index === 2 ? 2.16 : 0.79;
        box(
          body,
          index === 2 ? paint : iron,
          side * 1.115,
          0.1 + h / 2,
          z,
          0.127,
          h,
          0.133,
        );
        box(body, white, side * 1.115, h + 0.056, z, 0.134, 0.17, 0.14);
        box(body, iron, side * 1.11, 0.21, z, 0.21, 0.3, 0.28);
      }
      if (index === 1)
        for (const z of [-D * 0.25, -D * 0.75])
          for (const j of [-1, 1])
            box(body, wood, 0, 0.19, z + j * 0.56, 2.05, 0.14, 0.18);
    }
    if (style.lights)
      for (let k = 0; k < 5; k++)
        ball(
          body,
          -0xffba39,
          side * 1.249,
          0.055,
          -0.26 - ((D - 0.52) * k) / 4,
          0.061,
        );
  }
  if (style.festive) {
    for (let j = -9; j <= 9; j++) {
      const x = j * 0.108,
        y = 0.14 + 0.25 * x * x;
      ball(gate, 0x095945, x, y, 0.15, 0.124);
      if (j % 2 === 0) ball(gate, j % 4 ? -gold : -red, x, y, 0.26, 0.061);
    }
    box(gate, red, 0, 0.15, 0.3, 0.38, 0.11, 0.08);
    box(gate, red, 0, 0.15, 0.31, 0.13, 0.31, 0.08);
  }
  batch(body, bed);
  const loads = Array.from({ length: [3, 2, 3, 1][index] }, (_, i) =>
    makeCargo(bed, index, i),
  );
  const shadows = wheels.map(() =>
    ball(root, 0x293143, 0, -0.736, L, 0.29, 0.022, 0.5),
  );
  const helper = group(root),
    worker = index === 0 ? elf(helper) : null;
  const boom = box(helper, 0xec9426, 0, 0, 0, 0.2, 1, 0.17),
    rope = cyl(helper, iron, 0, 0, 0, 0.044, 1);
  const fork = group(helper);
  if (index === 2) {
    for (const j of [-1, 1])
      box(fork, gold, j * 0.52, -0.35, 0, 0.117, 0.9, 0.16).rotation.z =
        j * 0.32;
    box(fork, iron, 0, 0, 0, 1.2, 0.19, 0.28);
  } else {
    box(fork, iron, 0, -0.09, 0, 1.7, 0.12, 1.66);
    box(fork, paint, 1, 0.24, 0, 0.13, 0.84, 1.65);
  }
  if (!worker) {
    const base = group(helper, 4.25, -0.76, L);
    box(base, 0xe48721, 0, 0.69, 0, 1.72, 0.87, 2.1);
    box(base, 0x235067, 0.32, 1.62, 0, 1.13, 1.17, 1.56);
    box(base, gold, 0.32, 2.24, 0, 1.31, 0.16, 1.75);
    for (const side of [-1, 1]) {
      box(base, iron, 0.32, 1.65, side * 0.73, 0.084, 1.16, 0.11);
      box(base, iron, 0.32, 1.35, side * 0.784, 1.16, 0.08, 0.07);
      box(base, -white, 0.78, 1.03, side * 0.95, 0.31, 0.16, 0.28);
      box(base, dark, -0.1, 0.64, side * 1.06, 1.42, 0.26, 0.061);
      for (const end of [-1, 1])
        rod(base, silver, end * 0.72, 0.5, side * 1.057, 0.195, 0.065);
    }
    cyl(base, dark, 0.72, 2.39, 0.38, 0.15, 0.13);
    ball(base, -gold, 0.72, 2.53, 0.38, 0.127);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        rod(base, dark, i * 0.68, 0.5, j * 0.84, 0.48, 0.42);
  }
  const chips =
    index === 3 ? new T.InstancedMesh(gritShape, gritMaterial, 160) : undefined;
  if (chips) {
    chips.frustumCulled = false;
    root.add(chips);
    const c = new T.Color();
    for (let i = 0; i < chips.count; i++)
      chips.setColorAt(
        i,
        c.setHex([0x875639, 0xd19357, 0xffcf97, 0xac8861][i % 4]),
      );
  }
  function draw(
    p: TowPose,
    loaded: boolean,
    phase = 0,
    u = 0,
    air = false,
    delivered = 0,
    share = 1,
  ) {
    root.position.set(p.x, p.y, p.z);
    root.rotation.set(p.pitch, -p.yaw, p.roll, "YXZ");
    suspension.position.y = -p.sag;
    axle.position.y = -0.12 + (p.l + p.r) / 2;
    axle.rotation.y = 0;
    axle.rotation.z = PI / 2 + Math.atan2(p.r - p.l, 2.24);
    wheels.forEach((wheel, i) => {
      const dy = i ? p.r : p.l,
        side = i * 2 - 1;
      wheel.position.set(side * 1.12, -0.12 + dy, L);
      wheel.rotation.x = p.spin;
      shadows[i].visible = !air;
      shadows[i].position.set(side * 1.12, -0.735 + dy, L);
      springs[i].scale.y = 0.49 - dy;
      springs[i].position.y = 0.12 + dy * 0.5;
    });
    const tilt = index === 3 && phase === 2 ? sin(PI * u) ** 1.35 : 0;
    bed.rotation.x = tilt * 0.73;
    if (ram.visible)
      beam(
        ram,
        0,
        0.21,
        L - 1,
        0,
        0.6 + D * 0.68 * sin(bed.rotation.x),
        tail - D * 0.68 * cos(bed.rotation.x),
      );
    gate.rotation.x =
      index === 3
        ? tilt * 1.67
        : index === 0 && phase
          ? 1.63 * smooth(u * 7) * smooth((1 - u) * 7)
          : 0;
    helper.visible = !!phase && !(index === 3 && phase === 2);
    boom.visible = rope.visible = fork.visible = !worker;
    for (let i = 0; i < loads.length; i++) {
      const a = loads[i],
        n = loads.length;
      // Multi-stop contracts leave the remaining packages on the deck.
      const removed = Math.round(n * delivered);
      const portion = Math.round(n * (delivered + share)) - removed;
      const step =
        phase === 2 ? removed + u * portion - (n - 1 - i) : u * n - i;
      const f = phase === 1 ? 1 - smooth(step) : phase === 2 ? smooth(step) : 0;
      a.visible = phase ? f < 1 : loaded && (index === 3 || i < n - removed);
      const x = index === 2 ? (i === 2 ? 0 : i === 0 ? -0.51 : 0.51) : 0;
      const z =
        index === 2 || index === 3
          ? -D / 2
          : (-(D - 0.55) * (n - i - 0.5)) / n - 0.275;
      const high = sin(f * PI);
      a.position.set(
        x + f * 3.65,
        0.15 +
          (index === 2 && i === 2 ? 0.91 : 0) +
          high * (index === 2 ? 2.65 : 1.54) -
          0.34 * f,
        z,
      );
      if (index === 3) {
        if (phase === 2) {
          // Retreat down the bed in local coordinates. Only separated grains cross the lip.
          const left = 1 - delivered - share * smooth((u - 0.18) * 1.85);
          a.visible = left > 0.001;
          a.scale.set(1, Math.sqrt(left), left);
          a.position.set(0, 0.15, -D * 0.5 * left);
        } else {
          a.scale.set(1, Math.sqrt(1 - delivered), 1 - delivered);
          a.position.z *= 1 - delivered;
        }
      }
      if (step >= 0 && step <= 1 && helper.visible) {
        const cx = a.position.x,
          cy = a.position.y + 0.69 - p.sag,
          cz = a.position.z + tail;
        if (worker) {
          worker.position.set(max(1.68, cx + 0.73), -0.76, cz);
          worker.rotation.y = -PI / 2;
          worker.position.y += 0.08 * absSin(u * 46);
        } else {
          const grab = cy + (index === 2 ? 1.17 : 0);
          fork.position.set(cx, grab, cz);
          beam(boom, 4.12, 1.23, L, cx, grab + 1.24, cz);
          beam(rope, cx, grab + 1.24, cz, cx, grab, cz);
        }
      }
    }
    if (chips) {
      chips.visible = phase === 2 && u > 0.15 && u < 0.84;
      if (chips.visible) {
        let n = 0;
        for (let i = 0; i < chips.instanceMatrix.count; i++) {
          const f = (u * 6 + i * 0.341) % 1,
            release = u - f / 6;
          if (release < 0.15 || release > 0.67) continue;
          const size = 0.07 + 0.061 * (1 + sin(i * 4.12));
          grain.position.set(
            sin(i * 2.76) * (0.85 + f * 0.32),
            0.92 - p.sag + 0.32 * cos(i * 4.1) - f * 0.46 - f * f * 1.06,
            tail + 0.09 + f * (1.42 + 0.37 * sin(i * 3.7)),
          );
          grain.scale.set(size, size * 0.81, size * 1.07);
          grain.rotation.set(i + f * 7, 0, i * 0.8);
          grain.updateMatrix();
          chips.setMatrixAt(n++, grain.matrix);
        }
        chips.count = n;
        chips.instanceMatrix.needsUpdate = true;
      }
    }
  }
  return {
    root,
    draw,
    option,
    dispose() {
      root.removeFromParent();
      root.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      plate.geometry.dispose();
      plate.material.map?.dispose();
      plate.material.dispose();
    },
  };
}
function absSin(t: number) {
  return Math.abs(sin(t));
}

export function loadingBays(root: Obj, r: Run) {
  const job = r.job!,
    tr = r.track;
  // Warm work lights stay local to each bay, preserving the village blackout.
  const work = new T.PointLight(0xffdfab, 0, 17, 2);
  if (tr.spec.sky === 3) root.add(work);
  const pads = [job.spec.from + 12, job.spec.to].map((d, i) => {
    const q = tr.point(0, d),
      zone = group(root, q.x, tr.ground(0, d), q.z);
    zone.rotation.set(Math.atan(tr.grade(d)), -q.a, 0, "YXZ");
    const marks = group(zone);
    for (const side of [-1, 1]) {
      const x = side * (tr.width(d) - 0.55);
      for (let n = 0; n < 8; n++)
        box(marks, -gold, x, 0.235, n * 2.35 - 4, 0.16, 0.068, 1.76);
      cyl(marks, 0x1b716c, x, 1.08, -5, 0.127, 2.16);
      ball(marks, -gold, x, 2.23, -5, 0.201);
      for (let n = 0; n < 5; n++)
        box(marks, white, x, 0.27 + n * 0.41, -5, 0.27, 0.146, 0.26);
    }
    const beacon = group(marks, 0, 3.7, -4);
    for (const j of [-1, 1])
      box(beacon, -gold, j * 0.41, 0, 0, 0.98, 0.25, 0.3).rotation.z = j * 0.55;
    const stall = group(zone, -tr.width(d) - 1.8, 0, 3);
    box(stall, 0x82452a, 0, 1.4, 0, 3.3, 2.8, 5.4);
    for (let j = 0; j < 6; j++)
      box(stall, 0x995634, 1.66, j * 0.46 + 0.22, 0, 0.15, 0.36, 5.4);
    for (const sign of [-1, 1])
      box(stall, white, 0.87 * sign, 3.22, 0, 2.38, 0.26, 6).rotation.z =
        -sign * 0.48;
    const windows = [];
    for (const z of [-1.57, 0, 1.57]) {
      box(stall, dark, 1.76, 1.7, z, 0.14, 1.18, 1.03);
      windows.push(box(stall, -gold, 1.84, 1.7, z, 0.084, 0.96, 0.78));
      box(stall, white, 1.92, 1.17, z, 0.23, 0.12, 1.06);
    }
    const pile = group(zone, 0, 0, 9);
    if (i === 1 && job.index === 3)
      for (let n = 0; n < 8; n++)
        ball(
          pile,
          0xb69b77,
          sin(n * 2) * 0.75,
          0.28,
          cos(n * 5) * 0.67,
          0.88,
          0.57,
          0.84,
        );
    return { marks, beacon, windows, pile, d, zone };
  });
  return (time: number, reduced: boolean) =>
    pads.forEach((a, i) => {
      if (
        (Math.abs(r.d - pads[0].d) <= Math.abs(r.d - pads[1].d) ? 0 : 1) ===
          i &&
        work.parent
      ) {
        const distance = tr.metric(a.d) * Math.abs(r.d - a.d);
        work.intensity = 146 * smooth((35 - distance) / 19);
        a.zone.localToWorld(work.position.set(1.7, 6.6, 8.35));
      }
      a.marks.visible = !r.outcome && i === Number(job.loaded);
      a.beacon.position.y = 3.72 + (reduced ? 0 : sin(time * 2.4) * 0.25);
      a.windows.forEach(
        (w, k) =>
          (w.visible =
            !i ||
            r.outcome === "win" ||
            (job.phase === 2 && job.progress > (k + 0.5) / 3)),
      );
      if (i && job.index === 3) {
        if (job.phase === 2) {
          const p = r.tow!.current,
            l = job.spec.length + job.spec.deck * 0.5 + 1.3;
          a.zone.worldToLocal(
            a.pile.position.set(
              p.x - l * sin(p.yaw),
              p.y - 0.76,
              p.z + l * cos(p.yaw),
            ),
          );
          a.pile.position.y = 0.05;
        }
        a.pile.scale.setScalar(
          r.outcome === "win"
            ? 1
            : job.phase === 2
              ? max(0.001, smooth((job.progress - 0.22) * 1.9))
              : 0.001,
        );
      }
    });
}
