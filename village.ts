import { inLane } from "./ranges";
import { snowPatches } from "./snowPatches";
import { mountain } from "./alpine.ts";
import { details, garden } from "./valleyDetails";
import { valleyForest, type Fir } from "./valleyForest";
import { grove } from "./environment";
import { ValleySnow, valleyDepth } from "./valleySnow";
import * as T from "three";
import { cottageFrame, snowTargets } from "./destruction.ts";
import { house, pine, batch } from "./world";
import { family, hare, hound, snowplough } from "./roadside";
import { deer } from "./landmarks";
import { roadsideSound } from "./sound";
import {
  ball,
  box,
  cyl,
  group,
  peak,
  gold,
  white,
  brown,
  red,
  label,
  gift,
} from "./models";
import {
  height,
  roadKind,
  surface,
  stops,
  roads,
  dist,
  lake,
  type Point,
  type Ride,
} from "./trails";
const { abs, sin, cos, atan2, hypot, PI, max, min } = Math;

// Neighbouring tiles share the exact same height, normals and road colour samples.
const colours = [
  0x495367, 0xb0cbe1, 0x948774, 0x65c9f4, 0x855739, 0xe5f2ff, 0xa16942,
];
function tile(X: number, Z: number, snow: ValleySnow) {
  const mesh = new T.PlaneGeometry(96, 96, 64, 64);
  mesh.rotateX(-PI / 2);
  const v = mesh.attributes.position,
    n = mesh.attributes.normal;
  const colors = new Float32Array(v.count * 3),
    station = new Float32Array(v.count * 3),
    cover = new Float32Array(v.count);
  const c = new T.Color(),
    normal = new T.Vector3();
  for (let i = 0; i < v.count; i++) {
    const x = X + v.getX(i),
      z = Z + v.getZ(i),
      h = height(x, z);
    v.setY(i, h);
    const { distance: d, secret } = surface(x, z);
    const kind = roadKind(x, z, secret);
    const edge = min(12, d) - (secret ? 3 : 6);
    station.set([kind === 3 ? -6 : edge, min(d, 10), kind], i * 3);
    const frost = valleyDepth(kind, x, z);
    cover[i] =
      frost +
      (kind === 3 ? 0 : max(0, min(1, (edge + 1.25) * 0.66)) * (1 - frost));
    c.setHex(colours[kind]).toArray(colors, i * 3);
  }
  // Reuse the finished mesh heights for lighting. One sample beyond
  // each boundary gives adjacent tiles identical gradients at the seam.
  const row = 65,
    step = 96 / (row - 1);
  for (let i = 0; i < v.count; i++) {
    const x = X + v.getX(i),
      z = Z + v.getZ(i);
    const west = i % row === 0 ? height(x - step, z) : v.getY(i - 1);
    const east = i % row === row - 1 ? height(x + step, z) : v.getY(i + 1);
    const north = i < row ? height(x, z - step) : v.getY(i - row);
    const south = i >= v.count - row ? height(x, z + step) : v.getY(i + row);
    normal.set(west - east, 2 * step, north - south).normalize();
    n.setXYZ(i, normal.x, normal.y, normal.z);
  }
  mesh.setAttribute("color", new T.BufferAttribute(colors, 3));
  mesh.setAttribute("station", new T.BufferAttribute(station, 3));
  mesh.setAttribute("snowCover", new T.BufferAttribute(cover, 1));
  const m = new T.Mesh(mesh, snow.material(X, Z));
  m.position.set(X, 0, Z);
  m.receiveShadow = true;
  return m;
}
export function village(scene: T.Scene, t: (s: string) => string) {
  const snow = new ValleySnow();
  const decor = new T.Group(),
    staticMeshes = group(scene);
  let seed = 3062;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cottages: ReturnType<typeof cottageFrame>[] = [];
  let tankActive = false;
  const original = group(scene),
    originalParts = new T.Group();
  const solids = new Map<
    number,
    {
      x: number;
      z: number;
      r: number;
      frame?: ReturnType<typeof cottageFrame>;
    }[]
  >();
  const cell = (x: number, z: number) =>
    Math.floor(x / 24) * 100 + Math.floor(z / 24);
  function block(
    x: number,
    z: number,
    r: number,
    frame?: ReturnType<typeof cottageFrame>,
  ) {
    const key = cell(x, z);
    if (!solids.has(key)) solids.set(key, []);
    solids.get(key)!.push({ x, z, r, frame });
  }
  function blocked(x: number, z: number, r: number, shot = false) {
    for (let a = -24; a <= 24; a += 24)
      for (let b = -24; b <= 24; b += 24) {
        const items = solids.get(cell(x + a, z + b));
        if (items)
          for (const p of items)
            if (p.frame && tankActive) {
              if (!shot && p.frame.contains(x, z, r)) return true;
            } else if ((x - p.x) ** 2 + (z - p.z) ** 2 < (r + p.r) ** 2)
              return true;
      }
    return false;
  }
  const place = (x: number, z: number, live = false) =>
    group(live ? scene : decor, x, height(x, z), z);
  const actors: {
    a: T.Group;
    pose: ReturnType<typeof family>;
    dog: boolean;
    last: number;
  }[] = [];
  const smoke: T.Group[] = [];
  function cottage(
    x: number,
    z: number,
    yaw: number,
    large = false,
    color = 0xe59652,
    destructible = false,
  ) {
    const a = place(x, z);
    a.rotation.y = yaw;
    house(a, color, large);
    if (x !== -16 && z > -200) {
      // Keep the fence and its collider together when the cottage changes.
      const yard = destructible ? place(x, z) : a;
      yard.rotation.y = yaw;
      garden(yard, block);
    }
    box(a, brown, 0, -0.8, 0, 8.2, 1.8, 7.2);
    const frame = destructible
      ? cottageFrame(scene, x, z, yaw, color)
      : undefined;
    if (frame) {
      cottages.push(frame);
      originalParts.add(a);
      frame.mesh.visible = false;
    }
    block(x, z, 5, frame);
    // Warm glass in the occupied valley. Campaign buildings keep their blackout state.
    for (const side of [-1, 1])
      for (let i = 0; i < (large ? 2 : 1); i++) {
        for (const dx of [-0.38, 0.38])
          for (const dy of [-0.38, 0.38])
            box(
              a,
              -0xffd789,
              side * 2.42 + dx,
              2.12 + 2.55 * i + dy,
              3.72,
              0.65,
              0.65,
              0.03,
            );
      }
    const plume = group(
      scene,
      x + 2.55 * cos(yaw) - 1.7 * sin(yaw),
      height(x, z) + (large ? 9.3 : 7.15),
      z - 1.7 * cos(yaw) - 2.55 * sin(yaw),
    );
    for (let i = 0; i < 5; i++) ball(plume, 0xe3e8ec, 0, 0, 0, 0.4);
    plume.userData.training = destructible;
    smoke.push(plume);
    return a;
  }
  const garage = cottage(-16, 343, PI / 2, true, 0xb6383a);
  box(garage, 0x203d59, 0, 2, 3.8, 6, 4, 0.34);
  for (let i = 0; i < 8; i++)
    box(garage, 0x389099, 0, 0.34 + i * 0.46, 4, 5.6, 0.41, 0.13);
  const sign = group(
    scene,
    garage.position.x,
    garage.position.y,
    garage.position.z,
  );
  sign.rotation.y = garage.rotation.y;
  let title = "";
  function refreshSign() {
    const next = t(stops[0].name).toUpperCase();
    if (next === title) return;
    const old = sign.children[0] as
      T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> | undefined;
    old?.geometry.dispose();
    old?.material.map?.dispose();
    old?.material.dispose();
    sign.clear();
    title = next;
    label(sign, title, 5.3, 4, 6);
  }
  for (let i = 0; i < 5; i++)
    cottage(
      15 * (i % 2 ? 1 : -1),
      325 - i * 10,
      ((i % 2 ? -1 : 1) * PI) / 2,
      i === 1,
      [0xf4ca70, 0x389591, 0xd46656][i % 3],
      i !== 1,
    );
  for (const id of [1, 2, 3, 4, 5, 6, 8, 10, 11]) {
    const p = stops[id];
    const count = id === 2 || id === 5 || id === 8 ? 15 : id === 1 ? 5 : 1;
    for (let j = 0; j < count; j++) {
      for (let k = 0; k < 23; k++) {
        const angle = rnd() * PI * 2,
          r = j === 0 ? 17 : 19 + rnd() * 40,
          x = p.x + sin(angle) * r,
          z = p.z + cos(angle) * r;
        if (
          surface(x, z).distance < 13 ||
          blocked(x, z, 6) ||
          (dist({ x, z }, lake) < 116 && id !== 11)
        )
          continue;
        const a = cottage(
          x,
          z,
          angle + PI,
          j % 4 === 0,
          [0xaa4236, 0xeec47c, 0x247f89, 0xe98e56][j % 4],
        );
        if (j === 0) {
          if (id === 1) {
            cyl(a, 0x8ba9bf, 6, 4, 0, 2, 8);
            peak(a, red, 6, 9, 0, 2.4, 2.4);
            block(x - 6 * cos(angle), z + 6 * sin(angle), 2);
          }
          if (id === 10) {
            box(a, white, 0, 9, 0, 3, 6, 3);
            peak(a, 0x226283, 0, 14, 0, 3, 5);
            ball(a, gold, 0, 16.5, 0, 0.4);
          }
        }
        break;
      }
    }
  }
  for (const id of [0, 1, 2, 5, 6, 8]) {
    const { x, z } = stops[id];
    for (const dog of [false, true]) {
      const X = x + (dog ? 10 : -10),
        Z = z + (dog ? 5 : -8);
      if (surface(X, Z).distance < 7) continue;
      if (blocked(X, Z, 2)) continue;
      const a = place(X, Z, true);
      a.rotation.y = dog ? -PI / 2 : PI / 2;
      actors.push({ a, pose: dog ? hound(a) : family(a), dog, last: -10 });
      block(X, Z, 1.8);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = -311 + (i % 4) * 4,
      z = 269 + Math.floor(i / 4) * 4;
    if (surface(x, z).distance < 9) continue;
    const a = place(x, z);
    cyl(a, 0xd69b3f, 0, 1, 0, 1.35, 2.8).rotation.x = PI / 2;
    for (const k of [-0.7, 0.7])
      cyl(a, brown, 0, 1, k, 1.37, 0.13).rotation.x = PI / 2;
    block(x, z, 1.4);
  }
  for (const [x, z] of [
    [276, 240],
    [159, -265],
  ]) {
    for (let i = 0; i < 9; i++) {
      const a = place(x, z + 10);
      cyl(
        a,
        0x874934,
        0,
        0.5 + Math.floor(i / 3) * 0.95,
        (i % 3) * 1.1,
        0.52,
        8,
      ).rotation.z = PI / 2;
      cyl(
        a,
        0xecbb78,
        4,
        0.5 + Math.floor(i / 3) * 0.95,
        (i % 3) * 1.1,
        0.45,
        0.06,
      ).rotation.z = PI / 2;
    }
    block(x, z + 11, 4);
  }
  // Timber deck and reflectors on the forest stream crossing.
  for (let i = -22; i <= 22; i++) {
    const z = 90 + i;
    const a = place(346, z);
    a.rotation.set(
      Math.atan((height(346, z - 1) - height(346, z + 1)) / 2),
      0,
      Math.atan((height(347, z) - height(345, z)) / 2),
    );
    box(a, 0xa36b46, 0, 0.062, 0, 13, 0.135, 0.97);
    for (const s of [-1, 1]) {
      box(a, brown, s * 6.4, 1, 0, 0.32, 0.28, 1.04);
      box(a, white, s * 6.4, 1.18, 0, 0.34, 0.095, 1.05);
      if (i % 6 === 0) ball(a, -gold, s * 6.4, 1.61, 0, 0.19);
      if (i % 3 === 0) {
        box(a, brown, s * 6.4, 0.6, 0, 0.35, 1.4, 0.35);
        ball(a, -gold, s * 6.4, 1.4, 0, 0.21);
        block(346 + s * 6.4, z, 0.45);
      }
    }
  }
  for (const side of [-1, 1])
    for (let i = 7; i < 72; i++) {
      const x = 346 + i * side,
        z = 90 + sin((i - 7) / 14) * 5;
      const a = place(x, z);
      a.rotation.z = Math.atan((height(x + 1, z) - height(x - 1, z)) / 2);
      box(a, 0x66b2d8, 0, 0.02, 0, 1.2, 0.09, 14);
    }
  for (const p of stops) {
    if (p.secret) continue;
    for (let i = 0; i < 12; i++) {
      const angle = (i * PI) / 6,
        x = p.x + 12 * sin(angle),
        z = p.z + 12 * cos(angle);
      if (surface(x, z).distance < 8 || blocked(x, z, 3.4)) continue;
      const a = place(x, z);
      pine(a, 1.32, true);
      block(x, z, 0.65);
      // Each present rests on its own patch of snow, independent of
      // the tree's scale and the uphill side of the trunk.
      for (let j = 0; j < 4; j++) {
        const gx = x + sin(j * 2) * 2.64,
          gz = z + cos(j * 2) * 2.64;
        const parcel = place(gx, gz);
        parcel.position.y += 0.08;
        parcel.scale.setScalar(1.32);
        parcel.rotation.set(
          Math.atan(height(gx, gz - 0.5) - height(gx, gz + 0.5)),
          0,
          Math.atan(height(gx + 0.5, gz) - height(gx - 0.5, gz)),
        );
        gift(parcel, [red, gold, 0x066995][j % 3]);
      }
      break;
    }
  }
  for (const { points, secret } of roads)
    if (!secret)
      points.forEach((p, i) => {
        if (i % 3 || i < 2 || i > points.length - 3) return;
        const q = points[i - 1],
          len = dist(p, q);
        for (const s of [-1, 1]) {
          const x = p.x + (s * 7 * (q.z - p.z)) / len,
            z = p.z + (s * 7 * (p.x - q.x)) / len;
          if (surface(x, z).distance < 6) continue;
          const post = place(x, z);
          cyl(post, white, 0, 0.7, 0, 0.1, 1.5);
          cyl(post, red, 0, 1, 0, 0.105, 0.48);
          ball(post, -gold, 0, 1.48, 0, 0.13);
        }
      });
  details(decor, block, blocked);
  const trees: Fir[] = [];
  for (let i = 0; i < 9500; i++) {
    const x = rnd() * 1010 - 505,
      z = rnd() * 1010 - 505;
    if (
      (x < 85 && z > 100 && rnd() < 0.8) ||
      dist({ x, z }, lake) < 121 ||
      surface(x, z).distance < 8 ||
      blocked(x, z, 2.2) ||
      stops.some((p) => dist(p, { x, z }) < 14)
    )
      continue;
    const size = 0.76 + rnd() * 1.34;
    if (inLane(x,z)) continue;
    if (i % 37 === 0 && surface(x, z).distance < 23) grove(place(x, z), i);
    else trees.push({ x, y: height(x, z), z, size });
    block(x, z, 0.5);
  }
  for (let i = 0; i < 85; i++) {
    const a = i * 2.4,
      r = 560 + rnd() * 90,
      x = r * sin(a),
      z = r * cos(a),
      h = 115 + rnd() * 190;
    mountain(decor, x, -h * 0.29, z, 90, h * 1.35, i);
  }
  const practice = snowTargets(scene, blocked);
  const showTrees = valleyForest(scene, trees);
  batch(originalParts, original);
  batch(decor, staticMeshes);
  const chunks = staticMeshes.children.map((o) => {
    const m = o as T.InstancedMesh;
    m.computeBoundingSphere();
    return { m, b: m.boundingSphere! };
  });
  const animals = Array.from({ length: 34 }, (_, i) => {
    const road = roads[i % roads.length],
      p = road.points[Math.floor(rnd() * road.points.length)];
    const a = place(p.x + 10, p.z, true),
      buck = i % 3 === 0 ? deer(a) : undefined;
    return {
      a,
      buck,
      hop: buck ? undefined : hare(a),
      home: a.position.clone(),
      run: 0,
    };
  });
  const plough = place(-270, 264, true),
    push = snowplough(plough);
  const rescue = place(-85, -380, true);
  snowplough(rescue);
  const tiles = new Map<number, ReturnType<typeof tile>>();
  const refine = snowPatches(tiles);
  const pending: { i: number; j: number }[] = [];
  let lastX = Infinity,
    lastZ = Infinity,
    lastRank = -1;
  function update(
    r: Ride,
    time: number,
    dt: number,
    rank: number,
    horn: boolean,
    reduced: boolean,
  ) {
    const { x, z } = r,
      X = Math.round(x / 96),
      Z = Math.round(z / 96);
    if (X !== lastX || Z !== lastZ || lastRank !== rank) {
      const jump =
        Math.abs(X - lastX) > 1 || Math.abs(Z - lastZ) > 1 || rank !== lastRank;
      pending.length = 0;
      lastX = X;
      lastZ = Z;
      lastRank = rank;
      const reach = rank < 2 ? 2 : 3;
      for (const [key, m] of tiles)
        if (
          abs(m.position.x - X * 96) > reach * 96 ||
          abs(m.position.z - Z * 96) > reach * 96
        ) {
          m.removeFromParent();
          m.geometry.dispose();
          m.material.dispose();
          tiles.delete(key);
        }
      for (let i = X - reach; i <= X + reach; i++)
        for (let j = Z - reach; j <= Z + reach; j++) {
          const key = i * 100 + j;
          if (!tiles.has(key)) {
            if (!jump) {
              pending.push({ i, j });
              continue;
            }
            const m = tile(i * 96, j * 96, snow);
            tiles.set(key, m);
            scene.add(m);
          }
        }
    }
    // pop() loads the nearest missing tile first, including diagonal moves.
    if (pending.length > 1)
      pending.sort(
        (a, b) =>
          (b.i * 96 - x) ** 2 +
          (b.j * 96 - z) ** 2 -
          (a.i * 96 - x) ** 2 -
          (a.j * 96 - z) ** 2,
      );
    // Build the next distant strip over several frames before it enters the fog.
    const add = pending.pop();
    if (add) {
      const m = tile(add.i * 96, add.j * 96, snow);
      tiles.set(add.i * 100 + add.j, m);
      scene.add(m);
    }
    refine(x, z);
    showTrees(r, rank);
    for (const { m, b } of chunks)
      m.visible = dist(b.center, r) < b.radius + 175 + rank * 32;
    for (const a of smoke) {
      a.visible =
        !(tankActive && a.userData.training) &&
        !reduced &&
        dist(a.position, r) < 70;
      if (a.visible)
        a.children.forEach((c, i) => {
          const f = (time * 0.23 + i * 0.2 + (a.position.x % 1) + 1) % 1;
          c.position.set(f * f * (2 + sin(time * 0.6)), f * 3.5, 0);
          c.scale.setScalar(0.09 + sin(f * PI) * 0.47);
        });
    }
    for (const actor of actors) {
      const a = actor.a,
        d = dist(a.position, r);
      a.visible = d < 64;
      if (!a.visible) continue;
      const react = d < (horn ? 50 : 16);
      actor.pose(time, 0, react ? 1 : 0, actor.dog ? 0 : time);
      if (react && time - actor.last > 6) {
        actor.last = time;
        roadsideSound(
          actor.dog ? "dog" : "family",
          sin(atan2(a.position.x - x, z - a.position.z) - r.yaw),
          d,
        );
      }
    }
    for (const pet of animals) {
      const { a, home, buck, hop } = pet,
        d = dist(a.position, r);
      a.visible = d < 72;
      if (!a.visible) {
        a.position.copy(home);
        pet.run = 0;
        continue;
      }
      if (d < (horn ? 40 : 19)) pet.run = 2;
      if (pet.run > 0) {
        pet.run -= dt;
        const angle = atan2(a.position.x - x, a.position.z - z),
          speed = buck ? 13 : 10;
        a.rotation.y = angle + PI;
        a.position.x += sin(angle) * max(speed * dt, 5 - d);
        a.position.z += cos(angle) * max(speed * dt, 5 - d);
        a.position.y =
          height(a.position.x, a.position.z) +
          abs(sin(time * 10)) * (buck ? 0.15 : 0.52);
        buck?.legs.forEach(
          (l, i) => (l.rotation.x = (i % 2 ? 1 : -1) * 0.66 * sin(time * 15)),
        );
        hop?.(abs(sin(time * 10)));
      }
    }
    plough.visible = dist(plough.position, r) < 90;
    if (plough.visible) {
      const u = time * 0.32;
      plough.position.z = 270 + sin(u) * 11;
      plough.position.y = height(-270, plough.position.z);
      plough.rotation.y = cos(u) > 0 ? 0 : PI;
      push(6 + sin(u) * 5, time, reduced);
    }
    rescue.visible = r.trip?.id === 6 && dist(rescue.position, r) < 100;
  }
  function training(active: boolean) {
    tankActive = active;
    original.visible = !active;
    practice.reset();
    for (const house of cottages) {
      house.reset();
      house.mesh.visible = active;
    }
  }
  function strike(p: T.Vector3) {
    if (practice.strike(p)) return "snow" as const;
    for (const house of cottages) if (house.strike(p)) return "timber" as const;
    const h = p.y - height(p.x, p.z);
    if (h <= 0) return "snow" as const;
    if (h < 4 && blocked(p.x, p.z, 0.12, true)) return "solid" as const;
  }
  function debris(dt: number, r: Ride) {
    practice.step(dt, r);
    if (tankActive) for (const house of cottages) house.step(dt);
  }
  return {
    blocked,
    update,
    refreshSign,
    snow,
    training,
    strike,
    debris,
    practice,
  };
}
