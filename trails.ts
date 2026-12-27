import { bladePoint } from "./plough.ts";
import { fleet, tankId } from "./content.ts";
import { Run, Track } from "./rally.ts";
import { RenderPose } from "./motion.ts";
import { Hitch } from "./trailers.ts";
import { type Setup } from "./runningGear.ts";
import { trailers, type Tow } from "./trailers.ts";

const { sin, cos, hypot, abs, min, max, atan2 } = Math;
export type Point = { x: number; z: number };
export const dist = (a: Point, b: Point) => hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, l = 0, h = 1) => max(l, min(h, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const spot = (x: number, z: number, name: string, secret = 0) => ({
  x,
  z,
  name,
  secret,
});
export const stops = [
  spot(0, 350, "Garáž|Garage"),
  spot(-286, 255, "Farma|Farm"),
  spot(-378, -108, "Jazerná Ves|Lakeside"),
  spot(-85, -392, "Priesmyk|High pass"),
  spot(175, -265, "Zrub|Log camp"),
  spot(390, -65, "Šepotín|Whispering Forest"),
  spot(260, 240, "Píla|Sawmill"),
  spot(346, 54, "Most|Bridge"),
  spot(0, 272, "Trh|Market"),
  spot(-412, 103, "Breh|Shore"),
  spot(133, 32, "Kaplnka|Chapel", 2),
  spot(-260, 70, "Ostrov|Island", 1),
  spot(-240, -240, "Záveje|Snowdrifts"),
  spot(48, -158, "Rázcestie|Fork"),
];
export const lake = { x: -260, z: 70 };
export const ice = (x: number, z: number) =>
  hypot(x - lake.x, z - lake.z) < 115 && hypot(x - lake.x, z - lake.z) > 14;
export function elevation(x: number, z: number) {
  const rise = smooth((-z - 108) / 316);
  const hills =
    6 * sin(x / 51) * cos(z / 64) +
    2.4 * sin(z / 27 + x / 53) +
    1.4 * cos(x / 24 - z / 34);
  return (
    smooth((hypot(x - lake.x, z - lake.z) - 119) / 63) *
    (hills +
      rise * (76 + 24 * cos(x / 90)) +
      smooth((max(abs(x), abs(z)) - 432) / 160) *
        (93 + 22 * cos(x / 32 + z / 42)))
  );
}
export function height(x: number, z: number) {
  const h = elevation(x, z);
  if (ice(x, z)) return h;
  const { distance: d, secret } = surface(x, z);
  const edge = d - (secret ? 3 : 6);
  if (abs(x - 346) < 7 && abs(z - 90) < 23) return h;
  const bank =
    edge > 0 && edge < 5
      ? smooth(edge / 1.65) *
        smooth((5 - edge) / 3.35) *
        (0.29 + 0.085 * cos(x * 0.42 + z * 0.68))
      : 0;
  const ridge = smooth((d - 10) / 29) * smooth((-z - 115) / 137);
  return h + bank + ridge * (10 + 5 * sin(x / 16) + 4 * cos(z / 19));
}
function road(a: number, b: number, turns: number[][] = [], secret = 0) {
  const pts: Point[] = [
    stops[a],
    ...turns.map(([x, z]) => ({ x, z })),
    stops[b],
  ];
  const points: Point[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1],
      q = pts[i],
      n = Math.ceil(dist(p, q) / 8);
    for (let j = 1; j <= n; j++)
      points.push({
        x: p.x + ((q.x - p.x) * j) / n,
        z: p.z + ((q.z - p.z) * j) / n,
      });
  }
  // Round the corners, keeping shared junctions fixed.
  for (let k = 0; k < 6; k++) {
    const old = points.slice();
    for (let i = 1; i < points.length - 1; i++)
      points[i] = {
        x: (old[i - 1].x + old[i].x + old[i + 1].x) / 3,
        z: (old[i - 1].z + old[i].z + old[i + 1].z) / 3,
      };
  }
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + dist(points[i - 1], points[i]));
  return { a, b, secret, points, lengths, length: lengths.at(-1)! };
}
export const roads = [
  road(0, 8),
  road(8, 1, [
    [-80, 238],
    [-151, 272],
    [-223, 288],
  ]),
  road(1, 9, [
    [-360, 229],
    [-407, 170],
  ]),
  road(9, 2, [
    [-421, 25],
    [-391, -34],
  ]),
  road(2, 12, [
    [-325, -142],
    [-338, -194],
  ]),
  road(12, 3, [
    [-177, -214],
    [-137, -252],
    [-237, -312],
    [-198, -369],
  ]),
  road(3, 4, [
    [2, -349],
    [79, -392],
    [192, -355],
  ]),
  road(4, 5, [
    [234, -255],
    [274, -197],
    [341, -234],
    [411, -174],
  ]),
  road(5, 7, [
    [396, 4],
    [346, 35],
  ]),
  road(7, 6, [
    [346, 150],
    [285, 176],
  ]),
  road(6, 8, [
    [212, 295],
    [147, 319],
    [108, 301],
    [70, 262],
  ]),
  road(6, 0, [
    [236, 354],
    [113, 392],
  ]),
  road(1, 0, [
    [-230, 339],
    [-160, 330],
    [-100, 387],
  ]),
  road(8, 13, [
    [-52, 186],
    [-4, 135],
    [3, 86],
    [-45, -21],
    [-13, -118],
  ]),
  road(13, 4, [
    [135, -139],
    [182, -178],
  ]),
  road(13, 2, [
    [-86, -194],
    [-205, -94],
    [-298, -76],
  ]),
  road(1, 11, [[-223, 177]], 1),
  road(11, 2, [[-308, -18]], 1),
  road(
    8,
    10,
    [
      [72, 182],
      [62, 119],
    ],
    2,
  ),
  road(
    10,
    4,
    [
      [183, -35],
      [157, -84],
      [219, -198],
    ],
    2,
  ),
  road(
    10,
    7,
    [
      [202, 83],
      [267, 39],
    ],
    2,
  ),
];
type Segment = { p: Point; q: Point; edge: (typeof roads)[number]; i: number };
const grid = new Map<number, Segment[]>();
const cell = (x: number, z: number) =>
  Math.floor(x / 32) * 100 + Math.floor(z / 32);
for (const edge of roads)
  edge.points.slice(1).forEach((q, i) => {
    const p = edge.points[i];
    for (let x = -32; x <= 32; x += 32)
      for (let z = -32; z <= 32; z += 32) {
        const key = cell(p.x + x, p.z + z);
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key)!.push({ p, q, edge, i });
      }
  });
export function roadKind(x: number, z: number, secret: number) {
  if (ice(x, z)) return 3;
  if (abs(x - 346) < 6.5 && abs(z - 90) < 22.5) return 6;
  if (secret || z < -155) return 1;
  // Thawed stretches of the farm approach, clear of the loading bay.
  if (z > 245 && x > -229 && x < -172) return 4;
  if ((x < -102 && z > 140) || (x > 205 && z > 160)) return 2;
  return 0;
}
export function surface(x: number, z: number) {
  let d = Infinity,
    secret = 0;
  for (const { p, q, edge } of grid.get(cell(x, z)) ?? []) {
    const dx = q.x - p.x,
      dz = q.z - p.z,
      u = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz));
    const r = (x - p.x - u * dx) ** 2 + (z - p.z - u * dz) ** 2;
    if (r < d) {
      d = r;
      secret = edge.secret;
    }
  }
  const distance = Math.sqrt(d);
  return {
    distance,
    secret,
    kind: ice(x, z)
      ? 3
      : distance < (secret ? 3 : 6)
        ? roadKind(x, z, secret)
        : 5,
  };
}
const routes = new Map<string, { cost: number[]; next: Point[][] }>();
// Route backwards from the destination. Join the nearest eligible road in either direction.
export function route(pos: Point, target: number, found: number[], tow?: Tow) {
  const allowed = roads.filter(
    (r) => !r.secret || (found.includes(r.secret) && !(tow && r.secret === 2)),
  );
  const key = [target, +found.includes(1), +found.includes(2), +!!tow].join(
    "/",
  );
  const cached = routes.get(key);
  const cost = cached?.cost ?? stops.map(() => Infinity),
    next: Point[][] = cached?.next ?? stops.map(() => []);
  if (!cached) {
    cost[target] = 0;
    for (let k = 0; k < stops.length; k++)
      for (const r of allowed) {
        const len = r.length;
        for (const [a, b] of [
          [r.a, r.b],
          [r.b, r.a],
        ])
          if (cost[b] + len < cost[a]) {
            cost[a] = cost[b] + len;
            next[a] = [
              ...(a === r.a ? r.points : r.points.slice().reverse()),
              ...next[b],
            ];
          }
      }
    routes.set(key, { cost, next });
  }
  let near = Infinity,
    path: Point[] = [];
  let best: (typeof roads)[number] | undefined,
    index = 0;
  for (const r of allowed)
    r.points.forEach((p, i) => {
      const distance = dist(p, pos);
      if (distance >= near) return;
      near = distance;
      best = r;
      index = i;
    });
  if (best) {
    const r = best as (typeof roads)[number],
      i = index;
    const back = cost[r.a] + r.lengths[i] < cost[r.b] + r.length - r.lengths[i];
    path = back
      ? [...r.points.slice(0, i + 1).reverse(), ...next[r.a]]
      : [...r.points.slice(i), ...next[r.b]];
  }
  return dist(pos, stops[target]) < near + 12 ? [stops[target]] : path;
}
const job = (
  name: string,
  load: number,
  via: number[],
  pay: number,
  seconds: number,
  task: string,
) => ({ name, load, via, pay, seconds, task });
export const jobs = [
  job(
    "Zásoby na farmu|Fresh supplies",
    1,
    [8, 1],
    32,
    38,
    "Dovez seno z trhu.|Take hay from the market.",
  ),
  job(
    "Vianočný kuriér|Christmas courier",
    0,
    [8, 2, 5],
    85,
    150,
    "Rozvez darčeky do oboch dedín.|Drop gifts at both villages.",
  ),
  job(
    "Krehká zásielka|Fragile crossing",
    0,
    [1, 2],
    44,
    47,
    "Pozor na ľad. Dvojnásobné poškodenie.|Mind the ice. Double cargo damage.",
  ),
  job(
    "Drevo na pílu|Timber express",
    2,
    [4, 6],
    62,
    71,
    "Zvez kmene z hôr.|Haul logs downhill.",
  ),
  job(
    "Stratený v lese|Lost in the woods",
    -1,
    [6, 10],
    48,
    68,
    "Od píly hľadaj stopu západne od mosta.|From the mill, search west of the bridge.",
  ),
  job(
    "Snehová pohotovosť|Snow emergency",
    -1,
    [2, 12, 3],
    64,
    78,
    "Prejdi všetky záveje radlicou.|Plough through every marked drift.",
  ),
  job(
    "Horská pomoc|Mountain rescue",
    -1,
    [5, 4, 3],
    58,
    74,
    "Vyzdvihni lekárničku v zrube a pomôž vodičovi.|Collect the first aid kit at camp and help the driver.",
  ),
  job(
    "Zimný maratón|Winter marathon",
    3,
    [0, 2, 3, 5, 8],
    125,
    210,
    "Rozvez posyp a vráť sa na trh.|Deliver grit and return to market.",
  ),
];
export const drifts = roads
  .slice(4, 6)
  .flatMap((r) =>
    r.points.filter((_, i) => i % 6 === 3 && i < r.points.length - 2),
  );
export type Trip = {
  id: number;
  leg: number;
  condition: number;
  left: number;
  phase: number;
  elapsed: number;
  cleared: number[];
};
export type Ride = Point & {
  yaw: number;
  tail: number;
  vehicle: number;
  tow?: Tow;
  found: number[];
  trip?: Trip;
};
export function restore(
  raw: Ride | undefined,
  vehicle: number,
  tow?: Tow,
): Ride {
  const r: Ride = {
    x: 0,
    z: 347,
    yaw: 0,
    tail: 0,
    vehicle,
    tow: vehicle === tankId ? undefined : tow,
    found: [],
  };
  if (!raw) return r;
  if (Array.isArray(raw.found))
    r.found = [1, 2].filter((i) => raw.found.includes(i));
  if (fleet[raw.vehicle]) r.vehicle = raw.vehicle;
  r.tow =
    raw.tow && trailers[raw.tow.index] && raw.tow.style ? raw.tow : undefined;
  if (
    [raw.x, raw.z, raw.yaw, raw.tail].every(Number.isFinite) &&
    max(abs(raw.x), abs(raw.z)) < 467
  )
    Object.assign(r, { x: raw.x, z: raw.z, yaw: raw.yaw, tail: raw.tail });
  const t = raw.trip;
  if (
    t &&
    jobs[t.id]?.via[t.leg] !== undefined &&
    [t.condition, t.left, t.elapsed, t.phase].every(Number.isFinite) &&
    Array.isArray(t.cleared)
  )
    r.trip = t;
  if (r.vehicle === tankId) {
    r.tow = undefined;
    if (r.trip && jobs[r.trip.id].load >= 0) delete r.trip;
  }
  return r;
}
export function payout(t: Trip) {
  const base = jobs[t.id].pay;
  return (
    base +
    Math.round(base * ((0.35 * t.condition) / 100 + (t.left > 0 ? 0.25 : 0)))
  );
}
// A plane with north as +d makes the shared Track transforms reversible
// at every heading, including in fields and through intersecting roads.
export class ValleyTrack extends Track {
  get openWorld() {
    return true;
  }
  constructor() {
    super(0);
  }
  point(x: number, d: number) {
    return { x, z: -d, a: 0 };
  }
  project(p: Point) {
    return { x: p.x, d: -p.z, a: 0 };
  }
  heading() {
    return 0;
  }
  bend() {
    return 0;
  }
  inJunction() {
    return false;
  }
  height(d: number) {
    return height(0, -d);
  }
  ground(x: number, d: number) {
    return height(x, -d);
  }
  grade(d: number) {
    return (height(0, -d - 3) - height(0, -d + 3)) / 6;
  }
  surface(x: number, d: number) {
    return surface(x, -d).kind;
  }
  road(d: number) {
    return this.surface(0, d);
  }
  weather(d: number) {
    return clamp((d - 220) / 135);
  }
}
export class Driver {
  run: Run;
  motion: RenderPose;
  get v() {
    return abs(this.run.travelSpeed) < 1e-6 ? 0 : this.run.travelSpeed;
  }
  set v(value: number) {
    this.run.vx = value * sin(this.r.yaw);
    this.run.vd = value * cos(this.r.yaw);
  }
  get turn() {
    return this.run.turn;
  }
  set turn(value: number) {
    this.run.turn = value;
  }
  get slip() {
    return this.run.slip;
  }
  set slip(value: number) {
    this.run.slip = value;
  }
  r: Ride;

  kit: number[];
  blocked: (x: number, z: number, radius: number) => boolean;
  constructor(
    r: Ride,
    gear: number[],
    kit: number[],
    setup: Setup | undefined,
    blocked: Driver["blocked"],
  ) {
    this.r = r;
    if (r.vehicle === tankId) r.tow = undefined;
    this.run = new Run(
      new ValleyTrack(),
      r.vehicle,
      kit,
      1,
      false,
      gear,
      setup,
    );
    this.motion = new RenderPose(this.run);
    this.kit = this.run.mods;
    this.blocked = blocked;
    if (this.collision(r.x, r.z, r.yaw, r.tail)) this.recover(false);
    this.sample();
  }
  collision(x: number, z: number, yaw: number, tail: number) {
    const tow = this.r.tow;
    if (
      max(abs(x), abs(z)) > 465 ||
      this.blocked(x, z, 1.8) ||
      this.blocked(x + sin(yaw) * 1.6, z - cos(yaw) * 1.6, 1.45)
    )
      return true;
    if (this.r.vehicle === tankId) {
      if (this.blocked(x - sin(yaw) * 1.62, z + cos(yaw) * 1.62, 1.72))
        return true;
      if (this.run.blade) {
        const pose = Object.create(this.run) as Run;
        pose.x = x;
        pose.d = -z;
        pose.yaw = yaw;
        for (let i = -6; i <= 6; i++) {
          const p = bladePoint(pose, i / 6);
          if (this.blocked(p.x, -p.d, 0.34)) return true;
        }
      }
    }
    if (tow)
      for (const d of [
        1,
        trailers[tow.index].length,
        trailers[tow.index].length + 1.4,
      ])
        if (
          this.blocked(
            x - 2.31 * sin(yaw) - d * sin(tail),
            z + 2.31 * cos(yaw) + d * cos(tail),
            1.55,
          )
        )
          return true;
    return false;
  }
  hurt(amount: number) {
    const t = this.r.trip;
    if (t && t.leg)
      t.condition = max(
        0,
        t.condition -
          amount * (t.id === 2 ? 2 : 1) * (this.kit.includes(6) ? 0.6 : 1),
      );
  }
  recover(penalty = true) {
    const r = this.r;
    let best = Infinity;
    let safe = { x: 0, z: 347, yaw: 0 };
    for (const edge of roads)
      if (!edge.secret)
        edge.points.slice(1).forEach((p, i) => {
          const d = dist(p, r),
            q = edge.points[i],
            yaw = atan2(p.x - q.x, q.z - p.z);
          if (d < best && !this.collision(p.x, p.z, yaw, yaw)) {
            best = d;
            safe = { ...p, yaw };
          }
        });
    Object.assign(r, safe, { tail: safe.yaw });
    this.v = this.slip = this.turn = this.run.wheelspin = 0;
    for (const w of this.run.wheels) w.velocity = w.spinSpeed = 0;
    if (penalty) this.hurt(10);
    this.sample();
  }
  sample() {
    const { r, run } = this;
    run.x = r.x;
    run.d = -r.z;
    run.yaw = r.yaw;
    run.y = height(r.x, r.z);
    const s = sin(r.yaw),
      c = cos(r.yaw);
    run.pitch = atan2(height(r.x + s, r.z - c) - height(r.x - s, r.z + c), 2);
    run.bodyLean = 0;
    run.roll = atan2(height(r.x + c, r.z + s) - height(r.x - c, r.z - s), 2);
    run.tow = r.tow ? new Hitch(run, r.tow) : undefined;
    run.tow?.update(run, 1 / 60, true, r.tail);
    this.motion.capture();
  }
  step(dt: number, gas: number, turn: number, brake: boolean, boost = false) {
    const { r, run } = this;
    if (
      run.x !== r.x ||
      run.d !== -r.z ||
      run.yaw !== r.yaw ||
      run.tow?.config.index !== r.tow?.index
    )
      this.sample();
    if (run.tow && r.tow) run.tow.config.loaded = r.tow.loaded;
    run.cargoMass = r.tow?.loaded ? trailers[r.tow.index].mass : 0;
    this.motion.capture();
    run.step({ gas, turn, brake, boost }, dt);
    const tail = run.tow?.current.yaw ?? run.yaw;
    if (this.collision(run.x, -run.d, run.yaw, tail)) {
      this.hurt(max(0, run.speed - 2) * 1.4);
      this.v = 0;
      this.sample();
      return;
    }
    Object.assign(r, { x: run.x, z: -run.d, yaw: run.yaw, tail });
    if (run.road === 5 && run.speed > 9)
      this.hurt(dt * (run.speed - 9) * (this.kit.includes(4) ? 0.32 : 0.75));
  }
}
export function destination(r: Ride) {
  const t = r.trip;
  if (!t) return 0;
  return jobs[t.id].via[t.leg];
}
export function objective(r: Ride) {
  const t = r.trip,
    id = destination(r);
  if (t?.id === 5 && t.leg) {
    const index = drifts.findIndex((_, i) => !t.cleared.includes(i));
    if (index >= 0 && (t.leg === 2 || roads[4].points.includes(drifts[index])))
      return drifts[index];
  }
  if (id === 10 && !r.found.includes(2)) return stops[7];
  return stops[id];
}
export function canTransfer(r: Ride) {
  const id = destination(r),
    p = stops[id];
  if (objective(r) !== p || dist(p, r) > 6) return false;
  if (r.tow?.loaded && r.trip?.leg) {
    const d = trailers[r.tow.index].length + 2.3;
    return (
      dist({ x: r.x - d * sin(r.tail), z: r.z + d * cos(r.tail) }, p) < 8.7 &&
      abs(r.yaw - r.tail) < 0.72
    );
  }
  return true;
}
export function completeLeg(r: Ride) {
  const t = r.trip!;
  t.phase = t.elapsed = 0;
  if (++t.leg === jobs[t.id].via.length) {
    const pay = payout(t);
    delete r.trip;
    return pay;
  }
  if (r.tow) r.tow.loaded = true;
  return 0;
}
