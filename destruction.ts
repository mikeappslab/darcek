import * as T from "three";
import { snowman } from "./models.ts";
import { height, stops } from "./trails.ts";
import { chassis } from "./content.ts";
import { bladePoint } from "./plough.ts";
import type { Run } from "./rally.ts";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Cottages are built from courses of staggered timber, with a separate
// support test for each half of the pitched roof. One draw per cottage.
export function cottageFrame(
  scene: T.Scene,
  x: number,
  z: number,
  yaw: number,
  paint: number,
) {
  const origin = new T.Vector3(x, height(x, z), z);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const parts: {
    pos: T.Vector3;
    size: T.Vector3;
    turn: number;
    roof: number;
    wall: boolean;
    color: number;
    velocity?: T.Vector3;
    spin: number;
    angle: number;
    rest: boolean;
  }[] = [];
  function add(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roof = 0,
    turn = 0,
    wall = false,
  ) {
    parts.push({
      pos: new T.Vector3(x, y, z),
      size: new T.Vector3(w, h, d),
      turn,
      roof,
      wall,
      color,
      spin: 0,
      angle: 0,
      rest: false,
    });
  }
  const wood = 0x713729,
    white = 0xfaffff;
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = 0.39 + i * 0.77;
      for (let j = 0; j < 5; j++) {
        const stagger = i % 2 ? 0.36 : 0;
        const a = j === 0 ? -4 : -4 + 1.6 * j + stagger;
        const b = j === 4 ? 4 : -4 + 1.6 * (j + 1) + stagger;
        const color = i === 0 ? wood : paint;
        add(color, (a + b) / 2, y, sign * 3.34, b - a, 0.775, 0.34, 0, 0, true);
        add(
          color,
          sign * 3.84,
          y,
          (a + b) * 0.395,
          0.35,
          0.775,
          (b - a) * 0.79,
          0,
          0,
          true,
        );
      }
    }
    for (const dx of [-2.4, 2.4]) {
      add(wood, dx, 2.1, sign * 3.55, 1.9, 1.93, 0.16);
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          add(
            0xffcc79,
            dx + i * 0.397,
            2.1 + j * 0.4,
            sign * 3.65,
            0.69,
            0.696,
            0.075,
          );
      add(white, dx, 1.12, sign * 3.65, 2.06, 0.17, 0.4);
    }
    add(wood, sign * 3.94, 1.93, sign * 3.4, 0.235, 3.87, 0.42);
    add(wood, sign * 4.04, 2.1, 1, 0.2, 1.96, 1.9);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        add(
          0xffcc79,
          sign * 4.153,
          2.1 + i * 0.4,
          1 + j * 0.4,
          0.057,
          0.69,
          0.69,
        );
    add(white, sign * 4.1, 1.12, 1, 0.4, 0.18, 2);
    // Gold diamond marks the training cottages from either approach.
    add(wood, 0, 4.84, sign * 3.56, 1, 1, 0.16, sign, Math.PI / 4);
    add(0xffbf22, 0, 4.84, sign * 3.66, 0.77, 0.77, 0.08, sign, Math.PI / 4);
    add(white, 0, 4.84, sign * 3.72, 0.38, 0.38, 0.08, sign, Math.PI / 4);
    for (let k = 0; k < 6; k++) {
      const w = 4 - k * 0.62;
      add(paint, (sign * w) / 2, 4.03 + k * 0.36, 0, w, 0.37, 6.98, sign);
      add(
        wood,
        sign * 2.18,
        4.88,
        (k - 2.5) * 1.45,
        5.51,
        0.39,
        1.46,
        sign,
        -sign * 0.53,
      );
      add(
        white,
        sign * 2.18,
        5.24,
        (k - 2.5) * 1.45,
        5.62,
        0.49,
        1.49,
        sign,
        -sign * 0.53,
      );
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.49 + 0.22;
      add(
        i % 2 ? 0xffbe24 : 0xe94339,
        sign * a,
        6.01 - a * 0.586,
        4.39,
        0.19,
        0.23,
        0.17,
        sign,
      );
    }
  }
  add(wood, 0, 1.37, 3.58, 1.7, 2.74, 0.22);
  add(0xffce34, 0.56, 1.28, 3.76, 0.18, 0.18, 0.17);
  add(wood, 2.55, 5.43, -1.7, 0.91, 3.4, 0.95, 1);
  add(white, 2.55, 7.15, -1.7, 1.11, 0.34, 1.12, 1);
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    parts.length,
  );
  mesh.position.copy(origin);
  mesh.rotation.y = yaw;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 22);
  scene.add(mesh);
  const pose = new T.Object3D();
  const rest = parts.map((p) => p.pos.clone());
  const support = parts
    .map((p, i) => ({ p, x: rest[i].x }))
    .filter(({ p }) => p.wall);
  const tilt = new T.Matrix4();
  let moving = false;
  function draw() {
    parts.forEach((p, i) => {
      pose.position.copy(p.pos);
      pose.rotation.set(p.angle * 0.65, p.angle * 0.37, p.turn + p.angle);
      pose.scale.copy(p.size);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  parts.forEach((p, i) => mesh.setColorAt(i, new T.Color(p.color)));
  draw();
  function reset() {
    parts.forEach((p, i) => {
      p.pos.copy(rest[i]);
      p.angle = 0;
      p.velocity = undefined;
      p.rest = false;
    });
    moving = false;
    draw();
  }
  function step(dt: number) {
    if (!moving) return;
    moving = false;
    for (const p of parts) {
      const v = p.velocity;
      if (!v || p.rest) continue;
      moving = true;
      v.y -= 13 * dt;
      p.pos.addScaledVector(v, dt);
      p.angle += p.spin * dt;
      // Project the rotating box onto the ground normal for corner contact.
      pose.rotation.set(p.angle * 0.65, p.angle * 0.37, p.turn + p.angle);
      const e = tilt.makeRotationFromEuler(pose.rotation).elements;
      const extent =
        0.5 *
        (Math.abs(e[1]) * p.size.x +
          Math.abs(e[5]) * p.size.y +
          Math.abs(e[9]) * p.size.z);
      const floor =
        height(x + c * p.pos.x + s * p.pos.z, z - s * p.pos.x + c * p.pos.z) -
        origin.y +
        extent;
      if (p.pos.y < floor && v.y < 0) {
        p.pos.y = floor;
        v.y *= -0.23;
        v.x *= 0.57;
        v.z *= 0.57;
        p.spin *= 0.48;
        if (v.y < 0.51) p.rest = true;
      }
    }
    draw();
  }
  function contains(X: number, Z: number, r: number, Y?: number) {
    const dx = X - x,
      dz = Z - z;
    if (dx * dx + dz * dz > (r + 7) ** 2) return;
    const u = c * dx - s * dz,
      w = s * dx + c * dz;
    for (const p of parts) {
      if (p.velocity || (Y === undefined && !p.wall)) continue;
      const du = u - p.pos.x,
        dw = w - p.pos.z;
      if (Math.abs(dw) > p.size.z / 2 + r) continue;
      if (Y === undefined) {
        if (Math.abs(du) < p.size.x / 2 + r) return p;
        continue;
      }
      const dy = Y - origin.y - p.pos.y,
        co = Math.cos(p.turn),
        si = Math.sin(p.turn);
      if (
        Math.abs(co * du + si * dy) < p.size.x / 2 + r &&
        Math.abs(co * dy - si * du) < p.size.y / 2 + r
      )
        return p;
    }
  }
  function strike(point: T.Vector3) {
    const hit = contains(point.x, point.z, 0.22, point.y);
    if (!hit) return false;
    const local = mesh.worldToLocal(point.clone());
    function fracture(p: (typeof parts)[number], collapse = false) {
      if (p.velocity) return;
      const v = p.pos.clone().sub(local).normalize();
      v.multiplyScalar(collapse ? 0.9 : 4 + Math.random() * 3);
      v.y = collapse ? -Math.random() * 2 : 2 + Math.random() * 4;
      p.velocity = v;
      p.spin = (Math.random() - 0.5) * (collapse ? 1.1 : 9);
      moving = true;
    }
    for (const p of parts)
      if (p === hit || p.pos.distanceToSquared(local) < 5.7) fracture(p);
    for (const sign of [-1, 1]) {
      const lost = support.filter(
        ({ p, x }) => p.velocity && sign * x >= 0,
      ).length;
      const brokenBeams = parts.filter(
        (p) => p.roof === sign && p.velocity && p.size.x > 4,
      ).length;
      if (lost >= 13 || brokenBeams >= 4) {
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          if (p.roof === sign || (!p.roof && sign * rest[i].x >= 0))
            fracture(p, true);
        }
      }
    }
    return true;
  }
  return { strike, contains, step, reset, mesh };
}

// Keep each intact figure to one draw. Reveal the separate parts only on impact.
function figure(color: number) {
  const man = snowman(new T.Group(), "friend", color);
  man.updateMatrixWorld(true);
  const parts: T.BufferGeometry[] = [];
  man.traverse((m) => {
    if (!(m instanceof T.Mesh)) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    for (const key of Object.keys(g.attributes))
      if (key !== "position" && key !== "normal") g.deleteAttribute(key);
    const colors = new T.BufferAttribute(
      new Float32Array(g.attributes.position.count * 3),
      3,
    );
    const { r, g: green, b } = m.material.color;
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, r, green, b);
    g.setAttribute("color", colors);
    parts.push(g);
  });
  const whole = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  whole.receiveShadow = true;
  return { man, whole };
}

export function snowTargets(
  scene: T.Scene,
  blocked: (x: number, z: number, r: number) => boolean,
) {
  const spots = [
    [0, 322],
    [-6, 301],
    [6, 290],
  ];
  for (const id of [2, 5, 8]) {
    const center = stops[id];
    let count = 0;
    for (let i = 0; i < 32 && count < 5; i++) {
      const angle = i * 2.4,
        radius = 8.5 + (i % 4) * 2;
      const x = center.x + Math.sin(angle) * radius,
        z = center.z + Math.cos(angle) * radius;
      if (
        blocked(x, z, 1.8) ||
        spots.some(([a, b]) => Math.hypot(a - x, b - z) < 3.5)
      )
        continue;
      spots.push([x, z]);
      count++;
    }
  }
  const styles = [0xe42534, 0x098978, 0x4556c4].map(figure);
  const targets = spots.map(([x, z], i) => {
    const style = styles[i % styles.length];
    const man = style.man.clone(),
      whole = style.whole.clone();
    scene.add(man, whole);
    man.position.set(x, height(x, z), z);
    whole.position.copy(man.position);
    const pieces = man.children.map((m) => ({
      m,
      start: m.position.clone(),
      q: m.quaternion.clone(),
      v: new T.Vector3(),
    }));
    return { man, whole, pieces, age: -1 };
  });
  function reset() {
    for (const t of targets) {
      t.age = -1;
      t.whole.visible = t.man.visible = false;
      for (const p of t.pieces) {
        p.m.position.copy(p.start);
        p.m.quaternion.copy(p.q);
      }
    }
  }
  function strike(p: T.Vector3) {
    for (const t of targets) {
      const base = t.man.position;
      if (
        t.age >= 0 ||
        p.y < base.y ||
        p.y > base.y + 3.3 ||
        (p.x - base.x) ** 2 + (p.z - base.z) ** 2 > 1.1
      )
        continue;
      t.age = 0;
      t.whole.visible = false;
      t.man.visible = true;
      for (const part of t.pieces) {
        part.v
          .set(Math.random() - 0.5, 0.6 + Math.random(), Math.random() - 0.5)
          .multiplyScalar(6);
      }
      return true;
    }
    return false;
  }
  function step(dt: number, eye: { x: number; z: number }) {
    for (const t of targets) {
      if (t.age < 0) {
        t.whole.visible =
          Math.hypot(eye.x - t.man.position.x, eye.z - t.man.position.z) < 115;
        continue;
      }
      if (!t.man.visible) continue;
      t.age += dt;
      if (t.age > 3) {
        t.man.visible = false;
        continue;
      }
      for (const { m, v } of t.pieces) {
        v.y -= 13 * dt;
        m.position.addScaledVector(v, dt);
        m.rotateX(v.z * dt);
        m.rotateZ(v.x * dt);
        const floor =
          height(
            t.man.position.x + m.position.x,
            t.man.position.z + m.position.z,
          ) -
          t.man.position.y +
          Math.min(0.7, m.scale.y * 0.78);
        if (m.position.y < floor && v.y < 0) {
          m.position.y = floor;
          v.multiplyScalar(0.68);
          v.y *= -0.55;
        }
      }
    }
  }
  const impact = new T.Vector3();
  function collide(r: Run, burst: (p: T.Vector3) => void) {
    if (r.air || r.recover) return;
    const c = Math.cos(r.yaw),
      s = Math.sin(r.yaw),
      scale = chassis[r.vehicle].scale;
    for (const t of targets) {
      if (t.age >= 0) continue;
      const base = t.man.position;
      const x = base.x - r.x,
        d = -base.z - r.d;
      if (x * x + d * d > 81) continue;
      const across = Math.max(0, Math.abs(x * c - d * s) - 1.4 * scale);
      const along = Math.max(0, Math.abs(x * s + d * c) - 2.4 * scale);
      let hit = across * across + along * along <= 0.9 * 0.9;
      if (!hit && r.blade) {
        const a = bladePoint(r, 0);
        for (const side of [-1, 1]) {
          const b = bladePoint(r, side);
          const u = b.x - a.x,
            v = b.d - a.d;
          const fraction = Math.max(
            0,
            Math.min(
              1,
              ((base.x - a.x) * u + (-base.z - a.d) * v) / (u * u + v * v),
            ),
          );
          if (
            Math.hypot(
              base.x - a.x - u * fraction,
              -base.z - a.d - v * fraction,
            ) < 1.06
          )
            hit = true;
        }
      }
      if (!hit) continue;
      impact.copy(base);
      impact.y += 1.15;
      if (strike(impact)) burst(impact);
    }
  }
  reset();
  return { strike, step, reset, collide };
}
